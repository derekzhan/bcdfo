import type { FinClip } from "./catch-check";
import { loggableSpecies, type LoggableSpecies } from "./catch-log";

// Ten characters, no i/l/o/0/1, so a code read off one phone can be typed on another.
export const OWNER_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export type LogRecord = {
  id: string;
  createdAt: string;
  region: string;
  spotId: string;
  species: LoggableSpecies;
  fin?: FinClip;
  lengthCm?: number;
  kept: boolean;
  // Set only when this catch was also published to the public board, so another
  // device can take it down again. The photo never goes with that publication.
  shared?: boolean;
  deviceId?: string;
  hasPhoto?: boolean;
};

const ID = /^[A-Za-z0-9-]{8,80}$/;
const FINS = new Set<FinClip>(["clipped", "intact", "unsure"]);

export function normalizeOwner(value: string) {
  const code = value.toLowerCase().replace(/[\s-]/g, "");
  if (code.length !== 10 || [...code].some((character) => !OWNER_ALPHABET.includes(character))) return null;
  return code;
}

export function formatOwner(code: string) {
  return `${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8)}`;
}

export function newOwnerCode() {
  const bytes = new Uint8Array(10);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") crypto.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  return [...bytes].map((byte) => OWNER_ALPHABET[byte % OWNER_ALPHABET.length]).join("");
}

export function parseLogRecord(body: unknown, knownSpot: (id: string) => { region: string } | undefined): LogRecord | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  if (typeof record.id !== "string" || !ID.test(record.id)) return null;
  if (typeof record.createdAt !== "string" || !Number.isFinite(Date.parse(record.createdAt))) return null;
  const age = Date.now() - Date.parse(record.createdAt);
  if (age < -10 * 60_000 || age > 20 * 365 * 86_400_000) return null;
  if (typeof record.species !== "string" || !loggableSpecies.includes(record.species as LoggableSpecies)) return null;
  if (typeof record.spotId !== "string" || !knownSpot(record.spotId)) return null;
  const spot = knownSpot(record.spotId)!;
  if (record.region !== spot.region) return null;
  if (typeof record.kept !== "boolean") return null;
  const shared = record.shared === true;
  let deviceId: string | undefined;
  if (shared) {
    if (typeof record.deviceId !== "string" || !ID.test(record.deviceId)) return null;
    deviceId = record.deviceId;
  }
  let fin: FinClip | undefined;
  if (record.fin !== undefined) {
    if (typeof record.fin !== "string" || !FINS.has(record.fin as FinClip)) return null;
    fin = record.fin as FinClip;
  }
  let lengthCm: number | undefined;
  if (record.lengthCm !== undefined && record.lengthCm !== null) {
    if (typeof record.lengthCm !== "number" || !Number.isFinite(record.lengthCm)) return null;
    if (record.lengthCm <= 0 || record.lengthCm >= 200) return null;
    lengthCm = Math.round(record.lengthCm * 10) / 10;
  }
  return {
    id: record.id,
    createdAt: new Date(record.createdAt).toISOString(),
    region: spot.region,
    spotId: record.spotId,
    species: record.species as LoggableSpecies,
    fin,
    lengthCm,
    kept: record.kept,
    ...(shared && deviceId ? { shared: true, deviceId } : {}),
  };
}

// What to copy which way. A photo the other device has, and this one lacks, is fetched.
// A record that exists only here is sent up, and so is a photo that never made it.
export function syncPlan(
  local: Array<{ id: string; hasPhoto: boolean }>,
  remote: Array<{ id: string; hasPhoto: boolean }>,
) {
  const here = new Map(local.map((item) => [item.id, item]));
  const there = new Map(remote.map((item) => [item.id, item]));
  return {
    download: remote.filter((item) => !here.has(item.id)).map((item) => item.id),
    downloadPhotos: remote.filter((item) => item.hasPhoto && !here.get(item.id)?.hasPhoto).map((item) => item.id),
    upload: local.filter((item) => !there.has(item.id)).map((item) => item.id),
    uploadPhotos: local.filter((item) => item.hasPhoto && !there.get(item.id)?.hasPhoto).map((item) => item.id),
  };
}
