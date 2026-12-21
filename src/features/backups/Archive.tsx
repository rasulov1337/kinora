import type { FamilyTree, Person } from "@/domain/people/person.mts";
import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import styles from "./Archive.module.css";
import { displayName as name } from "@/domain/people/names.mts";

import React, { useState, useEffect } from "react";
import { X, ArrowDown, LockKeyhole } from "lucide-react";
import { connection } from "@/domain/family/relationships.mts";
import { versions, eraseHistory } from "@/services/history.mts";
import { lock, unlock } from "@/services/encryption.mts";
import { backup, restore, photoUrl } from "@/services/transfer.mts";

function Panel({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const { t } = useLanguage();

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
          <button aria-label={t("Close")} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Finder({
  people,
  close,
  highlight,
}: {
  people: Person[];
  close: () => void;
  highlight: (result: NonNullable<ReturnType<typeof connection>>) => void;
}) {
  const { t, birthLabel, relationship } = useLanguage();

  const [from, start] = useState(people[0]?.id || ""),
    [to, end] = useState("");
  const result = connection(people, from, to, relationship);
  const person = (id: string) => people.find((p) => p.id === id)!;
  function choice(
    label: string,
    id: string,
    set: (id: string) => void,
    other: string,
  ) {
    return (
      <label>
        {label}
        <select value={id} onChange={(e) => set(e.target.value)}>
          <option value="">{t("Choose a person")}</option>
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
    <Panel title={t("Relationship finder")} close={close}>
      {people.length < 2 ? (
        <p>{t("Add at least two people to explore their relationship.")}</p>
      ) : (
        <>
          {choice(t("From"), from, start, to)}
          {choice(t("To"), to, end, from)}
          {from &&
            to &&
            (result ? (
              <>
                <div className="result" aria-live="polite">
                  <small>
                    {name(person(to))} {t("in relation to")}{" "}
                    {name(person(from))}
                  </small>
                  <h2>{t(result.label)}</h2>
                </div>
                <div>
                  {result.path.map((id, i) => {
                    const p = person(id),
                      prev = i ? person(result.path[i - 1]) : null;
                    return (
                      <React.Fragment key={id}>
                        {prev && (
                          <div className={styles.step}>
                            <ArrowDown size={15} />
                            {prev.parents.includes(id)
                              ? t("parent")
                              : t("child")}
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
                  {t("Show on tree")}
                </button>
              </>
            ) : (
              <p>
                {t(
                  "No connection found. Check the parents recorded in each profile.",
                )}
              </p>
            ))}
        </>
      )}
    </Panel>
  );
}
export function History({
  initialFile,
  tree,
  commit,
  close,
}: {
  initialFile: File | null;
  tree: FamilyTree;
  commit: (tree: FamilyTree) => void;
  close: () => void;
}) {
  const { t, count, lang, errorText } = useLanguage();

  const [rows, list] = useState<Awaited<ReturnType<typeof versions>> | null>(
      null,
    ),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [file, choose] = useState<File | null>(initialFile);
  useEffect(() => {
    versions()
      .then(list)
      .catch(() => fail(t("Local history unavailable.")));
  }, [t]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form),
      password = String(data.get("password") ?? "");
    fail("");
    wait(true);
    try {
      if (file) {
        const next = restore(await unlock(file, password));
        if (
          confirm(
            t("Replace the current tree with {title} ({count})?", {
              title: next.title,
              count: count(next.people.length, "people"),
            }),
          )
        )
          commit(next);
      } else {
        if (password !== data.get("repeat"))
          throw Error(t("Passwords do not match."));
        const url = URL.createObjectURL(
          await lock(await backup(tree), password),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download =
          "Kinora-" + new Date().toISOString().slice(0, 10) + ".kinora";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        form.reset();
      }
    } catch (err) {
      fail(errorText(err instanceof Error ? err.message : String(err)));
    } finally {
      wait(false);
    }
  }
  return (
    <Panel title={t("Backups")} close={close}>
      <h3>{t("Encrypted file")}</h3>
      <p>
        {t(
          "Keep a copy outside this browser. You’ll need the password to restore it. Regular JSON exports are unencrypted.",
        )}
      </p>
      <form onSubmit={submit} key={file?.name || "new"}>
        {file && (
          <div>
            {file.name}{" "}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                fail("");
                choose(null);
              }}
            >
              {t("Cancel restore")}
            </button>
          </div>
        )}
        <label>
          {t("Password")}
          <input
            required
            name="password"
            type="password"
            minLength={file ? 1 : 10}
            placeholder={
              file ? t("Backup password") : t("At least 10 characters")
            }
            autoComplete={file ? "current-password" : "new-password"}
          />
        </label>
        {!file && (
          <label>
            {t("Confirm password")}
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
            ? t("Working…")
            : file
              ? t("Restore backup")
              : t("Download encrypted backup")}
        </button>
      </form>
      {!file && (
        <label>
          {t("Restore an encrypted file")}
          <input
            type="file"
            accept=".kinora,.bloodline"
            onChange={(e) => choose(e.target.files?.[0] ?? null)}
          />
        </label>
      )}
      <h3>{t("Local history")}</h3>
      <p>
        {t(
          "The last 20 versions before changes stay in this browser, unencrypted. Clearing site data removes them.",
        )}
      </p>
      {rows === null ? (
        <p>{t("Reading history…")}</p>
      ) : rows.length === 0 ? (
        <p>{t("No previous versions yet.")}</p>
      ) : (
        <>
          {rows.map(({ tree: old, time }, i) => (
            <div key={i} className={`row ${styles.version}`}>
              <div>
                {old.title} ({old.people.length})<br />
                <small>{new Date(time).toLocaleString(lang)}</small>
              </div>
              <button
                onClick={() => {
                  if (
                    confirm(
                      t("Restore this version of {title}?", {
                        title: old.title,
                      }),
                    )
                  )
                    commit(old);
                }}
              >
                {t("Restore")}
              </button>
            </div>
          ))}
          <button
            className="delete"
            onClick={async () => {
              if (
                confirm(
                  t(
                    "Permanently remove local backup history? Your current tree stays.",
                  ),
                )
              ) {
                await eraseHistory();
                list([]);
              }
            }}
          >
            {t("Delete local history")}
          </button>
        </>
      )}
    </Panel>
  );
}
