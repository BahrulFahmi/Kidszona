"use client";

import { useSyncExternalStore } from "react";
import type { Engine } from "./types";

/**
 * Riwayat bermain anak untuk laporan orang tua.
 * Disimpan HANYA di perangkat (localStorage), tidak dikirim ke server.
 */
export interface Visit {
  id: string;
  title: string;
  engine: Engine;
  /** waktu mulai (ms epoch) */
  at: number;
  /** lama bermain aktif (ms), hanya saat layar terlihat */
  ms: number;
  done: boolean;
}

export const ACTIVITY_LOG_KEY = "dmk.activity.v1";
const MAX = 600;
const KEEP_MS = 60 * 864e5; // 60 hari

let cache: Visit[] | null = null;
const listeners = new Set<() => void>();
const EMPTY: Visit[] = [];

function read(): Visit[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(ACTIVITY_LOG_KEY);
    cache = raw ? (JSON.parse(raw) as Visit[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: Visit[]) {
  const cutoff = Date.now() - KEEP_MS;
  cache = next.filter((v) => v.at >= cutoff).slice(-MAX);
  try {
    localStorage.setItem(ACTIVITY_LOG_KEY, JSON.stringify(cache));
  } catch {
    /* penuh / mode privat */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useActivityLog() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function clearActivityLog() {
  write([]);
}

/* ── Kunjungan yang sedang berjalan ── */
let current: { visit: Visit; since: number | null } | null = null;

function flush() {
  if (!current) return;
  const now = Date.now();
  if (current.since !== null) {
    current.visit.ms += now - current.since;
    current.since = document.visibilityState === "visible" ? now : null;
  }
  const v = current.visit;
  // Kunjungan sangat singkat (< 5 detik) tanpa selesai tidak dicatat
  if (v.ms < 5000 && !v.done) return;
  const list = read().filter((x) => !(x.id === v.id && x.at === v.at));
  write([...list, { ...v }]);
}

function onVisibility() {
  if (!current) return;
  if (document.visibilityState === "visible") current.since = Date.now();
  else flush();
}

/** Mulai mencatat aktivitas; kembalikan fungsi untuk mengakhiri */
export function startVisit(a: { id: string; title: string; engine: Engine }) {
  endVisit();
  current = { visit: { ...a, at: Date.now(), ms: 0, done: false }, since: document.visibilityState === "visible" ? Date.now() : null };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", flush);
  return endVisit;
}

export function endVisit() {
  if (!current) return;
  flush();
  current = null;
  document.removeEventListener("visibilitychange", onVisibility);
  window.removeEventListener("pagehide", flush);
}

/** Tandai aktivitas yang sedang dimainkan sebagai selesai (dipanggil layar perayaan) */
export function markVisitDone() {
  if (!current) return;
  current.visit.done = true;
  flush();
}
