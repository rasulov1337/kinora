import React from "react";
import { Portrait } from "@/shared/components/Portrait.jsx";
import { dateLabel } from "@/domain/people/dates.mjs";
import { displayName as name } from "@/domain/people/names.mjs";
import { Mars, Venus } from "lucide-react";

export function PersonNode({ data: { p, open, number, label } }) {
  if (number)
    return (
      <div className="privateNode" aria-label={"Person " + number} role="img">
        <span>{number}</span>
      </div>
    );
  const Icon = p.sex === "Male" ? Mars : p.sex === "Female" ? Venus : null;
  return (
    <button
      aria-label={[name(p), label, dateLabel(p)].filter(Boolean).join(", ")}
      aria-description={"Edit person, " + p.sex}
      title={"Edit " + name(p) + (label ? " · " + label : "")}
      className={"card nodrag nopan " + p.sex}
      onClick={() => open(p)}
    >
      <Portrait p={p} />
      <span aria-hidden="true" className="shortName">
        {p.first || p.last}
      </span>
      <span className="bio">
        <strong>{[p.first, p.last].filter(Boolean).join(" ")}</strong>
        {p.maidenName && <span className="maidenName">[{p.maidenName}]</span>}
        <small className={label ? "kinLabel" : ""}>
          {label || dateLabel(p)}
        </small>
      </span>

      {Icon && <Icon className="sex" size={17} strokeWidth={2} />}
    </button>
  );
}
