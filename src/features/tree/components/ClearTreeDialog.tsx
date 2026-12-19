import type { FamilyTree } from "@/domain/people/person.mts";
import React from "react";

export function ClearTreeDialog({
  title,
  people,
  onCancel,
  onClear,
}: FamilyTree & { onClear: () => void; onCancel: () => void }) {
  return (
    <dialog
      className="clearDialog"
      aria-labelledby="clearTitle"
      aria-describedby="clearDescription"
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={onCancel}
    >
      <h2 id="clearTitle">Clear “{title}”?</h2>
      <div id="clearDescription">
        <p>
          This removes{" "}
          {people.length === 1
            ? "1 person"
            : "all " + people.length + " people"}
          , their photos, notes and relationships from the current tree.
        </p>
        <p>
          You can undo this before reloading. Saved backups and local history
          will remain.
        </p>
      </div>
      <div className="row">
        <button autoFocus onClick={onCancel}>
          Cancel
        </button>
        <button className="confirmClear" onClick={onClear}>
          Clear tree
        </button>
      </div>
    </dialog>
  );
}
