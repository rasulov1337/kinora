import styles from "./Archive.module.css";
import { displayName as name } from "@/domain/people/names.mjs";
import { birthLabel } from "@/domain/people/dates.mjs";
import React, { useState, useEffect } from "react";
import { X, ArrowDown, LockKeyhole } from "lucide-react";
import { connection } from "@/domain/family/relationships.mjs";
import { versions, eraseHistory } from "@/services/history.mjs";
import { lock, unlock } from "@/services/encryption.mjs";
import { backup, restore, photoUrl } from "@/services/transfer.mjs";

function Panel({ title, close, children }) {
  return (
    <dialog
      className="shade"
      aria-label={title}
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={close}
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div className={styles.archive}>
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Finder({ people, close, highlight }) {
  const [from, start] = useState(people[0]?.id || ""),
    [to, end] = useState("");
  const result = connection(people, from, to);
  const person = (id) => people.find((p) => p.id === id);
  function choice(label, id, set, other) {
    return (
      <label>
        {label}
        <select value={id} onChange={(e) => set(e.target.value)}>
          <option value="">Choose a person</option>
          {people
            .filter((p) => p.id !== other)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {name(p)} {p.date && "(" + birthLabel(p.date) + ")"}
              </option>
            ))}
        </select>
      </label>
    );
  }
  return (
    <Panel title="Relationship finder" close={close}>
      {people.length < 2 ? (
        <p>Add at least two people to explore their relationship.</p>
      ) : (
        <>
          {choice("From", from, start, to)}
          {choice("To", to, end, from)}
          {from &&
            to &&
            (result ? (
              <>
                <div className="result" aria-live="polite">
                  <small>
                    {name(person(to))} in relation to {name(person(from))}
                  </small>
                  <h2>{result.label}</h2>
                </div>
                <div>
                  {result.path.map((id, i) => {
                    const p = person(id),
                      prev = person(result.path[i - 1]);
                    return (
                      <React.Fragment key={id}>
                        {i > 0 && (
                          <div className={styles.step}>
                            <ArrowDown size={15} />
                            {prev.parents.includes(id) ? "parent" : "child"}
                          </div>
                        )}
                        <div className={styles.relative}>
                          {p.photo ? (
                            <img src={photoUrl(p.photo)} alt="" />
                          ) : (
                            <span className="avatar">
                              {p.first[0]}
                              {p.last[0]}
                            </span>
                          )}
                          {name(p)}
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
                <button className="primary" onClick={() => highlight(result)}>
                  Show on tree
                </button>
              </>
            ) : (
              <p>
                No connection found. Check the parents recorded in each profile.
              </p>
            ))}
        </>
      )}
    </Panel>
  );
}
export function History({ tree, commit, close }) {
  const [rows, list] = useState(null),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [file, choose] = useState(null);
  useEffect(() => {
    versions()
      .then(list)
      .catch(() => fail("Local history unavailable."));
  }, []);
  async function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget),
      password = data.get("password");
    fail("");
    wait(true);
    try {
      if (file) {
        const next = restore(await unlock(file, password));
        if (
          confirm(
            "Replace the current tree with " +
              next.title +
              " (" +
              next.people.length +
              " people)?",
          )
        )
          commit(next);
      } else {
        if (password !== data.get("repeat"))
          throw Error("Passwords do not match.");
        const url = URL.createObjectURL(
          await lock(await backup(tree), password),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download =
          "Kinora-" + new Date().toISOString().slice(0, 10) + ".kinora";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        e.target.reset();
      }
    } catch (err) {
      fail(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Panel title="Backups" close={close}>
      <h3>Encrypted file</h3>
      <p>
        Keep a copy outside this browser. You’ll need the password to restore
        it. Regular JSON exports are unencrypted.
      </p>
      <form onSubmit={submit} key={file?.name || "new"}>
        {file && (
          <div>
            {file.name}{" "}
            <button type="button" onClick={() => choose(null)}>
              Cancel restore
            </button>
          </div>
        )}
        <label>
          Password
          <input
            required
            name="password"
            type="password"
            minLength={file ? 1 : 10}
            placeholder={file ? "Backup password" : "At least 10 characters"}
            autoComplete={file ? "current-password" : "new-password"}
          />
        </label>
        {!file && (
          <label>
            Confirm password
            <input
              required
              type="password"
              name="repeat"
              autoComplete="new-password"
            />
          </label>
        )}
        {error && <small role="alert">{error}</small>}
        <button disabled={busy} className="primary">
          <LockKeyhole />
          {busy
            ? "Working…"
            : file
              ? "Restore backup"
              : "Download encrypted backup"}
        </button>
      </form>
      {!file && (
        <label>
          Restore an encrypted file
          <input
            type="file"
            accept=".kinora,.bloodline"
            onChange={(e) => choose(e.target.files[0])}
          />
        </label>
      )}
      <h3>Local history</h3>
      <p>
        The last 20 versions before changes stay in this browser, unencrypted.
        Clearing site data removes them.
      </p>
      {rows === null ? (
        <p>Reading history…</p>
      ) : rows.length === 0 ? (
        <p>No previous versions yet.</p>
      ) : (
        <>
          {rows.map(({ tree: old, time }, i) => (
            <div key={i} className={`row ${styles.version}`}>
              <div>
                {old.title} ({old.people.length})<br />
                <small>{new Date(time).toLocaleString()}</small>
              </div>
              <button
                onClick={() => {
                  if (confirm("Restore this version of " + old.title + "?"))
                    commit(old);
                }}
              >
                Restore
              </button>
            </div>
          ))}
          <button
            className="delete"
            onClick={async () => {
              if (
                confirm(
                  "Permanently remove local backup history? Your current tree stays.",
                )
              ) {
                await eraseHistory();
                list([]);
              }
            }}
          >
            Delete local history
          </button>
        </>
      )}
    </Panel>
  );
}
