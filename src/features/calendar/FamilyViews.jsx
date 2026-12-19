import styles from "./FamilyViews.module.css";
import { displayName } from "@/domain/people/names.mjs";
import React, { useState, lazy, Suspense } from "react";
import { X, ChevronLeft, ChevronRight, Cake, Flower2 } from "lucide-react";
import { anniversaries } from "@/domain/people/dates.mjs";
const MapView = lazy(() => import("@/features/map/MapView.jsx"));
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2024, i, 1).toLocaleString("en", { month: "long" }),
);
function Calendar({ people, edit }) {
  const today = new Date();
  const [view, set] = useState(
      new Date(today.getFullYear(), today.getMonth(), 1),
    ),
    [filter, choose] = useState("All"),
    [day, pick] = useState(null);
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
  function go(m, y = year) {
    set(new Date(y, m, 1));
    pick(null);
  }
  return (
    <div className={styles.split}>
      <div className={styles.month}>
        <div className="row">
          <button aria-label="Previous month" onClick={() => go(month - 1)}>
            <ChevronLeft />
          </button>
          <h2>
            {months[month]} {year}
          </h2>
          <button aria-label="Next month" onClick={() => go(month + 1)}>
            <ChevronRight />
          </button>
        </div>
        <div className={styles.days}>
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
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
            Today
          </button>
          <select
            aria-label="Event type"
            value={filter}
            onChange={(e) => {
              choose(e.target.value);
              pick(null);
            }}
          >
            {["All", "Birthdays", "Memorials"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <aside>
        <h3>{day ? months[month] + " " + day : "This month"}</h3>
        {visible.length === 0 && (
          <p>No events {day ? "on this day" : "this month"}.</p>
        )}
        {day && <button onClick={() => pick(null)}>Show month</button>}
        {visible.map((e) => (
          <Event key={e.person.id + e.type} event={e} edit={edit} />
        ))}
        <h3>Full year</h3>
        {!events.length && (
          <p>Add birth or death dates to profiles to see anniversaries.</p>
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
            <small>
              {months[e.month - 1].slice(0, 3)} {e.day}
            </small>
            {e.type === "birthday" ? <Cake /> : <Flower2 />}
            {displayName(e.person)}
          </button>
        ))}
      </aside>
    </div>
  );
}
function Event({ event: e, edit }) {
  const p = e.person;
  return (
    <button className={styles.event} onClick={() => edit(p)}>
      {e.type === "birthday" ? <Cake /> : <Flower2 />}
      <div>
        {displayName(p)}
        <small>
          {months[e.month - 1].slice(0, 3)} {e.day} ·{" "}
          {e.type === "memorial"
            ? e.years
              ? e.years +
                " " +
                (e.years === 1 ? "year" : "years") +
                " since death"
              : "Memorial"
            : e.years === null
              ? "Birthday"
              : p.deceased
                ? "Born " + e.date.slice(0, 4)
                : e.years
                  ? "Turns " + e.years
                  : "Birth"}
          {e.leap ? " (Feb 29)" : ""}
        </small>
      </div>
    </button>
  );
}
export function FamilyView({ kind, close, ...props }) {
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
          {kind === "map" ? "Family map" : "Birthdays and memorials"}
        </h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {kind === "map" ? (
        <Suspense fallback={<p>Loading map…</p>}>
          <MapView {...props} />
        </Suspense>
      ) : (
        <Calendar {...props} />
      )}
    </dialog>
  );
}
