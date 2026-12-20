import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import type { TreeView } from "@/features/tree/hooks/useTreeView.ts";
import styles from "./Directory.module.css";
import React from "react";
import { Portrait } from "@/shared/components/Portrait.tsx";
import { displayName as name } from "@/domain/people/names.mts";
import {
  CalendarDays,
  MapPinned,
  Network,
  Route,
  Search,
  Sprout,
  X,
} from "lucide-react";

export function Directory({
  collapsed,
  visible,
  selectedId,
  directory,
  close,
  term,
  filterPeople,
  findPerson,
  home,
  show,
}: TreeView["directory"] & {
  collapsed: boolean;
  show: (panel: "finder" | "calendar" | "map") => void;
}) {
  const { t, dateLabel, lang } = useLanguage();

  const filtered = visible
    .filter((p) =>
      [name(p), p.first, p.maidenName, p.otherNames, p.birthplace, p.tukhum]
        .join(" ")
        .toLocaleLowerCase(lang)
        .includes(term.toLocaleLowerCase(lang)),
    )
    .sort((a, b) => name(a).localeCompare(name(b), lang));
  const directoryContent = (
    <div className={styles.directory}>
      <div className={styles.wordmark}>
        <Sprout size={33} />
        Kinora
        <button aria-label={t("Close directory")} onClick={close}>
          <X />
        </button>
      </div>
      <nav aria-label={t("Family views")}>
        <button aria-current="page" onClick={home}>
          <Network />
          {t("Family tree")}
        </button>
        {(
          [
            [CalendarDays, t("Calendar"), "calendar"],
            [MapPinned, t("Map"), "map"],
            [Route, t("Relationships"), "finder"],
          ] as const
        ).map(([Icon, label, key]) => (
          <button
            key={key}
            onClick={() => {
              close();
              show(key);
            }}
          >
            <Icon />
            {label}
          </button>
        ))}
      </nav>
      <div className={styles.peopleHeading}>
        {t("People")} <span>{visible.length}</span>
      </div>
      <label className={styles.find}>
        <Search size={17} />
        <input
          type="search"
          aria-label={t("Search people")}
          placeholder={t("Name or tukhum")}
          value={term}
          onChange={(e) => filterPeople(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && filtered.length) findPerson(filtered[0]);
          }}
        />
      </label>
      <div className={styles.roster}>
        {filtered.map((p) => (
          <button
            key={p.id}
            aria-pressed={selectedId === p.id}
            onClick={() => findPerson(p)}
            title={[name(p), p.tukhum, dateLabel(p)]
              .filter(Boolean)
              .join(" · ")}
          >
            <Portrait p={p} />
            <span>{name(p)}</span>
          </button>
        ))}
        {!filtered.length && (
          <p>
            {visible.length
              ? t("No relatives found")
              : t("Add a person to begin.")}
          </p>
        )}
      </div>
    </div>
  );
  return (
    <>
      <aside id="people-sidebar" hidden={collapsed} className={styles.rail}>
        {directoryContent}
      </aside>
      {directory && (
        <dialog
          className={styles.drawer}
          aria-label={t("Family directory")}
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={close}
          onClick={(e) => {
            if (e.currentTarget === e.target) close();
          }}
        >
          {directoryContent}
        </dialog>
      )}
    </>
  );
}
