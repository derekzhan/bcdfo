import test from "node:test";
import assert from "node:assert/strict";

import { collection, yearSummary } from "../app/catch-log.ts";

const record = (species, kept, lengthCm) => ({
  id: `${species}-${lengthCm}`,
  createdAt: "2026-10-01T18:00:00Z",
  region: "2",
  spotId: "chilliwack-vedder",
  species,
  kept,
  lengthCm,
});

test("lights a species once one is logged", () => {
  const empty = collection([]);
  assert.equal(empty.found, 0);
  assert.equal(empty.total, 5);
  assert.deepEqual(empty.entries.Coho, { count: 0, kept: 0 });

  const { entries, found } = collection([
    record("Coho", true, 58),
    record("Coho", false, 64.5),
    record("Coho", false, undefined),
    record("Chum", false, 71),
  ]);
  assert.equal(found, 2);
  assert.deepEqual(entries.Coho, { count: 3, kept: 1, longestCm: 64.5 });
  assert.deepEqual(entries.Chum, { count: 1, kept: 0, longestCm: 71 });
  assert.equal(entries.Chinook.count, 0);
});

test("counts this Pacific year by species and leaves last year out", () => {
  const now = new Date("2026-12-08T20:00:00Z");
  const fish = (createdAt, species, kept, lengthCm) => ({ ...record(species, kept, lengthCm), createdAt });
  const summary = yearSummary([
    fish("2026-12-08T18:00:00Z", "Coho", true, 58),
    fish("2026-12-08T23:00:00Z", "Coho", false, 64),
    fish("2026-06-01T18:00:00Z", "Chinook", false, 80),
    fish("2025-12-31T20:00:00Z", "Chum", true, 70),
    fish("2026-01-01T06:00:00Z", "Chum", true, 40),
  ], now);
  assert.equal(summary.year, "2026");
  assert.equal(summary.total, 3);
  assert.equal(summary.kept, 1);
  assert.equal(summary.days, 2);
  assert.equal(summary.entries.Coho.count, 2);
  assert.equal(summary.entries.Coho.longestCm, 64);
  assert.equal(summary.entries.Chinook.count, 1);
  assert.equal(summary.entries.Chum.count, 0);
});

test("ignores a record for a species the collection does not show", () => {
  assert.equal(collection([record("Steelhead", false, 70)]).found, 0);
});
