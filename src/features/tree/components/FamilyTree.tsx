import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import styles from "./FamilyTree.module.css";
import React from "react";
import { ReactFlow, useViewport } from "@xyflow/react";
import { TreeDeciduous } from "lucide-react";
import { PersonNode } from "./PersonNode.tsx";
import { TreeConnections } from "./TreeConnections.tsx";

import type { FamilyNode } from "./PersonNode.tsx";
import type { Connections } from "./TreeConnections.tsx";
const nodeTypes = { person: PersonNode };

export function FamilyTree({
  canvas,
  nodes,
  links,
  junctions,
  hidden,
  focusPerson,
}: Connections & {
  canvas: React.Ref<HTMLElement>;
  nodes: FamilyNode[];
  focusPerson: (id: string | null) => void;
}) {
  const { t } = useLanguage();

  const { zoom } = useViewport();
  return (
    <main
      ref={canvas}
      className={[
        styles.canvas,
        zoom < 0.48 && styles.overview,
        hidden && styles.privateCanvas,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <ReactFlow<FamilyNode>
        style={{
          background: "var(--canvas)",
          ["--xy-background-color" as string]: "var(--canvas)",
        }}
        nodes={nodes}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        minZoom={0.03}
        onPaneClick={() => focusPerson(null)}
      >
        <TreeConnections
          links={links}
          junctions={junctions}
          hidden={hidden}
          zoom={zoom}
        />
      </ReactFlow>
      {!nodes.length && (
        <div className={styles.empty}>
          <TreeDeciduous size={44} />
          <h2>{t("Start your family tree")}</h2>
          <p>
            {t("Choose Add person to begin, or import a Kinora JSON file.")}
          </p>
        </div>
      )}
    </main>
  );
}
