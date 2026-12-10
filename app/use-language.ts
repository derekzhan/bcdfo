"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { Language } from "./fishing-data";

const KEY = "salmon-guide-language";
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

const readLanguage = (): Language => (window.localStorage.getItem(KEY) === "en" ? "en" : "zh");
// The server always renders Chinese; a saved English choice applies once hydrated.
const serverLanguage = (): Language => "zh";

export function useLanguage(): [Language, (next: Language) => void] {
  const language = useSyncExternalStore(subscribe, readLanguage, serverLanguage);

  useEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    window.localStorage.setItem(KEY, next);
    listeners.forEach((listener) => listener());
  }, []);

  return [language, setLanguage];
}
