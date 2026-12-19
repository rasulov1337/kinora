// Compact GeoNames data via all-the-cities, CC BY 4.0.
const cities = require("all-the-cities")
  .filter((c) => c.population >= 15000 || c.featureCode === "PPLC")
  .sort((a, b) => b.population - a.population)
  .map((c) => [
    c.name,
    c.country,
    c.adminCode,
    ...c.loc.coordinates.reverse().map((x) => +x.toFixed(4)),
  ]);
require("node:fs").writeFileSync(
  "public/data/cities.json",
  JSON.stringify(cities),
);
