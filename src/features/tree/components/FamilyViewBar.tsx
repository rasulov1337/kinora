import styles from "./FamilyViewBar.module.css";
import React from "react";
import { X } from "lucide-react";

import type { FamilyMode } from "@/domain/family/bloodline.mts";
export function FamilyViewBar({
  view,
  hidden,
  changeView,
  showLabels,
  setShowLabels,
}: {
  view: { id: string; mode: FamilyMode };
  hidden: boolean;
  changeView: (id: string | null, mode?: FamilyMode) => void;
  showLabels: boolean;
  setShowLabels: (value: boolean) => void;
}) {
  return (
    <div
      className={
        hidden ? `${styles.viewBar} ${styles.privateBar}` : styles.viewBar
      }
      role="group"
      aria-label="Family view"
    >
      <select
        aria-label="View relatives"
        value={view.mode}
        onChange={(e) => changeView(view.id, e.target.value as FamilyMode)}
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
  );
}
