"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "./auth";
import { repo } from "./repo";
import { takeLegacyStars } from "./settings";
import type { StarProgress } from "./types";

/*
 * Bintang anak per akun. Sumber kebenaran: tabel star_progress di database
 * (mode demo: localStorage). Di sini ada salinan lokal agar angka langsung tampil
 * dan kegiatan yang selesai saat offline tetap terkirim nanti (antrean `pending`).
 */

const EMPTY: StarProgress = { earned: {}, started: {}, stars: 0, completed: 0, goal_target: null, goal_reward: null, goal_base: 0 };

let uid: string | null = null;
let state: StarProgress = EMPTY;
let pending: Record<string, number> = {};
const listeners = new Set<() => void>();

const cacheKey = (id: string) => `dmk.stars.v1.${id}`;

function persist() {
  if (!uid) return;
  try {
    localStorage.setItem(cacheKey(uid), JSON.stringify({ state, pending }));
  } catch {
    /* penyimpanan penuh / mode privat */
  }
}

function set(next: StarProgress) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

/** Hasil dari server: pertahankan catatan "mulai" lokal yang belum sempat terkirim */
function setFromServer(next: StarProgress) {
  const started = { ...state.started, ...next.started };
  for (const k of Object.keys(next.earned)) delete started[k];
  state = { ...next, started };
  persist();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Ganti akun: muat salinan lokal, lalu kirim antrean + bintang lama perangkat ke server */
function switchUser(id: string | null) {
  if (id === uid) return;
  uid = id;
  pending = {};
  state = EMPTY;
  if (id) {
    try {
      const raw = localStorage.getItem(cacheKey(id));
      if (raw) {
        const saved = JSON.parse(raw) as { state?: StarProgress; pending?: Record<string, number> };
        state = { ...EMPTY, ...saved.state };
        pending = saved.pending ?? {};
      }
    } catch {
      /* abaikan salinan rusak */
    }
  }
  listeners.forEach((l) => l());
  if (!id) return;

  const legacy = takeLegacyStars();
  const sent = { ...pending };
  const earned = { ...legacy.earned, ...sent };
  repo
    .syncStars(earned, legacy.extra)
    .then((r) => {
      if (uid !== id) return;
      for (const [k, v] of Object.entries(sent)) if (pending[k] === v) delete pending[k];
      setFromServer(r);
    })
    .catch(() => legacy.restore());
}

/** Bintang baru yang didapat bila kegiatan `key` selesai dengan `n` bintang */
export function starsToGain(key: string, n: number) {
  return Math.max(0, n - (state.earned[key] ?? 0));
}

/**
 * Catat kegiatan selesai. Mengulang kegiatan yang sama tidak menambah bintang;
 * level lebih sulit (bintang lebih banyak) hanya menambah selisihnya.
 */
export function awardStars(key: string, n: number) {
  const best = state.earned[key];
  const gain = Math.max(0, n - (best ?? 0));
  if (best !== undefined && gain === 0) return;
  const value = Math.max(best ?? 0, n);
  pending = { ...pending, [key]: value };
  set({ ...state, stars: state.stars + gain, completed: state.completed + (best === undefined ? 1 : 0), earned: { ...state.earned, [key]: value } });
  const id = uid;
  if (!id) return;
  repo
    .syncStars({ [key]: value })
    .then((r) => {
      if (uid !== id) return;
      if (pending[key] === value) {
        pending = { ...pending };
        delete pending[key];
      }
      setFromServer(r);
    })
    .catch(() => undefined);
}

async function setGoal(target: number | null, reward: string) {
  setFromServer(await repo.setStarGoal(target, reward));
}

/**
 * Tandai kegiatan sudah dimainkan (status "Dikerjakan"). Dipanggil setelah
 * anak bermain beberapa detik; kegiatan yang sudah selesai tidak diubah.
 */
export function markStarted(key: string) {
  if (!uid || state.started[key] || state.earned[key]) return;
  set({ ...state, started: { ...state.started, [key]: Date.now() } });
  const id = uid;
  repo
    .markStarted(key)
    .then((r) => uid === id && setFromServer(r))
    .catch(() => undefined);
}

export type CardStatus = { kind: "done"; stars: number } | { kind: "doing"; since: number } | { kind: "new" } | null;

/** Status kartu untuk akun ini: Selesai > Dikerjakan > Baru (Baru bertahan 7 hari sampai ada progres) */
export function cardStatus(s: Pick<StarProgress, "earned" | "started">, id: string, fresh: boolean): CardStatus {
  if (s.earned[id]) return { kind: "done", stars: s.earned[id] };
  if (s.started[id]) return { kind: "doing", since: s.started[id] };
  return fresh ? { kind: "new" } : null;
}

async function reset() {
  pending = {};
  set(await repo.resetStars());
}

export function useStars() {
  const s = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  return { ...s, setGoal, reset };
}

/** Pasang di dalam AuthProvider: ikuti akun yang sedang masuk */
export function StarsProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const id = profile?.id ?? null;
  useEffect(() => switchUser(id), [id]);
  return children;
}

/* ───────── Lencana ───────── */

export interface BadgeDef {
  at: number;
  emoji: string;
  name: string;
}

export const BADGES: BadgeDef[] = [
  { at: 5, emoji: "🌟", name: "Bintang Kecil" },
  { at: 15, emoji: "🧭", name: "Penjelajah" },
  { at: 30, emoji: "🎨", name: "Seniman Cilik" },
  { at: 50, emoji: "🏅", name: "Juara Kreatif" },
  { at: 80, emoji: "🦉", name: "Si Pintar" },
  { at: 120, emoji: "🚀", name: "Super Kreator" },
  { at: 200, emoji: "👑", name: "Legenda Kidszona" },
];

export function badgeProgress(stars: number) {
  const got = BADGES.filter((b) => stars >= b.at);
  const current = got.at(-1) ?? null;
  const next = BADGES.find((b) => stars < b.at) ?? null;
  const from = current?.at ?? 0;
  const pct = next ? (stars - from) / (next.at - from) : 1;
  return { got, current, next, toNext: next ? next.at - stars : 0, pct };
}

/** Lencana yang baru terbuka saat bintang naik dari `before` ke `after` */
export function badgeUnlocked(before: number, after: number) {
  return BADGES.filter((b) => before < b.at && after >= b.at).at(-1) ?? null;
}

/** Kemajuan target hadiah dari orang tua */
export function goalProgress(s: Pick<StarProgress, "stars" | "goal_target" | "goal_reward" | "goal_base">, stars = s.stars) {
  if (!s.goal_target) return null;
  const have = Math.max(0, stars - s.goal_base);
  return { have: Math.min(have, s.goal_target), target: s.goal_target, reward: s.goal_reward ?? "Hadiah", done: have >= s.goal_target };
}
