import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import type { FamilyTree } from "@/domain/people/person.mts";
import React from "react";

export function ClearTreeDialog({
  title,
  people,
  onCancel,
  onClear,
}: FamilyTree & { onClear: () => void; onCancel: () => void }) {
  const { t, count } = useLanguage();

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
      <h2 id="clearTitle">{t("Clear “{title}”?", { title })}</h2>
      <div id="clearDescription">
        <p>
          {t(
            "This removes {count}, their photos, notes and relationships from the current tree.",
            { count: count(people.length, "people") },
          )}
        </p>
        <p>
          {t(
            "You can undo this before reloading. Saved backups and local history will remain.",
          )}
        </p>
      </div>
      <div className="row">
        <button autoFocus onClick={onCancel}>
          {t("Cancel")}
        </button>
        <button className="confirmClear" onClick={onClear}>
          {t("Clear tree")}
        </button>
      </div>
    </dialog>
  );
}
