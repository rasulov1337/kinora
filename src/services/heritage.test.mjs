import test from "node:test";
import assert from "node:assert/strict";
import { connection, familyScope, lock, unlock } from "./heritage.mjs";
import { restore, backup } from "./transfer.mjs";
const people = [[], [], [0, 1], [0, 1], [2], [3], [5], []].map(
  (parents, i) => ({
    id: String(i),
    first: "A",
    last: "B",
    date: "1950-01-01",
    sex: "Female",
    parents: parents.map(String),
  }),
);
test("relationships and disconnected branches", () => {
  for (const [a, b, label] of [
    [4, 5, "First cousin"],
    [4, 6, "First cousin once removed"],
    [4, 3, "Aunt"],
    [0, 4, "Granddaughter"],
    [4, 0, "Grandmother"],
    [0, 1, "Co-parent"],
    [4, 7, undefined],
  ])
    assert.equal(connection(people, String(a), String(b))?.label, label);
});
test("original export and heritage fields", async () => {
  const old = restore(await backup({ title: "Family", people }));
  assert.equal(old.people.length, 8);
  Object.assign(old.people[0], {
    biography: "Memory",
    date: "",
    deceased: true,
    death: "1990-02-01",
  });
  assert.deepEqual(restore(await backup(old)), old);
});
test("encrypted export rejects wrong password and changes", async () => {
  const file = await lock("family", "example password");
  assert.equal(await unlock(file, "example password"), "family");
  await assert.rejects(unlock(file, "incorrect"));
  await assert.rejects(unlock(file.slice(0, -1), "example password"));
});
import { anniversaries } from "../domain/people/dates.mjs";
import { cityIndex, locate } from "../features/map/places.mjs";
test("Calendar follows leap years, memorials and unknown dates", () => {
  const family = [
    { date: "1960-02-29", deceased: true, death: "2019-03-02" },
    { date: "" },
  ];
  assert.deepEqual(
    anniversaries(family, 2025).map((e) => [e.type, e.day, e.years]),
    [
      ["birthday", 28, 65],
      ["memorial", 2, 6],
    ],
  );
  assert.equal(anniversaries(family, 2016)[0].day, 29);
  assert.equal(anniversaries(family, 1958).length, 0);
});
test("City matches require disambiguation and pins survive export", async () => {
  const index = cityIndex([
    ["London", "GB", "ENG", 51, 0],
    ["London", "CA", "ON", 43, -81],
  ]);
  assert.equal(locate(index, "London").length, 2);
  assert.equal(locate(index, "London, UK").length, 1);
  const family = people.map((p) => ({
    ...p,
    residence: "London",
    pins: { residence: [51, 0] },
  }));
  assert.deepEqual(
    restore(await backup({ title: "Archive", people: family })).people[0].pins,
    family[0].pins,
  );
});
import {
  birthParts,
  birthValue,
  birthOrder,
  birthLabel,
  validateBirth,
} from "../domain/people/dates.mjs";
test("Partial birth dates retain their precision across edits and backups", async () => {
  const dates = [
    "1900-04-23",
    "--02-29",
    "1932-06",
    "1947",
    "~1870",
    "1865/1872",
    "",
  ];
  const family = dates.map((date, i) => ({ ...people[i], date }));
  const copy = restore(await backup({ title: "Family", people: family }));
  assert.deepEqual(
    copy.people.map((p) => birthValue(birthParts(p.date))),
    dates,
  );
  assert.deepEqual(
    copy.people.map((p) => birthLabel(p.date)),
    [
      "Apr 23, 1900",
      "Feb 29",
      "Jun 1932",
      "1947",
      "c. 1870",
      "1865-1872",
      "Birth unknown",
    ],
  );
  assert.deepEqual(
    anniversaries(family, 2025).map((e) => e.years),
    [null, 125],
  );
  assert.ok(birthOrder("1865/1872") < birthOrder("~1870"));
  assert.ok(birthOrder("--02-29") > birthOrder("2020"));
  for (const bad of ["--02-30", "1940/1920", "1940-13", "2025-02-29", "0000"])
    assert.throws(() => validateBirth(bad));
});
test("One name is sufficient in an archive, but blank profiles are rejected", async () => {
  for (const [first, last] of [
    ["River", ""],
    ["", "River"],
  ]) {
    const family = { title: "Family", people: [{ ...people[0], first, last }] };
    const copy = restore(await backup(family));
    assert.equal(copy.people[0].first + copy.people[0].last, "River");
  }
  const empty = {
    title: "Family",
    people: [{ ...people[0], first: " ", last: "" }],
  };
  const raw = await backup(empty);
  assert.throws(() => restore(raw));
});

