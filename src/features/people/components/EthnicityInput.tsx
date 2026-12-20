import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Person } from "@/domain/people/person.mts";
import styles from "./EthnicityInput.module.css";

const normalize = (text: string) => text.trim().normalize().toLowerCase();

export function EthnicityInput({
  people,
  inherited,
  value,
  onChange,
}: {
  people: Person[];
  inherited?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useLanguage();

  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = useMemo(() => {
    const unique = new Map<string, string>();
    for (const person of people) {
      for (const item of person.ethnicity?.split(",") ?? []) {
        const key = normalize(item);
        if (key && !unique.has(key)) unique.set(key, item.trim());
      }
    }
    return [...unique.values()].sort((a, b) => a.localeCompare(b));
  }, [people]);

  const parts = value.split(",");
  const query = normalize(parts.pop() ?? "");
  const selected = new Set(parts.map(normalize));
  const matches = options.filter(
    (item) => normalize(item).includes(query) && !selected.has(normalize(item)),
  );
  const expanded = open && matches.length > 0;

  useEffect(() => {
    if (expanded)
      list.current
        ?.querySelector('[aria-selected="true"]')
        ?.scrollIntoView({ block: "nearest" });
  }, [expanded, active]);
  function close() {
    setOpen(false);
    setActive(-1);
  }
  function choose(item: string) {
    onChange(
      [...parts.map((part) => part.trim()).filter(Boolean), item].join(", "),
    );
    close();
  }
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{t("Ethnicity")}</label>
      <input
        id={id}
        name="ethnicity"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={expanded ? id + "-list" : undefined}
        aria-activedescendant={
          expanded && active >= 0 ? id + "-" + active : undefined
        }
        placeholder={
          inherited
            ? inherited + " " + t("(from father)")
            : t("Search or enter an ethnicity")
        }
        aria-description={
          inherited
            ? t("Leave blank to inherit {value} from the father.", {
                value: inherited,
              })
            : undefined
        }
        value={value}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={close}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape" && expanded) {
            e.preventDefault();
            e.stopPropagation();
            close();
          } else if (
            matches.length &&
            (e.key === "ArrowDown" || e.key === "ArrowUp")
          ) {
            e.preventDefault();
            setOpen(true);
            setActive(
              e.key === "ArrowDown"
                ? (active + 1) % matches.length
                : active <= 0
                  ? matches.length - 1
                  : active - 1,
            );
          } else if (e.key === "Enter" && expanded) {
            e.preventDefault();
            if (active >= 0) choose(matches[active]);
            else close();
          }
        }}
      />
      {expanded && (
        <div
          className={styles.list}
          id={id + "-list"}
          ref={list}
          role="listbox"
          aria-label={t("Saved ethnicities")}
        >
          {matches.map((item, i) => (
            <div
              role="option"
              id={id + "-" + i}
              key={item}
              aria-selected={active === i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(item)}
            >
              {item}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
