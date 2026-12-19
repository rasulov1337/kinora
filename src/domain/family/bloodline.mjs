import { relationshipLabel } from "./relationships.mjs";

export function familyScope(people, root, mode) {
  const index = new Map(people.map((p) => [p.id, p]));
  const children = new Map(people.map((p) => [p.id, []]));
  for (const p of people)
    for (const id of p.parents) children.get(id).push(p.id);

  // First walk up to every ancestor. From there we can only walk down.
  // Going back up through a child would include unrelated co-parents.
  const ancestors = new Map([[root.id, 0]]);
  if (mode !== "Descendants") {
    for (const [id, depth] of ancestors)
      for (const parent of index.get(id).parents)
        if (!ancestors.has(parent)) ancestors.set(parent, depth + 1);
  }
  const labels = new Map([[root.id, "Focus"]]);
  for (const [id, up] of ancestors)
    if (up) labels.set(id, relationshipLabel(root, index.get(id), up, 0));

  if (mode !== "Ancestors") {
    const queue = Array.from(ancestors, ([id, up]) => ({ id, up, down: 0 }));
    const distance = new Map(ancestors);
    for (const { id, up, down } of queue) {
      for (const child of children.get(id)) {
        const length = up + down + 1;
        if (ancestors.has(child) || distance.get(child) <= length) continue;
        distance.set(child, length);
        labels.set(
          child,
          relationshipLabel(root, index.get(child), up, down + 1),
        );
        queue.push({ id: child, up, down: down + 1 });
      }
    }
  }
  const visible = people
    .filter((p) => labels.has(p.id))
    .map((p) => ({
      ...p,
      parents: p.parents.filter((id) => labels.has(id)),
      ...(p.husbandId && !labels.has(p.husbandId) ? { husbandId: null } : {}),
    }));
  return { visible, labels };
}
