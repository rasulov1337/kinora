import type { Person } from "../people/person.mts";
import { profile } from "../people/validation.mts";

function maleIds(people: Person[]) {
  return new Set(
    people.filter((person) => person.sex === "Male").map((person) => person.id),
  );
}

function validHusband(men: Set<string>, parents: string[], husbandId: string) {
  return men.has(husbandId) && !parents.includes(husbandId);
}

// Editing or removing a relative can invalidate a previously valid selection.
export function clearInvalidHusbands(people: Person[]) {
  const men = maleIds(people);
  return people.map((person) =>
    person.husbandId && !validHusband(men, person.parents, person.husbandId)
      ? { ...person, husbandId: null }
      : person,
  );
}

export function removePerson(people: Person[], id: string) {
  return people
    .filter((person) => person.id !== id)
    .map((person) => ({
      ...person,
      parents: person.parents.filter((parent) => parent !== id),
    }));
}

export function validatePeople(input: unknown[]): Person[] {
  const filled = (s: unknown) => typeof s === "string" && s.trim().length > 0;
  const ids = new Set<string>();
  const people = input.map((value) => {
    if (!value || typeof value !== "object" || !("id" in value))
      throw Error("Missing or duplicate person ID.");
    const p: Record<string, unknown> = value;
    if (
      typeof p.id !== "string" ||
      !filled(p.id) ||
      !/^[\w-]+$/.test(p.id) ||
      p.id in Object.prototype ||
      ids.has(p.id)
    )
      throw Error("Missing or duplicate person ID.");
    ids.add(p.id);
    return { record: p, id: p.id };
  });
  const men = new Set(
    people.filter((p) => p.record.sex === "Male").map((p) => p.id),
  );
  return people.map(({ record, id }, i) => {
    const { first, last, sex, parents, husbandId, photo = "" } = record;
    if (
      typeof first !== "string" ||
      typeof last !== "string" ||
      (!filled(first) && !filled(last)) ||
      (sex !== "Male" && sex !== "Female" && sex !== "Unspecified")
    )
      throw Error("Invalid details for person " + (i + 1) + ".");
    if (
      !Array.isArray(parents) ||
      parents.length > 2 ||
      new Set(parents).size !== parents.length ||
      parents.some((key) => !ids.has(key) || key === id)
    )
      throw Error("Invalid parents for " + first + ".");
    if (
      typeof photo !== "string" ||
      (photo &&
        !/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(photo))
    )
      throw Error("Invalid portrait for " + first + ".");
    if (
      husbandId !== undefined &&
      (sex !== "Female" ||
        (husbandId !== null &&
          (typeof husbandId !== "string" ||
            !validHusband(men, parents, husbandId))))
    )
      throw Error("Invalid husband for " + first + ".");
    return {
      ...(husbandId !== undefined ? { husbandId } : {}),
      first,
      last,
      sex,
      id,
      parents,
      photo,
      ...profile(record),
    };
  });
}
