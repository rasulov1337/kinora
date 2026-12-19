import styles from "./FamilyTree.module.css";
import React from "react";
import { ReactFlow, useViewport } from "@xyflow/react";
import { TreeDeciduous } from "lucide-react";
import { PersonNode } from "./PersonNode.jsx";
import { TreeConnections } from "./TreeConnections.jsx";

const nodeTypes = { person: PersonNode };

export function FamilyTree({
  canvas,
  nodes,
  links,
  junctions,
  hidden,
  focusPerson,
}) {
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
          <h2>Start your family tree</h2>
          <p>Choose Add person to begin, or import a Kinora JSON file.</p>
        </div>
      )}
    </main>
  );
}
