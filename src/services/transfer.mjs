import { profile } from "./heritage.mjs";
const sample = /^\/[0-8]\.jpg$/;
// Older trees and history entries store bundled portraits as /0.jpg, etc.
export function photoUrl(photo) {
  return sample.test(photo) ? "./demo/portraits" + photo : photo;
}

async function embed(person) {
  if (!sample.test(person.photo)) return person;
  const response = await fetch(photoUrl(person.photo));
  if (!response.ok) throw Error("Could not load a portrait.");
  const blob = await response.blob();
  const photo = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  return { ...person, photo };
}

export async function backup(tree) {
  const people = await Promise.all(tree.people.map(embed));
  return JSON.stringify({ version: 1, title: tree.title, people }, null, 2);
}
export function restore(text) {
  const { version, title, people } = JSON.parse(text) ?? {};
  const filled = (s) => typeof s === "string" && s.trim().length > 0;
  if (version !== 1 || !filled(title) || !Array.isArray(people))
    throw Error("Choose a Kinora JSON export.");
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
  const men = new Set(people.filter((p) => p.sex === "Male").map((p) => p.id));
  return {
    title,
    people: people.map(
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
            !/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(
              photo,
            ))
        )
          throw Error("Invalid portrait for " + first + ".");
        if (
          husbandId !== undefined &&
          (sex !== "Female" ||
            (husbandId !== null &&
              (!men.has(husbandId) || parents.includes(husbandId))))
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
    ),
  };
}
