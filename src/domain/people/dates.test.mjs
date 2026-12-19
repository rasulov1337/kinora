import test from "node:test";
import assert from "node:assert/strict";
import { anniversaries } from "./dates.mjs";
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
