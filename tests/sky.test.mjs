import test from "node:test";
import assert from "node:assert/strict";

import { moonPhaseName, pacificDayKey, pacificMidnight, pacificNoon, skyFor } from "../app/sky.ts";

const vedder = [49.097, -121.967];

test("names the moon on the nights it is full and new", () => {
  const full = skyFor(new Date("2026-12-24T01:28:00Z"), vedder);
  assert.equal(full.moon.phase, "full");
  assert.ok(full.moon.illumination > 0.99, `full moon lit ${full.moon.illumination}`);
  assert.equal(full.moon.daysToFull, 0);

  const dark = skyFor(new Date("2026-12-09T00:52:00Z"), vedder);
  assert.equal(dark.moon.phase, "new");
  assert.ok(dark.moon.illumination < 0.01, `new moon lit ${dark.moon.illumination}`);
  assert.equal(dark.moon.daysToNew, 0);

  // 6.2 days before the full moon. Counting from the mean cycle says 7: the
  // moon is moving faster than average here.
  const before = skyFor(new Date("2026-12-17T20:00:00Z"), vedder);
  assert.equal(before.moon.daysToFull, 6);
  assert.equal(before.moon.daysToNew, 21);
});

test("splits the cycle into the eight usual names", () => {
  assert.equal(moonPhaseName(0), "new");
  assert.equal(moonPhaseName(0.15), "waxing-crescent");
  assert.equal(moonPhaseName(0.25), "first-quarter");
  assert.equal(moonPhaseName(0.4), "waxing-gibbous");
  assert.equal(moonPhaseName(0.5), "full");
  assert.equal(moonPhaseName(0.6), "waning-gibbous");
  assert.equal(moonPhaseName(0.75), "last-quarter");
  assert.equal(moonPhaseName(0.9), "waning-crescent");
  assert.equal(moonPhaseName(0.99), "new");
});

test("gives the sunrise and sunset of the BC calendar day", () => {
  // Late evening in BC is already the next day in UTC; the sun times must
  // still belong to the Pacific date.
  const evening = new Date("2026-12-08T05:30:00Z");
  assert.equal(pacificDayKey(evening), "2026-12-07");
  const sky = skyFor(pacificNoon(evening), vedder);
  const minutes = (date) => date.getUTCHours() * 60 + date.getUTCMinutes();
  assert.equal(sky.sunrise.toISOString().slice(0, 10), "2026-12-07");
  assert.ok(minutes(sky.sunrise) > 15 * 60 + 30 && minutes(sky.sunrise) < 16 * 60 + 10, sky.sunrise.toISOString());
  assert.equal(sky.sunset.toISOString().slice(0, 10), "2026-12-08");
  assert.ok(minutes(sky.sunset) < 30, sky.sunset.toISOString());
});

test("finds the start of the Pacific day", () => {
  const instant = new Date("2026-07-15T21:37:12Z");
  const midnight = pacificMidnight(instant);
  assert.equal(pacificDayKey(midnight), pacificDayKey(instant));
  assert.notEqual(pacificDayKey(new Date(midnight.getTime() - 60_000)), pacificDayKey(instant));
  assert.equal(midnight.getUTCSeconds(), 0);
});
