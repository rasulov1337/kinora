import type { Person, FamilyTree } from "../domain/people/person.mts";
import { validatePeople } from "../domain/family/tree.mts";
const sample = /^\/[0-8]\.jpg$/;
// Older trees and history entries store bundled portraits as /0.jpg, etc.
export function photoUrl(photo: string) {
  return sample.test(photo) ? "./demo/portraits" + photo : photo;
}

async function embed(person: Person) {
  if (!person.photo || !sample.test(person.photo)) return person;
  const response = await fetch(photoUrl(person.photo));
  if (!response.ok) throw Error("Could not load a portrait.");
  const blob = await response.blob();
  const photo = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  return { ...person, photo };
}

export async function backup(tree: FamilyTree) {
  const people = await Promise.all(tree.people.map(embed));
  return JSON.stringify({ version: 1, title: tree.title, people }, null, 2);
}
export function restore(text: string): FamilyTree {
  const { version, title, people } = JSON.parse(text) ?? {};
  if (
    version !== 1 ||
    typeof title !== "string" ||
    !title.trim() ||
    !Array.isArray(people)
  )
    throw Error("Choose a Kinora JSON export.");
  return { title, people: validatePeople(people) };
}
