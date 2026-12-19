import styles from "./FamilyTree.module.css";
import React from "react";
import { Portrait } from "@/shared/components/Portrait.jsx";
import { dateLabel } from "@/domain/people/dates.mjs";
import { displayName as name } from "@/domain/people/names.mjs";
import { Mars, Venus } from "lucide-react";

export function PersonNode({ data: { p, open, number, label } }) {
  if (number)
    return (
      <div
        className={styles.privateNode}
        aria-label={"Person " + number}
        role="img"
      >
        <span>{number}</span>
      </div>
    );
  const Icon = p.sex === "Male" ? Mars : p.sex === "Female" ? Venus : null;
  return (
    <button
      aria-label={[name(p), label, dateLabel(p)].filter(Boolean).join(", ")}
      aria-description={"Edit person, " + p.sex}
      title={"Edit " + name(p) + (label ? " · " + label : "")}
      className={`${styles.card} nodrag nopan ${styles[p.sex] || ""}`}
      onClick={() => open(p)}
    >
      <Portrait p={p} />
      <span aria-hidden="true" className={styles.shortName}>
        {p.first || p.last}
      </span>
      <span className={styles.bio}>
        <strong>{[p.first, p.last].filter(Boolean).join(" ")}</strong>
        {p.maidenName && (
          <span className={styles.maidenName}>[{p.maidenName}]</span>
        )}
        <small className={label ? styles.kinLabel : ""}>
          {label || dateLabel(p)}
        </small>
      </span>

      {Icon && <Icon className={styles.sex} size={17} strokeWidth={2} />}
    </button>
  );
}
