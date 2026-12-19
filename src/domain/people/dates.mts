import type { Person } from "./person.mts";
export function anniversaries(people: Person[], year: number) {
  const events = [];
  for (const person of people) {
    for (const type of ["birthday", "memorial"] as const) {
      const date =
        type === "birthday" ? person.date : person.deceased && person.death;
      if (!date) continue;
      const parts = birthParts(date);
      if (!parts.day) continue;
      const original = Number(parts.year),
        month = Number(parts.month),
        day = Number(parts.day);
      if (original > year) continue;
      const leap =
        month === 2 && day === 29 && new Date(year, 2, 0).getDate() === 28;
      events.push({
        person,
        type,
        date,
        month,
        day: leap ? 28 : day,
        leap,
        years: original ? year - original : null,
      });
    }
  }
  return events.sort(
    (a, b) =>
      a.month - b.month ||
      a.day - b.day ||
      a.person.last.localeCompare(b.person.last),
  );
}

export interface BirthParts {
  mode:
    "unknown" | "exact" | "birthday" | "month" | "year" | "around" | "range";
  year: string;
  month: string;
  day: string;
  end: string;
}

// Exact dates retain their original ISO representation. Partial dates never
// acquire an invented day or year, even when used for sorting.
export function birthParts(date: string): BirthParts {
  if (!date) return { mode: "unknown", year: "", month: "", day: "", end: "" };
  const [start, end = ""] = date.replace(/^~/, "").split("/");
  const [year, month = "", day = ""] = start.replace(/^--/, "-").split("-");
  const mode = end
    ? "range"
    : date.startsWith("~")
      ? "around"
      : !year
        ? "birthday"
        : day
          ? "exact"
          : month
            ? "month"
            : "year";
  return { mode, year, month, day, end };
}
export function birthValue({ mode, year, month, day, end }: BirthParts) {
  switch (mode) {
    case "exact":
      return year && month && day ? [year, month, day].join("-") : "";
    case "birthday":
      return "--" + month + "-" + day;
    case "month":
      return year + "-" + month;
    case "year":
      return year;
    case "around":
      return "~" + year;
    case "range":
      return year + "/" + end;
    default:
      return "";
  }
}
export function validateBirth(date: unknown): asserts date is string {
  if (date === "") return;
  if (
    typeof date !== "string" ||
    !/^(?:\d{4}(?:-\d{2}(?:-\d{2})?|\/\d{4})?|~\d{4}|--\d{2}-\d{2})$/.test(date)
  )
    throw Error("Check the birth date or year.");
  const { year, month, day, end } = birthParts(date);
  if (year === "0000" || end === "0000")
    throw Error("Enter a year from 1 to 9999.");
  if (end && end < year)
    throw Error("The end year cannot be earlier than the start year.");
  const check = [year || "2000", month || "01", day || "01"].join("-");
  if (
    isNaN(Date.parse(check)) ||
    !new Date(check).toISOString().startsWith(check)
  )
    throw Error("Enter a valid birth date.");
}
export function birthOrder(date: string) {
  const { year, month, day } = birthParts(date);
  return [year || "9999", month || "13", day || "32"].join("-");
}
export function earliestBirth(date: string) {
  const { mode, year, month, day } = birthParts(date);
  if (!year || mode === "around") return "";
  return [year, month || "01", day || "01"].join("-");
}
export const monthNames = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleString("en-US", { month: "long" }),
);
export function birthLabel(date: string) {
  const { mode, year, month, day, end } = birthParts(date);
  const m = monthNames[Number(month) - 1]?.slice(0, 3);
  switch (mode) {
    case "exact":
      return m + " " + Number(day) + ", " + year;
    case "birthday":
      return m + " " + Number(day);
    case "month":
      return m + " " + year;
    case "year":
      return year;
    case "range":
      return year + "-" + end;
    case "around":
      return "c. " + year;
    default:
      return "Birth unknown";
  }
}
export function dateLabel(p: Person) {
  if (!p.deceased) return birthLabel(p.date);
  const born = p.date
    ? birthParts(p.date).mode === "exact"
      ? p.date.slice(0, 4)
      : birthLabel(p.date)
    : "?";
  return born + " · " + (p.death ? "d. " + p.death.slice(0, 4) : "Deceased");
}
