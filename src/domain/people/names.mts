import type { Person } from "./person.mts";
export function surnameLabel(person: Person) {
  return [
    person.last,
    person.sex === "Female" && person.maidenName && `[${person.maidenName}]`,
  ]
    .filter(Boolean)
    .join(" ");
}

export function displayName(person: Person) {
  return [person.first, surnameLabel(person)].filter(Boolean).join(" ");
}

// A single male co-parent provides a default. Multiple co-parents require
// an explicit choice. A null husbandId opts out of this default.
export function automaticHusbands(people: Person[]) {
  const men = new Set(people.filter((p) => p.sex === "Male").map((p) => p.id));
  const husbands = new Map<string, string | null>();
  for (const { parents } of people) {
    if (parents.length !== 2) continue;
    const husband = parents.find((id) => men.has(id));
    if (!husband) continue;
    const partner = parents.find((id) => id !== husband);
    if (!partner) continue;
    if (!husbands.has(partner)) husbands.set(partner, husband);
    else if (husbands.get(partner) !== husband) husbands.set(partner, null);
  }
  return husbands;
}

// Resolve against the full tree before filtering out relatives in focused views.
export function displayProfiles(people: Person[]) {
  const index = new Map(people.map((p) => [p.id, p]));
  const husbands = automaticHusbands(people);
  const fatherOf = (person: Person) =>
    person.parents
      .map((id) => index.get(id))
      .find((parent) => parent?.sex === "Male");
  function paternalField(field: "last" | "tukhum" | "ethnicity") {
    const resolved = new Map<string, string>();
    return function resolve(person: Person): string {
      const explicit = person[field];
      if (explicit?.trim()) return explicit;
      const cached = resolved.get(person.id);
      if (cached !== undefined) return cached;
      resolved.set(person.id, "");
      const father = fatherOf(person);
      const value = father ? resolve(father) : "";
      resolved.set(person.id, value);
      return value;
    };
  }
  const surname = paternalField("last");
  const ethnicityOf = paternalField("ethnicity");
  const tukhumOf = paternalField("tukhum");
  return people.map((person) => {
    let last = surname(person);
    let maidenName;
    if (person.sex === "Female") {
      maidenName = person.maidenName?.trim() || undefined;
      const husbandId =
        person.husbandId === undefined
          ? husbands.get(person.id)
          : person.husbandId;
      const husband = husbandId ? index.get(husbandId) : undefined;
      const marriedName = husband?.sex === "Male" && surname(husband);
      if (marriedName) {
        const father = fatherOf(person);
        maidenName ||= (father && surname(father)) || last;
        last = marriedName;
        if (maidenName === last) maidenName = undefined;
      }
    }
    const ethnicity = ethnicityOf(person).trim() || undefined;
    const tukhum = tukhumOf(person) || undefined;
    if (
      last === person.last &&
      maidenName === person.maidenName &&
      tukhum === person.tukhum &&
      ethnicity === person.ethnicity
    )
      return person;
    return { ...person, last, maidenName, ethnicity, tukhum };
  });
}
