import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import { useState, useMemo, useCallback } from "react";
import {
  loadShowEthnicities,
  saveShowEthnicities,
} from "@/services/storage.mts";
import type { FamilyTree, Person } from "@/domain/people/person.mts";
import type { FamilyMode } from "@/domain/family/bloodline.mts";
import type { FamilyNode } from "../components/PersonNode.tsx";
import { connection } from "@/domain/family/relationships.mts";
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
  const { t, lang, relationship } = useLanguage();

  const { people } = tree;
  const [path, mark] = useState<string[] | null>(null);
  const route = useMemo(() => {
    if (!path) return null;
    const result = connection(
      people,
      path[0],
      path[path.length - 1],
      relationship,
    );
    return result && { ...result, label: t(result.label) };
  }, [people, path, relationship, t]);
  const clearRoute = useCallback(() => mark(null), []);
  const [view, setView] = useState<View | null>(null);
  const [showEthnicities, updateEthnicities] = useState(loadShowEthnicities);
  function setShowEthnicities(enabled: boolean) {
    updateEthnicities(enabled);
    saveShowEthnicities(enabled);
  }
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
        ? familyScope(people, root, view.mode, relationship, t("Focus"))
        : { visible: people, labels: undefined },
    [people, root, view, relationship, t],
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
        ? { ...structureOnly(visible), title: t("Family tree") }
        : root && view
          ? {
              title:
                t(view.mode) + (lang === "en" ? " of " : " · ") + name(root),
              people: records,
            }
          : tree,
    [tree, hidden, visible, root, view, records, t, lang],
  );
  function togglePrivacy() {
    setDirectory(false);
    filterPeople("");
    focusPerson(null);
    mark(null);
    hide(!hidden);
    requestFit();
  }
  // Assign hues across the full tree so focused views keep the same colors.
  const ethnicityLabels = useMemo(() => {
    const labels = new Map<string, { text: string; hue: number }[]>();
    if (!showEthnicities || hidden) return labels;
    const hues = new Map<string, number>();
    for (const person of profiles) {
      if (!person.ethnicity) continue;
      const parts = person.ethnicity
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      labels.set(
        person.id,
        parts.map((text) => {
          const key = text.normalize().toLowerCase();
          // Golden-angle spacing keeps successive colors visually distinct.
          if (!hues.has(key)) hues.set(key, (255 + hues.size * 137.508) % 360);
          return { text, hue: hues.get(key)! };
        }),
      );
    }
    return labels;
  }, [profiles, showEthnicities, hidden]);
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
              ethnicities: ethnicityLabels.get(p.id),
              label: showEthnicities
                ? p.ethnicity || t("Not specified")
                : showLabels && labels?.get(p.id),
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
      showEthnicities,
      ethnicityLabels,
      t,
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
    mark(result.path);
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
      labels: showLabels && !showEthnicities ? labels : undefined,
      count,
      focused: Boolean(root),
      hidden,
      togglePrivacy,
      showEthnicities,
      toggleEthnicities: () => setShowEthnicities(!showEthnicities),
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
        ? {
            view,
            hidden,
            changeView,
            showLabels: showLabels && !showEthnicities,
            setShowLabels: (enabled: boolean) => {
              if (enabled) setShowEthnicities(false);
              setShowLabels(enabled);
            },
          }
        : null,
    canvas: { canvas, nodes, links, junctions, hidden, focusPerson },
  };
}
export type TreeView = ReturnType<typeof useTreeView>;
