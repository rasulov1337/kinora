import type { Person } from "../people/person.mts";
import { displayName } from "../people/names.mts";
import { birthParts } from "../people/dates.mts";

function normalize(s = "") {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .replace(/\s+/g, " ");
}
// Common paired endings in Latin and Cyrillic spellings. Only used
// to rank suggestions, never to infer or save a relationship.
function surname(s?: string) {
  return normalize(s)
    .replace(/(ov|ev|in)a$/, "$1")
    .replace(/(ов|ев|ин)а$/, "$1");
}
export function parentOptions(
  people: Person[],
  child: Person,
  other?: string,
  query = "",
) {
  const children = new Map<string, string[]>();
  for (const person of people)
    for (const id of person.parents) {
      if (!children.has(id)) children.set(id, []);
      children.get(id)!.push(person.id);
    }
  const excluded = new Set([child.id]);
  for (const id of excluded)
    for (const next of children.get(id) || []) excluded.add(next);
  if (other) excluded.add(other);
  const surnames = [child.last, child.maidenName].map(surname).filter(Boolean);
  const born = birthParts(child.date);
  const latest = Number(born.end || born.year);
  const terms = normalize(query).split(" ");
  const results = [];
  for (const person of people) {
    if (excluded.has(person.id)) continue;
    const full = displayName(person);
    const candidateNames = [person.last, person.maidenName]
      .map(surname)
      .filter(Boolean);
    const search = normalize(
      [full, person.otherNames, person.tukhum, person.date].join(" "),
    );
    if (
      !terms.every(
        (term) =>
          search.includes(term) || candidateNames.includes(surname(term)),
      )
    )
      continue;
    const year = Number(birthParts(person.date).year);
    const suggested = Boolean(
      candidateNames.some((last) => surnames.includes(last)) &&
      (!latest || !year || year < latest),
    );
    results.push({ person, full, suggested });
  }
  return results.sort(
    (a, b) =>
      Number(b.suggested) - Number(a.suggested) || a.full.localeCompare(b.full),
  );
}
