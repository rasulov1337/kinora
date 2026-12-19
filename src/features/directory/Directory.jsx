import React from "react";
import { Portrait } from "@/shared/components/Portrait.jsx";
import { displayName as name } from "@/domain/people/names.mjs";
import { dateLabel } from "@/domain/people/dates.mjs";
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
  visible,
  selectedId,
  directory,
  close,
  term,
  filterPeople,
  findPerson,
  home,
  show,
}) {
  const filtered = visible
    .filter((p) =>
      [name(p), p.first, p.maidenName, p.otherNames, p.birthplace, p.tukhum]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase()),
    )
    .sort((a, b) => name(a).localeCompare(name(b)));
  const directoryContent = (
    <div className="directory">
      <div className="wordmark">
        <Sprout size={33} />
        Kinora
        <button aria-label="Close directory" onClick={close}>
          <X />
        </button>
      </div>
      <nav aria-label="Family views">
        <button aria-current="page" onClick={home}>
          <Network />
          Family tree
        </button>
        {[
          [CalendarDays, "Calendar", "calendar"],
          [MapPinned, "Map", "map"],
          [Route, "Relationships", "finder"],
        ].map(([Icon, label, key]) => (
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
      <div className="peopleHeading">
        People <span>{visible.length}</span>
      </div>
      <label className="find">
        <Search size={17} />
        <input
          type="search"
          aria-label="Search people"
          placeholder="Name or tukhum"
          value={term}
          onChange={(e) => filterPeople(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && filtered.length) findPerson(filtered[0]);
          }}
        />
      </label>
      <div className="roster">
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
            {visible.length ? "No relatives found" : "Add a person to begin."}
          </p>
        )}
      </div>
    </div>
  );
  return (
    <>
      <aside className="rail">{directoryContent}</aside>
      {directory && (
        <dialog
          className="drawer"
          aria-label="Family directory"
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
