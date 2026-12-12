"use client";

import { useEffect, useSyncExternalStore } from "react";
import { setMuted } from "./sound";
import type { AgeGroup } from "./types";

export interface Settings {
  muted: boolean;
  /** "all" = tampilkan semua rentang usia */
  ageFilter: AgeGroup;
  /** Batas waktu layar per sesi dalam menit; 0 = tanpa batas */
  screenLimit: 0 | 15 | 20 | 30;
}

const DEFAULTS: Settings = { muted: false, ageFilter: "all", screenLimit: 0 };
const KEY = "dmk.settings.v1";

/* Store kecil di atas localStorage, dibaca lewat useSyncExternalStore agar aman untuk SSR. */
let cache: Settings | null = null;
const listeners = new Set<() => void>();

function read(): Settings {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
  } catch {
    cache = DEFAULTS;
  }
  return cache!;
}

function write(next: Settings) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* penyimpanan penuh / mode privat */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

const update = (patch: Partial<Settings>) => write({ ...read(), ...patch });
/**
 * Bintang lama yang dulu disimpan di perangkat (sebelum bintang pindah ke database).
 * Diambil sekali lalu dihapus dari perangkat; `restore` mengembalikannya bila kirim gagal.
 */
export function takeLegacyStars(): { earned: Record<string, number>; extra: number; restore: () => void } {
  const none = { earned: {}, extra: 0, restore: () => undefined };
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return none;
  }
  if (!("stars" in raw) && !("earned" in raw)) return none;
  const earned = raw.earned && typeof raw.earned === "object" ? (raw.earned as Record<string, number>) : {};
  const sum = Object.values(earned).reduce((a, v) => a + (typeof v === "number" ? v : 0), 0);
  const extra = Math.max(0, (typeof raw.stars === "number" ? raw.stars : 0) - sum);
  const { stars, completed, earned: _e, ...rest } = raw;
  void _e;
  const save = (v: object) => {
    cache = null;
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch {
      /* abaikan */
    }
  };
  save(rest);
  return { earned, extra, restore: () => save({ ...rest, stars, completed, earned }) };
}

export function useSettings() {
  const settings = useSyncExternalStore(subscribe, read, () => DEFAULTS);
  return { ...settings, update };
}

/** Sinkronkan status bisu ke mesin suara */
export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const { muted } = useSettings();
  useEffect(() => setMuted(muted), [muted]);
  return children;
}

export function ageMatches(filter: AgeGroup, group: AgeGroup) {
  return filter === "all" || group === "all" || group === filter;
}
