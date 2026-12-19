import styles from "./TreeControls.module.css";
import React from "react";
import { IconButton } from "@/shared/components/IconButton.tsx";
import { Maximize, Minus, Plus, Undo2, Redo2 } from "lucide-react";
import { useReactFlow, useViewport } from "@xyflow/react";

export function TreeControls({
  hidden,
  undo,
  redo,
  home,
}: {
  hidden: boolean;
  undo?: () => void;
  redo?: () => void;
  home: () => void;
}) {
  const flow = useReactFlow();
  const { zoom } = useViewport();
  return (
    <footer
      className={
        hidden
          ? `${styles.controls} ${styles.privateControls}`
          : styles.controls
      }
    >
      {!hidden && (
        <section aria-label="Tree controls">
          <IconButton
            label="Undo"
            icon={Undo2}
            onClick={undo}
            disabled={!undo}
          />
          <IconButton
            label="Redo"
            icon={Redo2}
            onClick={redo}
            disabled={!redo}
          />
        </section>
      )}
      <section aria-label="Zoom controls">
        <IconButton
          label="Zoom out"
          icon={Minus}
          onClick={() => flow.zoomOut()}
        />
        <small>{Math.round(zoom * 100)}%</small>
        <IconButton label="Zoom in" icon={Plus} onClick={() => flow.zoomIn()} />
        <i />
        <button title="Fit tree" onClick={home}>
          <Maximize />
          Fit
        </button>
      </section>
    </footer>
  );
}
