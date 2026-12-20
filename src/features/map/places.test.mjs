import test from "node:test";
import assert from "node:assert/strict";
import { cityIndex, locate, splitDateLine } from "./places.mts";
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

test("country names match saved places regardless of interface language", () => {
  const index = cityIndex([
    ["İstanbul", "TR", "34", 41, 29],
    ["Moscow", "RU", "48", 56, 38],
  ]);
  for (const name of ["Türkiye", "Турция", "TR"])
    assert.equal(locate(index, "Istanbul, " + name).length, 1);
  for (const name of ["Россия", "Rusya", "Russia"])
    assert.equal(locate(index, "Moscow, " + name).length, 1);
});
