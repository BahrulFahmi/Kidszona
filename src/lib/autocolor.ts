"use client";

import { rasterize } from "./media";

/**
 * Pewarnaan otomatis gambar garis (gambar/PDF) untuk "contoh berwarna".
 * Setiap bidang tertutup diisi satu warna palet; bidang yang bersebelahan
 * diusahakan berbeda warna. Garis asli digambar ulang di atasnya (multiply)
 * sehingga tetap tajam. Semua diproses di browser, tanpa layanan luar.
 */

const BASE = ["#FF8A3D", "#2EC4B6", "#FFD166", "#FF5D8F", "#52B788", "#8338EC", "#4CC9F0", "#F4A261", "#90BE6D", "#F28482"];
/** Warna lembut untuk bidang sangat besar (biasanya langit/latar) */
const SOFT = ["#CDEFFB", "#FFF1C7", "#DDF5E6", "#FCE1EA", "#E9E1FF"];

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** PRNG kecil agar "Acak ulang" bisa diulang dengan seed yang sama */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface AutoColorOptions {
  seed?: number;
  /** Sisi terpanjang hasil (px) */
  maxSide?: number;
  /** Warnai bidang yang menyentuh tepi gambar (latar luar). Bawaan: dibiarkan putih. */
  fillOutside?: boolean;
}

export async function autoColor(lineArtUrl: string, opts: AutoColorOptions = {}): Promise<HTMLCanvasElement> {
  const src = await rasterize(lineArtUrl, opts.maxSide ?? 1400);
  return autoColorCanvas(src, opts);
}

export function autoColorCanvas(src: HTMLCanvasElement, { seed = 1, fillOutside = false }: AutoColorOptions = {}): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const n = w * h;
  const sctx = src.getContext("2d", { willReadFrequently: true })!;
  const px = sctx.getImageData(0, 0, w, h).data;

  // 1) Kecerahan tiap piksel (transparan dianggap putih) dan topeng garis
  const lum = new Uint8Array(n);
  const wall = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const a = px[o + 3] / 255;
    const l = (px[o] * 0.299 + px[o + 1] * 0.587 + px[o + 2] * 0.114) * a + 255 * (1 - a);
    lum[i] = l;
    if (l < 170) wall[i] = 1;
  }

  // 2) Tebalkan garis 1 px agar celah kecil tidak membuat warna bocor
  const thick = wall.slice();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!wall[i]) continue;
      if (x > 0) thick[i - 1] = 1;
      if (x < w - 1) thick[i + 1] = 1;
      if (y > 0) thick[i - w] = 1;
      if (y < h - 1) thick[i + w] = 1;
    }
  }

  // 3) Beri label tiap bidang tertutup
  const label = new Int32Array(n).fill(-1);
  const sizes: number[] = [];
  const touchesEdge: boolean[] = [];
  const stack = new Int32Array(n);
  for (let s = 0; s < n; s++) {
    if (thick[s] || label[s] !== -1) continue;
    const id = sizes.length;
    let size = 0;
    let edge = false;
    let sp = 0;
    stack[sp++] = s;
    label[s] = id;
    while (sp) {
      const i = stack[--sp];
      size++;
      const x = i % w;
      const y = (i - x) / w;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
      if (x > 0 && !thick[i - 1] && label[i - 1] === -1) { label[i - 1] = id; stack[sp++] = i - 1; }
      if (x < w - 1 && !thick[i + 1] && label[i + 1] === -1) { label[i + 1] = id; stack[sp++] = i + 1; }
      if (y > 0 && !thick[i - w] && label[i - w] === -1) { label[i - w] = id; stack[sp++] = i - w; }
      if (y < h - 1 && !thick[i + w] && label[i + w] === -1) { label[i + w] = id; stack[sp++] = i + w; }
    }
    sizes.push(size);
    touchesEdge.push(edge);
  }

  // 4) Rambatkan label ke piksel garis (BFS) supaya tidak ada tepi putih
  //    dan bidang yang bertemu di tengah garis tercatat sebagai tetangga.
  let queue = new Int32Array(n);
  let qn = 0;
  for (let i = 0; i < n; i++) if (label[i] !== -1) queue[qn++] = i;
  let next = new Int32Array(n);
  while (qn) {
    let nn = 0;
    for (let k = 0; k < qn; k++) {
      const i = queue[k];
      const x = i % w;
      const id = label[i];
      const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const j of nb) {
        if (j < 0 || j >= n || label[j] !== -1) continue;
        label[j] = id;
        next[nn++] = j;
      }
    }
    [queue, next] = [next, queue];
    qn = nn;
  }

  // 5) Tetangga antarbidang
  const regions = sizes.length;
  const adj: Set<number>[] = Array.from({ length: regions }, () => new Set<number>());
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const a = label[i];
      if (a < 0) continue;
      if (x < w - 1) { const b = label[i + 1]; if (b >= 0 && b !== a) { adj[a].add(b); adj[b].add(a); } }
      if (y < h - 1) { const b = label[i + w]; if (b >= 0 && b !== a) { adj[a].add(b); adj[b].add(a); } }
    }
  }

  // 6) Pilih warna: bidang besar dulu, hindari warna tetangga
  const rand = mulberry32(seed);
  const shuffle = <T,>(arr: T[]) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const base = shuffle(BASE);
  const soft = shuffle(SOFT);
  const color: ([number, number, number] | null)[] = new Array(regions).fill(null);
  const chosen: string[] = new Array(regions).fill("");
  const order = Array.from({ length: regions }, (_, i) => i).sort((a, b) => sizes[b] - sizes[a]);
  const tiny = Math.max(12, n * 0.00004);
  let softUsed = 0;
  for (const r of order) {
    if (touchesEdge[r] && !fillOutside) continue; // latar luar tetap putih
    if (sizes[r] < tiny) continue; // serpihan kecil: biarkan, akan tertutup garis
    const banned = new Set([...adj[r]].map((t) => chosen[t]).filter(Boolean));
    const big = sizes[r] > n * 0.18;
    const pool = big ? soft : base;
    const start = big ? softUsed++ : Math.floor(rand() * pool.length);
    let pick = pool[start % pool.length];
    for (let k = 0; k < pool.length; k++) {
      const c = pool[(start + k) % pool.length];
      if (!banned.has(c)) { pick = c; break; }
    }
    chosen[r] = pick;
    color[r] = rgb(pick);
  }

  // 7) Susun: warna bidang, digelapkan mengikuti garis asli
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const octx = out.getContext("2d")!;
  const img = octx.createImageData(w, h);
  const d = img.data;
  for (let i = 0; i < n; i++) {
    const c = label[i] >= 0 ? color[label[i]] : null;
    // Hanya garis & tepi halusnya yang digelapkan; arsir abu terang tidak menggelapkan warna
    const k = lum[i] >= 215 ? 1 : lum[i] / 215;
    const o = i * 4;
    d[o] = (c ? c[0] : 255) * k;
    d[o + 1] = (c ? c[1] : 255) * k;
    d[o + 2] = (c ? c[2] : 255) * k;
    d[o + 3] = 255;
  }
  octx.putImageData(img, 0, 0);
  return out;
}
