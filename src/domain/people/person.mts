import type { fields } from "./validation.mts";

export type Sex = "Male" | "Female" | "Unspecified";
export type Place = "birthplace" | "residence" | "deathPlace";
export type Profile = Partial<Record<keyof typeof fields, string>> & {
  pins?: Partial<Record<Place, [number, number]>>;
  deceased?: boolean;
};

export interface Person extends Profile {
  id: string;
  first: string;
  last: string;
  date: string;
  sex: Sex;
  parents: string[];
  photo?: string;
  // Missing uses automatic selection. Null explicitly disables it.
  husbandId?: string | null;
}

export interface FamilyTree {
  title: string;
  people: Person[];
}
