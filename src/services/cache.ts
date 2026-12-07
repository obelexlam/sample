// Offline cache: keeps the most recent forecast in IndexedDB so the app can
// show it without a connection.
//
// The cache is best-effort. If IndexedDB is unavailable (private mode, quota
// exceeded, blocked), saving silently does nothing and loading returns null.
// A cache problem must never stop the app from working online.

import type { WeatherData } from "../types/weather";

const DB_NAME = "sky-track";
const DB_VERSION = 1;
const STORE = "weather";
const KEY = "latest";

// Bump when the WeatherData shape changes. Older cached records are then
// ignored instead of crashing the UI with missing fields.
const SCHEMA_VERSION = 1;

interface CacheRecord {
  schema: number;
  data: WeatherData;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open the cache"));
  });
}

/** Runs one request inside a transaction and resolves once it has committed. */
async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = run(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error ?? request.error);
      tx.onabort = () => reject(tx.error ?? new Error("Cache transaction aborted"));
    });
  } finally {
    db.close();
  }
}

function isValidRecord(value: unknown): value is CacheRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Partial<CacheRecord>;
  return (
    record.schema === SCHEMA_VERSION &&
    typeof record.data === "object" &&
    record.data !== null &&
    typeof record.data.fetchedAt === "number" &&
    typeof record.data.current === "object" &&
    Array.isArray(record.data.hourly) &&
    Array.isArray(record.data.daily)
  );
}

/** Saves the forecast as the latest one, replacing the previous entry. */
export async function saveWeather(data: WeatherData): Promise<void> {
  try {
    const record: CacheRecord = { schema: SCHEMA_VERSION, data };
    await withStore("readwrite", (store) => store.put(record, KEY));
  } catch {
    // Best effort: ignore cache write failures.
  }
}

/** Returns the last saved forecast, or null if there is none or it is unusable. */
export async function loadWeather(): Promise<WeatherData | null> {
  try {
    const record: unknown = await withStore("readonly", (store) => store.get(KEY));
    return isValidRecord(record) ? record.data : null;
  } catch {
    return null;
  }
}

/** Removes the saved forecast. */
export async function clearWeather(): Promise<void> {
  try {
    await withStore("readwrite", (store) => store.delete(KEY));
  } catch {
    // Best effort.
  }
}
