import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import { ViewSwitch } from "@/shared/components/ViewSwitch.tsx";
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
  const { t } = useLanguage();

  return (
    <div
      className={
        hidden ? `${styles.viewBar} ${styles.privateBar}` : styles.viewBar
      }
      role="group"
      aria-label={t("Family view")}
    >
      <select
        aria-label={t("View relatives")}
        value={view.mode}
        onChange={(e) => changeView(view.id, e.target.value as FamilyMode)}
      >
        <option value="Bloodline">{t("Bloodline")}</option>
        <option value="Ancestors">{t("Ancestors")}</option>
        <option value="Descendants">{t("Descendants")}</option>
      </select>
      {!hidden && (
        <ViewSwitch
          checked={showLabels}
          onToggle={() => setShowLabels(!showLabels)}
        >
          <span className={styles.full}>{t("Relationship labels")}</span>
          <span className={styles.short}>{t("Labels")}</span>
        </ViewSwitch>
      )}
      <button onClick={() => changeView(null)}>
        <X size={16} /> {t("Exit view")}
      </button>
    </div>
  );
}
