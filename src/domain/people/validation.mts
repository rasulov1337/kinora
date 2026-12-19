import type { Profile } from "./person.mts";
import { validateBirth, earliestBirth } from "./dates.mts";
export const fields = {
  tukhum: "Tukhum (clan)",
  ethnicity: "Ethnicity",
  residence: "Residence",
  birthplace: "Birthplace",
  maidenName: "Maiden name",
  otherNames: "Other names",
  heritage: "Ancestry and places lived",
  occupation: "Occupation",
  contact: "Contact details",
  biography: "Biography and memories",
  sources: "Sources and notes",
  death: "Date of death",
  deathPlace: "Place of death",
};
export function profile(p: Record<string, unknown>) {
  const date = p.date;
  validateBirth(date);
  const result: Profile = {};
  for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
    if (p[key] !== undefined && typeof p[key] !== "string")
      throw Error("Invalid " + fields[key]);
    if (p[key]) result[key] = p[key];
  }
  for (const key of ["birthplace", "residence", "deathPlace"] as const) {
    const point =
      p.pins && typeof p.pins === "object" && key in p.pins
        ? (p.pins as Record<string, unknown>)[key]
        : undefined;
    if (!point || !p[key]) continue;
    if (
      !Array.isArray(point) ||
      point.length !== 2 ||
      !point.every(Number.isFinite) ||
      Math.abs(point[0]) > 90 ||
      Math.abs(point[1]) > 180
    )
      throw Error("Invalid location pin.");
    (result.pins ??= {})[key] = [point[0], point[1]];
  }
  if (p.deceased === true) result.deceased = true;
  if (
    result.death &&
    (!result.deceased ||
      !/^\d{4}-\d\d-\d\d$/.test(result.death) ||
      isNaN(Date.parse(result.death)) ||
      !new Date(result.death).toISOString().startsWith(result.death) ||
      result.death < earliestBirth(date))
  )
    throw Error("Check the date of death. It cannot precede birth.");
  return { date, ...result };
}
