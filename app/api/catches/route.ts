import { fishingSpots } from "../../fishing-data";
import {
  nearbySpecies,
  parseShare,
  rankBoard,
  type SharedRow,
} from "../../shared-catches";

export const dynamic = "force-dynamic";

const DAY = 86_400_000;
const PER_DEVICE_PER_DAY = 30;

function supabase(path: string, init: RequestInit = {}) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  headers.set("authorization", `Bearer ${key}`);
  headers.set("accept", "application/json");
  if (init.body) headers.set("content-type", "application/json");
  return fetch(`${url}/rest/v1/${path}`, { ...init, headers, cache: "no-store" });
}

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

async function rows(path: string): Promise<SharedRow[] | null> {
  const response = await supabase(path);
  if (!response?.ok) return null;
  const body = await response.json();
  return Array.isArray(body) ? body as SharedRow[] : null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const view = url.searchParams.get("view");
  if (view === "nearby") {
    const region = url.searchParams.get("region") ?? "";
    if (!/^\d+$/.test(region)) return json({ error: "bad-region" }, 400);
    const since = new Date(Date.now() - 14 * DAY).toISOString();
    const list = await rows(
      `shared_catches?select=species,device_id,created_at,region&region=eq.${region}&created_at=gte.${encodeURIComponent(since)}&limit=1000`,
    );
    if (!list) return json({ error: "unavailable" }, 503);
    return json({ species: nearbySpecies(list as SharedRow[], region, new Date()) });
  }
  if (view === "board") {
    const device = url.searchParams.get("device") ?? "";
    const list = await rows(
      "shared_catches?select=id,created_at,device_id,nickname,species,length_cm,spot_id,spot_name,region,kept&length_cm=not.is.null&order=length_cm.desc,created_at.asc&limit=200",
    );
    if (!list) return json({ error: "unavailable" }, 503);
    const board = rankBoard(list, device);
    return json({ entries: board.entries, ahead: board.ahead });
  }
  return json({ error: "bad-view" }, 400);
}

export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > 2000) return json({ error: "too-large" }, 400);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return json({ error: "bad-json" }, 400);
  }
  const share = parseShare(parsed, (id) => fishingSpots.find((spot) => spot.id === id));
  if (!share) return json({ error: "bad-catch" }, 400);
  const spot = fishingSpots.find((item) => item.id === share.spotId)!;
  const since = new Date(Date.now() - DAY).toISOString();
  const recent = await rows(
    `shared_catches?select=id&device_id=eq.${encodeURIComponent(share.deviceId)}&created_at=gte.${encodeURIComponent(since)}&limit=${PER_DEVICE_PER_DAY}`,
  );
  if (!recent) return json({ error: "unavailable" }, 503);
  if (recent.length >= PER_DEVICE_PER_DAY) return json({ error: "too-many" }, 429);

  const response = await supabase("shared_catches?on_conflict=id", {
    method: "POST",
    headers: { prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      id: share.id,
      created_at: share.createdAt,
      device_id: share.deviceId,
      nickname: share.nickname,
      species: share.species,
      length_cm: share.lengthCm ?? null,
      spot_id: share.spotId,
      spot_name: spot.water.en,
      region: share.region,
      kept: share.kept,
    }),
  });
  if (!response?.ok) return json({ error: "unavailable" }, 503);
  return json({ id: share.id });
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  const device = url.searchParams.get("device") ?? "";
  if (!/^[A-Za-z0-9-]{8,80}$/.test(id) || !/^[A-Za-z0-9-]{8,80}$/.test(device)) {
    return json({ error: "bad-catch" }, 400);
  }
  const response = await supabase(
    `shared_catches?id=eq.${encodeURIComponent(id)}&device_id=eq.${encodeURIComponent(device)}`,
    { method: "DELETE", headers: { prefer: "return=minimal" } },
  );
  if (!response?.ok) return json({ error: "unavailable" }, 503);
  return json({ id });
}
