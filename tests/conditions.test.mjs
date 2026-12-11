import test from "node:test";
import assert from "node:assert/strict";

import {
  fishingWindows,
  hydrometricUrl,
  parseHydrometric,
  parseOpenMeteo,
  parseTides,
  riverGauges,
  tideStations,
  tideUrl,
  waterRising,
  weatherKind,
  weatherUrl,
} from "../app/conditions.ts";
import { fishingSpots, getBoundaryStart } from "../app/fishing-data.ts";

const HOUR = 3_600_000;
const gauge = riverGauges["alouette-upper"];

test("every gauge and tide station belongs to a located Region 2 reach", () => {
  for (const [id, station] of [...Object.entries(riverGauges), ...Object.entries(tideStations)]) {
    const spot = fishingSpots.find((item) => item.id === id);
    assert.ok(spot, `${id} is a DFO row`);
    assert.equal(spot.region, "2", `${id} is in Region 2`);
    assert.ok(getBoundaryStart(spot), `${id} is on the map`);
    assert.ok(station.id && station.name, `${id} names its station`);
  }
  for (const station of Object.values(riverGauges)) {
    assert.match(station.id, /^08[A-Z]{2}\d{3}$/, `${station.name} is a Water Survey of Canada number`);
  }
});

test("leaves out the reaches floodgates keep the tide from", () => {
  assert.equal(tideStations.serpentine, undefined);
  assert.equal(tideStations.nicomekl, undefined);
  assert.equal(riverGauges.stave, undefined, "the only Stave gauge is above the lake, not below the dam");
});

// Five-minute readings across a day, newest first as the API sorts them.
const day = (start, level) =>
  Array.from({ length: 25 * 12 + 1 }, (_, index) => {
    const time = Date.parse(start) - index * 5 * 60_000;
    return { properties: { DATETIME: new Date(time).toISOString().replace(".000", ""), LEVEL: level(index), DISCHARGE: 4.11 } };
  });

test("reads the latest gauge reading and how far the river moved in a day", () => {
  // Falls 1 mm per reading going back, so the river rose 0.288 m in 24 h.
  const reading = parseHydrometric({ features: day("2026-12-07T03:00:00Z", (index) => 0.81 - index * 0.001) }, gauge);
  assert.equal(reading.at, "2026-12-07T03:00:00Z");
  assert.equal(reading.level, 0.81);
  assert.equal(reading.discharge, 4.11);
  assert.equal(reading.levelChange24h, 0.288);
  assert.equal(reading.series.length, 26);
  assert.equal(reading.series[0][0], "2026-12-06T02:00:00Z");
  assert.equal(reading.series.at(-1)[0], "2026-12-07T03:00:00Z");
  assert.equal(waterRising(reading), false);
  assert.equal(waterRising({ ...reading, levelChange24h: 0.31 }), true);
});

test("skips empty readings and gives up on a gauge with none", () => {
  const features = day("2026-12-07T03:00:00Z", () => 1.2);
  features[0].properties.LEVEL = null;
  features[0].properties.DISCHARGE = null;
  assert.equal(parseHydrometric({ features }, gauge).at, "2026-12-07T02:55:00Z");
  assert.equal(parseHydrometric({ features: [] }, gauge), null);
  assert.equal(parseHydrometric({}, gauge), null);
});

test("does not invent a daily change when the gauge has no reading a day back", () => {
  const features = day("2026-12-07T03:00:00Z", () => 1.2).slice(0, 100);
  assert.equal(parseHydrometric({ features }, gauge).levelChange24h, null);
});

test("labels each predicted turn of the tide high or low", () => {
  // New Westminster, 7–8 December 2026.
  const forecast = parseTides(
    [
      { eventDate: "2026-12-07T07:48:00Z", value: 0.418 },
      { eventDate: "2026-12-07T14:39:00Z", value: 2.804 },
      { eventDate: "2026-12-07T19:10:00Z", value: 2.234 },
      { eventDate: "2026-12-07T23:38:00Z", value: 2.691 },
      { eventDate: "2026-12-08T08:27:00Z", value: 0.421 },
    ],
    tideStations.kanaka,
  );
  assert.deepEqual(forecast.events.map((event) => event.kind), ["low", "high", "low", "high", "low"]);
  assert.equal(forecast.station.name, "New Westminster");
  assert.equal(parseTides([], tideStations.kanaka), null);
});

