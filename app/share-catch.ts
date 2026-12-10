import type { BoardEntry, NearbySpecies, ShareBody } from "./shared-catches";

// Metadata only. The body type has no photo, and this file never builds one.
export async function shareCatch(body: ShareBody) {
  try {
    const response = await fetch("/api/catches", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function unshareCatch(id: string, deviceId: string) {
  try {
    await fetch(`/api/catches?id=${encodeURIComponent(id)}&device=${encodeURIComponent(deviceId)}`, { method: "DELETE" });
  } catch {
    // The copy on this device is still removed by the caller.
  }
}

export async function loadNearby(region: string): Promise<NearbySpecies[] | null> {
  try {
    const response = await fetch(`/api/catches?view=nearby&region=${encodeURIComponent(region)}`);
    if (!response.ok) return null;
    const body = (await response.json()) as { species?: NearbySpecies[] };
    return body.species ?? [];
  } catch {
    return null;
  }
}

export async function loadBoard(deviceId: string): Promise<{ entries: BoardEntry[]; ahead: number | null } | null> {
  try {
    const response = await fetch(`/api/catches?view=board&device=${encodeURIComponent(deviceId)}`);
    if (!response.ok) return null;
    return (await response.json()) as { entries: BoardEntry[]; ahead: number | null };
  } catch {
    return null;
  }
}
