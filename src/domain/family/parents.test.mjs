import test from "node:test";
import assert from "node:assert/strict";
import { parentOptions } from "./parents.mts";
const people = [
  ["Amina", "Rasulova", "1998", []],
  ["Zaur", "Rasulov", "1960", []],
  ["Anna", "Miller", "1958", []],
  ["Ali", "Rasulov", "2021", []],
  ["Child", "Rasulova", "", ["0"]],
  ["Grandchild", "Miller", "", ["4"]],
].map(([first, last, date, parents], i) => ({
  first,
  last,
  date,
  parents,
  id: String(i),
}));
test("Rank surname variants while excluding self, descendants and other parent", () => {
  const options = parentOptions(people, people[0], "2");
  assert.deepEqual(
    options.map((o) => o.person.id),
    ["1", "3"],
  );
  assert.deepEqual(
    options.map((o) => o.suggested),
    [true, false],
  );
  assert.equal(
    parentOptions(people, { ...people[0], last: "" }).some((o) => o.suggested),
    false,
  );
});
test("Search names, aliases, years and clans regardless of surname", () => {
  const family = [
    ...people,
    {
      id: "6",
      first: "Мария",
      last: "Иванова",
      parents: [],
      date: "1970",
      otherNames: "Mária",
      tukhum: "Example",
    },
  ];
  const child = { ...people[0], last: "Иванов" };
  for (const term of ["мария", "Иванов", "Maria", "EXAMPLE 1970"]) {
    const options = parentOptions(family, child, "", term);
    assert.equal(options.length, 1);
    assert.equal(options[0].suggested, true);
  }
  assert.equal(
    parentOptions(family, child, "", "miller anna")[0].person.id,
    "2",
  );
});

test("maiden names appear in searches and match parent surnames", () => {
  const child = { ...people[0], last: "Lee", maidenName: "Rasulova" };
  const parent = { ...people[2], sex: "Female", maidenName: "Rasulova" };
  const [option] = parentOptions([child, parent], child, "", "Anna Rasulov");
  assert.equal(option.full, "Anna Miller [Rasulova]");
  assert.equal(option.suggested, true);
});

import { displayProfiles } from "../people/names.mts";
test("blank surnames follow the paternal line without changing stored names", () => {
  const family = [
    { ...people[0], sex: "Female", last: "", parents: ["2", "1"] },
    { ...people[1], sex: "Male", last: "", parents: ["3"] },
    { ...people[2], sex: "Female" },
    { ...people[3], sex: "Male", last: "Carter" },
  ];
  assert.equal(displayProfiles(family)[0].last, "Carter");
  assert.equal(family[0].last, "");
  family[1].last = "Lee";
  assert.equal(displayProfiles(family)[0].last, "Lee");
  family[0].last = "Smith";
  assert.equal(displayProfiles(family)[0].last, "Smith");
  family[0].last = "";
  family[0].parents = ["2"];
  assert.equal(displayProfiles(family)[0].last, "");
});

test("married surnames follow family changes without rewriting personal names", () => {
  const family = [
    { ...people[0], sex: "Female", last: "" },
    { ...people[1], sex: "Male", last: "Smith", maidenName: "Hidden" },
    { ...people[2], sex: "Female", last: "Lee", parents: ["1"] },
    { ...people[3], sex: "Male", last: "Jones" },
    { ...people[4], sex: "Female", parents: ["2", "3"] },
  ];
  const displayed = displayProfiles(family);
  assert.equal(displayed[1].maidenName, undefined);
  assert.equal(displayed[2].last, "Jones");
  assert.equal(displayed[2].maidenName, "Smith");
  assert.equal(family[2].last, "Lee");
  family[1].last = "Hill";
  family[3].last = "Miller";
  assert.equal(displayProfiles(family)[2].maidenName, "Hill");
  assert.equal(displayProfiles(family)[2].last, "Miller");
  family[2].husbandId = null;
  assert.equal(displayProfiles(family)[2].last, "Lee");
  family.pop();
  family[2].husbandId = "3";
  assert.equal(displayProfiles(family)[2].last, "Miller");
  family[2].maidenName = "West";
  assert.equal(displayProfiles(family)[2].maidenName, "West");
});

test("ethnicity follows only the paternal line through blank generations", () => {
  const family = [
    { ...people[0], sex: "Female", parents: ["2", "1"] },
    { ...people[1], sex: "Male", parents: ["3"] },
    { ...people[2], sex: "Female", ethnicity: "Kumyk" },
    { ...people[3], sex: "Male", ethnicity: "Avar, Lak" },
  ];
  const ethnicity = () => displayProfiles(family)[0].ethnicity;
  assert.equal(displayProfiles(family)[1].ethnicity, "Avar, Lak");
  assert.equal(ethnicity(), "Avar, Lak");
  family[3].ethnicity = "Kumyk, Lak";
  assert.equal(ethnicity(), "Kumyk, Lak");
  assert.equal(family[0].ethnicity, undefined);
  assert.equal(family[1].ethnicity, undefined);
  family[1].ethnicity = "Lak";
  assert.equal(ethnicity(), "Lak");
  family[0].ethnicity = "Kumyk";
  family[1].ethnicity = "Avar";
  assert.equal(ethnicity(), "Kumyk");
  family[0].ethnicity = " ";
  assert.equal(ethnicity(), "Avar");
  family[0].parents = ["2"];
  assert.equal(ethnicity(), undefined);
});

test("tukhum follows the paternal line independently of ethnicity and marriage", () => {
  const family = [
    {
      ...people[0],
      sex: "Female",
      parents: ["2", "1"],
      husbandId: "4",
      ethnicity: "Lak",
    },
    { ...people[1], sex: "Male", parents: ["3"], ethnicity: "Avar" },
    { ...people[2], sex: "Female", tukhum: "Maternal" },
    { ...people[3], sex: "Male", tukhum: "Paternal" },
    { ...people[4], sex: "Male", parents: [], tukhum: "Spouse" },
  ];
  const child = () => displayProfiles(family)[0];
  assert.equal(child().tukhum, "Paternal");
  assert.equal(child().ethnicity, "Lak");
  assert.equal(family[0].tukhum, undefined);
  assert.equal(family[1].tukhum, undefined);
  family[0].parents = ["2"];
  assert.equal(child().tukhum, undefined);
});
