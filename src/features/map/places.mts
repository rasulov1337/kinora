import type { Geometry } from "geojson";
type City = [
  name: string,
  country: string,
  state: string,
  lat: number,
  lng: number,
];
type CityIndex = Map<string, City[]>;
const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
const countries = ["en", "ru", "tr"].map(
  (lang) => new Intl.DisplayNames(lang, { type: "region" }),
);
export function cityIndex(cities: City[]) {
  const index: CityIndex = new Map();
  for (const row of cities) {
    const key = normalize(row[0]);
    if (!index.has(key)) index.set(key, []);
    index.get(key)!.push(row);
  }
  return index;
}
export function locate(index: CityIndex, place: string) {
  const [city, ...parts] = normalize(place)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return (index.get(city) || []).filter(([, country, state]) => {
    const names = [
      country,
      state,
      ...countries.map((names) => names.of(country) ?? ""),
      ...(country === "US"
        ? ["USA"]
        : country === "GB"
          ? ["UK", "England", "Scotland", "Wales"]
          : []),
    ]
      .filter(Boolean)
      .map(normalize);
    return parts.every((part) => names.includes(part));
  });
}

// World Atlas joins some coastlines at ±180°. Leaflet draws straight
// segments in projected space, so close each half at its own map edge.
export function splitDateLine(geometry: Geometry) {
  if (geometry.type !== "MultiPolygon") return geometry;
  const coordinates = geometry.coordinates.flatMap((polygon) => {
    const [ring] = polygon;
    if (
      polygon.length !== 1 ||
      !ring.some(([x], i) => i && Math.abs(x - ring[i - 1][0]) > 180)
    )
      return [polygon];
    // The bundled atlas supplies exact crossing points on both shores.
    // Exclude polar rings and shapes that need more general clipping.
    const edge = ring.filter(([x]) => Math.abs(x) === 180);
    const latitudes = [...new Set(edge.map(([, y]) => y))];
    if (latitudes.length !== 2 || ring.some(([, y]) => Math.abs(y) > 85))
      return [polygon];
    const halves = [-1, 1].map((sign) => {
      const part = ring
        .slice(0, -1)
        .filter(([x]) => sign * x > 0 || Math.abs(x) === 180)
        .map(([x, y]) => [Math.abs(x) === 180 ? sign * 180 : x, y])
        .filter(
          ([x, y], i, list) =>
            !i || x !== list[i - 1][0] || y !== list[i - 1][1],
        );
      if (part[0][0] !== part.at(-1)![0] || part[0][1] !== part.at(-1)![1])
        part.push(part[0]);
      return [part];
    });
    return halves;
  });
  return { ...geometry, coordinates };
}
