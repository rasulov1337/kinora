import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import { useState } from "react";
import type { FamilyTree, Person, Place } from "@/domain/people/person.mts";
import { removePerson } from "@/domain/family/tree.mts";
import { demoFamily } from "@/data/demoFamily.ts";
import { snapshot } from "@/services/history.mts";
import { loadTree, saveTree } from "@/services/storage.mts";
import { startHistory, transition } from "../treeHistory.mts";

export function useTreeHistory(onSaved: (tree: FamilyTree) => void) {
  const { t } = useLanguage();

  const [history, setHistory] = useState(() =>
    startHistory(loadTree() ?? demoFamily),
  );
  const { tree, past, future } = history;
  const { people } = tree;

  function apply(action: FamilyTree | "undo" | "redo") {
    const next = transition(history, action);
    if (!next) return false;
    try {
      saveTree(next.tree);
    } catch {
      alert(t("Browser storage is full. Remove a photo and try again."));
      return false;
    }
    snapshot(tree).catch(() =>
      alert(
        t(
          "Tree saved, but local backup failed. Download a backup from Backups.",
        ),
      ),
    );
    setHistory(next);
    onSaved(next.tree);
    return true;
  }
  const commit = (next: FamilyTree) => apply(next);
  function savePerson(person: Person) {
    const updated = people.some((p) => p.id === person.id)
      ? people.map((p) => (p.id === person.id ? person : p))
      : [...people, person];
    return commit({ ...tree, people: updated });
  }
  function savePin({ p, k }: { p: Person; k: Place }, point: [number, number]) {
    const original = people.find((q) => q.id === p.id);
    return (
      original &&
      savePerson({ ...original, pins: { ...original.pins, [k]: point } })
    );
  }
  return {
    tree,
    commit,
    savePerson,
    savePin,
    remove: (id: string) =>
      commit({ ...tree, people: removePerson(people, id) }),
    clear: () => commit({ title: t("My Family"), people: [] }),
    undo: past.length ? () => apply("undo") : undefined,
    redo: future.length ? () => apply("redo") : undefined,
  };
}
