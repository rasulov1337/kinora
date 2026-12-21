import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import { ViewSwitch } from "@/shared/components/ViewSwitch.tsx";
import type { TreeView } from "@/features/tree/hooks/useTreeView.ts";
import type { FamilyTree, Person } from "@/domain/people/person.mts";
import styles from "./TreeHeader.module.css";
import { IconButton } from "@/shared/components/IconButton.tsx";
import { languages } from "@/i18n/format.mts";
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
  show: (panel: "history" | "clear" | { backup: File }) => void;
  open: (p: Person) => void;
  commit: (tree: FamilyTree) => boolean;
  rename: (title: string) => void;
}) {
  const {
    t,
    lang,
    setLanguage,
    dateLabel,
    count: quantity,
    errorText,
  } = useLanguage();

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
  const sidebarLabel = collapsed ? t("Show sidebar") : t("Hide sidebar");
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
    if (/\.(kinora|bloodline)$/i.test(file.name)) {
      show({ backup: file });
      return;
    }
    try {
      const next = restore(await file.text());
      layout(next.people);
      if (
        confirm(
          t(
            "Replace “{old}” with “{new}” ({count})? You can undo this import.",
            {
              old: title,
              new: next.title,
              count: quantity(next.people.length, "people"),
            },
          ),
        )
      )
        commit(next);
    } catch (error) {
      alert(
        error instanceof SyntaxError
          ? t("Invalid JSON. Choose a Kinora export.")
          : error instanceof Error
            ? errorText(error.message)
            : String(error),
      );
    }
  }
  const [busy, exporting] = useState(false);
  const formats = React.useRef<HTMLDivElement>(null);
  async function exportTree(format: "pdf" | "png" | "json") {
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
              await import("@/features/export/printTree.ts")
            ).printTree(
              format,
              hidden ? preview : { ...preview, people: visible },
              diagram,
              232,
              104,
              dateLabel,
              hidden,
              hidden ? undefined : labels,
              quantity,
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
        t("Export failed.") +
          " " +
          (error instanceof Error ? errorText(error.message) : String(error)),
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
          aria-label={t("People and family views")}
          onClick={() => openDirectory()}
        >
          <Menu />
          {t("People")}
        </button>
      )}
      <article>
        <h1>
          <span title={preview.title}>{preview.title}</span>
          {!hidden && !focused && (
            <IconButton
              label={t("Rename tree")}
              icon={Pencil}
              onClick={() => {
                const nextTitle = prompt(t("Tree name"), title)?.trim();
                if (nextTitle) rename(nextTitle);
              }}
            />
          )}
        </h1>
        <div>
          <Users />
          <span>{quantity(visible.length, "people")}</span>
          <Layers />
          <span>{quantity(count, "generations")}</span>
        </div>
      </article>
      <div className={styles.tools}>
        {hidden ? (
          <>
            <ViewSwitch checked={hidden} onToggle={togglePrivacy}>
              <EyeOff /> {t("Privacy mode")}
            </ViewSwitch>
            <button className="primary" popoverTarget="formats" disabled={busy}>
              <Download />
              {t("Export tree")}
            </button>
          </>
        ) : (
          <>
            {" "}
            <button
              className={styles.optionsButton}
              aria-label={t("Tree options")}
              popoverTarget="moreTools"
            >
              <span>{t("Tree options")}</span>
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
              <label className={styles.language}>
                {t("Language")}
                <select
                  value={lang}
                  aria-label={t("Language")}
                  onChange={(event) => setLanguage(event.target.value)}
                >
                  {Object.entries(languages).map(([code, label]) => (
                    <option key={code} value={code} lang={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <ViewSwitch
                checked={showEthnicities}
                onToggle={toggleEthnicities}
              >
                <Tags /> {t("Show ethnicities")}
              </ViewSwitch>
              <ViewSwitch
                checked={hidden}
                onToggle={togglePrivacy}
                disabled={!people.length}
              >
                <EyeOff /> {t("Privacy mode")}
              </ViewSwitch>
              <ViewSwitch
                checked={dark}
                onToggle={() => {
                  theme(!dark);
                  saveDarkMode(!dark);
                }}
              >
                <Moon /> {t("Dark mode")}
              </ViewSwitch>
              <button onClick={() => show("history")}>
                <HistoryIcon />
                {t("Backups")}
              </button>
              <button onClick={() => picker.current?.click()}>
                <Upload />
                {t("Import tree")}
              </button>
              <button
                disabled={busy}
                onClick={() => formats.current?.showPopover()}
              >
                <Download />
                {t("Export tree")}
              </button>
              <button
                className="delete"
                disabled={!people.length}
                onClick={() => show("clear")}
              >
                <Trash2 />
                {t("Clear tree")}
              </button>
            </div>
            <i />
            <input
              hidden
              ref={picker}
              type="file"
              accept=".json,application/json,.kinora,.bloodline"
              onChange={importTree}
            />
          </>
        )}
        <div popover="auto" id="formats" ref={formats}>
          <ViewSwitch checked={hidden} onToggle={togglePrivacy}>
            <EyeOff /> {t("Privacy mode")}
          </ViewSwitch>
          <p className={styles.privacyNote}>
            {hidden
              ? t(
                  "Only numbered people and family connections will be exported.",
                )
              : t("Names, photos and dates are visible.")}
          </p>
          {focused && (
            <p className={styles.privacyNote}>
              {t(
                "PDF, PNG and JSON include only this view. Backups include the full tree.",
              )}
            </p>
          )}
          {(
            [
              ["pdf", t("Single-page document")],
              ["png", t("High-resolution image")],
              [
                "json",
                hidden
                  ? t("Numbered relationships only")
                  : t("Profiles and photos (unencrypted)"),
              ],
            ] as const
          ).map(([format, caption]) => (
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
              {t("Create encrypted backup")}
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
            {t("Add person")}
          </button>
        )}{" "}
      </div>
    </header>
  );
}
