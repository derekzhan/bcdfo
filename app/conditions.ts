import type { LocalizedText } from "./fishing-data";
import { pacificDayKey, pacificHour } from "./sky";

export type RiverGauge = {
  id: string;
  name: string;
  // "in": the gauge sits inside the regulated reach. "upstream": above it, so
  // a tributary may join between the gauge and the reach.
  relation: "in" | "upstream";
};

export type TideStation = { id: string; code: string; name: string };

// Hand-matched like the red lines: a reach with no gauge on its own river gets
// none rather than a neighbour's. Stations are Water Survey of Canada
// real-time gauges, checked against each reach's DFO boundary text.
export const riverGauges: Record<string, RiverGauge> = {
  "alouette-upper": { id: "08MH005", name: "Alouette River near Haney", relation: "in" },
  // The North Alouette joins between this gauge and the lower reach.
  "alouette-lower": { id: "08MH005", name: "Alouette River near Haney", relation: "upstream" },
  "north-alouette": { id: "08MH006", name: "North Alouette River at 232nd Street", relation: "in" },
  capilano: { id: "08GA031", name: "Capilano River at Canyon", relation: "in" },
  cheakamus: { id: "08GA043", name: "Cheakamus River near Brackendale", relation: "in" },
  chehalis: { id: "08MG001", name: "Chehalis River near Harrison Mills", relation: "in" },
  "chilliwack-vedder": { id: "08MH001", name: "Chilliwack River at Vedder Crossing", relation: "in" },
  coquitlam: { id: "08MH002", name: "Coquitlam River at Port Coquitlam", relation: "in" },
  "fraser-mission": { id: "08MH024", name: "Fraser River at Mission", relation: "in" },
  "harrison-upper": { id: "08MG022", name: "Harrison River below Morris Creek", relation: "in" },
  "harrison-lower": { id: "08MG014", name: "Harrison River at Harrison Mills", relation: "in" },
  kanaka: { id: "08MH076", name: "Kanaka Creek near Webster Corners", relation: "in" },
  mamquam: { id: "08GA075", name: "Mamquam River above Ring Creek", relation: "in" },
  nicomekl: { id: "08MH155", name: "Nicomekl River at 203 Street", relation: "in" },
  squamish: { id: "08GA022", name: "Squamish River near Brackendale", relation: "in" },
};

const newWestminster: TideStation = { id: "5cebf1e13d0f4a073c4bbf93", code: "07654", name: "New Westminster" };
const whiteRock: TideStation = { id: "5cebf1de3d0f4a073c4bb933", code: "07577", name: "White Rock" };

// Only reaches the tide plainly backs up into. Serpentine and Nicomekl are
// left out: floodgates near their mouths hold the tide below these reaches.
export const tideStations: Record<string, TideStation> = {
  "alouette-lower": newWestminster,
  "de-boville": newWestminster,
  kanaka: newWestminster,
  "little-campbell-closure": whiteRock,
};

export type WaterReading = {
  station: RiverGauge;
  at: string;
  level: number | null;
  discharge: number | null;
  levelChange24h: number | null;
  // Hourly levels across the last day, oldest first, for the sparkline.
  series: Array<[string, number]>;
};

export type TideEvent = { at: string; height: number; kind: "high" | "low" };
export type TideForecast = { station: TideStation; events: TideEvent[] };

export type WeatherHour = {
  at: string;
  temperature: number;
  precipitation: number;
  wind: number;
  code: number;
};

export type Conditions = {
  water: WaterReading | null;
  tides: TideForecast | null;
  weather: WeatherHour[] | null;
};

const HOUR = 3_600_000;

export const hydrometricUrl = (stationId: string, now: Date) =>
  `https://api.weather.gc.ca/collections/hydrometric-realtime/items?f=json&STATION_NUMBER=${stationId}` +
  `&datetime=${new Date(now.getTime() - 25 * HOUR).toISOString().slice(0, 19)}Z/..` +
  "&sortby=-DATETIME&limit=400&properties=DATETIME,LEVEL,DISCHARGE";

export const tideUrl = (stationId: string, now: Date) =>
  `https://api-iwls.dfo-mpo.gc.ca/api/v1/stations/${stationId}/data?time-series-code=wlp-hilo` +
  `&from=${new Date(now.getTime() - 3 * HOUR).toISOString().slice(0, 19)}Z` +
  `&to=${new Date(now.getTime() + 54 * HOUR).toISOString().slice(0, 19)}Z`;

export const weatherUrl = ([lat, lng]: [number, number]) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}` +
  "&hourly=temperature_2m,precipitation_probability,wind_speed_10m,weather_code" +
  "&wind_speed_unit=kmh&timeformat=unixtime&forecast_days=7";

export const gaugePage = (stationId: string) =>
  `https://wateroffice.ec.gc.ca/report/real_time_e.html?stn=${stationId}`;
export const tidePage = (code: string) => `https://www.tides.gc.ca/en/stations/${code}`;

