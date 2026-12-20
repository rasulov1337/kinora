import type { Person, Place } from "@/domain/people/person.mts";
import type { Topology, GeometryCollection } from "topojson-specification";
import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import styles from "./MapView.module.css";
import viewStyles from "@/features/calendar/FamilyViews.module.css";
import { displayName } from "@/domain/people/names.mts";
import { useEffect, useState, useRef, useMemo } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import atlas from "world-atlas/countries-50m.json";
import { feature } from "topojson-client";
import { cityIndex, locate, splitDateLine } from "./places.mts";
import { MapPin, Pencil } from "lucide-react";
const world = atlas as unknown as Topology<{ countries: GeometryCollection }>;
const countries = feature(world, world.objects.countries);
for (const country of countries.features)
  country.geometry = splitDateLine(country.geometry);
const labels = {
  birthplace: "Birthplace",
  residence: "Residence",
  deathPlace: "Place of death",
};
type Point = [number, number];
export interface MapProps {
  people: Person[];
  edit: (person: Person) => void;
  savePin: (entry: { p: Person; k: Place }, point: Point) => void;
}
export default function MapView({ people, edit, savePin }: MapProps) {
  const { t, lang } = useLanguage();

  const container = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null);
  const [index, load] = useState<ReturnType<typeof cityIndex> | false | null>(
      null,
    ),
    [filter, choose] = useState("all"),
    [active, select] = useState<string | null>(null),
    [placing, place] = useState(false),
    [candidate, pin] = useState<Point | null>(null);
  const entries = useMemo(
    () =>
      people.flatMap((p) =>
        (Object.keys(labels) as Place[])
          .filter(
            (k) =>
              (filter === "all" || k === filter) &&
              (k !== "deathPlace" || p.deceased) &&
              p[k]?.trim(),
          )
          .map((k) => {
            const matches = index ? locate(index, p[k]!) : [];
            const point: Point | null =
              p.pins?.[k] ||
              (matches.length === 1 ? [matches[0][3], matches[0][4]] : null);
            return { key: p.id + ":" + k, p, k, point, matches };
          }),
      ),
    [people, index, filter],
  );
  useEffect(() => {
    place(false);
    pin(null);
  }, [people]);
  const sidebar = useRef<HTMLElement>(null);
  useEffect(() => {
    if (active && sidebar.current) sidebar.current.scrollTop = 0;
  }, [active]);
  const selected = entries.find((e) => e.key === active);
  function focus(e: (typeof entries)[number]) {
    select(e.key);
    place(false);
    pin(null);
    if (e.point && map.current)
      map.current.setView(e.point, Math.max(5, map.current.getZoom()), {
        animate: false,
      });
  }
  useEffect(() => {
    if (!container.current) return;
    fetch("./data/cities.json")
      .then((r) => r.json())
      .then((data) => load(cityIndex(data)))
      .catch(() => load(false));
    const m = (map.current = L.map(container.current, {
      zoomControl: false,
      minZoom: 1,
      maxZoom: 12,
      zoomSnap: 0.25,
      zoomAnimation: false,
      fadeAnimation: false,
      attributionControl: false,
      maxBounds: [
        [-88, -195],
        [88, 195],
      ],
    }).setView([25, 0], 1));
    L.control
      .zoom({ zoomInTitle: t("Zoom in"), zoomOutTitle: t("Zoom out") })
      .addTo(m);
    const regions = new Intl.DisplayNames(lang, {
      type: "region",
      fallback: "none",
    });
    L.geoJSON(countries, {
      style: {
        color: "#92aac1",
        weight: 0.8,
        fillColor: "#f7fafc",
        fillOpacity: 1,
      },
      onEachFeature: (f, l) => {
        // World Atlas stores numeric region codes. Intl resolves them to ISO codes.
        const code = f.id && new Intl.Locale("und-" + f.id).region;
        const name = code && lang !== "en" ? regions.of(code) : undefined;
        l.bindTooltip(name || t(f.properties.name), { sticky: true });
      },
    }).addTo(m);
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      m.remove();
    };
  }, [lang, t]);
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const layer = L.layerGroup().addTo(m),
      groups = new Map<string, typeof entries>();
    for (const e of entries)
      if (e.point) {
        const key = e.point.join(",");
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(e);
      }
    for (const group of groups.values()) {
      const marker = L.circleMarker(group[0].point!, {
        radius: 9,
        weight: 2,
        color: "#fff",
        fillColor: "#265bd1",
        fillOpacity: 1,
      }).addTo(layer);
      const content = document.createElement("div");
      for (const { p, k } of group) {
        const line = document.createElement("div");
        line.textContent = displayName(p) + " · " + p[k];
        content.append(line);
      }
      const title = document.createElement("span");
      title.textContent =
        group[0].p[group[0].k] +
        (group.length > 1 ? " (" + group.length + ")" : "");
      marker.bindTooltip(title, { direction: "top", offset: [0, -10] });
      marker.bindPopup(content).on("click", () => {
        select(group[0].key);
        place(false);
        pin(null);
      });
    }
    const points = entries.map((e) => e.point).filter((p) => p !== null);
    if (points.length)
      m.fitBounds(points, { padding: [30, 30], maxZoom: 5, animate: false });
    else m.setView([25, 0], 1);
    return () => {
      layer.remove();
    };
  }, [entries, lang]);
  useEffect(() => {
    if (!placing) return;
    const m = map.current;
    if (!m) return;
    const handler = (e: L.LeafletMouseEvent) => {
      if (Math.abs(e.latlng.lng) <= 180)
        pin([+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)]);
    };
    m.on("click", handler);
    return () => {
      m.off("click", handler);
    };
  }, [placing]);
  useEffect(() => {
    const point = candidate || selected?.point;
    if (!point || !map.current) return;
    const layer = L.circleMarker(point, {
      radius: 14,
      color: "#182f68",
      weight: 3,
      fill: false,
      interactive: false,
    }).addTo(map.current);
    return () => {
      layer.remove();
    };
  }, [candidate, selected]);
  return (
    <div className={`${viewStyles.split} ${styles.geography}`}>
      <div className={styles.mapArea}>
        <div
          className={placing ? `${styles.plot} ${styles.placing}` : styles.plot}
          ref={container}
        />
        <small>
          {t("Boundaries by Natural Earth · Cities from")}{" "}
          <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
            GeoNames
          </a>{" "}
          {t("(filtered, CC BY 4.0) · Leaflet")}
        </small>
      </div>
      <aside ref={sidebar}>
        <select
          aria-label={t("Location type")}
          value={filter}
          onChange={(e) => {
            choose(e.target.value);
            select(null);
            place(false);
            pin(null);
          }}
        >
          <option value="all">{t("All places")}</option>
          {Object.entries(labels).map(([k, v]) => (
            <option key={k} value={k}>
              {t(v)}
            </option>
          ))}
        </select>
        <p>
          {index === null
            ? t("Loading cities…")
            : index === false
              ? t("City index unavailable. Set pins manually.")
              : t("{mapped} of {total} locations mapped", {
                  mapped: entries.filter((e) => e.point).length,
                  total: entries.length,
                })}
        </p>
        {selected && (
          <div className="result">
            <b>{selected.p[selected.k]}</b>
            <p>
              {displayName(selected.p)} · {t(labels[selected.k])}
            </p>
            {!selected.point &&
              selected.matches.map(([name, country, state, lat, lng], i) => (
                <button
                  key={i}
                  onClick={() => {
                    pin([lat, lng]);
                    map.current?.setView([lat, lng], 5);
                  }}
                >
                  {name}, {state} {country}
                </button>
              ))}
            {placing ? (
              <p>{t("Click the map to set the pin.")}</p>
            ) : (
              <button
                onClick={() => {
                  place(true);
                  pin(null);
                }}
              >
                <MapPin /> {selected.point ? t("Adjust pin") : t("Place pin")}
              </button>
            )}
            {candidate && (
              <button
                className="primary"
                onClick={() => savePin(selected, candidate)}
              >
                {t("Save pin")}
              </button>
            )}
            <button onClick={() => edit(selected.p)}>
              <Pencil /> {t("Edit profile")}
            </button>
          </div>
        )}
        {entries.map((e) => (
          <button
            key={e.key}
            aria-pressed={active === e.key}
            className={viewStyles.event}
            onClick={() => focus(e)}
          >
            <MapPin />
            <div>
              {e.p[e.k]}
              <small>
                {displayName(e.p)} · {t(labels[e.k])}
                {e.point ? "" : " " + t("· Needs pin")}
              </small>
            </div>
          </button>
        ))}
        {!entries.length && (
          <p>
            {t("Add a city and country under Life and heritage in a profile.")}
          </p>
        )}
        {people
          .filter((p) => !entries.some((e) => e.p === p))
          .map((p) => (
            <button
              key={p.id}
              className={viewStyles.event}
              onClick={() => edit(p)}
            >
              <Pencil /> {displayName(p)}
            </button>
          ))}
      </aside>
    </div>
  );
}
