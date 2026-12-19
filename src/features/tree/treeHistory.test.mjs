import { test } from "node:test";
import assert from "node:assert/strict";
import { startHistory, transition } from "./treeHistory.mts";

const tree = (title) => ({ title, people: [] });
test("undo and redo preserve order and a fresh edit discards redo", () => {
  const first = startHistory(tree("A"));
  assert.equal(transition(first, "undo"), null);
  const third = transition(transition(first, tree("B")), tree("C"));
  const previous = transition(third, "undo");
  assert.equal(previous.tree.title, "B");
  assert.deepEqual(transition(previous, "redo"), third);
  const edited = transition(previous, tree("D"));
  assert.equal(transition(edited, "redo"), null);
  assert.equal(transition(edited, "undo").tree.title, "B");
  assert.deepEqual(first, startHistory(tree("A")));
});
test("history retains 30 undo steps and supports replaying all of them", () => {
  let state = startHistory(tree("0"));
  for (let i = 1; i <= 35; i++) state = transition(state, tree(String(i)));
  for (let i = 0; i < 30; i++) state = transition(state, "undo");
  assert.equal(state.tree.title, "5");
  assert.equal(transition(state, "undo"), null);
  for (let i = 0; i < 30; i++) state = transition(state, "redo");
  assert.equal(state.tree.title, "35");
});
test("invalid generations leave history intact and missing husbands are cleared", () => {
  const person = {
    id: "a",
    first: "A",
    last: "",
    date: "",
    sex: "Female",
    parents: [],
    husbandId: "b",
  };
  const original = startHistory({
    title: "Family",
    people: [person, { ...person, id: "b", sex: "Male", husbandId: undefined }],
  });
  const edited = transition(original, { title: "Family", people: [person] });
  assert.equal(edited.tree.people[0].husbandId, null);
  assert.throws(
    () =>
      transition(edited, {
        title: "Family",
        people: [{ ...person, parents: ["a"] }],
      }),
    /generation loop/,
  );
  assert.deepEqual(transition(edited, "undo").tree, original.tree);
});
