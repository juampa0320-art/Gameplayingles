// Durable saving for phones. Every save goes to two places on the device:
// localStorage (instant, read at startup) and IndexedDB (a transactional database,
// the store Apple recommends for home-screen apps). The newer copy wins on load,
// so the game survives either one being lost when iOS closes the app.
import { useSyncExternalStore } from 'react';

const LOCAL_KEY = 'fluent-life:save';
const LOCAL_META = 'fluent-life:save-meta';
const DB_NAME = 'fluent-life';
const STORE = 'kv';
const SAVE_RECORD = 'save';
const META_RECORD = 'meta';
/** If the database doesn't answer in time (a known iOS hiccup), carry on without it. */
const DB_TIMEOUT_MS = 1500;

export type StoreHealth = 'unknown' | 'ok' | 'failed' | 'unsupported';

export interface SaveStatus {
  lastSavedAt: number | null;
  local: StoreHealth;
  backup: StoreHealth;
  /** The browser promised not to clear this site's data on its own (null: unknown). */
  persisted: boolean | null;
  /** Times the game has been opened on this device (resets only if the device wipes its data). */
  launches: number;
  firstSeen: number | null;
  /** Progress was recovered from the backup copy at startup. */
  restoredFromBackup: boolean;
}

let status: SaveStatus = {
  lastSavedAt: null,
  local: 'unknown',
  backup: 'unknown',
  persisted: null,
  launches: 0,
  firstSeen: null,
  restoredFromBackup: false,
};
const listeners = new Set<() => void>();
const setStatus = (patch: Partial<SaveStatus>) => {
  status = { ...status, ...patch };
  listeners.forEach((l) => l());
};

export const saveStatusStore = {
  get: () => status,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
export const useSaveStatus = () => useSyncExternalStore(saveStatusStore.subscribe, saveStatusStore.get, saveStatusStore.get);

export interface SavedCopy {
  raw: unknown;
  savedAt: number;
}

/** Picks the copy to load: the most recently saved one. */
export function pickNewest(local: SavedCopy | null, backup: SavedCopy | null): 'local' | 'backup' | null {
  if (!local && !backup) return null;
  if (!backup) return 'local';
  if (!local) return 'backup';
  return backup.savedAt > local.savedAt ? 'backup' : 'local';
}

// ── localStorage ───────────────────────────────────────────

function readLocalMeta(): { savedAt: number; launches: number; firstSeen: number | null } {
  try {
    const meta = JSON.parse(localStorage.getItem(LOCAL_META) ?? 'null') as Record<string, unknown> | null;
    return {
      savedAt: typeof meta?.savedAt === 'number' ? meta.savedAt : 0,
      launches: typeof meta?.launches === 'number' ? meta.launches : 0,
      firstSeen: typeof meta?.firstSeen === 'number' ? meta.firstSeen : null,
    };
  } catch {
    return { savedAt: 0, launches: 0, firstSeen: null };
  }
}

function writeLocalMeta(patch: Partial<{ savedAt: number; launches: number; firstSeen: number | null }>) {
  try {
    localStorage.setItem(LOCAL_META, JSON.stringify({ ...readLocalMeta(), ...patch }));
  } catch {
    // Reported through status.local by the save itself.
  }
}

/** The save in localStorage, read synchronously at startup. */
export function readLocalCopy(): SavedCopy | null {
  try {
    const stored = localStorage.getItem(LOCAL_KEY);
    if (!stored) return null;
    // Saves from before this backup existed have no timestamp: treat them as old.
    return { raw: JSON.parse(stored) as unknown, savedAt: readLocalMeta().savedAt };
  } catch {
    return null;
  }
}

function writeLocal(json: string, savedAt: number): boolean {
  try {
    localStorage.setItem(LOCAL_KEY, json);
    writeLocalMeta({ savedAt });
    return true;
  } catch {
    return false;
  }
}

// ── IndexedDB ──────────────────────────────────────────────

let dbPromise: Promise<IDBDatabase | null> | null = null;

function withTimeout<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), DB_TIMEOUT_MS);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = withTimeout(
    new Promise<IDBDatabase | null>((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('blocked'));
    }),
    null,
  );
  return dbPromise;
}

async function dbGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return withTimeout(
    new Promise<T | null>((resolve, reject) => {
      const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      request.onsuccess = () => resolve((request.result as T | undefined) ?? null);
      request.onerror = () => reject(request.error);
    }),
    null,
  );
}

