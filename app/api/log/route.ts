import { isAccountId } from "../../account";
import { listNames, removeObject, storage } from "../../catch-storage";
import { fishingSpots } from "../../fishing-data";
import { lakeSpots } from "../../lake-data";
import { parseLogRecord, type LogRecord } from "../../log-sync";
import { currentUser } from "../../supabase/server";

export const dynamic = "force-dynamic";

const BUCKET = "catch-log";

// Catches can happen at a DFO river or a stocked/bass lake.
const knownWater = (id: string) =>
  fishingSpots.find((spot) => spot.id === id) ?? lakeSpots.find((lake) => lake.id === id);

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

async function ownerId() {
  const user = await currentUser();
  if (!user || !isAccountId(user.id)) return null;
  return user.id;
}

export async function GET(request: Request) {
  const owner = await ownerId();
  if (!owner) return json({ error: "unauthorized" }, 401);
  const id = new URL(request.url).searchParams.get("id");
  if (id) {
    if (!/^[A-Za-z0-9-]{8,80}$/.test(id)) return json({ error: "bad-catch" }, 400);
    const response = await storage(`object/${BUCKET}/${owner}/${id}.jpg`);
    if (!response?.ok) return json({ error: "unavailable" }, response ? 404 : 503);
    const bytes = await response.arrayBuffer();
    return new Response(bytes, { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=3600" } });
  }
  const names = await listNames(owner);
  if (!names) return json({ error: "unavailable" }, 503);
  const photos = new Set(names.filter((name) => name.endsWith(".jpg")).map((name) => name.slice(0, -4)));
  const records = (await Promise.all(
    names.filter((name) => name.endsWith(".json")).map(async (name) => {
      try {
        const response = await storage(`object/${BUCKET}/${owner}/${name}`);
        if (!response?.ok) return null;
        const parsed = parseLogRecord(await response.json(), knownWater);
        if (!parsed) return null;
        return { ...parsed, hasPhoto: photos.has(parsed.id) };
      } catch {
        return null;
      }
    }),
  )).filter((record): record is LogRecord & { hasPhoto: boolean } => record !== null);
  return json({ records });
}

export async function POST(request: Request) {
  const owner = await ownerId();
  if (!owner) return json({ error: "unauthorized" }, 401);
  const id = new URL(request.url).searchParams.get("id");
  if (id) {
    if (!/^[A-Za-z0-9-]{8,80}$/.test(id)) return json({ error: "bad-catch" }, 400);
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength < 32 || bytes.byteLength > 1_500_000) return json({ error: "bad-photo" }, 400);
    const view = new Uint8Array(bytes);
    if (view[0] !== 0xff || view[1] !== 0xd8 || view[2] !== 0xff) return json({ error: "bad-photo" }, 400);
    const response = await storage(`object/${BUCKET}/${owner}/${id}.jpg`, {
      method: "POST",
      headers: { "content-type": "image/jpeg", "x-upsert": "true" },
      body: bytes,
    });
    if (!response?.ok) return json({ error: "unavailable" }, 503);
    return json({ id });
  }
  const text = await request.text();
  if (text.length > 2000) return json({ error: "too-large" }, 400);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return json({ error: "bad-json" }, 400);
  }
  const record = parseLogRecord(parsed, knownWater);
  if (!record) return json({ error: "bad-catch" }, 400);
  const response = await storage(`object/${BUCKET}/${owner}/${record.id}.json`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-upsert": "true" },
    body: JSON.stringify(record),
  });
  if (!response?.ok) return json({ error: "unavailable" }, 503);
  return json({ id: record.id });
}

export async function DELETE(request: Request) {
  const owner = await ownerId();
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!owner) return json({ error: "unauthorized" }, 401);
  if (!/^[A-Za-z0-9-]{8,80}$/.test(id)) return json({ error: "bad-catch" }, 400);
  const [record, photo] = await Promise.all([removeObject(`${owner}/${id}.json`), removeObject(`${owner}/${id}.jpg`)]);
  if (!record || !photo) return json({ error: "unavailable" }, 503);
  return json({ id });
}