type HydrometricFeature = { properties: { DATETIME: string; LEVEL: number | null; DISCHARGE: number | null } };

export function parseHydrometric(body: { features?: HydrometricFeature[] }, station: RiverGauge): WaterReading | null {
  const readings = (body.features ?? [])
    .map(({ properties }) => ({ at: properties.DATETIME, time: Date.parse(properties.DATETIME), level: properties.LEVEL, discharge: properties.DISCHARGE }))
    .filter((reading) => Number.isFinite(reading.time) && (reading.level !== null || reading.discharge !== null))
    .sort((a, b) => b.time - a.time);
  const latest = readings[0];
  if (!latest) return null;

  const dayAgo = latest.time - 24 * HOUR;
  const earlier = readings
    .filter((reading) => reading.level !== null && Math.abs(reading.time - dayAgo) <= HOUR)
    .sort((a, b) => Math.abs(a.time - dayAgo) - Math.abs(b.time - dayAgo))[0];
  const levelChange24h =
    latest.level !== null && earlier?.level != null ? Math.round((latest.level - earlier.level) * 1000) / 1000 : null;

  // One hour before the day-ago mark, so a chart locked to the clock hour
  // still has a point when the newest reading is a few minutes past the hour.
  const series = readings
    .filter((reading) => reading.level !== null && reading.time >= dayAgo - HOUR && new Date(reading.time).getUTCMinutes() === 0)
    .map((reading): [string, number] => [reading.at, reading.level!])
    .reverse();

  return { station, at: latest.at, level: latest.level, discharge: latest.discharge, levelChange24h, series };
}

// The hi/lo series alternates, so each turn is high when it stands above the
// turn beside it.
export function parseTides(body: Array<{ eventDate: string; value: number }>, station: TideStation): TideForecast | null {
  const points = body
    .filter((point) => Number.isFinite(Date.parse(point.eventDate)) && Number.isFinite(point.value))
    .sort((a, b) => Date.parse(a.eventDate) - Date.parse(b.eventDate));
  if (points.length < 2) return null;
  const events = points.map((point, index): TideEvent => {
    const neighbour = points[index + 1] ?? points[index - 1];
    return { at: point.eventDate, height: point.value, kind: point.value > neighbour.value ? "high" : "low" };
  });
  return { station, events };
}

type OpenMeteoBody = {
  hourly?: {
    time: number[];
    temperature_2m: Array<number | null>;
    precipitation_probability: Array<number | null>;
    wind_speed_10m: Array<number | null>;
    weather_code: Array<number | null>;
  };
};

export function parseOpenMeteo(body: OpenMeteoBody): WeatherHour[] | null {
  const hourly = body.hourly;
  if (!hourly?.time?.length) return null;
  const hours = hourly.time.flatMap((seconds, index): WeatherHour[] => {
    const temperature = hourly.temperature_2m[index];
    const wind = hourly.wind_speed_10m[index];
    const code = hourly.weather_code[index];
    if (temperature == null || wind == null || code == null) return [];
    return [{
      at: new Date(seconds * 1000).toISOString(),
      temperature,
      precipitation: hourly.precipitation_probability[index] ?? 0,
      wind,
      code,
    }];
  });
  return hours.length ? hours : null;
}

export type WeatherKind = "clear" | "cloudy" | "fog" | "drizzle" | "rain" | "snow" | "storm";

// WMO weather interpretation codes as Open-Meteo documents them.
export function weatherKind(code: number): WeatherKind {
  if (code <= 1) return "clear";
  if (code <= 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "cloudy";
}

export type WindowFlag = "rain" | "wind" | "storm";
export type FishingWindow = { kind: "dawn" | "dusk"; start: Date; end: Date; flags: WindowFlag[]; weatherKnown: boolean };

export const RAIN_LIKELY = 60;
export const WINDY_KMH = 30;
export const RISING_METRES = 0.3;

// Low light at either end of the day, nothing cleverer: without catch data a
// score would only look precise. Both windows stay between sunrise and
// sunset because Region 2 allows salmon fishing in daylight only.
export function fishingWindows(
  days: Array<{ sunrise: Date | null; sunset: Date | null }>,
  weather: WeatherHour[] | null,
  now: Date,
  count = 2,
): FishingWindow[] {
  const windows = days.flatMap(({ sunrise, sunset }) => [
    ...(sunrise ? [{ kind: "dawn" as const, start: sunrise, end: new Date(sunrise.getTime() + 2 * HOUR) }] : []),
    ...(sunset ? [{ kind: "dusk" as const, start: new Date(sunset.getTime() - 2 * HOUR), end: sunset }] : []),
  ]);
  return windows
    .filter((window) => window.end > now)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, count)
    .map((window) => {
      // An hourly value stands for the hour it starts, so the hour already
      // under way when the window opens counts too.
      const hours = (weather ?? []).filter((hour) => {
        const time = Date.parse(hour.at);
        return time > window.start.getTime() - HOUR && time < window.end.getTime();
      });
      const flags: WindowFlag[] = [];
      if (hours.some((hour) => hour.precipitation >= RAIN_LIKELY)) flags.push("rain");
      if (hours.some((hour) => hour.wind >= WINDY_KMH)) flags.push("wind");
      if (hours.some((hour) => weatherKind(hour.code) === "storm")) flags.push("storm");
      return { ...window, flags, weatherKnown: hours.length > 0 };
    });
}

