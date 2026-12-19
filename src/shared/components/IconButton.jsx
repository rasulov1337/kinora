import React from "react";

export function IconButton({ label, icon: Icon, onClick, disabled }) {
  return (
    <button
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon />
    </button>
  );
}
