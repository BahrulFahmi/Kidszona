"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Penyimpanan karya yang belum selesai (draf) di IndexedDB perangkat.
 * Gambar bisa beberapa MB, jadi tidak memakai localStorage.
 */

export interface Draft {
  key: string; // `${userId}:${activityId}`
  userId: string;
  activityId: string;
  title: string;
  /** Lapisan cat (PNG) */
  paint: Blob;
  /** Pratinjau kecil gabungan cat + garis (data URL) */
  thumb: string;
  /** Gambar utuh di atas latar putih (JPEG) untuk dicetak/diunduh dari galeri; draf lama belum punya */
  image?: Blob;
  width: number;
  height: number;
  /** Ditandai selesai oleh anak (tombol Selesai) */
  finished?: boolean;
  updatedAt: number;
}

const DB = "dmk-drafts";
const STORE = "drafts";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(STORE, { keyPath: "key" });
      store.createIndex("userId", "userId");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const draftKey = (userId: string, activityId: string) => `${userId}:${activityId}`;

export function saveDraft(d: Draft) {
  return tx("readwrite", (s) => s.put(d));
}

export function getDraft(userId: string, activityId: string) {
  return tx<Draft | undefined>("readonly", (s) => s.get(draftKey(userId, activityId)));
}

export function deleteDraft(userId: string, activityId: string) {
  return tx("readwrite", (s) => s.delete(draftKey(userId, activityId)));
}

/** Hapus semua karya/draf milik pengguna di perangkat ini */
export async function deleteAllDrafts(userId: string) {
  const keys = await tx<IDBValidKey[]>("readonly", (s) => s.index("userId").getAllKeys(userId));
  for (const k of keys) await tx("readwrite", (s) => s.delete(k));
}

export async function listDrafts(userId: string): Promise<Draft[]> {
  const all = await tx<Draft[]>("readonly", (s) => s.index("userId").getAll(userId));
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

/** Daftar karya milik pengguna (dimuat ulang lewat `reload`) */
export function useDrafts(userId: string | undefined) {
  const [state, setState] = useState<{ status: "loading" | "ready"; drafts: Draft[] }>({ status: "loading", drafts: [] });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    listDrafts(userId)
      .then((drafts) => alive && setState({ status: "ready", drafts }))
      .catch(() => alive && setState({ status: "ready", drafts: [] }));
    return () => {
      alive = false;
    };
  }, [userId, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
