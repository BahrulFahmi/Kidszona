"use client";

import { useEffect, useSyncExternalStore } from "react";
import { setMuted } from "./sound";
import type { AgeGroup } from "./types";

export interface Settings {
  muted: boolean;
  /** "all" = tampilkan semua rentang usia */
  ageFilter: AgeGroup;
  stars: number;
  /** Batas waktu layar per sesi dalam menit; 0 = tanpa batas */
  screenLimit: 0 | 15 | 20 | 30;
  /** Jumlah aktivitas yang diselesaikan (tiap kegiatan dihitung sekali) */
  completed: number;
  /** Bintang terbanyak yang pernah didapat per kegiatan (kunci = id kegiatan) */
  earned: Record<string, number>;
}

const DEFAULTS: Settings = { muted: false, ageFilter: "all", stars: 0, screenLimit: 0, completed: 0, earned: {} };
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
/** Bintang baru yang akan didapat bila kegiatan `key` selesai dengan `n` bintang. */
export function starsToGain(key: string, n: number) {
  return Math.max(0, n - (read().earned[key] ?? 0));
}

/**
 * Catat kegiatan selesai. Kegiatan yang diulang tidak menambah bintang lagi;
 * hanya level lebih sulit (bintang lebih banyak) yang menambah selisihnya.
 */
const addStars = (key: string, n: number) => {
  const s = read();
  const best = s.earned[key];
  const gain = Math.max(0, n - (best ?? 0));
  if (best !== undefined && gain === 0) return;
  write({ ...s, stars: s.stars + gain, completed: s.completed + (best === undefined ? 1 : 0), earned: { ...s.earned, [key]: Math.max(best ?? 0, n) } });
};

export function useSettings() {
  const settings = useSyncExternalStore(subscribe, read, () => DEFAULTS);
  return { ...settings, update, addStars };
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
