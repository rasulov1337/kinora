import {
  automaticHusbands,
  displayName as name,
  displayProfiles,
} from "./names.mjs";
import { decodePhoto, PhotoCrop } from "./PhotoCrop.jsx";
import { structureOnly } from "./structure.mjs";
import { ParentPicker } from "./ParentPicker.jsx";
import { layout, W, H } from "./layout.mjs";
import { BirthInput } from "./BirthInput.jsx";
import { birthParts, birthValue, dateLabel } from "./dates.mjs";
import { FamilyView } from "./FamilyViews.jsx";
import { History, Finder } from "./Archive.jsx";
import { familyScope, fields, profile, snapshot } from "./heritage.mjs";
import React, { useState, useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  ReactFlow,
  getNodesBounds,
  ViewportPortal,
  ReactFlowProvider,
  useReactFlow,
  useViewport,
} from "@xyflow/react";
import {
  EyeOff,
  Eye,
  TreeDeciduous,
  CalendarDays,
  MapPinned,
  Route,
  History as HistoryIcon,
  Upload,
  Download,
  Plus,
  Minus,
  Maximize,
  Users,
  Layers,
  Pencil,
  Menu,
  Sprout,
  Moon,
  Sun,
  Network,
  ChevronDown,
  Mars,
  Venus,
  X,
  Search,
  Camera,
  Trash2,
  Undo2,
  Redo2,
} from "lucide-react";
import "@xyflow/react/dist/style.css";
import "@fontsource-variable/manrope";
import "./style.css";
import { backup, restore, photoUrl } from "./transfer.mjs";