export const waterRising = (reading: WaterReading | null) =>
  reading?.levelChange24h != null && reading.levelChange24h >= RISING_METRES;

export const sourceCredits: LocalizedText = {
  en: "Water level: Environment and Climate Change Canada real-time hydrometric data (provisional). Tides: Canadian Hydrographic Service predictions. Weather: Open-Meteo.",
  zh: "水位：加拿大环境与气候变化部实时水文数据（临时数据，未经审核）。潮汐：加拿大水文局预报。天气：Open-Meteo。",
};

export type Band = "poor" | "ok" | "good";

export type HourBand = { at: string; band: Band; boosted: boolean };

const BANDS: Band[] = ["poor", "ok", "good"];
const TUNE_MIN_CATCHES = 4;
const TUNE_MIN_IN_HOUR = 2;

// One step either side of the current hour, for the coloured day bar. A window
// starts at "good", other daylight at "ok", and the dark at "poor". Rain, wind
// or a storm drops a step. A clock hour where this browser's own log has
// enough fish rises a step: that is the only thing "your records" can change.
export function hourBands(
  now: Date,
  daylight: Array<{ sunrise: Date | null; sunset: Date | null }>,
  windows: Array<{ start: Date; end: Date }>,
  weather: WeatherHour[] | null,
  catches: Array<{ createdAt: string }>,
): { hours: HourBand[]; total: number; used: number } {
  const dated = catches.filter((catch_) => Number.isFinite(Date.parse(catch_.createdAt)));
  const counts = new Map<number, number>();
  for (const catch_ of dated) {
    const hour = pacificHour(new Date(catch_.createdAt));
    counts.set(hour, (counts.get(hour) ?? 0) + 1);
  }
  const canTune = dated.length >= TUNE_MIN_CATCHES;
  const start = pacificHourStart(now);
  const boostedHours = new Set<number>();
  const hours = Array.from({ length: 24 }, (_, index): HourBand => {
    const at = new Date(start.getTime() + index * HOUR);
    const mid = at.getTime() + HOUR / 2;
    const inWindow = windows.some((window) => mid >= window.start.getTime() && mid < window.end.getTime());
    const inDaylight = daylight.some((span) => span.sunrise && span.sunset && mid >= span.sunrise.getTime() && mid < span.sunset.getTime());
    let rank = inWindow ? 2 : inDaylight ? 1 : 0;
    const reading = (weather ?? []).find((hour) => {
      const time = Date.parse(hour.at);
      return time >= at.getTime() && time < at.getTime() + HOUR;
    });
    if (reading && (reading.precipitation >= RAIN_LIKELY || reading.wind >= WINDY_KMH || weatherKind(reading.code) === "storm")) {
      rank = Math.max(0, rank - 1);
    }
    const clock = pacificHour(at);
    let boosted = false;
    if (canTune && (counts.get(clock) ?? 0) >= TUNE_MIN_IN_HOUR && rank < 2) {
      rank += 1;
      boosted = true;
      boostedHours.add(clock);
    }
    return { at: at.toISOString(), band: BANDS[rank], boosted };
  });
  const used = canTune ? [...boostedHours].reduce((sum, hour) => sum + (counts.get(hour) ?? 0), 0) : 0;
  return { hours, total: dated.length, used };
}

// Pacific hours land on UTC hours while BC is a whole number of hours from UTC.
function pacificHourStart(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Vancouver",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  return new Date(date.getTime() - minute * 60_000 - date.getUTCSeconds() * 1000 - date.getUTCMilliseconds());
}

// Of the daylight windows still ahead on one day, keep the one with the
// calmer forecast, then the earlier one.
export function bestWindow(
  day: { sunrise: Date | null; sunset: Date | null },
  weather: WeatherHour[] | null,
  now: Date,
): FishingWindow | null {
  const windows = fishingWindows([day], weather, now, 2);
  return windows.sort((a, b) => a.flags.length - b.flags.length || a.start.getTime() - b.start.getTime())[0] ?? null;
}

export function dayWeather(dayKey: string, weather: WeatherHour[] | null) {
  const hours = (weather ?? []).filter((hour) => pacificDayKey(new Date(hour.at)) === dayKey);
  if (!hours.length) return { tempMin: null, tempMax: null, precipitation: null, wind: null, code: null };
  return {
    tempMin: Math.min(...hours.map((hour) => hour.temperature)),
    tempMax: Math.max(...hours.map((hour) => hour.temperature)),
    precipitation: Math.max(...hours.map((hour) => hour.precipitation)),
    wind: Math.max(...hours.map((hour) => hour.wind)),
    code: hours[Math.floor(hours.length / 2)].code,
  };
}
