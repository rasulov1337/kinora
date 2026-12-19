import { useState, useMemo, useCallback } from "react";
import type { FamilyTree, Person } from "@/domain/people/person.mts";
import type { FamilyMode } from "@/domain/family/bloodline.mts";
import type { FamilyNode } from "../components/PersonNode.tsx";
import type { connection } from "@/domain/family/relationships.mts";
import treeStyles from "../components/FamilyTree.module.css";
import {
  displayName as name,
  displayProfiles,
} from "@/domain/people/names.mts";
import { familyScope } from "@/domain/family/bloodline.mts";
import { useTreeViewport } from "@/features/tree/hooks/useTreeViewport.ts";
import { structureOnly } from "@/features/export/structure.mts";
import { layout, W, H } from "@/features/tree/layout/layout.mts";

type View = { id: string; mode: FamilyMode };
export type Route = NonNullable<ReturnType<typeof connection>>;
export function useTreeView(
  tree: FamilyTree,
  open: (p: Person | null) => void,
) {
  const { people } = tree;
  const [route, mark] = useState<Route | null>(null);
  const clearRoute = useCallback(() => mark(null), []);
  const [view, setView] = useState<View | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const profiles = useMemo(() => displayProfiles(people), [people]);
  const displayed = useMemo(
    () => new Map(profiles.map((p) => [p.id, p])),
    [profiles],
  );
  const root = view && profiles.find((p) => p.id === view.id);
  const { visible: records, labels } = useMemo(
    () =>
      root && view
        ? familyScope(people, root, view.mode)
        : { visible: people, labels: undefined },
    [people, root, view],
  );
  const visible = useMemo(() => {
    if (!root) return profiles;
    return records.map((p) => ({
      ...displayed.get(p.id)!,
      parents: p.parents,
    }));
  }, [records, root, profiles, displayed]);
  const originals = useMemo(
    () => new Map(people.map((p) => [p.id, p])),
    [people],
  );
  const { pos, links, junctions, count } = useMemo(
    () => layout(visible),
    [visible],
  );
  const [focusId, focusPerson] = useState<string | null>(null);
  const branch = useMemo(() => {
    if (!focusId) return null;
    const relatives = new Set([focusId]);
    for (const p of people) {
      if (p.id === focusId || p.parents.includes(focusId)) {
        relatives.add(p.id);
        p.parents.forEach((id) => relatives.add(id));
      }
    }
    return relatives;
  }, [focusId, people]);
  const [hidden, hide] = useState(false);
  const preview = useMemo(
    () =>
      hidden
        ? structureOnly(visible)
        : root && view
          ? { title: view.mode + " of " + name(root), people: records }
          : tree,
    [tree, hidden, visible, root, view, records],
  );
  function togglePrivacy() {
    setDirectory(false);
    filterPeople("");
    focusPerson(null);
    mark(null);
    hide(!hidden);
    requestFit();
  }
  const nodes = useMemo<FamilyNode[]>(
    () =>
      visible.map((p, i) => ({
        id: preview.people[i].id,
        type: "person",
        position: pos[p.id],
        data: hidden
          ? { number: i + 1 }
          : {
              p,
              open: () => open(originals.get(p.id)!),
              label: showLabels && labels?.get(p.id),
            },
        className:
          (root?.id === p.id ? treeStyles.viewRoot + " " : "") +
          (route
            ? route.path.includes(p.id)
              ? treeStyles.onPath
              : treeStyles.offPath
            : branch
              ? p.id === focusId
                ? treeStyles.onPath
                : branch.has(p.id)
                  ? ""
                  : treeStyles.distant
              : ""),
        width: W,
        height: H,
      })),
    [
      visible,
      originals,
      open,
      pos,
      route,
      branch,
      hidden,
      preview,
      root,
      showLabels,
      labels,
      focusId,
    ],
  );
  const { canvas, fit, centerPerson, requestFit } = useTreeViewport(nodes);
  const [directory, setDirectory] = useState(false);
  const [term, filterPeople] = useState("");

  function changeView(id: string | null, mode: FamilyMode = "Bloodline") {
    open(null);
    setDirectory(false);
    focusPerson(null);
    mark(null);
    filterPeople("");
    setView(id ? { id, mode } : null);
    requestFit();
  }
  function findPerson(p: Person) {
    if (root && view) return changeView(p.id, view.mode);
    setDirectory(false);
    focusPerson(p.id);
    mark(null);
    centerPerson(pos[p.id]);
  }
  function home() {
    filterPeople("");
    focusPerson(null);
    mark(null);
    setDirectory(false);
    fit();
  }

  function afterSave(next: FamilyTree) {
    mark(null);
    if (focusId && !next.people.some((p) => p.id === focusId))
      focusPerson(null);
    if (view && !next.people.some((p) => p.id === view.id)) {
      setView(null);
      requestFit();
    }
  }
  function highlight(result: Route) {
    setView(null);
    mark(result);
    requestFit();
  }
  return {
    profiles,
    displayed,
    originals,
    hidden,
    home,
    changeView,
    route,
    highlight,
    afterSave,
    requestFit,
    clearRoute,
    header: {
      preview,
      visible,
      labels: showLabels ? labels : undefined,
      count,
      focused: Boolean(root),
      hidden,
      togglePrivacy,
      openDirectory: () => setDirectory(true),
    },
    directory: {
      visible,
      selectedId: root?.id ?? focusId,
      directory,
      close: () => setDirectory(false),
      term,
      filterPeople,
      findPerson,
      home,
    },
    bar:
      root && view
        ? { view, hidden, changeView, showLabels, setShowLabels }
        : null,
    canvas: { canvas, nodes, links, junctions, hidden, focusPerson },
  };
}
export type TreeView = ReturnType<typeof useTreeView>;
