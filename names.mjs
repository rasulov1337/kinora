export function surnameLabel(person) {
  return [
    person.last,
    person.sex === "Female" && person.maidenName && `[${person.maidenName}]`,
  ]
    .filter(Boolean)
    .join(" ");
}

export function displayName(person) {
  return [person.first, surnameLabel(person)].filter(Boolean).join(" ");
}

// A single male co-parent provides a default. Multiple co-parents require
// an explicit choice. A null husbandId opts out of this default.
export function automaticHusbands(people) {
  const men = new Set(people.filter((p) => p.sex === "Male").map((p) => p.id));
  const husbands = new Map();
  for (const { parents } of people) {
    if (parents.length !== 2) continue;
    const husband = parents.find((id) => men.has(id));
    if (!husband) continue;
    const partner = parents.find((id) => id !== husband);
    if (!husbands.has(partner)) husbands.set(partner, husband);
    else if (husbands.get(partner) !== husband) husbands.set(partner, null);
  }
  return husbands;
}

// Resolve against the full tree before filtering out relatives in focused views.
export function displayProfiles(people) {
  const index = new Map(people.map((p) => [p.id, p]));
  const husbands = automaticHusbands(people);
  const resolved = new Map();
  const fatherOf = (person) =>
    person.parents
      .map((id) => index.get(id))
      .find((parent) => parent?.sex === "Male");
  function surname(person) {
    if (person.last.trim()) return person.last;
    if (resolved.has(person.id)) return resolved.get(person.id);
    resolved.set(person.id, "");
    const father = fatherOf(person);
    const last = father ? surname(father) : "";
    resolved.set(person.id, last);
    return last;
  }
  return people.map((person) => {
    let last = surname(person);
    let maidenName;
    if (person.sex === "Female") {
      maidenName = person.maidenName?.trim() || undefined;
      const husbandId =
        person.husbandId === undefined
          ? husbands.get(person.id)
          : person.husbandId;
      const husband = index.get(husbandId);
      const marriedName = husband?.sex === "Male" && surname(husband);
      if (marriedName) {
        const father = fatherOf(person);
        maidenName ||= (father && surname(father)) || last;
        last = marriedName;
        if (maidenName === last) maidenName = undefined;
      }
    }
    if (last === person.last && maidenName === person.maidenName) return person;
    return { ...person, last, maidenName };
  });
}
