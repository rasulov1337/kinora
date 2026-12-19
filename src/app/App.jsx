import React, { useState, useEffect, useMemo } from "react";
import { X } from "lucide-react";
import {
  displayName as name,
  displayProfiles,
} from "@/domain/people/names.mjs";
import { familyScope, snapshot } from "@/services/heritage.mjs";
import { TreeHeader } from "./TreeHeader.jsx";
import { Directory } from "@/features/directory/Directory.jsx";
import { PersonEditor } from "@/features/people/components/PersonEditor.jsx";
import { FamilyTree } from "@/features/tree/components/FamilyTree.jsx";
import { FamilyViewBar } from "@/features/tree/components/FamilyViewBar.jsx";
import { ClearTreeDialog } from "@/features/tree/components/ClearTreeDialog.jsx";
import { TreeControls } from "@/features/tree/components/TreeControls.jsx";
import { useTreeViewport } from "@/features/tree/hooks/useTreeViewport.js";
import { structureOnly } from "@/features/export/structure.mjs";
import { layout, W, H } from "@/features/tree/layout/layout.mjs";
import { FamilyView } from "@/features/calendar/FamilyViews.jsx";
import { History, Finder } from "@/features/backups/Archive.jsx";
import { demoFamily } from "@/data/demoFamily.js";