import { splitDateLine } from "../features/map/places.mjs";
import { feature } from "topojson-client";
import { createRequire } from "node:module";
test("Russian mainland and Wrangel Island stop at both map edges", () => {
  const atlas = createRequire(import.meta.url)(
    "world-atlas/countries-50m.json",
  );
  const countries = feature(atlas, atlas.objects.countries).features;
  for (const [name, extra] of [
    ["Russia", 2],
    ["Fiji", 1],
    ["France", 0],
  ]) {
    const { geometry } = countries.find((c) => c.properties.name === name);
    const result = splitDateLine(geometry);
    assert.equal(
      result.coordinates.length,
      geometry.coordinates.length + extra,
    );
    for (const polygon of result.coordinates)
      for (const ring of polygon) {
        assert.ok(ring.length >= 4);
        assert.deepEqual(ring[0], ring.at(-1));
        assert.ok(
          ring.every(([x], i) => !i || Math.abs(x - ring[i - 1][0]) <= 180),
        );
      }
    if (extra)
      for (const x of [-180, 180])
        assert.ok(
          result.coordinates.some(([ring]) => ring.some((p) => p[0] === x)),
        );
  }
});

test("Tukhum is optional and preserved in family backups", async () => {
  const family = {
    title: "Family",
    people: [{ ...people[0], tukhum: "Тестовый род" }, people[1]],
  };
  const restored = restore(await backup(family));
  assert.equal(restored.people[0].tukhum, "Тестовый род");
  assert.equal(restored.people[1].tukhum, undefined);
  family.people[0].tukhum = 123;
  const invalid = await backup(family);
  assert.throws(() => restore(invalid), /Tukhum/);
});

import { structureOnly } from "../features/export/structure.mjs";
test("Structure-only exports preserve links without private fields or original IDs", async () => {
  const family = [
    {
      ...people[0],
      id: "private-parent",
      photo: "private-photo",
      contact: "private-number",
      first: "private-name",
      maidenName: "private-maiden",
    },
    {
      ...people[1],
      id: "private-child",
      parents: ["private-parent"],
      biography: "private-story",
    },
  ];
  const raw = await backup(structureOnly(family));
  assert.doesNotMatch(raw, /private|1950|Female/);
  const clean = restore(raw);
  assert.equal(clean.title, "Family tree");
  assert.deepEqual(clean.people[1].parents, [clean.people[0].id]);
  assert.equal(family[0].first, "private-name");
});

test("bloodline includes half siblings and cousins without following co-parents", async () => {
  const family = people.concat([
    { ...people[7], id: "8", parents: ["4", "7"] },
    { ...people[7], id: "9", parents: ["7"] },
    { ...people[7], id: "10", parents: ["2", "7"] },
    { ...people[7], id: "11" },
  ]);
  family[4] = { ...family[4], parents: ["2", "11"] };
  const { visible, labels } = familyScope(family, family[4], "Bloodline");
  assert.equal(labels.get("10"), "Half-sister");
  assert.equal(labels.get("6"), "First cousin once removed");
  assert.equal(labels.get("8"), "Daughter");
  assert.ok(!labels.has("7") && !labels.has("9"));
  assert.deepEqual(visible.find((p) => p.id === "8").parents, ["4"]);
  assert.deepEqual(family[8].parents, ["4", "7"]);
  const exported = restore(await backup({ title: "Branch", people: visible }));
  assert.equal(exported.people.length, 10);
});

test("direct views keep the focal person and prune hidden parent links", () => {
  const ancestors = familyScope(people, people[5], "Ancestors");
  assert.deepEqual(
    ancestors.visible.map((p) => p.id),
    ["0", "1", "3", "5"],
  );
  const descendants = familyScope(people, people[3], "Descendants");
  assert.deepEqual(
    descendants.visible.map((p) => p.id),
    ["3", "5", "6"],
  );
  assert.deepEqual(descendants.visible[0].parents, []);
  assert.equal(descendants.labels.get("6"), "Granddaughter");
  assert.equal(familyScope(people, people[7], "Bloodline").visible.length, 1);
});

test("maiden names round-trip independently of aliases", async () => {
  const person = { ...people[0], maidenName: "Carter", otherNames: "Ally" };
  const copy = restore(await backup({ title: "Family", people: [person] }));
  assert.equal(copy.people[0].maidenName, "Carter");
  assert.equal(copy.people[0].otherNames, "Ally");
  person.maidenName = 42;
  const invalid = await backup({ title: "Family", people: [person] });
  assert.throws(() => restore(invalid), /Maiden name/);
});

test("husband selection survives backups and stays out of filtered exports", async () => {
  const wife = { ...people[0], husbandId: "1" };
  const husband = { ...people[1], sex: "Male" };
  const family = { title: "Family", people: [wife, husband] };
  assert.equal(restore(await backup(family)).people[0].husbandId, "1");
  const { visible } = familyScope(family.people, wife, "Bloodline");
  assert.equal(visible.length, 1);
  assert.equal(visible[0].husbandId, null);
  assert.equal(structureOnly(family.people).people[0].husbandId, undefined);
  wife.husbandId = null;
  assert.equal(restore(await backup(family)).people[0].husbandId, null);
  wife.husbandId = "missing";
  const invalid = await backup(family);
  assert.throws(() => restore(invalid), /husband/);
});
