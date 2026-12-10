import { salmonSpecies, type Salmon } from "./catch-check";

// What a person chooses to publish. A photo is never part of it.
export type ShareBody = {
  id: string;
  deviceId: string;
  nickname: string;
  species: Salmon;
  lengthCm?: number;
  spotId: string;
  region: string;
  kept: boolean;
  createdAt: string;
};

export type SharedRow = {
  id: string;
  created_at: string;
  device_id: string;
  nickname: string;
  species: Salmon;
  length_cm: number | null;
  spot_id: string;
  spot_name: string;
  region: string;
  kept: boolean;
};

export const NEARBY_DAYS = 14;
export const NEARBY_MIN_PEOPLE = 3;
export const BOARD_LIMIT = 10;
const DAY = 86_400_000;
const WEEK = 7 * DAY;

const DEVICE = /^[A-Za-z0-9-]{8,80}$/;

export function cleanNickname(value: unknown) {
  if (typeof value !== "string") return null;
  const nickname = value.replace(/\s+/g, " ").trim();
  if (nickname.length < 1 || nickname.length > 24) return null;
  return nickname;
}

export function parseShare(body: unknown, knownSpot: (id: string) => { region: string } | undefined): ShareBody | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  if (typeof record.id !== "string" || !DEVICE.test(record.id)) return null;
  if (typeof record.deviceId !== "string" || !DEVICE.test(record.deviceId)) return null;
  const nickname = cleanNickname(record.nickname);
  if (!nickname) return null;
  if (typeof record.species !== "string" || !salmonSpecies.includes(record.species as Salmon)) return null;
  if (typeof record.spotId !== "string" || !knownSpot(record.spotId)) return null;
  const spot = knownSpot(record.spotId)!;
  if (record.region !== spot.region) return null;
  if (typeof record.kept !== "boolean") return null;
  if (typeof record.createdAt !== "string" || !Number.isFinite(Date.parse(record.createdAt))) return null;
  const age = Date.now() - Date.parse(record.createdAt);
  if (age < -10 * 60_000 || age > WEEK) return null;
  let lengthCm: number | undefined;
  if (record.lengthCm !== undefined && record.lengthCm !== null) {
    if (typeof record.lengthCm !== "number" || !Number.isFinite(record.lengthCm)) return null;
    if (record.lengthCm <= 0 || record.lengthCm >= 200) return null;
    lengthCm = Math.round(record.lengthCm * 10) / 10;
  }
  return {
    id: record.id,
    deviceId: record.deviceId,
    nickname,
    species: record.species as Salmon,
    lengthCm,
    spotId: record.spotId,
    region: spot.region,
    kept: record.kept,
    createdAt: new Date(record.createdAt).toISOString(),
  };
}

export type NearbySpecies = { species: Salmon; people: number; catches: number };

// A species stays hidden until three different people have shared it. One
// person logging the same fish three times does not count.
export function nearbySpecies(rows: SharedRow[], region: string, now: Date): NearbySpecies[] {
  const cutoff = now.getTime() - NEARBY_DAYS * DAY;
  const people = new Map<Salmon, Set<string>>();
  const catches = new Map<Salmon, number>();
  for (const row of rows) {
    if (row.region !== region || Date.parse(row.created_at) < cutoff) continue;
    if (!salmonSpecies.includes(row.species)) continue;
    const devices = people.get(row.species) ?? new Set<string>();
    devices.add(row.device_id);
    people.set(row.species, devices);
    catches.set(row.species, (catches.get(row.species) ?? 0) + 1);
  }
  return salmonSpecies.flatMap((species) => {
    const count = people.get(species)?.size ?? 0;
    if (count < NEARBY_MIN_PEOPLE) return [];
    return [{ species, people: count, catches: catches.get(species) ?? 0 }];
  });
}

export type BoardEntry = {
  rank: number;
  nickname: string;
  species: Salmon;
  spotId: string;
  spotName: string;
  lengthCm: number;
  createdAt: string;
  mine: boolean;
};

// Longest fish first. `ahead` is how many shared fish are longer than this
// device's longest one.
export function rankBoard(rows: SharedRow[], deviceId: string, limit = BOARD_LIMIT) {
  const ranked = rows
    .flatMap((row) => {
      // PostgREST sends numeric columns as strings.
      const length = typeof row.length_cm === "number" ? row.length_cm : Number(row.length_cm);
      if (!Number.isFinite(length) || length <= 0) return [];
      return [{ ...row, length }];
    })
    .sort((a, b) => b.length - a.length || a.created_at.localeCompare(b.created_at))
    .map((row, index): BoardEntry => ({
      rank: index + 1,
      nickname: row.nickname,
      species: row.species,
      spotId: row.spot_id,
      spotName: row.spot_name,
      lengthCm: row.length,
      createdAt: row.created_at,
      mine: row.device_id === deviceId,
    }));
  const mine = ranked.find((entry) => entry.mine) ?? null;
  const top = ranked.slice(0, limit);
  const entries = mine && !top.some((entry) => entry.mine) ? [...top, mine] : top;
  return { entries, mine: mine ? { rank: mine.rank, lengthCm: mine.lengthCm } : null, ahead: mine ? mine.rank - 1 : null };
}
