import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import test, { after } from "node:test";

const START_TIMEOUT_MS = 60_000;

// The page is server-rendered on demand (the root layout reads request
// headers), so the HTML assertions need a running Next.js server rather than a
// static file from `.next`.
let serverPromise;

function startServer() {
  const port = 3000 + (process.pid % 2000);
  const child = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "--port", String(port)],
    {
      cwd: new URL("..", import.meta.url),
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NODE_ENV: "production" },
    },
  );

  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk));
  child.stderr.on("data", (chunk) => (output += chunk));

  const origin = `http://127.0.0.1:${port}`;
  const ready = (async () => {
    const deadline = Date.now() + START_TIMEOUT_MS;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) {
        throw new Error(`next start exited with ${child.exitCode}:\n${output}`);
      }
      try {
        await fetch(origin, { method: "HEAD" });
        return origin;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
    throw new Error(`next start did not listen on ${port}:\n${output}`);
  })();

  return { child, ready };
}

async function render(path = "/", init = {}) {
  serverPromise ??= startServer();
  const origin = await serverPromise.ready;

  return fetch(new URL(path, origin), {
    ...init,
    headers: { accept: "text/html", ...init.headers },
  });
}

after(() => {
  serverPromise?.child.kill("SIGTERM");
});

async function loadWaterways() {
  const source = await readFile(new URL("../app/waterway-paths.ts", import.meta.url), "utf8");
  const serialized = source
    .slice(source.indexOf("= ", source.indexOf("export const waterwayPaths")) + 2)
    .replace(/;\s*$/, "");
  return { source, waterways: JSON.parse(serialized) };
}

test("server-renders the bilingual salmon explorer", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>BC 钓鱼地图/);
  assert.match(html, /钓场指南/);
  assert.match(html, /data-licence-nav/);
  assert.match(html, /wild-system\/wild-login/);
  assert.match(html, /Alouette/);
  assert.match(html, /Official DFO table|DFO 官方表格/);
  assert.match(html, /region2-eng\.html/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/);
});