export function App() {
  const [tree, setTree] = useState(
    () => JSON.parse(localStorage.bloodline || "null") || demoFamily,
  );
  const [panel, show] = useState(null),
    [route, mark] = useState(null);
  const [past, back] = useState([]),
    [future, ahead] = useState([]),
    [edit, open] = useState(null);
  const { people, title } = tree;
  const [view, setView] = useState(null);
  const [showLabels, setShowLabels] = useState(true);
  const profiles = useMemo(() => displayProfiles(people), [people]);
  const displayed = useMemo(
    () => new Map(profiles.map((p) => [p.id, p])),
    [profiles],
  );
  const root = view && profiles.find((p) => p.id === view.id);
  const { visible: records, labels } = useMemo(
    () => (root ? familyScope(people, root, view.mode) : { visible: people }),
    [people, root, view],
  );
  const visible = useMemo(() => {
    if (!root) return profiles;
    return records.map((p) => ({ ...displayed.get(p.id), parents: p.parents }));
  }, [records, root, profiles, displayed]);
  const originals = useMemo(
    () => new Map(people.map((p) => [p.id, p])),
    [people],
  );
  const { pos, links, junctions, count } = useMemo(
    () => layout(visible),
    [visible],
  );
  const [focusId, focusPerson] = useState(null);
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
        : root
          ? { title: view.mode + " of " + name(root), people: records }
          : tree,
    [tree, hidden, visible, root, view, records],
  );
  function togglePrivacy() {
    setDirectory(false);
    filterPeople("");
    focusPerson(null);
    mark(null);
    notify(null);
    hide(!hidden);
  }
  const nodes = useMemo(
    () =>
      visible.map((p, i) => ({
        id: preview.people[i].id,
        type: "person",
        position: pos[p.id],
        data: hidden
          ? { number: i + 1 }
          : {
              p,
              open: () => open(originals.get(p.id)),
              label: showLabels && labels?.get(p.id),
            },
        className:
          (root?.id === p.id ? "viewRoot " : "") +
          (route
            ? route.path.includes(p.id)
              ? "onPath"
              : "offPath"
            : branch
              ? p.id === focusId
                ? "onPath"
                : branch.has(p.id)
                  ? ""
                  : "distant"
              : ""),
        width: W,
        height: H,
      })),
    [
      visible,
      originals,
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
  const { canvas, fit, centerPerson } = useTreeViewport(
    nodes,
    visible,
    route,
    hidden,
  );
  const [directory, setDirectory] = useState(false);
  const [term, filterPeople] = useState("");

  function changeView(id, mode = "Bloodline") {
    open(null);
    setDirectory(false);
    focusPerson(null);
    mark(null);
    filterPeople("");
    setView(id ? { id, mode } : null);
  }
  function findPerson(p) {
    if (root) return changeView(p.id, view.mode);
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
  useEffect(() => {
    function escape(e) {
      if (e.key === "Escape" && !edit) {
        if (!edit && !panel) mark(null);
        open(null);
        show(null);
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [edit, panel]);
  function commit(next, prev = [...past.slice(-29), tree], following = []) {
    const men = new Set(
      next.people.filter((p) => p.sex === "Male").map((p) => p.id),
    );
    next = {
      ...next,
      people: next.people.map((p) =>
        p.husbandId &&
        (!men.has(p.husbandId) || p.parents.includes(p.husbandId))
          ? { ...p, husbandId: null }
          : p,
      ),
    };
    layout(next.people);
    try {
      localStorage.bloodline = JSON.stringify(next);
    } catch {
      alert("Browser storage is full. Remove a photo and try again.");
      return;
    }
    snapshot(tree).catch(() =>
      alert(
        "Tree saved, but local backup failed. Download a backup from Backups.",
      ),
    );
    show(null);
    mark(null);
    back(prev);
    ahead(following);
    focusPerson(null);
    notify(null);
    if (view && !next.people.some((p) => p.id === view.id)) setView(null);
    setTree(next);
    open(null);

    return true;
  }
  const [saved, notify] = useState(null);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => notify(null), 3500);
    return () => clearTimeout(timer);
  }, [saved]);
  return (
    <>
      {!hidden && (
        <Directory
          visible={visible}
          selectedId={root?.id ?? focusId}
          directory={directory}
          close={() => setDirectory(false)}
          term={term}
          filterPeople={filterPeople}
          findPerson={findPerson}
          home={home}
          show={show}
        />
      )}
      <TreeHeader
        tree={tree}
        preview={preview}
        visible={visible}
        labels={showLabels ? labels : undefined}
        count={count}
        focused={Boolean(root)}
        hidden={hidden}
        togglePrivacy={togglePrivacy}
        openDirectory={() => setDirectory(true)}
        show={show}
        open={open}
        commit={commit}
      />
      {root && (
        <FamilyViewBar
          view={view}
          hidden={hidden}
          changeView={changeView}
          showLabels={showLabels}
          setShowLabels={setShowLabels}
        />
      )}
      <FamilyTree
        canvas={canvas}
        nodes={nodes}
        links={links}
        junctions={junctions}
        hidden={hidden}
        focusPerson={focusPerson}
      />
      <div role="status" className="saved">
        {saved && "Saved " + name(displayed.get(saved.id)) + " in this browser"}
      </div>

      <TreeControls
        hidden={hidden}
        home={home}
        undo={
          past.length
            ? () => commit(past.at(-1), past.slice(0, -1), [tree, ...future])
            : undefined
        }
        redo={
          future.length
            ? () => commit(future[0], [...past, tree], future.slice(1))
            : undefined
        }
      />
      {panel === "clear" && (
        <ClearTreeDialog
          title={title}
          people={people}
          onCancel={() => show(null)}
          onClear={() => commit({ title: "My Family", people: [] })}
        />
      )}
      {(panel === "calendar" || panel === "map") && (
        <FamilyView
          kind={panel}
          people={profiles}
          close={() => show(null)}
          edit={(p) => {
            show(null);
            open(originals.get(p.id));
          }}
          savePin={({ p, k }, point) => {
            commit({
              ...tree,
              people: people.map((q) =>
                q.id === p.id ? { ...q, pins: { ...q.pins, [k]: point } } : q,
              ),
            });
            show("map");
          }}
        />
      )}
      {panel === "history" && (
        <History tree={tree} commit={commit} close={() => show(null)} />
      )}
      {panel === "finder" && (
        <Finder
          people={profiles}
          close={() => show(null)}
          highlight={(result) => {
            setView(null);
            mark(result);
            show(null);
          }}
        />
      )}
      {route && (
        <section className="route">
          {route.label}
          <button aria-label="Clear relationship" onClick={() => mark(null)}>
            <X />
          </button>
        </section>
      )}
      {edit && (
        <PersonEditor
          initial={edit}
          viewFamily={changeView}
          people={profiles}
          close={() => open(null)}
          save={(p) => {
            if (
              commit({
                ...tree,
                people: people.some((q) => q.id === p.id)
                  ? people.map((q) => (q.id === p.id ? p : q))
                  : [...people, p],
              })
            )
              notify(p);
          }}
          remove={(p) => {
            if (confirm("Delete " + name(displayed.get(p.id)) + "?"))
              commit({
                ...tree,
                people: people
                  .filter((q) => q.id !== p.id)
                  .map((q) => ({
                    ...q,
                    parents: q.parents.filter((id) => id !== p.id),
                  })),
              });
          }}
        />
      )}
    </>
  );
}
