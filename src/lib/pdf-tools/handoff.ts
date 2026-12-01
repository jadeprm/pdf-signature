"use client";

/**
 * Landing page -> `/editor/[tool]` file hand-off through IndexedDB, so the
 * workspace opens with a full page load (no marketing/ad script survives) and
 * file bytes never touch the network. Separate DB from the self-sign store so
 * neither schema has to migrate.
 */
const DB_NAME = "playdf-tools-v1";
const STORE = "pending";
const KEY = "active";

export interface ToolFile {
  name: string;
  bytes: Uint8Array;
}

interface PendingRecord {
  id: string;
  tool: string;
  files: ToolFile[];
  savedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
  });
}

function tx<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = run(t.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        t.oncomplete = () => db.close();
      })
  );
}

export async function savePendingToolFiles(
  tool: string,
  files: ToolFile[]
): Promise<boolean> {
  try {
    const record: PendingRecord = { id: KEY, tool, files, savedAt: Date.now() };
    await tx("readwrite", (s) => s.put(record));
    return true;
  } catch {
    return false;
  }
}

/** Reads and deletes the pending files if they were saved for `tool` in the last 10 minutes. */
export async function takePendingToolFiles(tool: string): Promise<ToolFile[] | null> {
  try {
    const rec = (await tx("readonly", (s) => s.get(KEY))) as PendingRecord | undefined;
    if (!rec) return null;
    await tx("readwrite", (s) => s.delete(KEY));
    if (rec.tool !== tool || Date.now() - rec.savedAt > 10 * 60 * 1000) return null;
    return rec.files;
  } catch {
    return null;
  }
}