async function dbPut(key: string, value: unknown): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return withTimeout(
    new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }),
    false,
  );
}

async function dbDelete(key: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await withTimeout(
    new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    }),
    undefined,
  );
}

/** The backup copy in IndexedDB (null if missing or unavailable). */
export async function readBackupCopy(): Promise<SavedCopy | null> {
  try {
    const record = await dbGet<{ json: string; savedAt: number }>(SAVE_RECORD);
    if (!record || typeof record.json !== 'string') return null;
    return { raw: JSON.parse(record.json) as unknown, savedAt: Number(record.savedAt) || 0 };
  } catch {
    return null;
  }
}

// ── Public API ─────────────────────────────────────────────

let lastJson = '';

/** Writes the game to both stores. Cheap to call often: unchanged saves are skipped. */
export function persist(state: unknown, force = false) {
  let json: string;
  try {
    json = JSON.stringify(state);
  } catch {
    return;
  }
  if (!force && json === lastJson) return;
  lastJson = json;
  const savedAt = Date.now();
  const localOk = writeLocal(json, savedAt);
  setStatus({ local: localOk ? 'ok' : 'failed', lastSavedAt: localOk ? savedAt : status.lastSavedAt });
  void dbPut(SAVE_RECORD, { json, savedAt }).then((ok) => {
    const backup: StoreHealth = typeof indexedDB === 'undefined' ? 'unsupported' : ok ? 'ok' : 'failed';
    setStatus({ backup, lastSavedAt: ok ? Math.max(savedAt, status.lastSavedAt ?? 0) : status.lastSavedAt });
  });
}

/** Removes both copies (Reset progress). */
export function erase() {
  lastJson = '';
  try {
    localStorage.removeItem(LOCAL_KEY);
    writeLocalMeta({ savedAt: 0 });
  } catch {
    // Nothing to do if storage is unavailable.
  }
  void dbDelete(SAVE_RECORD);
}

/** Counts this launch (kept in both stores) — a diagnostic for devices that wipe data. */
export async function trackLaunch() {
  try {
    localStorage.setItem('fluent-life:probe', '1');
    const ok = localStorage.getItem('fluent-life:probe') === '1';
    localStorage.removeItem('fluent-life:probe');
    if (status.local === 'unknown') setStatus({ local: ok ? 'ok' : 'failed' });
  } catch {
    setStatus({ local: 'failed' });
  }
  if (typeof indexedDB === 'undefined') setStatus({ backup: 'unsupported' });
  else if (status.backup === 'unknown') setStatus({ backup: (await openDb()) ? 'ok' : 'failed' });
  const local = readLocalMeta();
  const backup = await dbGet<{ launches: number; firstSeen: number | null }>(META_RECORD);
  const launches = Math.max(local.launches, backup?.launches ?? 0) + 1;
  const known = [local.firstSeen, backup?.firstSeen].filter((d): d is number => typeof d === 'number');
  const firstSeen = known.length ? Math.min(...known) : Date.now();
  writeLocalMeta({ launches, firstSeen });
  void dbPut(META_RECORD, { launches, firstSeen });
  setStatus({ launches, firstSeen });
}

/** Asks the browser to keep this site's data (iOS / Android may otherwise clear it). */
export async function requestPersistentStorage() {
  try {
    const storage = navigator.storage;
    if (!storage?.persisted) return;
    let persisted = await storage.persisted();
    if (!persisted && storage.persist) persisted = await storage.persist();
    setStatus({ persisted });
  } catch {
    // Not supported: status stays unknown.
  }
}

export const markRestoredFromBackup = () => setStatus({ restoredFromBackup: true });

// ── Backup codes (copy/paste between Safari, the installed app and other devices) ──

const CODE_PREFIX = 'FLSAVE1:';

export function encodeSaveCode(state: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return CODE_PREFIX + btoa(binary);
}

/** Accepts a backup code or a raw JSON save (from Export). Returns null if unreadable. */
export function decodeSaveCode(code: string): unknown {
  const text = code.trim();
  try {
    if (text.startsWith('{')) return JSON.parse(text) as unknown;
    const body = (text.startsWith(CODE_PREFIX) ? text.slice(CODE_PREFIX.length) : text).replace(/\s+/g, '');
    const binary = atob(body);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch {
    return null;
  }
}
