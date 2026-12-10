import {
  hydrometricUrl,
  parseHydrometric,
  parseOpenMeteo,
  parseTides,
  riverGauges,
  tideStations,
  tideUrl,
  weatherUrl,
  type Conditions,
} from "../../conditions";
import { fishingSpots, getBoundaryStart } from "../../fishing-data";

// Each source fails on its own: a slow gauge must not hold back the tides.
async function getJson(url: string, revalidate: number, timeoutMs: number) {
  try {
    const response = await fetch(url, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      next: { revalidate },
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const spotId = new URL(request.url).searchParams.get("spot") ?? "";
  const spot = fishingSpots.find((item) => item.id === spotId);
  const point = spot && getBoundaryStart(spot);
  if (!spot || !point) {
    return Response.json({ error: "Unknown or unlocated water" }, { status: 404 });
  }

  // The data cache is keyed by URL, so the times in it are rounded: gauges to
  // the quarter hour, tide predictions (which do not change) to six hours.
  const floorTo = (ms: number) => new Date(Math.floor(Date.now() / ms) * ms);
  const gauge = riverGauges[spot.id];
  const tideStation = tideStations[spot.id];

  const [water, tides, weather] = await Promise.all([
    gauge ? getJson(hydrometricUrl(gauge.id, floorTo(900_000)), 900, 12_000) : null,
    tideStation ? getJson(tideUrl(tideStation.id, floorTo(21_600_000)), 21_600, 8_000) : null,
    getJson(weatherUrl(point.coordinates), 1_800, 8_000),
  ]);

  const body: Conditions = {
    water: gauge && water ? parseHydrometric(water, gauge) : null,
    tides: tideStation && Array.isArray(tides) ? parseTides(tides, tideStation) : null,
    weather: weather ? parseOpenMeteo(weather) : null,
  };
  return Response.json(body, {
    headers: { "cache-control": "public, s-maxage=600, stale-while-revalidate=1800" },
  });
}
