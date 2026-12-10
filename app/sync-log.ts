"use client";

import { useEffect, useState } from "react";
import { isAccountId } from "./account";
import { addCatch, listCatches, type CatchRecord } from "./catch-log";
import { normalizeOwner, syncPlan, type LogRecord } from "./log-sync";
import { browserClient } from "./supabase/browser";

const OWNER_KEY = "salmon-guide-owner";
const ACCOUNT_KEY = "salmon-guide-account";

export function peekOwnerCode() {
  if (typeof window === "undefined") return null;
  return normalizeOwner(localStorage.getItem(OWNER_KEY) ?? "");
}

export function clearOwnerCode() {
  localStorage.removeItem(OWNER_KEY);
}

export function storedAccountId() {
  if (typeof window === "undefined") return null;
  const value = localStorage.getItem(ACCOUNT_KEY);
  return value && isAccountId(value) ? value : null;
}

export function setStoredAccountId(id: string) {
  localStorage.setItem(ACCOUNT_KEY, id);
}

export function clearStoredAccountId() {
  localStorage.removeItem(ACCOUNT_KEY);
}

export function useAccount() {
  const [account, setAccount] = useState<{ id: string; email: string } | null | undefined>(undefined);
  useEffect(() => {
    const supabase = browserClient();
    if (!supabase) {
      setAccount(null);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = data.session?.user;
      setAccount(user ? { id: user.id, email: user.email ?? "" } : null);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      setAccount(user ? { id: user.id, email: user.email ?? "" } : null);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return account;
}

export async function currentAccountId() {
  const supabase = browserClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  return id && isAccountId(id) ? id : null;
}

function recordBody(record: CatchRecord): LogRecord {
  return {
    id: record.id,
    createdAt: record.createdAt,
    region: record.region,
    spotId: record.spotId,
    species: record.species,
    fin: record.fin,
    lengthCm: record.lengthCm,
    kept: record.kept,
    ...(record.shared && record.deviceId ? { shared: true, deviceId: record.deviceId } : {}),
  };
}

export async function pushRecord(record: CatchRecord) {
  try {
    const response = await fetch("/api/log", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(recordBody(record)),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function pushPhoto(id: string, photo: Blob) {
  try {
    const response = await fetch(`/api/log?id=${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { "content-type": "image/jpeg" },
      body: photo,
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function importOwner(code: string) {
  try {
    const response = await fetch("/api/log/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function deleteAccount() {
  try {
    const response = await fetch("/api/account", { method: "DELETE" });
    return response.ok;
  } catch {
    return false;
  }
}

export async function removeRemote(id: string) {
  try {
    const response = await fetch(`/api/log?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    return response.ok;
  } catch {
    return false;
  }
}

function withoutRemoteFlags(record: LogRecord): CatchRecord {
  return {
    id: record.id,
    createdAt: record.createdAt,
    region: record.region,
    spotId: record.spotId,
    species: record.species,
    fin: record.fin,
    lengthCm: record.lengthCm,
    kept: record.kept,
    ...(record.shared && record.deviceId ? { shared: true, deviceId: record.deviceId } : {}),
  };
}

// Pulls what this device is missing and sends what the other device is missing.
export async function reconcile(local: CatchRecord[], remote: Array<LogRecord & { hasPhoto: boolean }>) {
  const plan = syncPlan(
    local.map((record) => ({ id: record.id, hasPhoto: Boolean(record.photo) })),
    remote.map((record) => ({ id: record.id, hasPhoto: record.hasPhoto })),
  );
  const downloading = new Set(plan.download);
  for (const id of plan.download) {
    const record = remote.find((item) => item.id === id);
    if (!record) continue;
    const photo = record.hasPhoto ? await pullPhoto(id) : null;
    await addCatch({ ...withoutRemoteFlags(record), ...(photo ? { photo } : {}) });
  }
  for (const id of plan.downloadPhotos) {
    if (downloading.has(id)) continue;
    const existing = local.find((record) => record.id === id);
    const photo = await pullPhoto(id);
    if (existing && photo) await addCatch({ ...existing, photo });
  }
  const after = await listCatches();
  for (const id of plan.upload) {
    const record = after.find((item) => item.id === id);
    if (record) await pushRecord(record);
  }
  for (const id of plan.uploadPhotos) {
    const record = after.find((item) => item.id === id);
    if (record?.photo) await pushPhoto(record.id, record.photo);
  }
}

export async function pullRecords(): Promise<Array<LogRecord & { hasPhoto: boolean }> | null> {
  try {
    const response = await fetch("/api/log");
    if (!response.ok) return null;
    const body = (await response.json()) as { records?: Array<LogRecord & { hasPhoto: boolean }> };
    return body.records ?? [];
  } catch {
    return null;
  }
}

export async function pullPhoto(id: string): Promise<Blob | null> {
  try {
    const response = await fetch(`/api/log?id=${encodeURIComponent(id)}`);
    if (!response.ok) return null;
    return await response.blob();
  } catch {
    return null;
  }
}
