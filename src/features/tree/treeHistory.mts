import type { FamilyTree } from "../../domain/people/person.mts";
import { clearInvalidHusbands } from "../../domain/family/tree.mts";
import { layout } from "./layout/layout.mts";

export interface TreeHistory {
  tree: FamilyTree;
  past: FamilyTree[];
  future: FamilyTree[];
}

export function startHistory(tree: FamilyTree): TreeHistory {
  return { tree, past: [], future: [] };
}

export function transition(
  { tree, past, future }: TreeHistory,
  action: FamilyTree | "undo" | "redo",
): TreeHistory | null {
  const next =
    action === "undo" ? past.at(-1) : action === "redo" ? future[0] : action;
  if (!next) return null;
  const people = clearInvalidHusbands(next.people);
  // Reject inconsistent generations before saving or advancing either stack.
  layout(people);
  return {
    tree: { ...next, people },
    past: action === "undo" ? past.slice(0, -1) : [...past.slice(-29), tree],
    future:
      action === "undo"
        ? [tree, ...future]
        : action === "redo"
          ? future.slice(1)
          : [],
  };
}
