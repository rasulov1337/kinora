import { profile } from "../people/validation.mjs";

function maleIds(people) {
  return new Set(
    people.filter((person) => person.sex === "Male").map((person) => person.id),
  );
}

function validHusband(men, parents, husbandId) {
  return men.has(husbandId) && !parents.includes(husbandId);
}

// Editing or removing a relative can invalidate a previously valid selection.
export function clearInvalidHusbands(people) {
  const men = maleIds(people);
  return people.map((person) =>
    person.husbandId && !validHusband(men, person.parents, person.husbandId)
      ? { ...person, husbandId: null }
      : person,
  );
}

export function removePerson(people, id) {
  return people
    .filter((person) => person.id !== id)
    .map((person) => ({
      ...person,
      parents: person.parents.filter((parent) => parent !== id),
    }));
}

export function validatePeople(people) {
  const filled = (s) => typeof s === "string" && s.trim().length > 0;
  const ids = new Set();
  for (const p of people) {
    if (
      !p ||
      !filled(p.id) ||
      !/^[\w-]+$/.test(p.id) ||
      p.id in Object.prototype ||
      ids.has(p.id)
    )
      throw Error("Missing or duplicate person ID.");
    ids.add(p.id);
  }
  const men = maleIds(people);
  return people.map(
    ({ first, last, date, sex, id, parents, husbandId, photo = "" }, i) => {
      if (
        typeof first !== "string" ||
        typeof last !== "string" ||
        (!filled(first) && !filled(last)) ||
        !["Male", "Female", "Unspecified"].includes(sex)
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
          (husbandId !== null && !validHusband(men, parents, husbandId)))
      )
        throw Error("Invalid husband for " + first + ".");
      return {
        ...(husbandId !== undefined ? { husbandId } : {}),
        first,
        last,
        date,
        sex,
        id,
        parents,
        photo,
        ...profile(people[i]),
      };
    },
  );
}
