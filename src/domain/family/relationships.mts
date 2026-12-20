import type { Person } from "../people/person.mts";
export function connection(
  people: Person[],
  from: string,
  to: string,
  format = relationshipLabel,
) {
  const index = new Map(people.map((p) => [p.id, p]));
  if (!index.has(from) || !index.has(to) || from === to) return null;
  function walk(root: string, neighbors: (id: string) => string[]) {
    const paths = new Map([[root, [root]]]);
    for (const [id, path] of paths) {
      for (const next of neighbors(id))
        if (!paths.has(next)) paths.set(next, [...path, next]);
    }
    return paths;
  }
  const parents = (id: string) => index.get(id)!.parents;
  const a = walk(from, parents),
    b = walk(to, parents);
  const common = [...a.keys()]
    .filter((id) => b.has(id))
    .sort(
      (x, y) =>
        a.get(x)!.length +
        b.get(x)!.length -
        a.get(y)!.length -
        b.get(y)!.length,
    )[0];
  if (!common) {
    const graph = new Map(people.map((p) => [p.id, [...p.parents]]));
    for (const p of people)
      for (const parent of p.parents) graph.get(parent)!.push(p.id);
    const path = walk(from, (id) => graph.get(id)!).get(to);
    if (!path) return null;
    return {
      path,
      label:
        parents(path[1]).includes(from) &&
        path.length === 3 &&
        parents(path[1]).includes(to)
          ? "Co-parent"
          : "Connected through family",
    };
  }
  const path = a.get(common)!.concat(b.get(common)!.slice(0, -1).reverse());
  const up = a.get(common)!.length - 1,
    down = b.get(common)!.length - 1;
  return {
    path,
    label: format(index.get(from)!, index.get(to)!, up, down),
  };
}

export function relationshipLabel(
  from: Person,
  to: Person,
  up: number,
  down: number,
) {
  const gender = (m: string, f: string, n: string) =>
    to.sex === "Male" ? m : to.sex === "Female" ? f : n;
  const great = (n: number) =>
    n > 4 ? n + "× great-" : "great-".repeat(Math.max(n, 0));
  let label;
  if (!up || !down)
    label =
      great(up + down - 2) +
      (up + down > 1 ? "grand" : "") +
      (up
        ? gender("father", "mother", "parent")
        : gender("son", "daughter", "child"));
  else if (up === 1 && down === 1)
    label =
      (from.parents.length === 2 &&
      to.parents.length === 2 &&
      to.parents.some((id) => !from.parents.includes(id))
        ? "half-"
        : "") + gender("brother", "sister", "sibling");
  else if (up === 1 || down === 1)
    label =
      great(Math.max(up, down) - 2) +
      (up > down
        ? gender("uncle", "aunt", "parent’s sibling")
        : gender("nephew", "niece", "sibling’s child"));
  else {
    const degree = Math.min(up, down) - 1,
      d = Math.abs(up - down);
    const ordinal =
      ["", "first", "second", "third", "fourth", "fifth"][degree] ||
      degree +
        ([11, 12, 13].includes(degree % 100)
          ? "th"
          : ["th", "st", "nd", "rd"][degree % 10] || "th");
    label =
      ordinal +
      " cousin" +
      (d
        ? " " +
          (d === 1 ? "once" : d === 2 ? "twice" : d + " times") +
          " removed"
        : "");
  }
  return label[0].toUpperCase() + label.slice(1);
}
