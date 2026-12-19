import styles from "./MapView.module.css";
import viewStyles from "@/features/calendar/FamilyViews.module.css";
import { displayName } from "@/domain/people/names.mjs";
import React, { useEffect, useState, useRef, useMemo } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import atlas from "world-atlas/countries-50m.json";
import { feature } from "topojson-client";
import { cityIndex, locate, splitDateLine } from "./places.mjs";
import { MapPin, Pencil } from "lucide-react";
const countries = feature(atlas, atlas.objects.countries);
for (const country of countries.features)
  country.geometry = splitDateLine(country.geometry);
const labels = {
  birthplace: "Birthplace",
  residence: "Residence",
  deathPlace: "Place of death",
};
export default function MapView({ people, edit, savePin }) {
  const container = useRef(null),
    map = useRef(null);
  const [index, load] = useState(null),
    [filter, choose] = useState("all"),
    [active, select] = useState(null),
    [placing, place] = useState(false),
    [candidate, pin] = useState(null);
  const entries = useMemo(
    () =>
      people.flatMap((p) =>
        Object.keys(labels)
          .filter(
            (k) =>
              (filter === "all" || k === filter) &&
              (k !== "deathPlace" || p.deceased) &&
              p[k]?.trim(),
          )
          .map((k) => {
            const matches = index ? locate(index, p[k]) : [];
            const point =
              p.pins?.[k] ||
              (matches.length === 1 ? matches[0].slice(3) : null);
            return { key: p.id + ":" + k, p, k, point, matches };
          }),
      ),
    [people, index, filter],
  );
  useEffect(() => {
    place(false);
    pin(null);
  }, [people]);
  const sidebar = useRef(null);
  useEffect(() => {
    if (active) sidebar.current.scrollTop = 0;
  }, [active]);
  const selected = entries.find((e) => e.key === active);
  function focus(e) {
    select(e.key);
    place(false);
    pin(null);
    if (e.point)
      map.current.setView(e.point, Math.max(5, map.current.getZoom()), {
        animate: false,
      });
  }
  useEffect(() => {
    fetch("./data/cities.json")
      .then((r) => r.json())
      .then((data) => load(cityIndex(data)))
      .catch(() => load(false));
    const m = (map.current = L.map(container.current, {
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
    L.geoJSON(countries, {
      style: {
        color: "#92aac1",
        weight: 0.8,
        fillColor: "#f7fafc",
        fillOpacity: 1,
      },
      onEachFeature: (f, l) =>
        l.bindTooltip(f.properties.name, { sticky: true }),
    }).addTo(m);
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    const m = map.current,
      layer = L.layerGroup().addTo(m),
      groups = new Map();
    for (const e of entries)
      if (e.point) {
        const key = e.point.join(",");
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(e);
      }
    for (const group of groups.values()) {
      const marker = L.circleMarker(group[0].point, {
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
    const points = entries.filter((e) => e.point).map((e) => e.point);
    if (points.length)
      m.fitBounds(points, { padding: [30, 30], maxZoom: 5, animate: false });
    else m.setView([25, 0], 1);
    return () => layer.remove();
  }, [entries]);
  useEffect(() => {
    if (!placing) return;
    const m = map.current;
    const handler = (e) => {
      if (Math.abs(e.latlng.lng) <= 180)
        pin([e.latlng.lat, e.latlng.lng].map((n) => +n.toFixed(5)));
    };
    m.on("click", handler);
    return () => m.off("click", handler);
  }, [placing]);
  useEffect(() => {
    const point = candidate || selected?.point;
    if (!point) return;
    const layer = L.circleMarker(point, {
      radius: 14,
      color: "#182f68",
      weight: 3,
      fill: false,
      interactive: false,
    }).addTo(map.current);
    return () => layer.remove();
  }, [candidate, selected]);
  return (
    <div className={`${viewStyles.split} ${styles.geography}`}>
      <div className={styles.mapArea}>
        <div
          className={placing ? `${styles.plot} ${styles.placing}` : styles.plot}
          ref={container}
        />
        <small>
          Boundaries by Natural Earth · Cities from{" "}
          <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
            GeoNames
          </a>{" "}
          (filtered, CC BY 4.0) · Leaflet
        </small>
      </div>
      <aside ref={sidebar}>
        <select
          aria-label="Location type"
          value={filter}
          onChange={(e) => {
            choose(e.target.value);
            select(null);
            place(false);
            pin(null);
          }}
        >
          <option value="all">All places</option>
          {Object.entries(labels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <p>
          {index === null
            ? "Loading cities…"
            : index === false
              ? "City index unavailable. Set pins manually."
              : entries.filter((e) => e.point).length +
                " of " +
                entries.length +
                " locations mapped"}
        </p>
        {selected && (
          <div className="result">
            <b>{selected.p[selected.k]}</b>
            <p>
              {displayName(selected.p)} · {labels[selected.k]}
            </p>
            {!selected.point &&
              selected.matches.map(([name, country, state, lat, lng], i) => (
                <button
                  key={i}
                  onClick={() => {
                    pin([lat, lng]);
                    map.current.setView([lat, lng], 5);
                  }}
                >
                  {name}, {state} {country}
                </button>
              ))}
            {placing ? (
              <p>Click the map to set the pin.</p>
            ) : (
              <button
                onClick={() => {
                  place(true);
                  pin(null);
                }}
              >
                <MapPin /> {selected.point ? "Adjust pin" : "Place pin"}
              </button>
            )}
            {candidate && (
              <button
                className="primary"
                onClick={() => savePin(selected, candidate)}
              >
                Save pin
              </button>
            )}
            <button onClick={() => edit(selected.p)}>
              <Pencil /> Edit profile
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
                {displayName(e.p)} · {labels[e.k]}
                {e.point ? "" : " · Needs pin"}
              </small>
            </div>
          </button>
        ))}
        {!entries.length && (
          <p>Add a city and country under Life and heritage in a profile.</p>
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
