import { validateBirth, earliestBirth } from "./dates.mjs";
export const fields = {
  tukhum: "Tukhum (clan)",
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
export function profile(p) {
  validateBirth(p.date);
  const result = {};
  for (const key of Object.keys(fields)) {
    if (p[key] !== undefined && typeof p[key] !== "string")
      throw Error("Invalid " + fields[key]);
    if (p[key]) result[key] = p[key];
  }
  for (const key of ["birthplace", "residence", "deathPlace"]) {
    const point = p.pins?.[key];
    if (!point || !p[key]) continue;
    if (
      !Array.isArray(point) ||
      point.length !== 2 ||
      !point.every(Number.isFinite) ||
      Math.abs(point[0]) > 90 ||
      Math.abs(point[1]) > 180
    )
      throw Error("Invalid location pin.");
    (result.pins ??= {})[key] = point;
  }
  if (p.deceased === true) result.deceased = true;
  if (
    result.death &&
    (!result.deceased ||
      !/^\d{4}-\d\d-\d\d$/.test(result.death) ||
      isNaN(Date.parse(result.death)) ||
      !new Date(result.death).toISOString().startsWith(result.death) ||
      result.death < earliestBirth(p.date))
  )
    throw Error("Check the date of death. It cannot precede birth.");
  return result;
}
