import type { FamilyTree, Sex } from "../domain/people/person.mts";
export const demoFamily: FamilyTree = {
  title: "Bennett Family",
  people: (
    [
      ["Arthur", "Bennett", "1942-04-12", "Male"],
      ["Eleanor", "Bennett", "1945-09-23", "Female"],
      ["James", "Bennett", "1968-03-15", "Male", ["0", "1"]],
      ["Sarah", "Bennett", "1970-06-08", "Female"],
      ["Olivia", "Carter", "1973-11-21", "Female", ["0", "1"]],
      ["Daniel", "Carter", "1974-02-17", "Male"],
      ["Emma", "Bennett", "1995-07-05", "Female", ["2", "3"]],
      ["Noah", "Bennett", "1998-10-19", "Male", ["2", "3"]],
      ["Ava", "Carter", "2001-05-14", "Female", ["4", "5"]],
    ] satisfies [string, string, string, Sex, string[]?][]
  ).map(([first, last, date, sex, parents = []], i) => ({
    first,
    last,
    date,
    sex,
    parents,
    id: String(i),
    birthplace: [
      "London, UK",
      "Edinburgh, UK",
      "London, UK",
      "Paris, France",
      "Manchester, UK",
      "Dublin, Ireland",
      "Toronto, Canada",
      "Toronto, Canada",
      "Boston, MA, USA",
    ][i],
    ...(i === 0
      ? { deceased: true, death: "2018-08-17", deathPlace: "Bath, UK" }
      : {}),
    photo: "/" + i + ".jpg",
  })),
};
