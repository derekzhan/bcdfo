import assert from "node:assert/strict";
import test from "node:test";
import { daysThisMonth } from "../app/catch-log.ts";
import { bestWindow, dayWeather, hourBands } from "../app/conditions.ts";
import { nearbySpecies, parseShare, rankBoard } from "../app/shared-catches.ts";

const spot = () => ({ region: "2" });

test("a shared catch cannot carry a photo", () => {
  const share = parseShare({
    id: "11111111-1111-4111-8111-111111111111",
    deviceId: "22222222-2222-4222-8222-222222222222",
    nickname: "  Rex  ",
    species: "Coho",
    lengthCm: 40.24,
    spotId: "alouette-lower",
    region: "2",
    kept: true,
    createdAt: new Date().toISOString(),
    photo: "data:image/jpeg;base64,AAAA",
  }, spot);
  assert.equal(share.nickname, "Rex");
  assert.equal(share.lengthCm, 40.2);
  assert.equal(Object.hasOwn(share, "photo"), false);
  assert.equal(parseShare({ ...share, species: "Tuna" }, spot), null);
  assert.equal(parseShare({ ...share, lengthCm: 0 }, spot), null);
  assert.equal(parseShare({ ...share, nickname: "   " }, spot), null);
});

test("nearby hides a species until three different people share it", () => {
  const now = new Date("2026-12-08T20:00:00Z");
  const row = (species, device, daysAgo) => ({
    id: `${species}-${device}`,
    created_at: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(),
    device_id: device,
    nickname: device,
    species,
    length_cm: 40,
    spot_id: "alouette-lower",
    spot_name: "Alouette",
    region: "2",
    kept: false,
  });
  const report = nearbySpecies([
    row("Coho", "aaaa-1111", 1),
    row("Coho", "aaaa-1111", 2),
    row("Coho", "bbbb-2222", 1),
    row("Chinook", "aaaa-1111", 1),
    row("Chinook", "bbbb-2222", 3),
    row("Chinook", "cccc-3333", 20),
    row("Chinook", "dddd-4444", 1),
  ], "2", now);
  assert.deepEqual(report.map((item) => item.species), ["Chinook"]);
  assert.equal(report[0].people, 3);
});

test("the board ranks by length and counts how many fish are ahead of yours", () => {
  const row = (id, length, device) => ({
    id,
    created_at: "2026-12-08T18:00:00Z",
    device_id: device,
    nickname: device,
    species: "Coho",
    length_cm: length,
    spot_id: "capilano",
    spot_name: "Capilano",
    region: "2",
    kept: true,
  });
  const board = rankBoard([
    row("a", 47.3, "reel"),
    row("b", 41, "rex"),
    row("c", 45.7, "morning"),
  ], "rex");
  assert.deepEqual(board.entries.map((entry) => entry.lengthCm), [47.3, 45.7, 41]);
  assert.equal(board.entries[2].mine, true);
  assert.equal(board.ahead, 2);
  assert.equal(rankBoard([row("a", 50, "reel")], "rex").ahead, null);
});

test("the day bar follows daylight, weather, then your own hours", () => {
  const now = new Date("2026-12-08T16:30:00Z");
  const daylight = [{ sunrise: new Date("2026-12-08T15:50:00Z"), sunset: new Date("2026-12-09T00:12:00Z") }];
  const windows = [
    { start: new Date("2026-12-08T15:50:00Z"), end: new Date("2026-12-08T17:50:00Z") },
    { start: new Date("2026-12-08T22:12:00Z"), end: new Date("2026-12-09T00:12:00Z") },
  ];
  const plain = hourBands(now, daylight, windows, null, []);
  const at = (bands, hour) => bands.hours.find((item) => item.at.startsWith(`2026-12-08T${hour}`));
  assert.equal(at(plain, "16").band, "good");
  assert.equal(at(plain, "20").band, "ok");
  assert.equal(at(plain, "02") ?? plain.hours.find((item) => item.at.startsWith("2026-12-09T02")).band, "poor");

  const wet = hourBands(now, daylight, windows, [
    { at: "2026-12-08T16:00:00.000Z", temperature: 6, precipitation: 80, wind: 5, code: 61 },
  ], []);
  assert.equal(at(wet, "16").band, "ok");

  const catches = [0, 1, 2, 3].map((day) => ({ createdAt: new Date(Date.parse("2026-12-08T20:00:00Z") - day * 86_400_000).toISOString() }));
  const tuned = hourBands(now, daylight, windows, null, catches);
  assert.equal(at(tuned, "20").band, "good");
  assert.equal(at(tuned, "20").boosted, true);
  assert.equal(tuned.used, 4);
});

test("a day keeps the calmer of its two windows", () => {
  const day = { sunrise: new Date("2026-12-08T15:50:00Z"), sunset: new Date("2026-12-09T00:12:00Z") };
  const weather = [
    { at: "2026-12-08T16:00:00.000Z", temperature: 6, precipitation: 90, wind: 10, code: 61 },
    { at: "2026-12-08T23:00:00.000Z", temperature: 4, precipitation: 10, wind: 8, code: 1 },
  ];
  const chosen = bestWindow(day, weather, new Date("2026-12-08T12:00:00Z"));
  assert.equal(chosen.kind, "dusk");
  const summary = dayWeather("2026-12-08", weather);
  assert.equal(summary.precipitation, 90);
  assert.equal(summary.tempMin, 4);
});

test("a month counts distinct Pacific days", () => {
  const now = new Date("2026-12-08T20:00:00Z");
  assert.equal(daysThisMonth([
    "2026-12-08T18:00:00Z",
    "2026-12-08T23:00:00Z",
    "2026-12-01T20:00:00Z",
    "2026-11-30T20:00:00Z",
  ], now), 2);
});
