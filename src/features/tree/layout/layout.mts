import type { Person } from "../../../domain/people/person.mts";
import { displayName } from "../../../domain/people/names.mts";
import { birthOrder } from "../../../domain/people/dates.mts";

interface Block {
  members: Person[];
  level: number;
  inputs: { edge: Edge; shift: number; person?: Person }[];
  outputs: Edge[];
  width: number;
  x: number;
  y: number;
  distance: number;
}
interface Family {
  source: Block;
  ids: string[];
  children: Person[];
  shift: number;
}
interface Target {
  node: Block;
  shift: number;
  person?: Person;
}
interface Edge {
  source: Block;
  shift: number;
  targets: Target[];
  family: Family | null;
  lane: number;
  mid: number;
  bridge?: number;
}
interface Rail {
  left: number;
  right: number;
  y: number;
  edge: Edge;
}
interface Stem {
  x: number;
  top: number;
  bottom: number;
  edge: Edge;
}

const byDate = (a: Person, b: Person) =>
  birthOrder(a.date).localeCompare(birthOrder(b.date));
export const W = 208,
  H = 176;
export function layout(people: Person[], print = false) {
  const widthOfCard = print ? 232 : W,
    heightOfCard = print ? 104 : H,
    gap = print ? 52 : 40;

  const groups = new Map(people.map((p) => [p.id, [p]]));
  for (const {
    parents: [a, b],
  } of people) {
    if (b && groups.get(a)! !== groups.get(b)!) {
      const merged = groups.get(a)!.concat(groups.get(b)!);
      merged.forEach((p) => groups.set(p.id, merged));
    }
  }
  // Keep co-parents together horizontally. For row assignment, also
  // keep siblings together, even if one has a partner with deeper ancestry.
  const blocks = [...new Set(groups.values())];
  const persons = new Map(people.map((p) => [p.id, p]));
  const generations = new Map(groups);
  const children = new Map<string, Person[]>(people.map((p) => [p.id, []]));
  const siblings = new Map<string, Person[]>();
  for (const p of people) {
    for (const id of p.parents) children.get(id)!.push(p);
    if (p.parents.length) {
      const key = [...p.parents].sort().join(",");
      if (!siblings.has(key)) siblings.set(key, []);
      siblings.get(key)!.push(p);
    }
  }

  function reaches(group: Person[], target: Person[]) {
    const pending = [group];
    const visited = new Set<Person[]>();
    while (pending.length) {
      const current = pending.pop()!;
      if (current === target) return true;
      if (visited.has(current)) continue;
      visited.add(current);
      for (const p of current)
        for (const child of children.get(p.id)!)
          pending.push(generations.get(child.id)!);
    }
    return false;
  }
  // Try full sibling sets before half siblings. In a family where these
  // constraints conflict, a parent must still precede their child.
  for (const family of [...siblings.values(), ...children.values()]) {
    const representatives: string[] = [];
    for (const p of family) {
      const group = generations.get(p.id)!;
      const peer = representatives.find((id) => {
        const other = generations.get(id)!;
        return (
          group === other || (!reaches(group, other) && !reaches(other, group))
        );
      });
      if (peer === undefined) {
        representatives.push(p.id);
      } else {
        const other = generations.get(peer)!;
        if (group === other) continue;
        const merged = other.concat(group);
        for (const person of merged) generations.set(person.id, merged);
      }
    }
  }

  const levels = new Map<Person[], number>();
  function depth(group: Person[]): number {
    if (levels.has(group)) return levels.get(group)!;
    levels.set(group, -1);
    const level = Math.max(
      0,
      ...group.flatMap((p) =>
        p.parents.map((id) => {
          const d = depth(generations.get(id)!);
          if (d < 0)
            throw Error(
              "Check the parents. These relationships would create a generation loop.",
            );
          return d + 1;
        }),
      ),
    );
    levels.set(group, level);
    return level;
  }
  const generationGroups = [...new Set(generations.values())];
  generationGroups.forEach(depth);
  // A founder's generation is unconstrained from above. Align founders
  // just above their earliest known child, without moving recorded descendants.
  for (const group of generationGroups) {
    if (depth(group) !== 0) continue;
    const offspring = group.flatMap((p) => children.get(p.id)!);
    if (offspring.length)
      levels.set(
        group,
        Math.min(...offspring.map((p) => depth(generations.get(p.id)!))) - 1,
      );
  }

  // Add one narrow routing slot in each skipped generation. The vertical
  // section belongs in the row packing just like a visible person.
  const rows: Block[][] = [],
    nodes = new Map<string, Block>(),
    families = new Map<string, Family>();
  const step = widthOfCard + gap;
  function addNode(level: number, members: Person[]) {
    const node: Block = {
      y: 0,
      distance: 0,
      members,
      level,
      inputs: [],
      outputs: [],
      width: members.length ? step * (members.length - 1) + widthOfCard : 12,
      x: 0,
    };
    (rows[level] ??= []).push(node);
    members.forEach((p) => nodes.set(p.id, node));
    return node;
  }
  for (const block of blocks) {
    const ordered = block.sort(byDate);
    // Put the common parent between two partners when possible.
    if (ordered.length === 3) {
      const center = ordered.find((p) =>
        ordered.every(
          (q) =>
            q === p ||
            people.some(
              (c) => c.parents.includes(p.id) && c.parents.includes(q.id),
            ),
        ),
      );
      if (center)
        ordered.splice(1, 0, ...ordered.splice(ordered.indexOf(center), 1));
    }
    addNode(depth(generations.get(block[0].id)!), ordered);
  }
  const offset = (node: Block, id: string) =>
    id == null
      ? 0
      : (node.members.indexOf(persons.get(id)!) -
          (node.members.length - 1) / 2) *
        step;
  for (const p of people) {
    if (!p.parents.length) continue;
    const key = [...p.parents].sort().join(",");
    const source = nodes.get(p.parents[0])!;
    if (!families.has(key))
      families.set(key, {
        source,
        ids: p.parents,
        children: [],
        shift:
          p.parents.reduce((v, id) => v + offset(source, id), 0) /
          p.parents.length,
      });
    families.get(key)!.children.push(p);
  }
  const edges: Edge[] = [];
  function connect(
    source: Block,
    shift: number,
    targets: Target[],
    family: Family | null,
  ) {
    const edge: Edge = { lane: 0, mid: 0, source, shift, targets, family };
    source.outputs.push(edge);
    for (const target of targets)
      target.node.inputs.push({
        edge,
        shift: target.shift,
        person: target.person,
      });
    edges.push(edge);
  }
  for (const family of families.values()) {
    let { source, shift } = family;
    const children = family.children.sort(byDate);
    const last = Math.max(...children.map((p) => nodes.get(p.id)!.level));
    for (let level = source.level + 1; level <= last; level++) {
      const targets: Target[] = children
        .filter((p) => nodes.get(p.id)!.level === level)
        .map((person) => {
          const node = nodes.get(person.id)!;
          return { person, node, shift: offset(node, person.id) };
        });
      const slot = level < last ? addNode(level, []) : null;
      if (slot) targets.push({ node: slot, shift: 0 });
      connect(source, shift, targets, source === family.source ? family : null);
      if (slot) source = slot;
      shift = 0;
    }
  }

  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const anchor = (edge: Edge) => edge.source.x + edge.shift;
  const center = (edge: Edge) => {
    const xs = edge.targets.map((t) => t.node.x + t.shift);
    return (Math.min(...xs) + Math.max(...xs)) / 2;
  };
  // Find the nearest non-overlapping positions by pooling adjacent blocks
  // whose desired centers would collide. This moves a whole crowded branch
  // together instead of snapping every family back to a uniform grid.
  function pack(row: Block[], ideal: (node: Block) => number) {
    const pools: { start: number; sum: number; n: number }[] = [];
    let distance = 0;
    row.forEach((node, i) => {
      if (i) distance += (row[i - 1].width + node.width) / 2 + gap + 22;
      node.distance = distance;
      let pool = { start: i, sum: ideal(node) - distance, n: 1 };
      while (
        pools.length &&
        pools.at(-1)!.sum / pools.at(-1)!.n > pool.sum / pool.n
      ) {
        const prev = pools.pop()!;
        pool = {
          start: prev.start,
          sum: prev.sum + pool.sum,
          n: prev.n + pool.n,
        };
      }
      pools.push(pool);
    });
    for (const { start, sum, n } of pools)
      for (let i = start; i < start + n; i++)
        row[i].x = row[i].distance + sum / n;
  }
  const parentGoal = (node: Block) =>
    mean(node.inputs.map((i) => anchor(i.edge) - i.shift));
  const childGoal = (node: Block) =>
    mean(node.outputs.map((e) => center(e) - e.shift));
  // When partners both have recorded ancestors, keep the larger sibling
  // set intact. Use the other ancestry to orient the pair left-to-right.
  for (const row of rows)
    for (const node of row) {
      node.inputs.sort((a, b) => b.edge.targets.length - a.edge.targets.length);
    }
  const keyPerson = (node: Block) => node.inputs[0]?.person || node.members[0];
  const chronological = (a: Block, b: Block) =>
    keyPerson(a) && keyPerson(b) ? byDate(keyPerson(a), keyPerson(b)) : 0;
  for (const row of rows) {
    row.sort(chronological);
    pack(row, () => 0);
  }
  // Use child order to order ancestral families, then keep sibling blocks
  // together by parent position. Partner ages never decide sibling order.
  for (const row of [...rows].reverse()) {
    const goal = (n: Block) => (n.outputs.length ? childGoal(n) : n.x);
    row.sort((a, b) => goal(a) - goal(b));
    pack(row, goal);
  }
  for (const row of rows) {
    for (const node of row) {
      if (node.members.length !== 2 || node.inputs.length !== 2) continue;
      const [first, second] = node.inputs;
      if (
        (first.shift - second.shift) *
          (anchor(first.edge) - anchor(second.edge)) >=
        0
      )
        continue;
      node.members.reverse();
      for (const input of node.inputs) {
        input.shift *= -1;
        input.edge.targets.find((t) => t.person === input.person)!.shift =
          input.shift;
      }
      for (const edge of node.outputs) edge.shift *= -1;
    }
    const order = (n: Block) =>
      n.inputs.length ? anchor(n.inputs[0].edge) : n.x;
    // For equal or missing dates, place a couple at the edge nearest
    // the other partner's family, rather than threading a link through siblings.
    const secondary = (n: Block) =>
      n.inputs[1] ? anchor(n.inputs[1].edge) : order(n);
    row.sort(
      (a, b) =>
        order(a) - order(b) ||
        chronological(a, b) ||
        secondary(a) - secondary(b),
    );
    pack(row, (n) => (n.inputs.length ? parentGoal(n) : n.x));
  }
  // Give skipped-generation links a chance to move toward their destination.
  // Visible blocks keep their established order when a routing slot moves.
  function routeCost(row: Block[]) {
    const routes = row.flatMap((node) => [
      ...node.inputs.map(({ edge, shift }) => [
        anchor(edge),
        node.x + shift,
        -1,
      ]),
      ...node.outputs.flatMap((edge) =>
        edge.targets.map(({ node, shift }) => [
          anchor(edge),
          node.x + shift,
          1,
        ]),
      ),
    ]);
    let cost = 0;
    for (let i = 0; i < routes.length; i++) {
      const [start, end, direction] = routes[i];
      cost += Math.abs(end - start) / step;
      for (let j = 0; j < i; j++) {
        const [otherStart, otherEnd, otherDirection] = routes[j];
        if (
          direction === otherDirection &&
          (start - otherStart) * (end - otherEnd) < -0.01
        )
          cost += 4;
      }
    }
    return cost;
  }
  for (const row of [...rows].reverse()) {
    if (row.every((node) => node.members.length)) continue;
    const previous = row.map((node) => [node, node.x] as const);
    const before = routeCost(row);
    const goal = (node: Block) =>
      node.members.length ? node.x : childGoal(node);
    row.sort((a, b) => goal(a) - goal(b));
    pack(row, goal);
    if (routeCost(row) > before) {
      previous.forEach(([node, x], index) => {
        row[index] = node;
        node.x = x;
      });
    }
  }
  for (let pass = 0; pass < 5; pass++) {
    for (const row of [...rows].reverse())
      pack(row, (n) => (n.outputs.length ? childGoal(n) : n.x));
    for (const row of rows)
      pack(row, (n) => (n.inputs.length ? parentGoal(n) : n.x));
  }
  for (const row of [...rows].reverse())
    pack(row, (n) => (n.outputs.length ? childGoal(n) : n.x));

  // Allocate separate horizontal tracks only where two families' spans
  // overlap. Leave space under the row for non-adjacent co-parents.
  const pos: Record<string, { x: number; y: number }> = {},
    links: string[] = [],
    junctions: { x: number; y: number; children: string[] }[] = [];
  let y = 0;
  for (const row of rows) {
    const tracks: [number, number][][] = [];
    let bridges = 0;
    for (const node of row) {
      node.y = y;
      node.members.forEach(
        (p) =>
          (pos[p.id] = { x: node.x + offset(node, p.id) - widthOfCard / 2, y }),
      );
      for (const edge of node.outputs) {
        const { family } = edge;
        if (
          family?.ids.length === 2 &&
          Math.abs(offset(node, family.ids[0]) - offset(node, family.ids[1])) >
            step
        )
          edge.bridge = ++bridges;
        const xs = [
          anchor(edge),
          ...edge.targets.map((t) => t.node.x + t.shift),
        ];
        const lo = Math.min(...xs),
          hi = Math.max(...xs);
        let lane = 0;
        while (tracks[lane]?.some(([a, b]) => lo <= b + 14 && hi >= a - 14))
          lane++;
        (tracks[lane] ??= []).push([lo, hi]);
        edge.lane = lane;
      }
    }
    for (const node of row)
      for (const edge of node.outputs)
        edge.mid =
          y + heightOfCard + (print ? 50 : 41) + bridges * 18 + edge.lane * 18;
    y +=
      heightOfCard +
      (print ? 100 : 77) +
      18 * (bridges + Math.max(0, tracks.length - 1));
  }
  // A family has one rail with a stem for each child. At a crossing,
  // break the horizontal rail briefly so it cannot look like a branch.
  const railsByRow: Rail[][] = rows.map(() => []),
    stemsByRow: Stem[][] = rows.map(() => []);
  for (const edge of edges) {
    const { source, family, mid } = edge;
    const rails = railsByRow[source.level];
    const stems = stemsByRow[source.level];
    const rail = (left: number, right: number, y: number) => {
      if (right > left) rails.push({ left, right, y, edge });
    };
    const stem = (x: number, top: number, bottom: number) => {
      if (bottom > top) stems.push({ x, top, bottom, edge });
    };
    const x = anchor(edge);
    let start = source.y + heightOfCard;
    if (family?.ids.length === 2) {
      const [left, right] = family.ids
        .map((id) => source.x + offset(source, id))
        .sort((a, b) => a - b);
      if (edge.bridge) {
        start += edge.bridge * 18;
        stem(left, source.y + heightOfCard, start);
        stem(right, source.y + heightOfCard, start);
        rail(left, right, start);
      } else {
        start = source.y + (print ? heightOfCard / 2 : 60);
        const radius = print ? widthOfCard / 2 : 56;
        rail(left + radius, right - radius, start);
      }
      junctions.push({
        x,
        y: start,
        children: family.children.map(displayName),
      });
    }
    const ends = edge.targets.map(({ node, shift }) => node.x + shift);
    rail(Math.min(x, ...ends), Math.max(x, ...ends), mid);
    stem(x, start, mid);
    edge.targets.forEach(({ node }, i) =>
      stem(ends[i], mid, node.y + (node.members.length ? 0 : heightOfCard)),
    );
  }
  for (let i = 0; i < rows.length; i++) {
    const stems = stemsByRow[i];
    for (const { x, top, bottom } of stems)
      links.push(`M${x} ${top}V${bottom}`);
    for (const { left, right, y, edge } of railsByRow[i]) {
      const joins = stems
        .filter((s) => s.edge === edge && s.top <= y && y <= s.bottom)
        .map((s) => s.x);
      const crossings = stems
        .filter(
          (s) =>
            s.edge !== edge &&
            s.top < y &&
            y < s.bottom &&
            left + 4 < s.x &&
            s.x < right - 4,
        )
        .map((s) => s.x)
        .sort((a, b) => a - b);
      let cursor = left;
      for (const crossing of crossings) {
        // Keep the rail attached even when a crossing is near its own stem.
        const gap = Math.min(
          4,
          ...joins.map((x) => Math.abs(x - crossing) / 2),
        );
        if (gap === 0) continue;
        if (crossing - gap > cursor)
          links.push(`M${cursor} ${y}H${crossing - gap}`);
        cursor = Math.max(cursor, crossing + gap);
      }
      if (right > cursor) links.push(`M${cursor} ${y}H${right}`);
    }
  }
  return { pos, links, junctions, count: rows.length };
}
