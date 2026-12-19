import styles from "./PersonEditor.module.css";
import React, { useState, useEffect, useMemo } from "react";
import { Portrait } from "@/shared/components/Portrait.tsx";
import {
  decodePhoto,
  PhotoCrop,
} from "@/features/people/components/PhotoCrop.jsx";
import { EthnicityInput } from "./EthnicityInput.tsx";
import { ParentPicker } from "@/features/people/components/ParentPicker.jsx";
import { BirthInput } from "@/features/people/components/BirthInput.jsx";
import { birthParts, birthValue, dateLabel } from "@/domain/people/dates.mts";
import {
  automaticHusbands,
  displayName as name,
} from "@/domain/people/names.mts";
import { fields, profile } from "@/domain/people/validation.mts";
import { Camera, Network, Mars, Venus, Trash2, X } from "lucide-react";

export function PersonEditor({
  initial,
  people,
  close: dismiss,
  save,
  remove,
  viewFamily,
}) {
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
        ? "fieldset[name=birth] input, fieldset[name=birth] select[aria-label=Day]"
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
      className={`shade ${styles.editor}`}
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
            for (const key of ["tukhum", "ethnicity"]) {
              const value = next[key]?.trim();
              if (value) next[key] = value;
              else delete next[key];
            }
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
        <div className={`row ${styles.profile}`}>
          <Portrait p={p} />
          <label className="outline">
            <Camera /> Upload photo
            <input
              name="photo"
              className={styles.photoFile}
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
            className={`outline ${styles.viewFamily}`}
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
          <small className={styles.hint}>
            One name is enough. You can use a nickname.
          </small>
        )}
        <BirthInput value={birth} onChange={updateBirth} />
        {feedback("birth")}
        <fieldset className={styles.sexToggle}>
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
              <small className={styles.hint}>
                Married surname · {husband.last}
              </small>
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
        <details open>
          <summary>Life and heritage</summary>
          <label className={styles.check}>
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
            if (key === "ethnicity")
              return (
                <EthnicityInput
                  key={key}
                  people={people}
                  inherited={father?.ethnicity}
                  value={p.ethnicity ?? ""}
                  onChange={(ethnicity) => {
                    dirty.current = true;
                    clearError();
                    set({ ...p, ethnicity });
                  }}
                />
              );
            const inherited = key === "tukhum" ? father?.tukhum : undefined;
            if (key.startsWith("death") && !p.deceased) return null;
            return (
              <label key={key}>
                {label}
                {["biography", "sources", "heritage"].includes(key) ? (
                  <textarea rows={3} {...field(key)} />
                ) : (
                  <input
                    name={key}
                    placeholder={
                      inherited ? inherited + " (from father)" : undefined
                    }
                    aria-description={
                      inherited
                        ? "Leave blank to inherit " +
                          inherited +
                          " from the father."
                        : undefined
                    }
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
          <button type="button" onClick={close}>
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
