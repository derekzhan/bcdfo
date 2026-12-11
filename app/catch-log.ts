import { salmonSpecies, type FinClip, type Salmon } from "./catch-check";
import { pacificDayKey } from "./sky";

export const freshwaterSpecies = [
  "RainbowTrout",
  "Cutthroat",
  "Kokanee",
  "LargemouthBass",
  "SmallmouthBass",
  "Perch",
  "Sunfish",
] as const;

export type FreshwaterSpecies = (typeof freshwaterSpecies)[number];
export type LoggableSpecies = Salmon | FreshwaterSpecies;
export const loggableSpecies: readonly LoggableSpecies[] = [...salmonSpecies, ...freshwaterSpecies];

// Lives only in this browser's IndexedDB. Nothing here talks to a server.
export type CatchRecord = {
  id: string;
  createdAt: string;
  region: string;
  spotId: string;
  species: LoggableSpecies;
  fin?: FinClip;
  lengthCm?: number;
  kept: boolean;
  photo?: Blob;
  // True when the metadata (never the photo) was published to the shared list.
  shared?: boolean;
  // The device that published it, so another phone using the same sync code can take it down.
  deviceId?: string;
};

const DB_NAME = "bc-salmon-map";
const STORE = "catches";
export const PHOTO_MAX_SIDE = 1600;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export const addCatch = (record: CatchRecord) => withStore("readwrite", (store) => store.put(record)).then(() => undefined);
export const deleteCatch = (id: string) => withStore("readwrite", (store) => store.delete(id)).then(() => undefined);
export const clearCatches = () => withStore("readwrite", (store) => store.clear()).then(() => undefined);
export const listCatches = () =>
  withStore<CatchRecord[]>("readonly", (store) => store.getAll()).then((records) =>
    records.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );

export type CollectionEntry = { count: number; kept: number; longestCm?: number };

export function collection(records: CatchRecord[]) {
  const entries = Object.fromEntries(salmonSpecies.map((species) => [species, { count: 0, kept: 0 }])) as Record<Salmon, CollectionEntry>;
  for (const record of records) {
    const entry = entries[record.species as Salmon];
    if (!entry) continue;
    entry.count += 1;
    if (record.kept) entry.kept += 1;
    if (record.lengthCm !== undefined && (entry.longestCm === undefined || record.lengthCm > entry.longestCm)) {
      entry.longestCm = record.lengthCm;
    }
  }
  const found = salmonSpecies.filter((species) => entries[species].count > 0).length;
  return { entries, found, total: salmonSpecies.length };
}

export function allSpeciesCollection(records: CatchRecord[]) {
  const entries = Object.fromEntries(loggableSpecies.map((species) => [species, { count: 0, kept: 0 }])) as Record<LoggableSpecies, CollectionEntry>;
  for (const record of records) {
    const entry = entries[record.species];
    if (!entry) continue;
    entry.count += 1;
    if (record.kept) entry.kept += 1;
    if (record.lengthCm !== undefined && (entry.longestCm === undefined || record.lengthCm > entry.longestCm)) {
      entry.longestCm = record.lengthCm;
    }
  }
  const found = loggableSpecies.filter((species) => entries[species].count > 0).length;
  return { entries, found, total: loggableSpecies.length };
}

// Distinct Pacific calendar days in the current month. Two fish on one day
// count as one trip.
export function daysThisMonth(dates: string[], now: Date) {
  const month = pacificDayKey(now).slice(0, 7);
  const days = dates.flatMap((date) => {
    if (!Number.isFinite(Date.parse(date))) return [];
    const key = pacificDayKey(new Date(date));
    return key.startsWith(month) ? [key] : [];
  });
  return new Set(days).size;
}

// The Pacific calendar year, so a fish caught on New Year's Eve in BC stays in
// that year even though the server clock may already have turned.
export function yearSummary(records: CatchRecord[], now: Date) {
  const year = pacificDayKey(now).slice(0, 4);
  const inYear = records.filter((record) => {
    const time = Date.parse(record.createdAt);
    return Number.isFinite(time) && pacificDayKey(new Date(record.createdAt)).startsWith(year);
  });
  const days = new Set(inYear.map((record) => pacificDayKey(new Date(record.createdAt)))).size;
  return {
    year,
    total: inYear.length,
    kept: inYear.filter((record) => record.kept).length,
    days,
    entries: allSpeciesCollection(inYear).entries,
  };
}

// Phone photos run to 12 MP; the log only needs enough for a card and a look.
export async function shrinkPhoto(url: string, maxSide = PHOTO_MAX_SIDE): Promise<Blob> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the photo"))), "image/jpeg", 0.85),
  );
}
