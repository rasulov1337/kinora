import type { Person } from "@/domain/people/person.mts";
import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import styles from "./ParentPicker.module.css";
import { displayName } from "@/domain/people/names.mts";
import { photoUrl } from "@/services/transfer.mts";
import React, { useId, useRef, useState, useEffect, useMemo } from "react";
import { Search, X, Check } from "lucide-react";
import { parentOptions } from "@/domain/family/parents.mts";

export function ParentPicker({
  people,
  child,
  index,
  onSelect,
}: {
  people: Person[];
  child: Person;
  index: number;
  onSelect: (id: string) => void;
}) {
  const { t, dateLabel } = useLanguage();

  const id = useId(),
    input = useRef<HTMLInputElement>(null),
    list = useRef<HTMLDivElement>(null);
  const [open, show] = useState(false),
    [query, search] = useState(""),
    [active, highlight] = useState(0);
  const label = t("Parent") + " " + (index + 1);
  const current = people.find((p) => p.id === child.parents[index]);
  const results = useMemo(
    () =>
      open ? parentOptions(people, child, child.parents[1 - index], query) : [],
    [people, child, index, query, open],
  );
  function close() {
    show(false);
    search("");
    highlight(0);
  }
  function choose(value: string) {
    if (value !== (current?.id || "")) onSelect(value);
    input.current?.focus();
    close();
  }
  useEffect(() => {
    if (open) list.current?.scrollIntoView({ block: "nearest" });
  }, [open]);
  useEffect(() => {
    if (open)
      list.current
        ?.querySelector("[data-active=true]")
        ?.scrollIntoView({ block: "nearest" });
  }, [active, open, query]);
  function keyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        show(true);
        return;
      }
      if (results.length)
        highlight(
          (active + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
            results.length,
        );
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (!open) show(true);
      else if (results[active]) choose(results[active].person.id);
    }
  }
  return (
    <div
      className={styles.parentPicker}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <label htmlFor={id}>{label}</label>
      <div className={styles.parentField}>
        <Search size={17} />
        <input
          ref={input}
          id={id}
          name="parent"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? id + "-list" : undefined}
          aria-activedescendant={
            results[active] ? id + "-" + active : undefined
          }
          placeholder={
            current ? displayName(current) : t("Search by name or tukhum")
          }
          value={open ? query : current ? displayName(current) : ""}
          onFocus={() => show(true)}
          onClick={() => show(true)}
          onKeyDown={keyDown}
          onChange={(e) => {
            e.stopPropagation();
            search(e.target.value);
            highlight(0);
            show(true);
          }}
        />
        {current && (
          <button
            type="button"
            aria-label={t("Clear") + " " + label}
            onClick={() => choose("")}
          >
            <X />
          </button>
        )}
      </div>
      {open && (
        <div
          ref={list}
          id={id + "-list"}
          role="listbox"
          aria-label={label + " options"}
          className={styles.parentResults}
        >
          {!results.length && (
            <p role="status">
              {query
                ? t("No relatives match this search.")
                : t("No available relatives.")}
            </p>
          )}
          {results.map(({ person, full, suggested }, i) => (
            <React.Fragment key={person.id}>
              {results[i - 1]?.suggested !== suggested && (
                <div role="presentation" className={styles.parentGroup}>
                  {suggested
                    ? t("Suggested by surname")
                    : i
                      ? t("Other relatives")
                      : t("Relatives")}
                </div>
              )}
              <div
                id={id + "-" + i}
                role="option"
                aria-selected={person.id === current?.id}
                data-active={active === i}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(person.id)}
              >
                {person.photo ? (
                  <img alt="" src={photoUrl(person.photo)} />
                ) : (
                  <span className="avatar">
                    {(
                      person.first.slice(0, 1) + person.last.slice(0, 1)
                    ).toUpperCase()}
                  </span>
                )}
                <div>
                  {full}
                  <small>
                    {[dateLabel(person), person.tukhum]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </div>
                {person.id === current?.id && <Check size={17} />}
              </div>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}
