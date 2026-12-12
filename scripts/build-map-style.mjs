// Generates public/map/urme-style.json from the OpenFreeMap Liberty style.
// Run with: node scripts/build-map-style.mjs
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const SOURCE = "https://tiles.openfreemap.org/styles/liberty";

const paper = "#F2EDE3";
const water = "#C6D3D0";
const park = "#D3D8BE";
const wood = "#C2CBA9";
const sand = "#E7DDC6";
const residential = "#EBE4D5";
const institutional = "#E4DCCB";
const building = "#E6DECE";
const buildingLine = "#D9CFBA";
const road = "#FBF7EE";
const roadMinor = "#F6F0E4";
const casing = "#D7CCB5";
const rail = "#C4B9A3";
const ink = "#5A5348";
const boundary = "#C8BDA8";
const halo = "#F2EDE3";

const drop = [
  /^natural_earth$/,
  /^poi/,
  /^airport$/,
  /^road_one_way/,
  /^highway-shield/,
  /^road_shield/,
  /^label_country/,
  /^aeroway/,
  /^label_state$/,
  /^road_transit_rail/,
  /^bridge_transit_rail/,
  /^tunnel_transit_rail/,
  /^road-major-rail/,
  /hatching/,
  /^landcover_ice$/,
  /^landcover_wetland$/,
];

function recolor(layer) {
  const paint = layer.paint;
  if (!paint) return;

  const id = layer.id;

  const set = (key, value) => {
    if (key in paint) paint[key] = value;
  };

  if (id === "background") {
    set("background-color", paper);
    return;
  }

  if (/water|waterway/.test(id)) {
    set("fill-color", water);
    set("line-color", water);
    return;
  }

  if (/^park|park_outline|landcover_grass|landuse_pitch|landuse_track/.test(id)) {
    set("fill-color", park);
    set("line-color", "#B9C29E");
    set("fill-outline-color", "#B9C29E");
    return;
  }

  if (/landcover_wood/.test(id)) {
    set("fill-color", wood);
    return;
  }

  if (/landcover_sand/.test(id)) {
    set("fill-color", sand);
    return;
  }

  if (/landuse_residential/.test(id)) {
    set("fill-color", residential);
    return;
  }

  if (/landuse_(cemetery|hospital|school)/.test(id)) {
    set("fill-color", institutional);
    return;
  }

  if (/^building/.test(id)) {
    set("fill-color", building);
    set("fill-outline-color", buildingLine);
    return;
  }

  if (/rail/.test(id)) {
    set("line-color", rail);
    return;
  }

  if (/boundary/.test(id)) {
    set("line-color", boundary);
    return;
  }

  if (/casing/.test(id)) {
    set("line-color", casing);
    return;
  }

  if (/^(road|bridge|tunnel)_/.test(id)) {
    set("line-color", /minor|service_track|path|pedestrian|link/.test(id) ? roadMinor : road);
    return;
  }

  if (layer.type === "symbol") {
    set("text-color", ink);
    set("text-halo-color", halo);
    set("icon-color", ink);
  }
}

function russianLabels(layer) {
  if (layer.type !== "symbol" || !layer.layout?.["text-field"]) return;

  layer.layout["text-field"] = [
    "coalesce",
    ["get", "name:ru"],
    ["get", "name"],
  ];
}

const response = await fetch(SOURCE);

if (!response.ok) {
  throw new Error(`Style request failed: ${response.status}`);
}

const style = await response.json();

style.name = "Urme paper";
style.layers = style.layers
  .filter((layer) => !drop.some((pattern) => pattern.test(layer.id)))
  .map((layer) => {
    russianLabels(layer);
    recolor(layer);
    return layer;
  });

// Keep only the OpenFreeMap vector source; the raster relief is dropped.
delete style.sources.ne2_shaded;
delete style.sprite;

const out = path.join(process.cwd(), "public", "map");
await mkdir(out, { recursive: true });
await writeFile(
  path.join(out, "urme-style.json"),
  `${JSON.stringify(style, null, 2)}\n`,
);

console.log(`Wrote ${style.layers.length} layers to public/map/urme-style.json`);
