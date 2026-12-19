import type { ReactNode } from "react";
import styles from "./ViewSwitch.module.css";

export function ViewSwitch({
  checked,
  onToggle,
  children,
  disabled = false,
}: {
  checked: boolean;
  onToggle: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      disabled={disabled}
      className={styles.control}
    >
      {children}
      <span className={styles.track} aria-hidden="true" />
    </button>
  );
}
