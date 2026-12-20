import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import type { Person } from "@/domain/people/person.mts";
import styles from "./FamilyTree.module.css";
import React from "react";
import { Portrait } from "@/shared/components/Portrait.tsx";
import { displayName as name } from "@/domain/people/names.mts";
import { Mars, Venus } from "lucide-react";

import type { Node, NodeProps } from "@xyflow/react";
export type FamilyNode = Node<
  | { number: number }
  | {
      p: Person;
      open: () => void;
      label?: string | false;
      ethnicities?: { text: string; hue: number }[];
    },
  "person"
>;
export function PersonNode({ data }: NodeProps<FamilyNode>) {
  const { t, dateLabel } = useLanguage();

  if ("number" in data)
    return (
      <div
        className={styles.privateNode}
        aria-label={t("Person") + " " + data.number}
        role="img"
      >
        <span>{data.number}</span>
      </div>
    );
  const { p, open, label, ethnicities } = data;
  const Icon = p.sex === "Male" ? Mars : p.sex === "Female" ? Venus : null;
  return (
    <button
      aria-label={[name(p), label, dateLabel(p)].filter(Boolean).join(", ")}
      aria-description={t("Edit person") + ", " + t(p.sex)}
      title={t("Edit") + " " + name(p) + (label ? " · " + label : "")}
      className={`${styles.card} nodrag nopan ${styles[p.sex] || ""}`}
      onClick={() => open()}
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
          {ethnicities?.length
            ? ethnicities.map(({ text, hue }, i) => (
                <React.Fragment key={i}>
                  {i > 0 && ", "}
                  <span
                    className={styles.ethnicity}
                    style={{ "--hue": hue } as React.CSSProperties}
                  >
                    {text}
                  </span>
                </React.Fragment>
              ))
            : label || dateLabel(p)}
        </small>
      </span>

      {Icon && <Icon className={styles.sex} size={17} strokeWidth={2} />}
    </button>
  );
}
