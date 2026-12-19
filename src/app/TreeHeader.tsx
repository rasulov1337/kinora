import { ViewSwitch } from "@/shared/components/ViewSwitch.tsx";
import type { TreeView } from "@/features/tree/hooks/useTreeView.ts";
import type { FamilyTree, Person } from "@/domain/people/person.mts";
import styles from "./TreeHeader.module.css";
import { IconButton } from "@/shared/components/IconButton.tsx";
import { dateLabel } from "@/domain/people/dates.mts";
import React, { useState } from "react";
import {
  ChevronDown,
  Tags,
  Download,
  EyeOff,
  History as HistoryIcon,
  Layers,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { loadDarkMode, saveDarkMode } from "@/services/storage.mts";
import { layout } from "@/features/tree/layout/layout.mts";
import { backup, restore } from "@/services/transfer.mts";

export function TreeHeader({
  tree,
  view,
  show,
  open,
  commit,
  rename,
  collapsed,
  toggleSidebar,
}: {
  collapsed: boolean;
  toggleSidebar: () => void;
  tree: FamilyTree;
  view: TreeView["header"];
  show: (panel: "history" | "clear") => void;
  open: (p: Person) => void;
  commit: (tree: FamilyTree) => boolean;
  rename: (title: string) => void;
}) {
  const {
    preview,
    visible,
    labels,
    count,
    focused,
    hidden,
    togglePrivacy,
    showEthnicities,
    toggleEthnicities,
    openDirectory,
  } = view;
  const sidebarLabel = collapsed ? "Show sidebar" : "Hide sidebar";
  const { title, people } = tree;
  const [dark, theme] = useState(loadDarkMode);
  React.useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  const picker = React.useRef<HTMLInputElement>(null);
  async function importTree(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const next = restore(await file.text());
      layout(next.people);
      if (
        confirm(
          "Replace “" +
            title +
            "” with “" +
            next.title +
            "” (" +
            next.people.length +
            " people)? You can undo this import.",
        )
      )
        commit(next);
    } catch (error) {
      alert(
        error instanceof SyntaxError
          ? "Invalid JSON. Choose a Kinora export."
          : error instanceof Error
            ? error.message
            : String(error),
      );
    }
  }
  const [busy, exporting] = useState(false);
  const formats = React.useRef<HTMLDivElement>(null);
  async function exportTree(format: string) {
    exporting(true);
    formats.current?.hidePopover();
    try {
      const diagram = layout(visible, true);
      if (hidden) {
        diagram.pos = Object.fromEntries(
          visible.map((p, i) => [preview.people[i].id, diagram.pos[p.id]]),
        );
        diagram.junctions = diagram.junctions.map(({ x, y }) => ({
          x,
          y,
          children: [],
        }));
      }
      const url = URL.createObjectURL(
        format === "json"
          ? new Blob([await backup(preview)], { type: "application/json" })
          : await (
              await import("@/features/export/printTree.js")
            ).printTree(
              format,
              hidden ? preview : { ...preview, people: visible },
              diagram,
              232,
              104,
              dateLabel,
              hidden,
              hidden ? undefined : labels,
            ),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download =
        preview.title.replace(/[^\p{L}\p{N}_-]+/gu, "-") + "." + format;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (error) {
      alert(
        "Export failed. " +
          (error instanceof Error ? error.message : String(error)),
      );
    } finally {
      exporting(false);
    }
  }
  return (
    <header
      className={
        hidden ? `${styles.header} ${styles.structureMode}` : styles.header
      }
    >
      {!hidden && (
        <button
          className={styles.sidebarToggle}
          aria-expanded={!collapsed}
          aria-controls="people-sidebar"
          title={sidebarLabel}
          aria-label={sidebarLabel}
          onClick={toggleSidebar}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </button>
      )}
      {!hidden && (
        <button
          className={styles.openIndex}
          aria-label="People and family views"
          onClick={() => openDirectory()}
        >
          <Menu />
          People
        </button>
      )}
      <article>
        <h1>
          <span title={preview.title}>{preview.title}</span>
          {!hidden && !focused && (
            <IconButton
              label="Rename tree"
              icon={Pencil}
              onClick={() => {
                const t = prompt("Tree name", title)?.trim();
                if (t) rename(t);
              }}
            />
          )}
        </h1>
        <div>
          <Users />
          <span>
            {visible.length} {visible.length === 1 ? "person" : "people"}
          </span>
          <Layers />
          <span>
            {count} {count === 1 ? "generation" : "generations"}
          </span>
        </div>
      </article>
      <div className={styles.tools}>
        {hidden ? (
          <>
            <ViewSwitch checked={hidden} onToggle={togglePrivacy}>
              <EyeOff /> Privacy mode
            </ViewSwitch>
            <button className="primary" popoverTarget="formats" disabled={busy}>
              <Download />
              Export tree
            </button>
          </>
        ) : (
          <>
            {" "}
            <button
              className={styles.optionsButton}
              aria-label="Tree options"
              popoverTarget="moreTools"
            >
              <span>Tree options</span>
              <ChevronDown />
            </button>
            <div
              popover="auto"
              id="moreTools"
              onClick={(e) => {
                if (
                  e.target instanceof Element &&
                  e.target.closest("button") &&
                  e.currentTarget.matches(":popover-open")
                )
                  e.currentTarget.hidePopover();
              }}
            >
              <ViewSwitch
                checked={showEthnicities}
                onToggle={toggleEthnicities}
              >
                <Tags /> Show ethnicities
              </ViewSwitch>
              <ViewSwitch
                checked={hidden}
                onToggle={togglePrivacy}
                disabled={!people.length}
              >
                <EyeOff /> Privacy mode
              </ViewSwitch>
              <ViewSwitch
                checked={dark}
                onToggle={() => {
                  theme(!dark);
                  saveDarkMode(!dark);
                }}
              >
                <Moon /> Dark mode
              </ViewSwitch>
              <button onClick={() => show("history")}>
                <HistoryIcon />
                Backups
              </button>
              <button onClick={() => picker.current?.click()}>
                <Upload />
                Import JSON
              </button>
              <button
                disabled={busy}
                onClick={() => formats.current?.showPopover()}
              >
                <Download />
                Export tree
              </button>
              <button
                className="delete"
                disabled={!people.length}
                onClick={() => show("clear")}
              >
                <Trash2 />
                Clear tree
              </button>
            </div>
            <i />
            <input
              hidden
              ref={picker}
              type="file"
              accept=".json,application/json"
              onChange={importTree}
            />
          </>
        )}
        <div popover="auto" id="formats" ref={formats}>
          <ViewSwitch checked={hidden} onToggle={togglePrivacy}>
            <EyeOff /> Privacy mode
          </ViewSwitch>
          <p className={styles.privacyNote}>
            {hidden
              ? "Only numbered people and family connections will be exported."
              : "Names, photos and dates are visible."}
          </p>
          {focused && (
            <p className={styles.privacyNote}>
              PDF, PNG and JSON include only this view. Backups include the full
              tree.
            </p>
          )}
          {Object.entries({
            pdf: "Single-page document",
            png: "High-resolution image",
            json: hidden
              ? "Numbered relationships only"
              : "Profiles and photos (unencrypted)",
          }).map(([format, caption]) => (
            <button
              key={format}
              disabled={busy || (!people.length && format !== "json")}
              onClick={() => exportTree(format)}
            >
              <strong>{format.toUpperCase()}</strong>
              {caption}
            </button>
          ))}
          {!hidden && (
            <button
              onClick={() => {
                formats.current?.hidePopover();
                show("history");
              }}
            >
              Create encrypted backup
            </button>
          )}{" "}
        </div>
        {!hidden && (
          <button
            className="primary"
            onClick={() => {
              open({
                id: crypto.randomUUID(),
                first: "",
                last: "",
                sex: "Male",
                date: "",
                parents: [],
              });
            }}
          >
            <Plus />
            Add person
          </button>
        )}{" "}
      </div>
    </header>
  );
}
