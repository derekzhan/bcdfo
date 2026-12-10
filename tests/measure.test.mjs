import test from "node:test";
import assert from "node:assert/strict";

import { checkCatch, lengthLimits } from "../app/catch-check.ts";
import { CARD_CM, measureLength, nearLimit, roundHalf } from "../app/measure.ts";

test("scales the fish by the reference beside it", () => {
  // A card 100 px long and a fish 700 px long: 7 × 8.56 = 59.92 cm.
  assert.equal(measureLength([[0, 0], [100, 0]], CARD_CM, [[0, 0], [700, 0]]), 60);
  // Diagonal points measure along the line between them.
  assert.equal(measureLength([[10, 10], [40, 50]], 30, [[0, 0], [300, 400]]), 300);
});

test("does not depend on how large the photo is drawn", () => {
  const at = (scale) =>
    measureLength(
      [[12 * scale, 40 * scale], [98 * scale, 52 * scale]],
      CARD_CM,
      [[150 * scale, 220 * scale], [810 * scale, 260 * scale]],
    );
  assert.equal(at(1), at(3.7));
  assert.equal(at(1), at(0.25));
});

test("refuses a reference it cannot measure from", () => {
  assert.equal(measureLength([[5, 5], [6, 6]], CARD_CM, [[0, 0], [500, 0]]), null);
  assert.equal(measureLength([[0, 0], [100, 0]], 0, [[0, 0], [500, 0]]), null);
  assert.equal(measureLength([[0, 0], [100, 0]], Number.NaN, [[0, 0], [500, 0]]), null);
});

test("rounds to the nearest half centimetre", () => {
  assert.equal(roundHalf(59.74), 59.5);
  assert.equal(roundHalf(59.76), 60);
  assert.equal(roundHalf(25.25), 25.5);
});

test("flags a length within 2 cm of a legal limit", () => {
  assert.equal(nearLimit(29, [30]), 30);
  assert.equal(nearLimit(31.5, [30]), 30);
  assert.equal(nearLimit(28, [30]), null);
  assert.equal(nearLimit(49, [30, 50]), 50);
  assert.equal(nearLimit(40, []), null);
});

test("knows every length a verdict turns on", () => {
  const spot = {
    id: "test",
    region: "2",
    water: { en: "Test", zh: "Test" },
    area: { en: "", zh: "" },
    rules: [{ species: ["Chinook"], season: { en: "", zh: "" }, regulation: { en: "4 per day, only 2 over 62 cm", zh: "" }, kind: "retain", always: true }],
  };
  const { verdict } = checkCatch(spot, { species: "Chinook", lengthCm: 61 });
  assert.equal(verdict.kind, "retain");
  // Region 2 keeps chinook from 30 cm; this row counts those over 62 cm.
  assert.deepEqual(lengthLimits(spot, "Chinook", verdict).sort((a, b) => a - b), [30, 62]);
});