const demo = {
  title: "Bennett Family",
  people: [
    ["Arthur", "Bennett", "1942-04-12", "Male"],
    ["Eleanor", "Bennett", "1945-09-23", "Female"],
    ["James", "Bennett", "1968-03-15", "Male", ["0", "1"]],
    ["Sarah", "Bennett", "1970-06-08", "Female"],
    ["Olivia", "Carter", "1973-11-21", "Female", ["0", "1"]],
    ["Daniel", "Carter", "1974-02-17", "Male"],
    ["Emma", "Bennett", "1995-07-05", "Female", ["2", "3"]],
    ["Noah", "Bennett", "1998-10-19", "Male", ["2", "3"]],
    ["Ava", "Carter", "2001-05-14", "Female", ["4", "5"]],
  ].map(([first, last, date, sex, parents = []], i) => ({
    first,
    last,
    date,
    sex,
    parents,
    id: String(i),
    birthplace: [
      "London, UK",
      "Edinburgh, UK",
      "London, UK",
      "Paris, France",
      "Manchester, UK",
      "Dublin, Ireland",
      "Toronto, Canada",
      "Toronto, Canada",
      "Boston, MA, USA",
    ][i],
    ...(i === 0
      ? { deceased: true, death: "2018-08-17", deathPlace: "Bath, UK" }
      : {}),
    photo: "/" + i + ".jpg",
  })),
};
function Portrait({ p }) {
  return p.photo ? (
    <img src={photoUrl(p.photo)} alt="" />
  ) : (
    <span aria-hidden="true" className="avatar">
      {(p.first.slice(0, 1) + p.last.slice(0, 1)).toUpperCase() || <Camera />}
    </span>
  );
}
function Person({ data: { p, open, number, label } }) {
  if (number)
    return (
      <div className="privateNode" aria-label={"Person " + number} role="img">
        <span>{number}</span>
      </div>
    );
  const Icon = p.sex === "Male" ? Mars : p.sex === "Female" ? Venus : null;
  return (
    <button
      aria-label={[name(p), label, dateLabel(p)].filter(Boolean).join(", ")}
      aria-description={"Edit person, " + p.sex}
      title={"Edit " + name(p) + (label ? " · " + label : "")}
      className={"card nodrag nopan " + p.sex}
      onClick={() => open(p)}
    >
      <Portrait p={p} />
      <span aria-hidden="true" className="shortName">
        {p.first || p.last}
      </span>
      <span className="bio">
        <strong>{[p.first, p.last].filter(Boolean).join(" ")}</strong>
        {p.maidenName && <span className="maidenName">[{p.maidenName}]</span>}
        <small className={label ? "kinLabel" : ""}>
          {label || dateLabel(p)}
        </small>
      </span>

      {Icon && <Icon className="sex" size={17} strokeWidth={2} />}
    </button>
  );
}
const nodeTypes = { person: Person };
function Editor({ initial, people, close: dismiss, save, remove, viewFamily }) {
  const form = React.useRef(null);
  const dirty = React.useRef(false);
  const [uploading, setUploading] = useState(false);
  const [cropImage, setCropImage] = useState(null);
  useEffect(() => () => cropImage?.close(), [cropImage]);
  function close() {
    if (
      !dirty.current ||
      confirm("Discard your unsaved changes to this profile?")
    )
      dismiss();
  }
  useEffect(() => {
    function warn(e) {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  function invalid(id, message) {
    fail({ id, message });
    const control = form.current.querySelector(
      id === "birth"
        ? ".birth input, .birth select[aria-label=Day]"
        : "[name=" + id + "]",
    );
    if (control) {
      const details = control.closest("details");
      if (details) details.open = true;
      control.setAttribute("aria-invalid", "true");
      control.setAttribute("aria-describedby", "profileError");
      control.focus();
      control.scrollIntoView({ block: "center" });
    }
  }
  function clearError() {
    if (!error) return;
    const node = form.current.querySelector("[aria-invalid]");
    node?.removeAttribute("aria-invalid");
    node?.removeAttribute("aria-describedby");
    fail(null);
  }
  const feedback = (id) =>
    error?.id === id && (
      <small role="alert" id="profileError">
        {error.message}
      </small>
    );

  const [birth, updateBirth] = useState(() => ({
    ...birthParts(initial.date),
    ...(!initial.date ? { mode: "exact" } : {}),
  }));
  const [p, set] = useState(initial),
    [error, fail] = useState("");
  function selectParent(index, id) {
    const parents = [...p.parents];
    parents[index] = id;
    dirty.current = true;
    clearError();
    set({ ...p, parents });
  }
  const field = (k) => ({
    value: p[k] ?? "",
    onChange: (e) => set({ ...p, [k]: e.target.value }),
  });
  async function upload(file) {
    if (!file) return;
    setUploading(true);
    try {
      const image = await decodePhoto(file);
      if (form.current) setCropImage(image);
      else image.close();
    } catch {
      if (form.current)
        invalid(
          "photo",
          "Could not read this photo. Choose a valid image file.",
        );
    } finally {
      setUploading(false);
    }
  }
  const editing = people.some((q) => q.id === p.id);
  const automatic = useMemo(() => {
    const id = automaticHusbands(people).get(initial.id);
    return people.find((person) => person.id === id);
  }, [people, initial.id]);
  const father = p.parents
    .map((id) => people.find((person) => person.id === id))
    .find((person) => person?.sex === "Male");
  const husband =
    p.husbandId === undefined
      ? automatic
      : people.find((person) => person.id === p.husbandId);
  return (
    <dialog
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-labelledby="panel-title"
      className="shade"
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom
        )
          close();
      }}
    >
      <form
        ref={form}
        onChange={(event) => {
          if (event.target.name !== "photo") dirty.current = true;
          clearError();
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (uploading || cropImage) return;
          const next = {
            ...p,
            date: birthValue(birth),
            first: p.first.trim(),
            last: p.last.trim(),
            parents: p.parents.filter(Boolean),
          };
          if (p.sex !== "Female" || p.husbandId === undefined)
            delete next.husbandId;
          if (p.sex === "Female" && p.maidenName?.trim())
            next.maidenName = p.maidenName.trim();
          else delete next.maidenName;
          if (!next.first && !next.last)
            return invalid(
              "first",
              "Enter a first name, last name, or nickname.",
            );
          try {
            if (next.pins)
              next.pins = Object.fromEntries(
                Object.entries(next.pins).filter(
                  ([key]) => initial[key] === next[key],
                ),
              );
            try {
              profile(next);
            } catch (err) {
              return invalid(
                err.message.includes("death") ? "death" : "birth",
                err.message,
              );
            }
            if (next.tukhum?.trim()) next.tukhum = next.tukhum.trim();
            else delete next.tukhum;
            save(next);
          } catch (err) {
            invalid("parent", err.message);
          }
        }}
      >
        <div className="row">
          <h2 id="panel-title">{editing ? "Edit person" : "Add person"}</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="row profile">
          <Portrait p={p} />
          <label className="outline">
            <Camera /> Upload photo
            <input
              name="photo"
              className="photoFile"
              type="file"
              accept="image/*,.heic,.heif,image/heic,image/heif"
              disabled={uploading}
              onChange={(e) => {
                upload(e.target.files[0]);
                e.target.value = "";
              }}
            />
          </label>
          {p.photo && (
            <button
              type="button"
              onClick={() => {
                dirty.current = true;
                set({ ...p, photo: "" });
              }}
            >
              Remove
            </button>
          )}
        </div>
        {feedback("photo")}
        {editing && (
          <button
            type="button"
            className="outline viewFamily"
            onClick={() => {
              if (
                !dirty.current ||
                confirm("Discard unsaved changes and open this bloodline?")
              )
                viewFamily(initial.id);
            }}
          >
            <Network size={17} /> Show bloodline
          </button>
        )}
        <div className="row">
          {["first", "last"].map((k) => (
            <label key={k}>
              {k === "first" ? "First" : "Last"} name
              <input name={k} maxLength={50} {...field(k)} />
            </label>
          ))}
        </div>
        {feedback("first") || (
          <small className="hint">
            One name is enough. You can use a nickname.
          </small>
        )}
        <BirthInput value={birth} onChange={updateBirth} />
        {feedback("birth")}
        <fieldset className="sexToggle">
          <legend>
            Sex
            {!editing && p.sex === "Male" && <small> · Male by default</small>}
          </legend>
          <div>
            {["Male", "Female"].map((sex) => {
              const Icon = sex === "Male" ? Mars : Venus;
              return (
                <label key={sex}>
                  <input
                    type="radio"
                    name="sex"
                    value={sex}
                    checked={p.sex === sex}
                    onChange={() => set({ ...p, sex })}
                  />
                  <span>
                    <Icon size={17} />
                    {sex}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        {p.sex === "Female" && (
          <>
            <label>
              Husband
              <select
                name="husbandId"
                value={p.husbandId === undefined ? "" : (p.husbandId ?? "own:")}
                onChange={(e) => {
                  const choice = e.target.value;
                  set({
                    ...p,
                    husbandId: choice === "own:" ? null : choice || undefined,
                  });
                }}
              >
                <option value="">
                  {automatic
                    ? "Automatic · " + name(automatic)
                    : "Automatic · single male co-parent"}
                </option>
                <option value="own:">Use own surname</option>
                {people
                  .filter(
                    (person) =>
                      person.sex === "Male" &&
                      person.id !== p.id &&
                      !p.parents.includes(person.id) &&
                      !person.parents.includes(p.id),
                  )
                  .sort((a, b) => name(a).localeCompare(name(b)))
                  .map((person) => (
                    <option key={person.id} value={person.id}>
                      {name(person)} {dateLabel(person)}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Maiden name
              <input
                name="maidenName"
                maxLength={50}
                placeholder={husband?.last ? father?.last || p.last : ""}
                {...field("maidenName")}
              />
            </label>
            {husband?.last && (
              <small className="hint">Married surname · {husband.last}</small>
            )}
          </>
        )}
        <h3>Parents</h3>
        {[0, 1].map((i) => (
          <ParentPicker
            key={i}
            people={people}
            child={{ ...p, date: birthValue(birth) }}
            index={i}
            onSelect={(id) => selectParent(i, id)}
          />
        ))}
        {feedback("parent")}
        <details open={!!p.deceased}>
          <summary>Life and heritage</summary>
          <label className="check">
            <input
              type="checkbox"
              checked={!!p.deceased}
              onChange={(e) =>
                set({
                  ...p,
                  deceased: e.target.checked,
                  ...(!e.target.checked ? { death: "", deathPlace: "" } : {}),
                })
              }
            />
            Deceased
          </label>
          {Object.entries(fields).map(([key, label]) => {
            if (key === "maidenName") return null;
            if (key.startsWith("death") && !p.deceased) return null;
            return (
              <label key={key}>
                {label}
                {["biography", "sources", "heritage"].includes(key) ? (
                  <textarea rows={3} {...field(key)} />
                ) : (
                  <input
                    name={key}
                    type={key === "death" ? "date" : "text"}
                    {...field(key)}
                  />
                )}
                {feedback(key)}
              </label>
            );
          })}
        </details>

        <div className="row">
          {editing && (
            <button className="delete" type="button" onClick={() => remove(p)}>
              <Trash2 /> Delete
            </button>
          )}
          <button type="button" className="cancel" onClick={close}>
            Cancel
          </button>
          <button disabled={uploading} className="primary">
            {uploading
              ? "Loading photo…"
              : editing
                ? "Save changes"
                : "Add person"}
          </button>
        </div>
      </form>
      {cropImage && (
        <PhotoCrop
          image={cropImage}
          onCancel={() => setCropImage(null)}
          onApply={(photo) => {
            dirty.current = true;
            set((old) => ({ ...old, photo }));
            setCropImage(null);
          }}
        />
      )}
    </dialog>
  );
}
function App() {
  const [tree, setTree] = useState(
    () => JSON.parse(localStorage.bloodline || "null") || demo,
  );
  const [panel, show] = useState(null),
    [route, mark] = useState(null);
  const [past, back] = useState([]),
    [future, ahead] = useState([]),
    [edit, open] = useState(null);
  const { people, title } = tree,
    flow = useReactFlow(),
    { zoom } = useViewport();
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
  const [dark, theme] = useState(
    () => localStorage.getItem("bloodline-theme") === "dark",
  );
  React.useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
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
    const center = pos[p.id];
    if (canvas.current.clientWidth > 760 && zoom >= 0.65) {
      fit();
      return;
    }
    requestAnimationFrame(() =>
      flow.setCenter(center.x + W / 2, center.y + H / 2, {
        zoom: 1.25,
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 280,
      }),
    );
  }
  function home() {
    filterPeople("");
    focusPerson(null);
    mark(null);
    setDirectory(false);
    fit();
  }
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
        <button
          aria-label="Close directory"
          onClick={() => setDirectory(false)}
        >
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
              setDirectory(false);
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
            aria-pressed={(root?.id ?? focusId) === p.id}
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
            {people.length ? "No relatives found" : "Add a person to begin."}
          </p>
        )}
      </div>
    </div>
  );
  const canvas = React.useRef(null);
  function fit(animate = true) {
    if (!nodes.length || !canvas.current) return;
    const { clientWidth: w, clientHeight: h } = canvas.current;
    const bounds = getNodesBounds(nodes);
    const reserve = h > 350 ? 72 : 42;
    const zoom = Math.max(
      0.03,
      Math.min(1, (w - 40) / bounds.width, (h - reserve - 44) / bounds.height),
    );
    flow.setViewport(
      {
        zoom,
        x: w / 2 - (bounds.x + bounds.width / 2) * zoom,
        y: (h - reserve) / 2 - (bounds.y + bounds.height / 2) * zoom,
      },
      {
        duration:
          animate && !matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 220
            : 0,
      },
    );
  }
  useEffect(() => {
    const observer = new ResizeObserver(() => fit(false));
    observer.observe(canvas.current);
    return () => observer.disconnect();
  }, [visible, route, hidden]);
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
  const picker = React.useRef(null);
  const [saved, notify] = useState(null);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => notify(null), 3500);
    return () => clearTimeout(timer);
  }, [saved]);
  async function importTree(e) {
    const file = e.target.files[0];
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
          : error.message,
      );
    }
  }
  const [busy, exporting] = useState(false);
  const formats = React.useRef(null);
  async function exportTree(format) {
    exporting(true);
    formats.current.hidePopover();
    try {
      const diagram = layout(visible, true);
      if (hidden) {
        diagram.pos = Object.fromEntries(
          visible.map((p, i) => [preview.people[i].id, diagram.pos[p.id]]),
        );
        diagram.junctions = diagram.junctions.map(({ x, y }) => ({ x, y }));
      }
      const url = URL.createObjectURL(
        format === "json"
          ? new Blob([await backup(preview)], { type: "application/json" })
          : await (
              await import("./printTree.js")
            ).printTree(
              format,
              hidden ? preview : { ...preview, people: visible },
              diagram,
              232,
              104,
              dateLabel,
              hidden,
              !hidden && showLabels ? labels : undefined,
            ),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download =
        preview.title.replace(/[^\p{L}\p{N}_-]+/gu, "-") + "." + format;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (error) {
      alert("Export failed. " + error.message);
    } finally {
      exporting(false);
    }
  }
  const icon = (label, Icon, action, disabled = false) => (
    <button
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={action}
    >
      <Icon />
    </button>
  );
  return (
    <>
      {!hidden && <aside className="rail">{directoryContent}</aside>}
      {directory && (
        <dialog
          className="drawer"
          aria-label="Family directory"
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => setDirectory(false)}
          onClick={(e) => {
            if (e.currentTarget === e.target) setDirectory(false);
          }}
        >
          {directoryContent}
        </dialog>
      )}
      <header className={hidden ? "structureMode" : ""}>
        {!hidden && (
          <button
            className="openIndex"
            aria-label="People and family views"
            onClick={() => setDirectory(true)}
          >
            <Menu />
            People
          </button>
        )}
        <article>
          <h1>
            <span title={preview.title}>{preview.title}</span>
            {!hidden &&
              !root &&
              icon("Rename tree", Pencil, () => {
                const t = prompt("Tree name", title)?.trim();
                if (t) commit({ ...tree, title: t });
              })}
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
        <div className="tools">
          {hidden ? (
            <>
              <button className="optionsButton" onClick={togglePrivacy}>
                <Eye />
                Show details
              </button>
              <button
                className="primary"
                popoverTarget="formats"
                disabled={busy}
              >
                <Download />
                Export tree
              </button>
            </>
          ) : (
            <>
              {" "}
              <button
                className="optionsButton"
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
                    e.target.closest("button") &&
                    e.currentTarget.matches(":popover-open")
                  )
                    e.currentTarget.hidePopover();
                }}
              >
                <button disabled={!people.length} onClick={togglePrivacy}>
                  <EyeOff />
                  Hide personal details
                </button>
                <button
                  onClick={() => {
                    theme(!dark);
                    localStorage.setItem(
                      "bloodline-theme",
                      dark ? "light" : "dark",
                    );
                  }}
                >
                  {dark ? <Sun /> : <Moon />}
                  {dark ? "Light mode" : "Dark mode"}
                </button>
                <button onClick={() => show("history")}>
                  <HistoryIcon />
                  Backups
                </button>
                <button onClick={() => picker.current.click()}>
                  <Upload />
                  Import JSON
                </button>
                <button
                  disabled={busy}
                  onClick={() => formats.current.showPopover()}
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
            <button
              className="privacyToggle"
              aria-pressed={hidden}
              onClick={togglePrivacy}
            >
              <EyeOff />
              {hidden ? "Structure only · On" : "Hide personal details"}
            </button>
            <p className="privacyNote">
              {hidden
                ? "Only numbered people and family connections will be exported."
                : "Names, photos and dates are visible."}
            </p>
            {root && (
              <p className="privacyNote">
                PDF, PNG and JSON include only this view. Backups include the
                full tree.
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
                  formats.current.hidePopover();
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
      {root && (
        <div className="viewBar" role="group" aria-label="Family view">
          <select
            aria-label="View relatives"
            value={view.mode}
            onChange={(e) => changeView(root.id, e.target.value)}
          >
            <option>Bloodline</option>
            <option>Ancestors</option>
            <option>Descendants</option>
          </select>
          {!hidden && (
            <label>
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
              />{" "}
              <span>Relationship </span>labels
            </label>
          )}
          <button onClick={() => changeView(null)}>
            <X size={16} /> Exit view
          </button>
        </div>
      )}
      <main ref={canvas} className={zoom < 0.48 ? "overview" : ""}>
        <ReactFlow
          style={{
            background: "var(--canvas)",
            "--xy-background-color": "var(--canvas)",
          }}
          nodes={nodes}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          minZoom={0.03}
          onPaneClick={() => focusPerson(null)}
        >
          <ViewportPortal>
            <svg
              style={{
                overflow: "visible",
                position: "absolute",
                pointerEvents: "none",
              }}
              width="1"
              height="1"
            >
              {links.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="none"
                  stroke="var(--link)"
                  strokeWidth={Math.max(2, 1.6 / zoom)}
                />
              ))}
            </svg>
            {junctions.map(({ x, y, children }, i) => (
              <span
                key={i}
                role="img"
                aria-label={
                  hidden ? "Co-parents" : "Parents of " + children.join(", ")
                }
                title={
                  hidden ? "Co-parents" : "Parents of " + children.join(", ")
                }
                className="junction"
                style={{
                  left: x,
                  top: y,
                  width: Math.max(12, 7 / zoom),
                  height: Math.max(12, 7 / zoom),
                  borderWidth: Math.max(2, 1 / zoom),
                }}
              />
            ))}
          </ViewportPortal>
        </ReactFlow>
        {!people.length && (
          <div className="empty">
            <TreeDeciduous size={44} />
            <h2>Start your family tree</h2>
            <p>Choose Add person to begin, or import a Kinora JSON file.</p>
          </div>
        )}
      </main>
      <div role="status" className="saved">
        {saved && "Saved " + name(displayed.get(saved.id)) + " in this browser"}
      </div>
      <footer>
        {!hidden && (
          <section aria-label="Tree controls">
            {icon(
              "Undo",
              Undo2,
              () => commit(past.at(-1), past.slice(0, -1), [tree, ...future]),
              !past.length,
            )}
            {icon(
              "Redo",
              Redo2,
              () => commit(future[0], [...past, tree], future.slice(1)),
              !future.length,
            )}
          </section>
        )}
        <section aria-label="Zoom controls">
          {icon("Zoom out", Minus, () => flow.zoomOut())}
          <small>{Math.round(zoom * 100)}%</small>
          {icon("Zoom in", Plus, () => flow.zoomIn())}
          <i />
          <button title="Fit tree" onClick={home}>
            <Maximize />
            Fit
          </button>
        </section>
      </footer>
      {panel === "clear" && (
        <dialog
          className="clearDialog"
          aria-labelledby="clearTitle"
          aria-describedby="clearDescription"
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => show(null)}
        >
          <h2 id="clearTitle">Clear “{title}”?</h2>
          <div id="clearDescription">
            <p>
              This removes{" "}
              {people.length === 1
                ? "1 person"
                : "all " + people.length + " people"}
              , their photos, notes and relationships from the current tree.
            </p>
            <p>
              You can undo this before reloading. Saved backups and local
              history will remain.
            </p>
          </div>
          <div className="row">
            <button autoFocus onClick={() => show(null)}>
              Cancel
            </button>
            <button
              className="confirmClear"
              onClick={() => commit({ title: "My Family", people: [] })}
            >
              Clear tree
            </button>
          </div>
        </dialog>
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
        <Editor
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
createRoot(document.getElementById("root")).render(
  <ReactFlowProvider>
    <App />
  </ReactFlowProvider>,
);
