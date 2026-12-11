#!/usr/bin/env node
// Fetches Region 2 lake stocking releases from Freshwater Fisheries Society of BC
// (GoFishBC) and resolves lake centroids from BC OpenMaps WDIC, writing
// `app/stocked-lakes.generated.ts`.

import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, "../app/stocked-lakes.generated.ts");

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// Urban ponds not present in the provincial WDIC lake polygon layer.
const FALLBACK_COORDS = {
  "01184LFRA": [49.1806, -122.8266], // Green Timbers Lake, Surrey
  FFSBC3893: [49.2819, -123.0352], // Sanctuary Pond, Hastings Park, Vancouver
};

function curlJson(url) {
  const out = execFileSync(
    "curl",
    ["-s", "-L", "--http1.1", "-A", UA, "-H", "Accept: application/json", url],
    { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 },
  );
  return JSON.parse(out);
}

function titleCase(raw) {
  return raw
    .toLowerCase()
    .replace(/\b([a-z])/g, (_, ch) => ch.toUpperCase())
    .replace(/\bMc([a-z])/g, (_, ch) => `Mc${ch.toUpperCase()}`)
    .replace(/\bD'([a-z])/g, (_, ch) => `D'${ch.toUpperCase()}`);
}

function formatLakeName(raw) {
  const clean = titleCase(raw.trim());
  if (/\b(Lake|Pond|Lagoon|Reservoir|Slough)\b/i.test(clean)) return clean;
  return `${clean} Lake`;
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function classifyStage(stageRaw) {
  const s = (stageRaw || "").toLowerCase();
  if (s.includes("catchable")) return "catchable";
  if (s.includes("yearling")) return "yearling";
  if (s.includes("fry")) return "fry";
  return "other";
}

function mapSpeciesCode(code, name) {
  const c = (code || "").toUpperCase();
  if (c === "RB") return "RainbowTrout";
  if (c === "CCT" || c === "CT") return "Cutthroat";
  if (c === "EB" || c === "BT") return "BrookTrout";
  if (c === "KO") return "Kokanee";
  if (c === "ST") return "Steelhead";
  if (c === "LT") return "LakeTrout";
  if (/cutthroat/i.test(name || "")) return "Cutthroat";
  if (/kokanee/i.test(name || "")) return "Kokanee";
  if (/brook/i.test(name || "")) return "BrookTrout";
  return "RainbowTrout";
}

function centroidOfGeometry(geometry) {
  const pts = [];
  function walk(node) {
    if (!Array.isArray(node) || node.length === 0) return;
    if (typeof node[0] === "number" && typeof node[1] === "number") {
      pts.push(node);
    } else {
      for (const child of node) walk(child);
    }
  }
  walk(geometry?.coordinates);
  if (pts.length === 0) return null;
  const lng = pts.reduce((acc, p) => acc + p[0], 0) / pts.length;
  const lat = pts.reduce((acc, p) => acc + p[1], 0) / pts.length;
  return [Number(lat.toFixed(5)), Number(lng.toFixed(5))];
}

async function main() {
  const now = new Date();
  const endDate = now.toISOString().slice(0, 10);
  const startDate = `${now.getUTCFullYear() - 1}-01-01`;

  const url =
    `https://www.gofishbc.com/wp-json/ffsbc-stocking/v1/releases` +
    `?start=${startDate}&end=${endDate}&region%5B%5D=2&page=1&per_page=500`;

  const payload = curlJson(url);
  const rows = payload.rows ?? [];
  const total = typeof payload.total === "number" ? payload.total : rows.length;
  if (rows.length === 0 || rows.length < total) {
    console.error(`GoFishBC returned ${rows.length} of ${total} releases. Refusing to write a partial file.`);
    process.exit(1);
  }

  const byKey = new Map();
  for (const row of rows) {
    const waterUpper = (row.water || "").toUpperCase();
    // Skip river steelhead releases; rivers belong in the DFO / river directory.
    if (waterUpper.includes("RIVER") || (row.wbid && row.wbid.startsWith("00000"))) {
      continue;
    }
    const key = row.wbid || `id-${row.waterbodyId}`;
    let entry = byKey.get(key);
    if (!entry) {
      entry = {
        wbid: row.wbid || "",
        waterbodyId: row.waterbodyId,
        rawName: row.water,
        name: formatLakeName(row.water),
        town: titleCase(row.town || "Lower Mainland"),
        region: String(row.regionCode || "2"),
        events: [],
      };
      byKey.set(key, entry);
    }
    entry.events.push({
      date: row.date,
      species: mapSpeciesCode(row.speciesCode, row.species),
      strain: row.strain || "",
      stageLabel: row.stage || "",
      stage: classifyStage(row.stage),
      sizeG: typeof row.sizeG === "number" ? Math.round(row.sizeG) : undefined,
      quantity: Number(row.qty) || 0,
    });
  }

  // Resolve coordinates from BC OpenMaps WDIC in one batch WFS request.
  const wbids = [...byKey.values()]
    .map((e) => e.wbid)
    .filter((w) => w && !w.startsWith("FFSBC"));

  const coordsByWbid = new Map(Object.entries(FALLBACK_COORDS));
  if (wbids.length > 0) {
    const cql = `WATERBODY_IDENTIFIER IN (${wbids.map((w) => `'${w}'`).join(",")})`;
    const wfsUrl =
      `https://openmaps.gov.bc.ca/geo/pub/WHSE_FISH.WDIC_WATERBODY_POLY_SVW/ows` +
      `?service=WFS&version=2.0.0&request=GetFeature` +
      `&typeName=pub:WHSE_FISH.WDIC_WATERBODY_POLY_SVW` +
      `&srsName=EPSG:4326&outputFormat=application/json` +
      `&CQL_FILTER=${encodeURIComponent(cql)}`;
    const geo = curlJson(wfsUrl);
    for (const feature of geo.features ?? []) {
      const wbid = feature.properties?.WATERBODY_IDENTIFIER;
      if (!wbid || coordsByWbid.has(wbid)) continue;
      const center = centroidOfGeometry(feature.geometry);
      if (center) coordsByWbid.set(wbid, center);
    }
  }

  // Disambiguate duplicate lake names (e.g., Deer Lake in Burnaby vs Harrison).
  const nameCounts = new Map();
  for (const entry of byKey.values()) {
    nameCounts.set(entry.name, (nameCounts.get(entry.name) ?? 0) + 1);
  }

  const lakes = [];
  for (const entry of byKey.values()) {
    const coordinates = coordsByWbid.get(entry.wbid);
    if (!coordinates) continue;
    entry.events.sort((a, b) => b.date.localeCompare(a.date));
    const displayName =
      (nameCounts.get(entry.name) ?? 0) > 1 ? `${entry.name} (${entry.town})` : entry.name;
    const id = `lake-r${entry.region}-${slugify(displayName)}`;
    lakes.push({
      id,
      wbid: entry.wbid,
      region: entry.region,
      nameEn: displayName,
      townEn: entry.town,
      coordinates,
      stocking: entry.events.slice(0, 12),
    });
  }

  lakes.sort((a, b) => {
    const aLatest = a.stocking[0]?.date ?? "";
    const bLatest = b.stocking[0]?.date ?? "";
    return bLatest.localeCompare(aLatest) || a.nameEn.localeCompare(b.nameEn);
  });

  const ts = `// GENERATED by scripts/build-lake-data.mjs — do not edit by hand.
// Source: Freshwater Fisheries Society of BC (GoFishBC) stocking reports + BC OpenMaps WDIC.

export type GeneratedStockingEvent = {
  date: string;
  species: "RainbowTrout" | "Cutthroat" | "BrookTrout" | "Kokanee" | "Steelhead" | "LakeTrout";
  strain: string;
  stageLabel: string;
  stage: "catchable" | "yearling" | "fry" | "other";
  sizeG?: number;
  quantity: number;
};

export type GeneratedStockedLake = {
  id: string;
  wbid: string;
  region: string;
  nameEn: string;
  townEn: string;
  coordinates: [number, number];
  stocking: GeneratedStockingEvent[];
};

export const stockingFetchedAt = ${JSON.stringify(endDate)};

export const generatedStockedLakes: GeneratedStockedLake[] = ${JSON.stringify(lakes, null, 2)};
`;

  await writeFile(OUT_FILE, ts, "utf8");
  console.log(`Wrote ${lakes.length} Region 2 stocked lakes (${rows.length} releases) to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
