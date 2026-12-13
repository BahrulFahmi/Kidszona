/**
 * Mengukur kemajuan karya di studio agar tombol "Selesai" bermakna.
 * Dihitung di perangkat pada salinan kecil kanvas (lebar ±200 sel).
 *
 * Mewarnai : persentase bagian DALAM gambar (bukan latar luar) yang sudah berwarna.
 * Menggambar: persentase kanvas yang tercoret, jumlah goresan, dan ragam warna.
 */

export const COLORING_LEVELS = { one: 0.15, two: 0.4, three: 0.7 } as const;
export const DRAWING_LEVELS = { one: 0.008, two: 0.04, three: 0.1, strokes: 3, colors: 3 } as const;

const GRID = 200;

export interface PaintMeasure {
  /** 0–1: bagian yang sudah berwarna */
  ratio: number;
  /** Jumlah warna berbeda yang cukup banyak dipakai */
  colors: number;
}

export interface PaintProgress extends PaintMeasure {
  stars: 0 | 1 | 2 | 3;
  ready: boolean;
  /** 0–1: menuju bintang 3 (untuk cincin kemajuan) */
  toward: number;
}

interface WallGrid {
  gw: number;
  gh: number;
  wall: Uint8Array;
  /** Sel yang dihitung: bagian dalam gambar (mewarnai) atau semua non-garis */
  area: Uint8Array;
  areaCount: number;
}

const gridCache = new WeakMap<Uint8Array, WallGrid>();

function gridSize(w: number, h: number) {
  const gw = Math.max(1, Math.min(GRID, w));
  const gh = Math.max(1, Math.round((h / w) * gw));
  return { gw, gh };
}

/** Garis gambar → grid kasar; sel bergaris bila ada piksel garis di dalamnya (menutup celah kecil) */
function wallGrid(mask: Uint8Array | null, w: number, h: number, inside: boolean): WallGrid {
  const { gw, gh } = gridSize(w, h);
  const cached = mask ? gridCache.get(mask) : undefined;
  if (cached && cached.gw === gw && cached.gh === gh && inside) return cached;

  const wall = new Uint8Array(gw * gh);
  if (mask) {
    for (let y = 0; y < h; y++) {
      const gy = Math.min(gh - 1, Math.floor((y / h) * gh));
      const row = y * w;
      for (let x = 0; x < w; x++) if (mask[row + x]) wall[gy * gw + Math.min(gw - 1, Math.floor((x / w) * gw))] = 1;
    }
  }

  let area = new Uint8Array(gw * gh);
  for (let i = 0; i < area.length; i++) area[i] = wall[i] ? 0 : 1;
  let areaCount = area.reduce((a, b) => a + b, 0);

  if (inside && mask) {
    // Isi dari tepi: sel yang terjangkau = latar luar gambar
    const outside = new Uint8Array(gw * gh);
    const stack: number[] = [];
    const push = (i: number) => {
      if (!wall[i] && !outside[i]) {
        outside[i] = 1;
        stack.push(i);
      }
    };
    for (let x = 0; x < gw; x++) {
      push(x);
      push((gh - 1) * gw + x);
    }
    for (let y = 0; y < gh; y++) {
      push(y * gw);
      push(y * gw + gw - 1);
    }
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % gw;
      if (x > 0) push(i - 1);
      if (x < gw - 1) push(i + 1);
      if (i >= gw) push(i - gw);
      if (i < gw * (gh - 1)) push(i + gw);
    }
    const inner = new Uint8Array(gw * gh);
    let innerCount = 0;
    for (let i = 0; i < inner.length; i++) {
      if (!wall[i] && !outside[i]) {
        inner[i] = 1;
        innerCount++;
      }
    }
    // Garis terbuka (bagian dalam "bocor"): pakai semua area non-garis
    if (innerCount >= areaCount * 0.03 && innerCount > 20) {
      area = inner;
      areaCount = innerCount;
    }
  }

  const g = { gw, gh, wall, area, areaCount };
  if (mask && inside) gridCache.set(mask, g);
  return g;
}

/** Ukur kanvas cat (latar putih) terhadap area yang dihitung */
export function measurePaint(paint: HTMLCanvasElement, mask: Uint8Array | null, mode: "coloring" | "drawing"): PaintMeasure {
  const w = paint.width;
  const h = paint.height;
  const grid = wallGrid(mask, w, h, mode === "coloring");
  const small = document.createElement("canvas");
  small.width = grid.gw;
  small.height = grid.gh;
  const g = small.getContext("2d", { willReadFrequently: true });
  if (!g || grid.areaCount === 0) return { ratio: 0, colors: 0 };
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "medium";
  g.drawImage(paint, 0, 0, grid.gw, grid.gh);
  const d = g.getImageData(0, 0, grid.gw, grid.gh).data;

  let colored = 0;
  const buckets = new Map<number, number>();
  for (let i = 0; i < grid.area.length; i++) {
    if (!grid.area[i]) continue;
    const o = i * 4;
    const r = d[o];
    const gg = d[o + 1];
    const b = d[o + 2];
    const max = Math.max(r, gg, b);
    const min = Math.min(r, gg, b);
    const lum = (r + gg + b) / 3;
    if (max - min > 28 || lum < 225) {
      colored++;
      const key = ((r >> 5) << 6) | ((gg >> 5) << 3) | (b >> 5);
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
  }
  const minCells = Math.max(3, colored * 0.04);
  const colors = [...buckets.values()].filter((n) => n >= minCells).length;
  return { ratio: colored / grid.areaCount, colors };
}

/** Ubah ukuran jadi bintang & status tombol Selesai */
export function judgePaint(m: PaintMeasure, mode: "coloring" | "drawing", strokes: number): PaintProgress {
  if (mode === "coloring") {
    const L = COLORING_LEVELS;
    const stars = m.ratio >= L.three ? 3 : m.ratio >= L.two ? 2 : m.ratio >= L.one ? 1 : 0;
    return { ...m, stars, ready: stars > 0, toward: Math.min(1, m.ratio / L.three) };
  }
  const L = DRAWING_LEVELS;
  const base = strokes >= L.strokes && m.ratio >= L.one;
  const stars = !base ? 0 : m.ratio >= L.three && m.colors >= L.colors ? 3 : m.ratio >= L.two ? 2 : 1;
  const toward = Math.min(1, (Math.min(strokes, L.strokes) / L.strokes) * 0.25 + Math.min(1, m.ratio / L.three) * 0.75);
  return { ...m, stars, ready: stars > 0, toward };
}
