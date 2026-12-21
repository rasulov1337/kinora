import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import styles from "./App.module.css";
import { useState, useEffect } from "react";
import {
  loadSidebarCollapsed,
  saveSidebarCollapsed,
} from "@/services/storage.mts";
import { X } from "lucide-react";
import type { FamilyTree as Tree, Person } from "@/domain/people/person.mts";
import { displayName as name } from "@/domain/people/names.mts";
import { useTreeHistory } from "@/features/tree/hooks/useTreeHistory.ts";
import { useTreeView, type Route } from "@/features/tree/hooks/useTreeView.ts";
import { TreeHeader } from "./TreeHeader.tsx";
import { Directory } from "@/features/directory/Directory.tsx";
import { PersonEditor } from "@/features/people/components/PersonEditor.tsx";
import { FamilyTree } from "@/features/tree/components/FamilyTree.tsx";
import { FamilyViewBar } from "@/features/tree/components/FamilyViewBar.tsx";
import { ClearTreeDialog } from "@/features/tree/components/ClearTreeDialog.tsx";
import { TreeControls } from "@/features/tree/components/TreeControls.tsx";
import { FamilyView } from "@/features/calendar/FamilyViews.tsx";
import { History, Finder } from "@/features/backups/Archive.tsx";

type Panel =
  "clear" | "calendar" | "map" | "history" | "finder" | { backup: File };
export function App() {
  const { t } = useLanguage();

  const [collapsed, setCollapsed] = useState(loadSidebarCollapsed);
  function toggleSidebar() {
    setCollapsed(!collapsed);
    saveSidebarCollapsed(!collapsed);
  }
  const [panel, show] = useState<Panel | null>(null);
  const [edit, open] = useState<Person | null>(null);
  const [saved, notify] = useState<Person | null>(null);
  const history = useTreeHistory(afterSave);
  const { tree, commit, undo, redo } = history;
  const view = useTreeView(tree, open);
  const {
    profiles,
    displayed,
    originals,
    hidden,
    home,
    route,
    changeView,
    clearRoute,
  } = view;
  function afterSave(next: Tree) {
    view.afterSave(next);
    show(null);
    open(null);
    notify(null);
  }
  function replaceTree(next: Tree) {
    if (!commit(next)) return false;
    view.requestFit();
    return true;
  }
  const close = () => show(null);
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !edit) {
        if (!panel) clearRoute();
        show(null);
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [edit, panel, clearRoute]);
  useEffect(() => {
    if (hidden) {
      notify(null);
      return;
    }
    if (!saved) return;
    const timer = setTimeout(() => notify(null), 3500);
    return () => clearTimeout(timer);
  }, [saved, hidden]);
  return (
    <div className={collapsed ? styles.collapsed : undefined}>
      {!hidden && (
        <Directory {...view.directory} collapsed={collapsed} show={show} />
      )}
      <TreeHeader
        tree={tree}
        view={view.header}
        collapsed={collapsed}
        toggleSidebar={toggleSidebar}
        show={show}
        open={open}
        commit={replaceTree}
        rename={(title) => commit({ ...tree, title })}
      />
      {view.bar && <FamilyViewBar {...view.bar} />}
      <FamilyTree {...view.canvas} />
      <div role="status" className={styles.saved}>
        {saved &&
          !hidden &&
          t("Saved {name} in this browser", {
            name: name(displayed.get(saved.id)!),
          })}
      </div>
      <TreeControls hidden={hidden} home={home} undo={undo} redo={redo} />
      {panel === "clear" && (
        <ClearTreeDialog {...tree} onCancel={close} onClear={history.clear} />
      )}
      {(panel === "calendar" || panel === "map") && (
        <FamilyView
          kind={panel}
          people={profiles}
          close={close}
          edit={(p: Person) => {
            close();
            open(originals.get(p.id)!);
          }}
          savePin={(...args: Parameters<typeof history.savePin>) => {
            if (history.savePin(...args)) show("map");
          }}
        />
      )}
      {(panel === "history" || (panel && typeof panel === "object")) && (
        <History
          initialFile={panel === "history" ? null : panel.backup}
          tree={tree}
          commit={replaceTree}
          close={close}
        />
      )}
      {panel === "finder" && (
        <Finder
          people={profiles}
          close={close}
          highlight={(result: Route) => {
            view.highlight(result);
            close();
          }}
        />
      )}
      {route && (
        <section className={styles.route}>
          {route.label}
          <button aria-label={t("Clear relationship")} onClick={clearRoute}>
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
          save={(p: Person) => {
            if (history.savePerson(p)) notify(p);
          }}
          remove={(p: Person) => {
            if (
              confirm(t("Delete {name}?", { name: name(displayed.get(p.id)!) }))
            )
              history.remove(p.id);
          }}
        />
      )}
    </div>
  );
}