test("removes the disposable starter and keeps product metadata", async () => {
  const [layout, packageJson] = await Promise.all([
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(layout, /BC 钓鱼地图/);
  assert.match(packageJson, /"name": "bc-salmon-map"/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("../app/_sites-preview", import.meta.url)));
});

test("keeps the region-wide DFO notes in the data without printing them on the page", async () => {
  const [html, data] = await Promise.all([
    (await render()).text(),
    readFile(new URL("../app/fishing-data.ts", import.meta.url), "utf8"),
  ]);

  // The bottom strip was removed; the notes stay in the typed data for later use.
  assert.doesNotMatch(html, /全区通用 DFO 规定|Region-wide DFO rules/);
  assert.match(data, /每日上限为 4 条|daily limit for all species/i);
  assert.match(data, /10 条超过 50 厘米|10 chinook over 50 cm/i);
  assert.match(data, /Squamish/);
  assert.match(data, /25 厘米|25 cm/);
});

test("offers the street and satellite basemaps", async () => {
  const [html, explorer] = await Promise.all([
    (await render()).text(),
    readFile(new URL("../app/FishingExplorer.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(html, /basemap-switch/);
  assert.match(html, /街道图/);
  assert.match(html, /卫星影像/);
  // Imagery is the default so the reaches sit on the real channel from the
  // first paint, with the muted street filter reserved for the opt-out.
  assert.match(html, /class="map-wrap is-satellite"/);
  assert.match(explorer, /useState<Basemap>\("satellite"\)/);
  // Imagery only has global coverage through z18; z19 is blank backcountry.
  assert.match(explorer, /World_Imagery\/MapServer\/tile\/\{z\}\/\{y\}\/\{x\}/);
  assert.doesNotMatch(explorer, /maxZoom: 19/);
  assert.match(explorer, /Imagery © <a href="https:\/\/www\.esri\.com">Esri<\/a>/);

  // Leaflet writes its own classes onto the map container, so React must never
  // re-render that className: doing so drops leaflet-container and the tile
  // sizing rules with it, which renders every tile at zero width.
  assert.match(explorer, /ref=\{containerRef\}\s*\n\s*className="map-canvas"/);
  // Layer effects key off a map instance counter, because a hot update rebuilds
  // the map while React keeps state and a boolean would never change again.
  assert.doesNotMatch(explorer, /mapReady/);
  assert.match(explorer, /\[basemap, mapEpoch\]/);
});

test("labels both ends of the reach opened by default", async () => {
  const html = await (await render()).text();

  // Alouette upstream of 216th Street to Allco Park: both DFO boundaries.
  assert.match(html, /216th Street 大桥/);
  assert.match(html, /Allco Park 的钓鱼边界标志/);
  assert.match(html, /起点/);
  assert.match(html, /终点/);
});

test("highlights regulated reaches along real waterway geometry", async () => {
  const explorer = await readFile(new URL("../app/FishingExplorer.tsx", import.meta.url), "utf8");
  const { source, waterways } = await loadWaterways();

  assert.match(explorer, /L\.polyline/);
  assert.match(explorer, /range-endpoint-tooltip/);
  assert.match(source, /OpenStreetMap contributors/);
  assert.ok(waterways["alouette-upper"]);
  assert.ok(waterways["harrison-upper"]);

  // The Chilliwack/Vedder listing is the only row DFO extends onto a second water.
  const chilliwack = waterways["chilliwack-vedder"];
  assert.equal(chilliwack.paths.length, 2);
  assert.equal(chilliwack.entire, undefined);

  for (const [id, waterway] of Object.entries(waterways)) {
    assert.ok(waterway.paths.length >= 1, `${id} has no geometry`);
    for (const path of waterway.paths) assert.ok(path.length >= 2, `${id} has a degenerate path`);

    // Rows with a specific area get labelled endpoints; whole-water rows do not.
    if (waterway.entire) {
      assert.equal(waterway.endpoints.length, 0, `${id} should not claim boundaries`);
      assert.equal(waterway.pinKind, "reference");
    } else {
      assert.equal(waterway.endpoints.length, waterway.paths.length * 2, `${id} is missing endpoints`);
      assert.equal(waterway.pinKind, "start");
    }

    // Every marker must sit on the geometry the map draws.
    for (const point of [waterway.pin, ...waterway.endpoints.map((endpoint) => endpoint.coordinates)]) {
      assert.ok(
        waterway.paths.some((path) => path.some((vertex) => onSamePoint(vertex, point))),
        `${id} has a marker off the drawn reach: ${point}`,
      );
    }
  }
});

test("draws the reaches DFO spells out beyond Region 2", async () => {
  const { waterways } = await loadWaterways();

  for (const id of [
    "r3-bridge-river",
    "r3-clearwater-river",
    "r3-fraser-lillooet",
    "r3-thompson-upper",
    "r3-thompson-lower",
    "r7-nechako",
    "r8-shuswap-middle",
    "r8-shuswap-lower",
    "r8-shuswap-trinity",
  ]) {
    assert.ok(waterways[id], `${id} lost its geometry`);
  }

  // The two Thompson rows meet at Goldpan Provincial Park, so the boundary they
  // share has to be one point in both: no gap between them, no overlap.
  const upperEnd = waterways["r3-thompson-upper"].endpoints.find((point) => point.role === "end");
  const lowerStart = waterways["r3-thompson-lower"].endpoints.find((point) => point.role === "start");
  assert.ok(
    onSamePoint(upperEnd.coordinates, lowerStart.coordinates),
    "the two Thompson rows do not meet at Goldpan",
  );

  // DFO measures this reach in metres, so the drawn line has to measure the
  // same; clipping to the nearest survey point made it more than twice as long.
  const trinity = waterways["r8-shuswap-trinity"];
  assert.equal(trinity.paths.length, 1);
  const metres = pathMetres(trinity.paths[0]);
  assert.ok(metres > 90 && metres < 110, `the 100 m reach measures ${metres.toFixed(0)} m`);

  // A lake is an area rather than a reach, and "All Region 4 waters" names no
  // water at all, so those rows stay text plus a marker.
  for (const prefix of [
    "r3-kamloops-lake",
    "r3-south-thompson",
    "r4-all-region-4-waters",
    "r8-mabel-lake",
    "r8-osoyoos-lake",
  ]) {
    assert.ok(
      !Object.keys(waterways).some((id) => id.startsWith(prefix)),
      `${prefix} should stay text-only`,
    );
  }
});

test("draws the Region 1 reaches DFO spells out", async () => {
  const { waterways } = await loadWaterways();

  const drawn = Object.keys(waterways).filter((id) => id.startsWith("r1-"));
  assert.equal(drawn.length, 42, `expected 42 drawn Region 1 reaches, found ${drawn.length}`);

  // Region 1 is Vancouver Island. A mainland namesake resolving instead would
  // still draw a plausible-looking river, so every point has to be on the island.
  for (const id of drawn) {
    for (const path of waterways[id].paths) {
      for (const [lat, lon] of path) {
        assert.ok(
          lat > 48.2 && lat < 51.2 && lon > -128.9 && lon < -123.25,
          `${id} runs off Vancouver Island at ${lat},${lon}`,
        );
      }
    }
  }

  // OSM has exactly one Seymour River and it is in North Vancouver, which is
  // Region 2. Drawing it here would put the island's row on the mainland.
  for (const prefix of [
    "r1-seymour",
    "r1-comox-lake",
    // Hatchery fences, counting weirs and a pool known only by name: DFO gives
    // no feature these can be resolved against.
    "r1-quatse-river-100m",
    "r1-nitinat-river-between",
    "r1-stamp-river-from-the-inlet",
  ]) {
    assert.ok(
      !drawn.some((id) => id.startsWith(prefix)),
      `${prefix} should stay text-only`,
    );
  }

  // DFO measures this closure as 100 m either side of the confluence, so the
  // drawn line has to be 200 m rather than clipped out to the nearest vertex.
  const morrison = waterways["r1-puntledge-morrison"];
  const metres = pathMetres(morrison.paths[0]);
  assert.ok(metres > 180 && metres < 220, `the 200 m closure measures ${metres.toFixed(0)} m`);

  // Two Cowichan rows meet at the Sandy Pool sign and two Campbell rows start at
  // the Quinsam confluence; each shared boundary must be a single point.
  for (const [first, firstRole, second, secondRole] of [
    ["r1-cowichan-upper", "end", "r1-cowichan-lower", "start"],
    ["r1-campbell-lower", "start", "r1-campbell-quinsam-maple", "start"],
  ]) {
    const a = waterways[first].endpoints.find((point) => point.role === firstRole);
    const b = waterways[second].endpoints.find((point) => point.role === secondRole);
    assert.ok(
      onSamePoint(a.coordinates, b.coordinates),
      `${first} and ${second} do not meet at their shared boundary`,
    );
  }
});

test("keeps every DFO row either mapped or explicitly text-only", async () => {
  const [data, generated, { waterways }] = await Promise.all([
    readFile(new URL("../app/fishing-data.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/region-data.generated.ts", import.meta.url), "utf8"),
    loadWaterways(),
  ]);

  const ids = [...data.matchAll(/^\s{4}id: "([a-z-]+)",$/gm)].map((match) => match[1]);
  assert.ok(ids.length >= 26, `expected the full DFO table, found ${ids.length} rows`);

  // DFO gives no mappable extent for these, so they stay text plus a marker.
  const textOnly = new Set(["khartoum", "lois", "little-campbell-closure"]);
  for (const id of ids) {
    assert.equal(
      Boolean(waterways[id]),
      !textOnly.has(id),
      `${id} should ${textOnly.has(id) ? "not " : ""}have mapped geometry`,
    );
  }

  // Reaches outside Region 2 hang off the ids build-region-data.mjs assigns, so
  // a reworded DFO row would otherwise drop its geometry without a word.
  const generatedIds = [...generated.matchAll(/^\s{4}id: "(r\d-[a-z0-9-]+)",$/gm)].map((match) => match[1]);
  const known = new Set([...ids, ...generatedIds]);
  for (const id of Object.keys(waterways)) {
    assert.ok(known.has(id), `${id} has geometry but no DFO row`);
  }
});

test("lets the reader switch between every DFO freshwater region", async () => {
  const html = await (await render()).text();

  assert.match(html, /region-picker/);
  // All eight freshwater regions DFO publishes, with the count of listed waters.
  for (const [id, name] of [
    ["1", "温哥华岛"],
    ["2", "低陆平原"],
    ["3", "汤普森-尼科拉"],
    ["4", "库特尼"],
    ["5", "卡里布"],
    ["6", "斯基纳"],
    ["7", "奥米内卡-皮斯河"],
    ["8", "奥卡纳根"],
  ]) {
    assert.match(html, new RegExp(`第 ${id} 区 · ${name}`), `region ${id} is missing from the picker`);
  }

  // Region 2 opens first because it is the only one with verified reaches.
  assert.match(html, /value="2"[^>]*selected|defaultValue/);
  assert.match(html, /第 2 区 · 低陆平原 \(26\)/);
});

test("carries every generated region row into typed data", async () => {
  const generated = await readFile(new URL("../app/region-data.generated.ts", import.meta.url), "utf8");

  // Region 2 is hand maintained, so it must not be duplicated here.
  assert.doesNotMatch(generated, /^\s{4}region: "2",$/m);
  assert.match(generated, /GENERATED by scripts\/build-region-data\.mjs/);

  // Water ids carry their region so nothing can collide across the tables.
  const ids = [...generated.matchAll(/^\s{4}id: "(r\d-[a-z0-9-]+)",$/gm)].map((match) => match[1]);
  assert.ok(ids.length > 150, `expected the other regions' rows, found ${ids.length}`);
  assert.equal(new Set(ids).size, ids.length, "generated water ids must be unique");
  for (const id of ids) assert.match(id, /^r[13-8]-/, `${id} is not scoped to its region`);

  const regionIds = [...generated.matchAll(/^\s{4}id: "(\d)",$/gm)].map((match) => match[1]);
  assert.deepEqual(regionIds, ["1", "3", "4", "5", "6", "7", "8"]);

  // Every row keeps at least one species and a kind the map knows how to draw.
  const rules = [...generated.matchAll(/\{ species: \[([^\]]*)\][^}]*kind: "(\w+)"/g)];
  assert.ok(rules.length > 250, `expected the published rules, found ${rules.length}`);
  for (const [, species, kind] of rules) {
    assert.match(species, /"\w+"/, "a rule lists no species");
    assert.ok(
      ["retain", "release", "gear", "closed", "pending"].includes(kind),
      `unexpected rule kind ${kind}`,
    );
  }

  // Boundary prose stays in DFO's English on purpose; the limits are translated.
  assert.match(generated, /regulation: t\("Non-retention", "不得保留，钓获即放"\)/);
  assert.match(generated, /regulation: t\("No fishing for coho", "禁止垂钓银鲑"\)/);
  assert.doesNotMatch(generated, /禁止垂钓salmon/);
});

test("lists open water before closures", async () => {
  const explorer = await readFile(new URL("../app/FishingExplorer.tsx", import.meta.url), "utf8");
  const ranks = Object.fromEntries(
    [...explorer.matchAll(/^\s{2}(retain|release|gear|pending|closed|inactive): (\d+),$/gm)].map(
      (match) => [match[1], Number(match[2])],
    ),
  );
  assert.ok(ranks.retain < ranks.closed, "closures are listed before water that is open");
  assert.ok(ranks.release < ranks.closed, "catch-and-release is listed with closures");
  assert.ok(ranks.gear < ranks.closed, "gear-only water is listed with closures");
  assert.ok(ranks.closed < ranks.inactive, "out-of-season rows should stay last");
});

test("lets the map fill the window", async () => {
  const [html, explorer, css] = await Promise.all([
    (await render()).text(),
    readFile(new URL("../app/FishingExplorer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(html, /aria-label="铺满窗口"/);
  assert.match(explorer, /exitFullscreen: "Exit full window \(Esc\)"/);

  const rule = css.match(/\.map-wrap\.is-fullscreen \{([^}]*)\}/);
  assert.ok(rule, "the fullscreen overlay rule is gone");
  assert.match(rule[1], /position: fixed/);
  // The phone breakpoints clamp .map-wrap with all three height properties, so
  // clearing only `height` leaves the overlay stuck at 480px tall.
  assert.match(rule[1], /min-height: 0/);
  assert.match(rule[1], /max-height: none/);
  // Must outrank the sticky topbar, or the overlay opens underneath it.
  const topbarZ = Number(css.match(/\.topbar \{[^}]*z-index: (\d+)/)[1]);
  const overlayZ = Number(rule[1].match(/z-index: (\d+)/)[1]);
  assert.ok(overlayZ > topbarZ, `overlay z-index ${overlayZ} must beat topbar ${topbarZ}`);

  // Leaflet caches its container size, so resizing without measuring again
  // paints tiles for the old box and leaves grey gaps.
  assert.match(explorer, /invalidateSize\(\)\);\n\s*return \(\) => cancelAnimationFrame/);
  assert.match(explorer, /\}, \[fullscreen, mapEpoch\]\);/);
  assert.match(explorer, /event\.key === "Escape"/);
});

test("opens the catch checker from the topbar and from the open reach", async () => {
  const [html, checker, css] = await Promise.all([
    (await render()).text(),
    readFile(new URL("../app/CatchChecker.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(html, /data-catch-open="topbar"/);
  assert.match(html, /钓到鱼了/);
  // Alouette opens expanded, so its card carries the second entry point.
  assert.match(html, /data-catch-open="card"/);

  // The checker compares the photo by eye. Private sync lives in sync-log.ts;
  // this file still does not talk to the network itself.
  assert.match(checker, /URL\.createObjectURL/);
  assert.doesNotMatch(checker, /\bfetch\(|FormData|XMLHttpRequest|sendBeacon/);

  const overlayZ = (selector) => Number(css.match(new RegExp(`${selector} \\{[^}]*z-index: (\\d+)`))[1]);
  assert.ok(
    overlayZ("\\.catch-backdrop") > overlayZ("\\.map-wrap\\.is-fullscreen"),
    "the checker has to open over a filled-window map",
  );
  assert.ok(overlayZ("\\.measure-backdrop") > overlayZ("\\.catch-backdrop"), "measuring opens over the checker");
});

test("keeps catch photos and the catch log on the device", async () => {
  const sources = await Promise.all(
    ["CatchChecker.tsx", "PhotoMeasure.tsx", "catch-log.ts", "CatchLog.tsx", "share-card.ts", "measure.ts"].map(async (name) => [
      name,
      await readFile(new URL(`../app/${name}`, import.meta.url), "utf8"),
    ]),
  );
  for (const [name, source] of sources) {
    assert.doesNotMatch(source, /\bfetch\(|FormData|XMLHttpRequest|sendBeacon|WebSocket/, `${name} must not send anything`);
  }
  const share = await readFile(new URL("../app/share-catch.ts", import.meta.url), "utf8");
  assert.match(share, /\/api\/catches/);
  assert.doesNotMatch(share, /photo\s*:/);
  const route = await readFile(new URL("../app/api/catches/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(route, /photo/);
  const sync = await readFile(new URL("../app/sync-log.ts", import.meta.url), "utf8");
  assert.match(sync, /\/api\/log/);
  assert.doesNotMatch(sync, /\/api\/catches/);
  const logRoute = await readFile(new URL("../app/api/log/route.ts", import.meta.url), "utf8");
  assert.match(logRoute, /image\/jpeg/);
  assert.doesNotMatch(logRoute, /shared_catches/);
  const checker = sources.find(([name]) => name === "CatchChecker.tsx")[1];
  // A fish the rules say to release cannot be logged as kept.
  assert.match(checker, /result\.verdict\.kind === "retain" && \(\s*<button type="button" onClick=\{\(\) => save\(true\)\}/);
});

test("serves the catch log page and links it from the map", async () => {
  const [home, log] = await Promise.all([(await render()).text(), render("/log")]);
  assert.match(home, /data-log-nav/);
  assert.match(home, /href="\/log"/);
  assert.equal(log.status, 200);
  const html = await log.text();
  assert.match(html, /<title>我的渔获/);
  assert.match(html, /data-account/);
  assert.match(html, /href="\/login"/);
  assert.match(html, /同一账号下的记录算在一起/);
  assert.doesNotMatch(html, /同步码/);
  assert.match(html, /排行榜/);
  assert.match(html, /本月出钓/);
  assert.match(html, /data-year/);
  assert.match(html, /年还没有记录/);
  assert.equal((await render("/api/catches")).status, 400);
  assert.equal((await render("/api/catches", { method: "POST", body: "{}" })).status, 400);
  assert.equal((await render("/api/log")).status, 401);
  assert.equal((await render("/api/log", { method: "POST", body: "{}" })).status, 401);
  assert.equal((await render("/api/log/import", { method: "POST", body: "{}" })).status, 401);
  const login = await render("/login");
  assert.equal(login.status, 200);
  const loginHtml = await login.text();
  assert.match(loginHtml, /type="email"/);
  assert.match(loginHtml, /type="password"/);
  assert.match(loginHtml, /登录/);
});

test("can be added to the home screen", async () => {
  const [home, response] = await Promise.all([(await render()).text(), render("/manifest.webmanifest")]);
  assert.equal(response.status, 200);
  const manifest = await response.json();
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  assert.deepEqual(manifest.icons.map((icon) => icon.sizes).sort(), ["192x192", "512x512"]);
  for (const icon of manifest.icons) {
    const bytes = await readFile(new URL(`../public${icon.src}`, import.meta.url));
    assert.equal(bytes.subarray(1, 4).toString(), "PNG", `${icon.src} is really a PNG`);
  }
  assert.match(home, /<link rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(home, /apple-touch-icon\.png/);
  assert.match(home, /<meta name="theme-color" content="#0d5c49"/);
});

test("answers conditions only for a located water", async () => {
  assert.equal((await render("/api/conditions?spot=not-a-water")).status, 404);
  assert.equal((await render("/api/conditions")).status, 404);
});

test("lists the popular spots of the open reach and never quotes a limit for them", async () => {
  const [html, popup] = await Promise.all([
    (await render()).text(),
    readFile(new URL("../app/PopularSpots.tsx", import.meta.url), "utf8"),
  ]);

  // Alouette above 216th opens expanded and has Davidson's Pool.
  assert.match(html, /常去钓点/);
  assert.match(html, /data-popular-show="alouette-upper-davidson-s-pool-hot-rocks"/);
  assert.match(html, /能否带走、带几条只看上方的 DFO 规定/);

  // The popup takes today's status from the reach and escapes the data.
  assert.match(popup, /export function popularSpotPopup\(spot: PopularSpot, language: Language, todayLabel: string\)/);
  assert.match(popup, /escape\(spot\.name\[language\]\)/);
});

test("dates each region from its own DFO page", async () => {
  const [html, generated, explorer, data] = await Promise.all([
    (await render()).text(),
    readFile(new URL("../app/region-data.generated.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/FishingExplorer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/fishing-data.ts", import.meta.url), "utf8"),
  ]);

  // DFO edits each page on its own schedule, so one hard-coded date would
  // misstate freshness everywhere but the region it was copied from—and a
  // scheduled refresh would ship new rules under the old date.
  assert.doesNotMatch(explorer, /updated: "[^"]*20\d\d/, "the source date is hard-coded again");
  assert.match(data, /sourceModifiedFor/);

  const dates = Object.fromEntries(
    [...generated.matchAll(/^ {2}"(\d)": "(\d{4}-\d{2}-\d{2})",$/gm)].map((m) => [m[1], m[2]]),
  );
  assert.deepEqual(Object.keys(dates).sort(), ["1", "2", "3", "4", "5", "6", "7", "8"]);
  // Region 2 is not generated, yet its date has to be carried anyway because it
  // is the region that opens first.
  assert.ok(dates["2"], "region 2 has no source date");
  assert.ok(
    new Set(Object.values(dates)).size > 1,
    "every region reporting one date means the per-page date was lost",
  );

  // Region 2 opens by default, so its date is the one in the first render.
  const [year, month, day] = dates["2"].split("-").map(Number);
  assert.match(html, new RegExp(`${year}年${month}月${day}日`));

  // The hand-maintained table needs a signal a generator cannot give.
  assert.match(generated, /handWrittenFingerprints[\s\S]*?"2": "[0-9a-f]{16}"/);
});

test("says so plainly where a region is listed but not yet drawn", async () => {
  const explorer = await readFile(new URL("../app/FishingExplorer.tsx", import.meta.url), "utf8");
  const data = await readFile(new URL("../app/fishing-data.ts", import.meta.url), "utf8");

  // Region 5 publishes prose instead of a table.
  assert.match(explorer, /regionEmpty/);
  assert.match(explorer, /本区水域尚未绘制到地图/);
  assert.match(explorer, /尚未定位 · 仅显示 DFO 表格中的规定/);

  // Rows without a location must not claim a navigation target.
  assert.match(explorer, /\{boundaryPoint && \(\s*\n\s*<a\s*\n\s*className="navigate-button"/);
  // A missing location is a null boundary, never a silent [0, 0].
  assert.match(data, /export function getBoundaryStart\(spot: FishingSpot\): BoundaryPoint \| null/);
  assert.match(data, /if \(!spot\.coordinates\) return null;/);

  // Framing extents are camera hints only, one per region.
  const extents = data.match(/export const regionExtents[\s\S]*?\n\};/)?.[0] ?? "";
  for (const id of ["1", "2", "3", "4", "5", "6", "7", "8"]) {
    assert.match(extents, new RegExp(`"${id}": \\[\\[`), `region ${id} has no map extent`);
  }
});

test("keeps the phone layout from being clamped or colourless", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  const explorer = await readFile(new URL("../app/FishingExplorer.tsx", import.meta.url), "utf8");

  // Blocks later in the file re-apply the desktop viewport height, so the last
  // phone block has to restate the reset or the stacked list overflows its
  // container and lands on top of the sections below it.
  const phoneBlocks = [...css.matchAll(/@media \(max-width: 760px\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]);
  const reset = phoneBlocks.find((block) => /\.explorer \{[^}]*max-height: none/.test(block));
  assert.ok(reset, "no phone block resets the explorer height");
  assert.match(reset, /\.explorer \{[^}]*height: auto/);
  assert.match(reset, /\.explorer \{[^}]*min-height: 0/);
  const lastExplorerHeight = css.lastIndexOf("max-height: none");
  const lastDesktopClamp = css.lastIndexOf("max-height: 880px");
  assert.ok(lastExplorerHeight > lastDesktopClamp, "the desktop clamp wins over the phone reset");

  // The badge paints its background from the status colour, so a literal white
  // colour here would hide both the number and the status.
  assert.match(css, /\.list-index \{[^}]*background: currentColor/);
  assert.doesNotMatch(css, /\.list-index \{[^}]*color: #fff/);
  assert.match(css, /\.list-index b \{\s*color: #fff/);
  assert.doesNotMatch(css, /\.map-marker \{[^}]*color: #fff/);
  assert.match(explorer, /className=\{`list-index marker-\$\{kind\}`\}><b>\{index \+ 1\}<\/b>/);

  // Filter chips get their own row below 1080px; sharing the row with the region
  // picker and the search box squeezed them to a few dozen pixels.
  const tabletBlocks = [...css.matchAll(/@media \(max-width: 1080px\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]);
  assert.ok(
    tabletBlocks.some((block) => /\.filters \{[^}]*grid-column: 1 \/ -1/.test(block)),
    "filters do not get a full row on tablets",
  );

  // Permanent boundary labels are centred on their point and would otherwise
  // collide with each other on a narrow map.
  assert.match(explorer, /const narrowMap = map\.getSize\(\)\.x < 520;/);
  assert.match(explorer, /direction: below \? "bottom" : "top"/);
});

function onSamePoint(a, b) {
  return Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
}

function pathMetres(path) {
  const rad = Math.PI / 180;
  let total = 0;
  for (let index = 1; index < path.length; index += 1) {
    const [aLat, aLon] = path[index - 1];
    const [bLat, bLon] = path[index];
    const h =
      Math.sin(((bLat - aLat) * rad) / 2) ** 2 +
      Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(((bLon - aLon) * rad) / 2) ** 2;
    total += 2 * 6371000 * Math.asin(Math.sqrt(h));
  }
  return total;
}
