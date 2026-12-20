import test from "node:test";
import assert from "node:assert/strict";
import { formatters } from "./format.mts";
import { messages } from "./messages.mts";
import { familyScope } from "../domain/family/bloodline.mts";
import { connection } from "../domain/family/relationships.mts";

test("Russian and Turkish templates retain all interpolation fields", () => {
  const tokens = (value) => value.match(/\{\w+\}/g)?.sort() ?? [];
  for (const [english, translations] of Object.entries(messages)) {
    assert.equal(translations.length, 2);
    for (const text of translations) {
      assert.ok(text.trim(), english);
      assert.deepEqual(tokens(text), tokens(english), english);
    }
  }
});

test("counts and partial dates respect the selected language", () => {
  const ru = formatters("ru"),
    tr = formatters("tr");
  assert.equal(ru.count(22, "generations"), "22 поколения");
  assert.equal(ru.count(11, "generations"), "11 поколений");
  assert.equal(tr.count(3, "generations"), "3 kuşak");
  assert.equal(tr.birthLabel("~1900"), "yakl. 1900");
  assert.equal(ru.birthLabel("1900/1910"), "1900-1910");
  assert.match(ru.birthLabel("--02-29"), /29 фев/);
  assert.equal(tr.birthLabel("2000-05-06"), "6 May 2000");
  assert.equal(
    ru.errorText("Invalid Ethnicity"),
    "Неверное значение: Этническая принадлежность",
  );
});
test("translated kinship is shared by the graph and relationship finder", () => {
  const people = [
    { id: "a", sex: "Male", parents: [] },
    { id: "b", sex: "Female", parents: ["a"] },
  ];
  for (const [lang, father, daughter] of [
    ["ru", "Отец", "Дочь"],
    ["tr", "Baba", "Kız"],
  ]) {
    const { relationship, t } = formatters(lang);
    const { labels } = familyScope(
      people,
      people[1],
      "Ancestors",
      relationship,
      t("Focus"),
    );
    assert.equal(labels.get("a"), father);
    assert.equal(connection(people, "a", "b", relationship).label, daughter);
  }
});
