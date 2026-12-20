import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import styles from "./FamilyTree.module.css";
import React from "react";
import { ViewportPortal } from "@xyflow/react";

import type { layout } from "../layout/layout.mts";
export type Connections = Pick<
  ReturnType<typeof layout>,
  "links" | "junctions"
> & { hidden: boolean };
export function TreeConnections({
  links,
  junctions,
  hidden,
  zoom,
}: Connections & { zoom: number }) {
  const { t } = useLanguage();

  return (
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
            hidden
              ? t("Co-parents")
              : t("Parents of") + " " + children.join(", ")
          }
          title={
            hidden
              ? t("Co-parents")
              : t("Parents of") + " " + children.join(", ")
          }
          className={styles.junction}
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
  );
}
