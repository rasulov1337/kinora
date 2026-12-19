import styles from "./BirthInput.module.css";
import React from "react";
import { birthParts, birthValue, monthNames } from "@/domain/people/dates.mts";
export function BirthInput({ value, onChange }) {
  const { mode, year, month, day, end } = value;
  function bind(key) {
    return {
      value: value[key],
      onChange: (e) => onChange({ ...value, [key]: e.target.value }),
    };
  }
  function yearInput(key, label) {
    return (
      <label>
        {label}
        <input
          required
          inputMode="numeric"
          pattern="[0-9]{4}"
          placeholder="YYYY"
          maxLength={4}
          {...bind(key)}
        />
      </label>
    );
  }
  return (
    <fieldset name="birth" className={styles.birth}>
      <label>
        Birth date precision
        <select {...bind("mode")}>
          <option value="exact">Exact date</option>
          <option value="birthday">Day and month only</option>
          <option value="month">Month and year</option>
          <option value="year">Year only</option>
          <option value="around">Approximate year</option>
          <option value="range">Year range</option>
          <option value="unknown">Unknown</option>
        </select>
      </label>
      {mode === "exact" && (
        <label>
          Date of birth (optional)
          <input
            type="date"
            max="9999-12-31"
            value={birthValue(value)}
            onChange={(e) =>
              onChange({
                ...value,
                ...birthParts(e.target.value),
                mode: "exact",
              })
            }
          />
        </label>
      )}
      {mode !== "exact" && mode !== "unknown" && (
        <div className="row">
          {["month", "birthday"].includes(mode) && (
            <label>
              Month
              <select aria-label="Month" required {...bind("month")}>
                <option value="">Month</option>
                {monthNames.map((name, i) => (
                  <option key={name} value={String(i + 1).padStart(2, "0")}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {mode === "birthday" ? (
            <label>
              Day
              <select aria-label="Day" required {...bind("day")}>
                <option value="">Day</option>
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i} value={String(i + 1).padStart(2, "0")}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            yearInput("year", mode === "range" ? "From year" : "Birth year")
          )}
          {mode === "range" && yearInput("end", "Through year")}
        </div>
      )}
    </fieldset>
  );
}
