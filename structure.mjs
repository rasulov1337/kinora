// Allowlist only relationships. Even internal IDs can contain a person's name.
export function structureOnly(people) {
  const ids = new Map(people.map((p, i) => [p.id, String(i + 1)]));
  return {
    title: "Family tree",
    people: people.map((p) => ({
      id: ids.get(p.id),
      first: "Person " + ids.get(p.id),
      last: "",
      date: "",
      sex: "Unspecified",
      parents: p.parents.map((id) => ids.get(id)),
    })),
  };
}
