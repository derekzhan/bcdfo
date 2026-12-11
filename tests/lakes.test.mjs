import assert from "node:assert/strict";
import test from "node:test";
import {
  lakeHasBass,
  lakeHasTrout,
  lakeSpots,
  latestCatchableStocking,
  latestStocking,
  totalStockedCount,
} from "../app/lake-data.ts";

test("Region 2 includes real GoFishBC stocked trout lakes with valid coordinates", () => {
  const r2 = lakeSpots.filter((lake) => lake.region === "2");
  assert.ok(r2.length >= 40, `expected at least 40 Region 2 lakes, got ${r2.length}`);

  const ids = new Set(r2.map((l) => l.id));
  assert.equal(ids.size, r2.length, "lake ids must be unique");

  for (const lake of r2) {
    const [lat, lng] = lake.coordinates;
    assert.ok(lat > 48.8 && lat < 51.2, `${lake.id} latitude ${lat} out of Region 2 bounds`);
    assert.ok(lng > -125.0 && lng < -120.8, `${lake.id} longitude ${lng} out of Region 2 bounds`);
    assert.ok(lake.species.length > 0, `${lake.id} must list at least one species`);
  }

  for (const name of ["Lafarge Lake", "Rice Lake", "Como Lake", "Green Timbers Lake", "Mill Lake"]) {
    const found = r2.find((l) => l.water.en === name);
    assert.ok(found, `expected popular stocked lake ${name}`);
    assert.ok(found.stocking.length > 0, `${name} should carry GoFishBC stocking events`);
    assert.ok(latestCatchableStocking(found), `${name} should have catchable trout releases`);
    assert.ok(totalStockedCount(found) > 0, `${name} total stocked count must be positive`);
    assert.ok(lakeHasTrout(found), `${name} should be classified as a trout lake`);
  }
});

test("Region 2 includes bass and warmwater lakes", () => {
  const bassLakes = lakeSpots.filter((lake) => lake.region === "2" && lakeHasBass(lake));
  assert.ok(bassLakes.length >= 5, `expected at least 5 bass lakes in Region 2, got ${bassLakes.length}`);

  const names = new Set(bassLakes.map((l) => l.water.en));
  assert.ok(names.has("Hatzic Lake"));
  assert.ok(names.has("Burnaby Lake"));
  assert.ok(names.has("Deer Lake (Burnaby)"));
  assert.ok(names.has("Mill Lake"));
});

test("stocking records are ordered newest first with valid ISO dates", () => {
  for (const lake of lakeSpots) {
    for (let i = 0; i < lake.stocking.length; i++) {
      const ev = lake.stocking[i];
      assert.match(ev.date, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(ev.quantity > 0);
      if (i > 0) {
        assert.ok(
          lake.stocking[i - 1].date >= ev.date,
          `${lake.id} stocking events must be sorted newest first`,
        );
      }
    }
    if (lake.stocking.length > 0) {
      assert.equal(latestStocking(lake)?.date, lake.stocking[0].date);
    }
  }
});
