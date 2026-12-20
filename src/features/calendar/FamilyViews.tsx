import type { MapProps } from "@/features/map/MapView.tsx";
import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import styles from "./FamilyViews.module.css";
import { displayName } from "@/domain/people/names.mts";
import { useState, lazy, Suspense } from "react";
import { X, ChevronLeft, ChevronRight, Cake, Flower2 } from "lucide-react";
import { anniversaries } from "@/domain/people/dates.mts";
const MapView = lazy(() => import("@/features/map/MapView.tsx"));
function Calendar({ people, edit }: Pick<MapProps, "people" | "edit">) {
  const { t, months, weekdays, dayMonth } = useLanguage();

  const today = new Date();
  const [view, set] = useState(
      new Date(today.getFullYear(), today.getMonth(), 1),
    ),
    [filter, choose] = useState("All"),
    [day, pick] = useState<number | null>(null);
  const month = view.getMonth(),
    year = view.getFullYear();
  const events = anniversaries(people, year).filter(
    (e) =>
      filter === "All" ||
      (filter === "Birthdays" ? e.type === "birthday" : e.type === "memorial"),
  );
  const current = events.filter((e) => e.month === month + 1);
  const start = (view.getDay() + 6) % 7;
  const visible = day ? current.filter((e) => e.day === day) : current;
  function go(m: number, y = year) {
    set(new Date(y, m, 1));
    pick(null);
  }
  return (
    <div className={styles.split}>
      <div className={styles.month}>
        <div className="row">
          <button
            aria-label={t("Previous month")}
            onClick={() => go(month - 1)}
          >
            <ChevronLeft />
          </button>
          <h2>
            {months[month]} {year}
          </h2>
          <button aria-label={t("Next month")} onClick={() => go(month + 1)}>
            <ChevronRight />
          </button>
        </div>
        <div className={styles.days}>
          {weekdays.map((d) => (
            <small key={d}>{d}</small>
          ))}
          {Array.from(
            { length: new Date(year, month + 1, 0).getDate() },
            (_, i) => {
              const d = i + 1,
                items = current.filter((e) => e.day === d);
              return (
                <button
                  key={d}
                  style={i === 0 ? { gridColumnStart: start + 1 } : undefined}
                  aria-pressed={day === d}
                  aria-current={
                    d === today.getDate() &&
                    month === today.getMonth() &&
                    year === today.getFullYear()
                      ? "date"
                      : undefined
                  }
                  title={items.map((e) => displayName(e.person)).join(", ")}
                  onClick={() => pick(day === d ? null : d)}
                >
                  {d}
                  <span>
                    {items.some((e) => e.type === "birthday") && <Cake />}
                    {items.some((e) => e.type === "memorial") && <Flower2 />}
                  </span>
                </button>
              );
            },
          )}
        </div>
        <div className="row">
          <button onClick={() => go(today.getMonth(), today.getFullYear())}>
            {t("Today")}
          </button>
          <select
            aria-label={t("Event type")}
            value={filter}
            onChange={(e) => {
              choose(e.target.value);
              pick(null);
            }}
          >
            {["All", "Birthdays", "Memorials"].map((s) => (
              <option key={s} value={s}>
                {t(s)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <aside>
        <h3>{day ? dayMonth(month + 1, day) : t("This month")}</h3>
        {visible.length === 0 && (
          <p>
            {day ? t("No events on this day.") : t("No events this month.")}
          </p>
        )}
        {day && <button onClick={() => pick(null)}>{t("Show month")}</button>}
        {visible.map((e) => (
          <Event key={e.person.id + e.type} event={e} edit={edit} />
        ))}
        <h3>{t("Full year")}</h3>
        {!events.length && (
          <p>
            {t("Add birth or death dates to profiles to see anniversaries.")}
          </p>
        )}
        {events.map((e) => (
          <button
            className={styles.event}
            key={e.person.id + e.type}
            onClick={() => {
              go(e.month - 1);
              pick(e.day);
            }}
          >
            <small>{dayMonth(e.month, e.day)}</small>
            {e.type === "birthday" ? <Cake /> : <Flower2 />}
            {displayName(e.person)}
          </button>
        ))}
      </aside>
    </div>
  );
}
function Event({
  event: e,
  edit,
}: {
  event: ReturnType<typeof anniversaries>[number];
  edit: MapProps["edit"];
}) {
  const { t, dayMonth, count, lang } = useLanguage();

  const p = e.person;
  return (
    <button className={styles.event} onClick={() => edit(p)}>
      {e.type === "birthday" ? <Cake /> : <Flower2 />}
      <div>
        {displayName(p)}
        <small>
          {dayMonth(e.month, e.day)} ·{" "}
          {e.type === "memorial"
            ? e.years
              ? count(e.years, "years") +
                (lang === "ru"
                  ? " со дня смерти"
                  : lang === "tr"
                    ? " önce vefat etti"
                    : " since death")
              : t("Memorial")
            : e.years === null
              ? t("Birthday")
              : p.deceased
                ? t("Born") + " " + e.date.slice(0, 4)
                : e.years
                  ? t("Turns") + " " + e.years
                  : t("Birth")}
          {e.leap ? " " + t("(Feb 29)") : ""}
        </small>
      </div>
    </button>
  );
}
export function FamilyView({
  kind,
  close,
  ...props
}: MapProps & { kind: "map" | "calendar"; close: () => void }) {
  const { t } = useLanguage();

  return (
    <dialog
      className={styles.familyView}
      aria-labelledby="viewTitle"
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={close}
    >
      <div className="row">
        <h2 id="viewTitle">
          {kind === "map" ? t("Family map") : t("Birthdays and memorials")}
        </h2>
        <button aria-label={t("Close")} onClick={close}>
          <X />
        </button>
      </div>
      {kind === "map" ? (
        <Suspense fallback={<p>{t("Loading map…")}</p>}>
          <MapView {...props} />
        </Suspense>
      ) : (
        <Calendar {...props} />
      )}
    </dialog>
  );
}
