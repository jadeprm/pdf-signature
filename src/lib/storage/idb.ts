"use client";

import type { PendingPdfRecord, SavedSignature } from "@/lib/pdf/types";

const DB_NAME = "pdf-sign-local-v1";
const DB_VERSION = 1;
const STORE_PENDING = "pending_pdfs";
const STORE_SIGNATURES = "saved_signatures";
const PENDING_KEY = "active-self-sign";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PENDING)) {
        db.createObjectStore(STORE_PENDING, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_SIGNATURES)) {
        db.createObjectStore(STORE_SIGNATURES, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
  });
}

export async function savePendingPdf(
  name: string,
  bytes: Uint8Array
): Promise<boolean> {
  try {
    const db = await openDb();
    const record: PendingPdfRecord = {
      id: PENDING_KEY,
      name,
      bytes: bytes.slice(0).buffer,
      createdAt: Date.now(),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PENDING, "readwrite");
      tx.objectStore(STORE_PENDING).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function loadPendingPdf(): Promise<{
  name: string;
  bytes: Uint8Array;
} | null> {
  try {
    const db = await openDb();
    const record = await new Promise<PendingPdfRecord | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_PENDING, "readonly");
        const req = tx.objectStore(STORE_PENDING).get(PENDING_KEY);
        req.onsuccess = () =>
          resolve(req.result as PendingPdfRecord | undefined);
        req.onerror = () => reject(req.error);
      }
    );
    db.close();
    if (!record || !record.bytes) return null;
    return { name: record.name, bytes: new Uint8Array(record.bytes) };
  } catch {
    return null;
  }
}

export async function clearPendingPdf(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PENDING, "readwrite");
      tx.objectStore(STORE_PENDING).delete(PENDING_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore storage errors
  }
}

export async function listSavedSignatures(
  kind?: "signature" | "initials" | "seal"
): Promise<SavedSignature[]> {
  try {
    const db = await openDb();
    const items = await new Promise<SavedSignature[]>((resolve, reject) => {
      const tx = db.transaction(STORE_SIGNATURES, "readonly");
      const req = tx.objectStore(STORE_SIGNATURES).getAll();
      req.onsuccess = () => resolve((req.result as SavedSignature[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    const filtered = kind ? items.filter((s) => s.kind === kind) : items;
    return filtered.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function saveSignatureToDevice(
  sig: Omit<SavedSignature, "id" | "createdAt">
): Promise<SavedSignature | null> {
  try {
    const db = await openDb();
    const record: SavedSignature = {
      ...sig,
      id: `sig_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SIGNATURES, "readwrite");
      tx.objectStore(STORE_SIGNATURES).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function deleteSignatureFromDevice(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SIGNATURES, "readwrite");
      tx.objectStore(STORE_SIGNATURES).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
