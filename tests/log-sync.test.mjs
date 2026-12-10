import test from "node:test";
import assert from "node:assert/strict";

import { formatOwner, normalizeOwner, parseLogRecord, syncPlan } from "../app/log-sync.ts";

const spots = { "alouette-upper": { region: "2" } };
const knownSpot = (id) => spots[id];

test("reads a sync code with or without dashes", () => {
  assert.equal(normalizeOwner("ABCD-EFGH-JK"), "abcdefghjk");
  assert.equal(normalizeOwner("  abcd efgh jk "), "abcdefghjk");
  assert.equal(formatOwner("abcdefghjk"), "abcd-efgh-jk");
  assert.equal(normalizeOwner("abcdefghj0"), null);
  assert.equal(normalizeOwner("abcdefghi"), null);
  assert.equal(normalizeOwner("abcdefghjki"), null);
});

test("keeps a private catch and drops anything that is not the record", () => {
  const parsed = parseLogRecord(
    {
      id: "catch-0001",
      createdAt: "2026-12-08T18:00:00.000Z",
      region: "2",
      spotId: "alouette-upper",
      species: "Coho",
      fin: "clipped",
      lengthCm: 41.25,
      kept: true,
      photo: "data:image/jpeg;base64,abc",
      nickname: "secret",
    },
    knownSpot,
  );
  assert.deepEqual(parsed, {
    id: "catch-0001",
    createdAt: "2026-12-08T18:00:00.000Z",
    region: "2",
    spotId: "alouette-upper",
    species: "Coho",
    fin: "clipped",
    lengthCm: 41.3,
    kept: true,
  });
  assert.equal(parseLogRecord({ ...parsed, species: "Trout" }, knownSpot), null);
  assert.equal(parseLogRecord({ ...parsed, spotId: "missing" }, knownSpot), null);
  assert.equal(parseLogRecord({ ...parsed, region: "1" }, knownSpot), null);
  assert.equal(parseLogRecord({ ...parsed, shared: true }, knownSpot), null);
  assert.deepEqual(parseLogRecord({ ...parsed, shared: true, deviceId: "device-0001" }, knownSpot), {
    ...parsed,
    shared: true,
    deviceId: "device-0001",
  });
});

test("copies records and photos toward the device that lacks them", () => {
  const plan = syncPlan(
    [
      { id: "a", hasPhoto: true },
      { id: "b", hasPhoto: false },
    ],
    [
      { id: "b", hasPhoto: true },
      { id: "c", hasPhoto: true },
    ],
  );
  assert.deepEqual(plan, {
    download: ["c"],
    downloadPhotos: ["b", "c"],
    upload: ["a"],
    uploadPhotos: ["a"],
  });
});
