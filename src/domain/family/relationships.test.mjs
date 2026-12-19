import test from "node:test";
import assert from "node:assert/strict";
import { connection } from "./relationships.mjs";
import { familyScope } from "./bloodline.mjs";

const people = [[], [], [0, 1], [0, 1], [2], [3], [5], []].map(
  (parents, i) => ({
    id: String(i),
    first: "A",
    last: "B",
    date: "1950-01-01",
    sex: "Female",
    parents: parents.map(String),
  }),
);
test("relationships and disconnected branches", () => {
  for (const [a, b, label] of [
    [4, 5, "First cousin"],
    [4, 6, "First cousin once removed"],
    [4, 3, "Aunt"],
    [0, 4, "Granddaughter"],
    [4, 0, "Grandmother"],
    [0, 1, "Co-parent"],
    [4, 7, undefined],
  ])
    assert.equal(connection(people, String(a), String(b))?.label, label);
});
test("direct views keep the focal person and prune hidden parent links", () => {
  const ancestors = familyScope(people, people[5], "Ancestors");
  assert.deepEqual(
    ancestors.visible.map((p) => p.id),
    ["0", "1", "3", "5"],
  );
  const descendants = familyScope(people, people[3], "Descendants");
  assert.deepEqual(
    descendants.visible.map((p) => p.id),
    ["3", "5", "6"],
  );
  assert.deepEqual(descendants.visible[0].parents, []);
  assert.equal(descendants.labels.get("6"), "Granddaughter");
  assert.equal(familyScope(people, people[7], "Bloodline").visible.length, 1);
});