test("reads Open-Meteo's hourly forecast in UTC", () => {
  const hours = parseOpenMeteo({
    hourly: {
      time: [1796616000, 1796619600, 1796623200],
      temperature_2m: [4.2, null, 3.8],
      precipitation_probability: [70, 40, null],
      wind_speed_10m: [12.5, 9, 31],
      weather_code: [61, 3, 95],
    },
  });
  assert.deepEqual(hours, [
    { at: "2026-12-07T04:00:00.000Z", temperature: 4.2, precipitation: 70, wind: 12.5, code: 61 },
    { at: "2026-12-07T06:00:00.000Z", temperature: 3.8, precipitation: 0, wind: 31, code: 95 },
  ]);
  assert.equal(parseOpenMeteo({}), null);
});

test("groups WMO weather codes", () => {
  assert.equal(weatherKind(0), "clear");
  assert.equal(weatherKind(3), "cloudy");
  assert.equal(weatherKind(45), "fog");
  assert.equal(weatherKind(53), "drizzle");
  assert.equal(weatherKind(63), "rain");
  assert.equal(weatherKind(81), "rain");
  assert.equal(weatherKind(73), "snow");
  assert.equal(weatherKind(96), "storm");
});

test("offers the next two low-light windows and flags the weather in them", () => {
  const days = [
    { sunrise: new Date("2026-12-07T15:49:00Z"), sunset: new Date("2026-12-08T00:12:00Z") },
    { sunrise: new Date("2026-12-08T15:50:00Z"), sunset: new Date("2026-12-09T00:12:00Z") },
  ];
  const hour = (iso, precipitation, wind, code = 3) => ({ at: iso, temperature: 5, precipitation, wind, code });
  const weather = [
    hour("2026-12-07T22:00:00Z", 20, 10),
    hour("2026-12-07T23:00:00Z", 75, 12, 61),
    hour("2026-12-08T00:00:00Z", 50, 34),
  ];
  const now = new Date("2026-12-07T18:00:00Z");
  const [dusk, dawn] = fishingWindows(days, weather, now);

  // Region 2 is daylight-only for salmon, so neither window crosses the sun.
  assert.equal(dusk.kind, "dusk");
  assert.equal(dusk.start.toISOString(), "2026-12-07T22:12:00.000Z");
  assert.equal(dusk.end.toISOString(), "2026-12-08T00:12:00.000Z");
  assert.deepEqual(dusk.flags, ["rain", "wind"]);
  assert.equal(dusk.weatherKnown, true);

  assert.equal(dawn.kind, "dawn");
  assert.equal(dawn.start.toISOString(), "2026-12-08T15:50:00.000Z");
  assert.equal(dawn.end.toISOString(), "2026-12-08T17:50:00.000Z");
  assert.deepEqual(dawn.flags, []);
  assert.equal(dawn.weatherKnown, false, "no forecast hours fall in tomorrow's dawn");

  // A window already under way is still offered until it ends.
  const late = fishingWindows(days, weather, new Date("2026-12-08T00:00:00Z"));
  assert.equal(late[0].kind, "dusk");
  assert.equal(fishingWindows(days, weather, new Date("2026-12-08T00:13:00Z"))[0].kind, "dawn");
  assert.equal(fishingWindows(days, null, now)[0].weatherKnown, false);
});

test("builds upstream requests for the right time spans", () => {
  const now = new Date("2026-12-07T03:00:00Z");
  assert.match(hydrometricUrl("08MH001", now), /STATION_NUMBER=08MH001&datetime=2026-12-06T02:00:00Z\/\.\./);
  const tides = new URL(tideUrl(tideStations.kanaka.id, now));
  assert.equal(tides.searchParams.get("time-series-code"), "wlp-hilo");
  assert.equal(Date.parse(tides.searchParams.get("to")) - now.getTime(), 54 * HOUR);
  const weather = new URL(weatherUrl([49.0976, -121.96748]));
  assert.equal(weather.searchParams.get("latitude"), "49.098");
  assert.equal(weather.searchParams.get("timeformat"), "unixtime");
});
