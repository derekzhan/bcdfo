"use client";

import { useSyncExternalStore } from "react";

const DEVICE_KEY = "salmon-guide-device";
const NICK_KEY = "salmon-guide-nickname";

const listeners = new Set<() => void>();

// crypto.randomUUID is missing on a phone that opened the site over plain
// http. The log still has to save there.
export function newId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    try {
      return crypto.randomUUID();
    } catch {
      // An insecure page throws instead of returning an id.
    }
  }
  return `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

export function deviceId() {
  const existing = localStorage.getItem(DEVICE_KEY);
  if (existing) return existing;
  const created = newId();
  localStorage.setItem(DEVICE_KEY, created);
  return created;
}

function readNickname() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(NICK_KEY) ?? "";
}

export function setStoredNickname(value: string) {
  localStorage.setItem(NICK_KEY, value.slice(0, 24));
  listeners.forEach((listener) => listener());
}

export function useNickname() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    readNickname,
    () => "",
  );
}
