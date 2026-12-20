import type { BirthParts } from "@/domain/people/dates.mts";
import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import styles from "./BirthInput.module.css";

import { birthParts, birthValue } from "@/domain/people/dates.mts";
export function BirthInput({
  value,
  onChange,
}: {
  value: BirthParts;
  onChange: (next: BirthParts) => void;
}) {
  const { t, months: monthNames } = useLanguage();

  const { mode } = value;
  function bind(key: keyof BirthParts) {
    return {
      value: value[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        onChange({ ...value, [key]: e.target.value }),
    };
  }
  function yearInput(key: keyof BirthParts, label: string) {
    return (
      <label>
        {label}
        <input
          required
          inputMode="numeric"
          pattern="[0-9]{4}"
          placeholder={t("YYYY")}
          maxLength={4}
          {...bind(key)}
        />
      </label>
    );
  }
  return (
    <fieldset name="birth" className={styles.birth}>
      <label>
        {t("Birth date precision")}
        <select {...bind("mode")}>
          <option value="exact">{t("Exact date")}</option>
          <option value="birthday">{t("Day and month only")}</option>
          <option value="month">{t("Month and year")}</option>
          <option value="year">{t("Year only")}</option>
          <option value="around">{t("Approximate year")}</option>
          <option value="range">{t("Year range")}</option>
          <option value="unknown">{t("Unknown")}</option>
        </select>
      </label>
      {mode === "exact" && (
        <label>
          {t("Date of birth (optional)")}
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
              {t("Month")}
              <select aria-label={t("Month")} required {...bind("month")}>
                <option value="">{t("Month")}</option>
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
              {t("Day")}
              <select
                name="day"
                aria-label={t("Day")}
                required
                {...bind("day")}
              >
                <option value="">{t("Day")}</option>
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i} value={String(i + 1).padStart(2, "0")}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            yearInput(
              "year",
              mode === "range" ? t("From year") : t("Birth year"),
            )
          )}
          {mode === "range" && yearInput("end", t("Through year"))}
        </div>
      )}
    </fieldset>
  );
}
