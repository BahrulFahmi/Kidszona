"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Brush,
  Check,
  ChevronDown,
  CloudCheck,
  Download,
  Eraser,
  FileDown,
  FileText,
  Hand,
  Highlighter,
  Loader2,
  Maximize2,
  Minus,
  MoreHorizontal,
  PaintBucket,
  Pen,
  Pencil,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  Save,
  Sticker,
  Trash2,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLeaveGuard } from "@/lib/confirm";
import { deleteDraft, getDraft, saveDraft } from "@/lib/drafts";
import { judgePaint, measurePaint, type PaintProgress } from "@/lib/paint-progress";
import { canvasToPdf, downscale, printImage, rasterize, useImageUrl } from "@/lib/media";
import {
  idleScribble,
  moveScribble,
  play,
  speak,
  startScribble,
  stopScribble,
} from "@/lib/sound";
import { Celebration } from "../celebration";

type Tool =
  | "pencil"
  | "marker"
  | "crayon"
  | "brush"
  | "bucket"
  | "eraser"
  | "sticker"
  | "hand";

const TOOLS: { id: Tool; label: string; icon: LucideIcon; hint: string }[] = [
  { id: "pencil", label: "Pensil", icon: Pencil, hint: "Garis tipis & rapi" },
  { id: "marker", label: "Spidol", icon: Pen, hint: "Warna pekat" },
  { id: "crayon", label: "Krayon", icon: Highlighter, hint: "Tekstur krayon" },
  {
    id: "brush",
    label: "Kuas cat air",
    icon: Brush,
    hint: "Lembut & transparan",
  },
  {
    id: "bucket",
    label: "Ember cat",
    icon: PaintBucket,
    hint: "Isi satu bidang",
  },
  { id: "eraser", label: "Penghapus", icon: Eraser, hint: "Hapus warna" },
  { id: "sticker", label: "Stiker", icon: Sticker, hint: "Tempel stiker" },
  {
    id: "hand",
    label: "Geser",
    icon: Hand,
    hint: "Geser kanvas saat diperbesar",
  },
];

export const STUDIO_PALETTE = [
  "#1D3557",
  "#5C6B7A",
  "#FFFFFF",
  "#8D5524",
  "#C68642",
  "#F1C27D",
  "#E63946",
  "#FF5D8F",
  "#FFB4C8",
  "#FF8A3D",
  "#FFB347",
  "#FFD166",
  "#52B788",
  "#2D6A4F",
  "#A7E07A",
  "#2EC4B6",
  "#4CC9F0",
  "#3A86FF",
  "#8338EC",
  "#C77DFF",
  "#000000",
];

const STICKERS = [
  { emoji: "⭐", name: "Bintang" },
  { emoji: "🌈", name: "Pelangi" },
  { emoji: "🌸", name: "Bunga" },
  { emoji: "🦖", name: "Dinosaurus" },
  { emoji: "🐠", name: "Ikan" },
  { emoji: "🚀", name: "Roket" },
  { emoji: "🐱", name: "Kucing" },
  { emoji: "☀️", name: "Matahari" },
  { emoji: "❤️", name: "Hati" },
];

const MAX_HISTORY = 30;
const LONG_SIDE = 1600;
const MIN_ZOOM = 1;
const MAX_ZOOM = 6;
const AUTOSAVE_MS = 2500;

type Pt = { x: number; y: number };

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Studio lukis berbasis alat.
 * - mode "coloring": gambar garis (gambar/PDF) di lapisan atas, anak mewarnai di lapisan bawah.
 * - mode "drawing": kanvas kosong atau dengan bingkai/template opsional.
 * Kanvas bisa diperbesar (tombol, roda mouse, cubit dua jari) dan karya tersimpan otomatis sebagai draf.
 */
export function PaintStudio({
  activityId,
  title,
  mode,
  lineArtUrl,
  palette,
  pdfUrl,
  referenceUrl,
}: {
  activityId: string;
  title: string;
  mode: "coloring" | "drawing";
  lineArtUrl?: string;
  palette?: string[];
  pdfUrl?: string | null;
  /** Gambar contoh berwarna (PDF/gambar) sebagai panduan anak */
  referenceUrl?: string;
}) {
  const { profile } = useAuth();
  const userId = profile?.id ?? "anon";
  const reference = useImageUrl(referenceUrl, 1600);
  const [showRef, setShowRef] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const paintRef = useRef<HTMLCanvasElement>(null);
  const lineRef = useRef<HTMLCanvasElement>(null);
  const wallMask = useRef<Uint8Array | null>(null);
  const [size, setSize] = useState({ w: LONG_SIDE, h: 1000 });
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    lineArtUrl ? "loading" : "ready",
  );

  const [tool, setTool] = useState<Tool>(
    mode === "coloring" ? "crayon" : "pencil",
  );
  const [color, setColor] = useState("#FF8A3D");
  const [brush, setBrush] = useState(18);
  const [sticker, setSticker] = useState(STICKERS[0]);
  const [done, setDone] = useState(false);

  const undoStack = useRef<ImageData[]>([]);
  const redoStack = useRef<ImageData[]>([]);
  const [hist, setHist] = useState({ undo: 0, redo: 0 });
  const syncHist = () =>
    setHist({ undo: undoStack.current.length, redo: redoStack.current.length });
  const last = useRef<Pt | null>(null);

  const colors = palette?.length
    ? Array.from(new Set([...palette, ...STUDIO_PALETTE]))
    : STUDIO_PALETTE;
  const tools =
    mode === "coloring" ? TOOLS.filter((t) => t.id !== "sticker") : TOOLS;

  const pctx = () =>
    paintRef.current?.getContext("2d", { willReadFrequently: true }) ?? null;

  const fillWhite = useCallback(() => {
    const g = paintRef.current?.getContext("2d", { willReadFrequently: true });
    if (!g) return;
    g.save();
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.restore();
  }, []);

  /* ───── Muat gambar garis (gambar atau PDF) → tentukan ukuran kanvas ───── */
  const [lineSrc, setLineSrc] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!lineArtUrl) {
      queueMicrotask(fillWhite);
      return;
    }
    let alive = true;
    rasterize(lineArtUrl, LONG_SIDE)
      .then((c) => {
        if (!alive) return;
        setSize({ w: c.width, h: c.height });
        setLineSrc(c);
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, [lineArtUrl, fillWhite]);

  /* Setelah kanvas berukuran benar: gambar garis (latar putih dibuat transparan) + mask dinding untuk ember */
  useEffect(() => {
    const lc = lineRef.current;
    const g = lc?.getContext("2d", { willReadFrequently: true });
    if (!lineSrc || !lc || !g || lc.width !== size.w || lc.height !== size.h)
      return;
    const { w, h } = size;
    g.clearRect(0, 0, w, h);
    g.drawImage(lineSrc, 0, 0, w, h);
    try {
      const img = g.getImageData(0, 0, w, h);
      const data = img.data;
      const mask = new Uint8Array(w * h);
      for (let i = 0; i < mask.length; i++) {
        const o = i * 4;
        const lum = (data[o] + data[o + 1] + data[o + 2]) / 3;
        // Latar putih (JPG/PDF) → transparan agar warna di bawahnya terlihat
        if (lum > 235) data[o + 3] = 0;
        else if (lum > 200)
          data[o + 3] = Math.min(
            data[o + 3],
            Math.round(((235 - lum) / 35) * 255),
          );
        mask[i] = data[o + 3] > 90 && lum < 200 ? 1 : 0;
      }
      g.putImageData(img, 0, 0);
      wallMask.current = mask;
    } catch {
      wallMask.current = null; // gambar lintas-domain tanpa CORS: ember tetap jalan tanpa batas garis
    }
    fillWhite();
    undoStack.current = [];
    redoStack.current = [];
    queueMicrotask(() => {
      setHist({ undo: 0, redo: 0 });
      setStatus("ready");
    });
  }, [lineSrc, size, fillWhite]);

  /* ───── Draf: simpan otomatis & lanjutkan ───── */
  const [dirty, setDirty] = useState(false);
  /** Ada coretan baru di sesi ini (bukan sekadar membuka draf lama) */
  const [worked, setWorked] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle",
  );
  const [restored, setRestored] = useState(false);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restoredOnce = useRef(false);

  const composite = useCallback(() => {
    const c = document.createElement("canvas");
    c.width = size.w;
    c.height = size.h;
    const g = c.getContext("2d")!;
    g.drawImage(paintRef.current!, 0, 0);
    if (lineRef.current) g.drawImage(lineRef.current, 0, 0);
    return c;
  }, [size]);

  const persist = useCallback(
    async (finished = false) => {
      const canvas = paintRef.current;
      if (!canvas) return;
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
      setSaveState("saving");
      const paint = await new Promise<Blob>((res, rej) =>
        canvas.toBlob(
          (b) => (b ? res(b) : rej(new Error("toBlob"))),
          "image/png",
        ),
      );
      const flat = document.createElement("canvas");
      flat.width = size.w;
      flat.height = size.h;
      const fg = flat.getContext("2d")!;
      fg.fillStyle = "#fff";
      fg.fillRect(0, 0, flat.width, flat.height);
      fg.drawImage(composite(), 0, 0);
      const image = await new Promise<Blob | undefined>((res) => flat.toBlob((b) => res(b ?? undefined), "image/jpeg", 0.9));
      await saveDraft({
        key: `${userId}:${activityId}`,
        userId,
        activityId,
        title,
        paint,
        thumb: downscale(composite(), 360).toDataURL("image/jpeg", 0.82),
        image,
        width: size.w,
        height: size.h,
        finished,
        updatedAt: Date.now(),
      });
      setDirty(false);
      setSaveState("saved");
    },
    [userId, activityId, title, composite, size],
  );

  const persistRef = useRef(persist);
  useEffect(() => {
    persistRef.current = persist;
  }, [persist]);

  /* ───── Kemajuan karya → tombol Selesai & bintang ───── */
  const strokes = useRef(0);
  const [prog, setProg] = useState<PaintProgress>(() => judgePaint({ ratio: 0, colors: 0 }, mode, 0));
  const measureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [nudge, setNudge] = useState(false);
  const scheduleMeasure = useCallback(() => {
    if (measureTimer.current) clearTimeout(measureTimer.current);
    measureTimer.current = setTimeout(() => {
      const c = paintRef.current;
      if (!c) return;
      try {
        setProg(judgePaint(measurePaint(c, wallMask.current, mode), mode, strokes.current));
      } catch {
        // Kanvas tidak bisa dibaca: jangan menghalangi anak menyelesaikan
        setProg({ ratio: 1, colors: 3, stars: 1, ready: true, toward: 1 });
      }
    }, 250);
  }, [mode]);
  useEffect(
    () => () => {
      if (measureTimer.current) clearTimeout(measureTimer.current);
    },
    [],
  );

  const markDirty = () => {
    strokes.current += 1;
    scheduleMeasure();
    setDirty(true);
    setWorked(true);
    setSaveState("idle");
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(
      () => void persistRef.current().catch(() => setSaveState("idle")),
      AUTOSAVE_MS,
    );
  };

  useEffect(
    () => () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (status !== "ready" || restoredOnce.current) return;
    restoredOnce.current = true;
    getDraft(userId, activityId)
      .then(async (d) => {
        if (!d || d.width !== size.w || d.height !== size.h) return;
        const bmp = await createImageBitmap(d.paint);
        pctx()?.drawImage(bmp, 0, 0);
        bmp.close();
        strokes.current = Math.max(strokes.current, 3);
        scheduleMeasure();
        setRestored(true);
        setSaveState("saved");
      })
      .catch(() => undefined);
  }, [status, userId, activityId, size, scheduleMeasure]);

  // Pemberitahuan "Melanjutkan karyamu" hilang sendiri setelah 5 detik
  useEffect(() => {
    if (!restored) return;
    const t = setTimeout(() => setRestored(false), 5000);
    return () => clearTimeout(t);
  }, [restored]);

  const startOver = async () => {
    fillWhite();
    undoStack.current = [];
    redoStack.current = [];
    syncHist();
    setRestored(false);
    setDirty(false);
    setWorked(false);
    setSaveState("idle");
    strokes.current = 0;
    scheduleMeasure();
    await deleteDraft(userId, activityId).catch(() => undefined);
    play("oops");
  };

  useLeaveGuard({ worked, dirty, save: () => persistRef.current() });

  /* ───── Riwayat ───── */
  const snapshot = () => {
    const g = pctx();
    if (!g) return;
    undoStack.current.push(g.getImageData(0, 0, size.w, size.h));
    if (undoStack.current.length > MAX_HISTORY) undoStack.current.shift();
    redoStack.current = [];
    syncHist();
  };

  const restore = (
    from: React.RefObject<ImageData[]>,
    to: React.RefObject<ImageData[]>,
  ) => {
    const g = pctx();
    const img = from.current.pop();
    if (!g || !img) return;
    to.current.push(g.getImageData(0, 0, size.w, size.h));
    g.putImageData(img, 0, 0);
    play("flip");
    syncHist();
    markDirty();
  };

  /* ───── Zoom & geser ───── */
  const [view, setViewState] = useState({ z: 1, x: 0, y: 0 });
  const viewRef = useRef(view);
  /** Simpan juga ke ref secara sinkron agar event beruntun (roda/cubit) memakai nilai terbaru */
  const setView = useCallback((v: { z: number; x: number; y: number }) => {
    viewRef.current = v;
    setViewState(v);
  }, []);

  const clampView = useCallback((z: number, x: number, y: number) => {
    const zc = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
    if (zc <= 1.001) return { z: 1, x: 0, y: 0 };
    const vp = viewportRef.current?.getBoundingClientRect();
    const st = stageRef.current;
    if (!vp || !st) return { z: zc, x, y };
    const mx = Math.max(0, (st.offsetWidth * zc - vp.width) / 2) + 60;
    const my = Math.max(0, (st.offsetHeight * zc - vp.height) / 2) + 60;
    return {
      z: zc,
      x: Math.max(-mx, Math.min(mx, x)),
      y: Math.max(-my, Math.min(my, y)),
    };
  }, []);

  /** Perbesar/perkecil dengan titik layar (px,py) tetap di tempat */
  const zoomAt = useCallback(
    (px: number, py: number, nextZ: number, base = viewRef.current) => {
      const vp = viewportRef.current?.getBoundingClientRect();
      if (!vp) return;
      const cx = vp.left + vp.width / 2;
      const cy = vp.top + vp.height / 2;
      const ux = (px - cx - base.x) / base.z;
      const uy = (py - cy - base.y) / base.z;
      const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZ));
      setView(clampView(z, px - cx - z * ux, py - cy - z * uy));
    },
    [clampView, setView],
  );

  const zoomCenter = (factor: number) => {
    const vp = viewportRef.current?.getBoundingClientRect();
    if (!vp) return;
    zoomAt(
      vp.left + vp.width / 2,
      vp.top + vp.height / 2,
      viewRef.current.z * factor,
    );
  };

  // Roda mouse / pinch touchpad
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018));
      zoomAt(e.clientX, e.clientY, viewRef.current.z * factor);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // Spasi = geser sementara; Ctrl+Z / Ctrl+Y
  const [spaceHeld, setSpaceHeld] = useState(false);
  const undoRedoRef = useRef<(redo: boolean) => void>(() => undefined);
  useEffect(() => {
    undoRedoRef.current = (redo) =>
      redo ? restore(redoStack, undoStack) : restore(undoStack, redoStack);
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.code === "Space") {
        e.preventDefault();
        setSpaceHeld(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undoRedoRef.current(e.shiftKey);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        undoRedoRef.current(true);
      }
    };
    const up = (e: KeyboardEvent) => e.code === "Space" && setSpaceHeld(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const toCanvas = (clientX: number, clientY: number): Pt => {
    const rect = paintRef.current!.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * size.w,
      y: ((clientY - rect.top) / rect.height) * size.h,
    };
  };

  /* ───── Alat gores ───── */
  const stroke = (a: Pt, b: Pt, pressure: number) => {
    const g = pctx();
    if (!g) return;
    g.save();
    g.lineCap = "round";
    g.lineJoin = "round";
    const p = 0.7 + pressure * 0.6;

    switch (tool) {
      case "pencil": {
        g.globalAlpha = 0.9;
        g.strokeStyle = color;
        g.lineWidth = Math.max(2, brush * 0.35 * p);
        line(g, a, b);
        break;
      }
      case "marker": {
        g.strokeStyle = color;
        g.lineWidth = brush * p;
        line(g, a, b);
        break;
      }
      case "brush": {
        g.globalAlpha = 0.22;
        g.strokeStyle = color;
        g.shadowColor = color;
        g.shadowBlur = brush * 0.6;
        g.lineWidth = brush * 1.6 * p;
        line(g, a, b);
        break;
      }
      case "eraser": {
        g.strokeStyle = "#FFFFFF";
        g.lineWidth = brush * 1.6;
        line(g, a, b);
        break;
      }
      case "crayon": {
        g.fillStyle = color;
        const w = brush * p;
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const steps = Math.max(1, Math.ceil(dist / 2));
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const cx = a.x + (b.x - a.x) * t;
          const cy = a.y + (b.y - a.y) * t;
          for (let k = 0; k < w * 0.7; k++) {
            const ang = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random()) * (w / 2);
            g.globalAlpha = 0.25 + Math.random() * 0.45;
            g.fillRect(
              cx + Math.cos(ang) * r,
              cy + Math.sin(ang) * r,
              2.4,
              2.4,
            );
          }
        }
        break;
      }
    }
    g.restore();
  };

  /* ───── Ember cat: flood fill dibatasi garis gambar ───── */
  const bucket = (px: number, py: number) => {
    const g = pctx();
    if (!g) return false;
    const { w, h } = size;
    const x0 = Math.floor(px);
    const y0 = Math.floor(py);
    if (x0 < 0 || y0 < 0 || x0 >= w || y0 >= h) return false;
    const walls = wallMask.current;
    if (walls?.[y0 * w + x0]) return false;

    const img = g.getImageData(0, 0, w, h);
    const d = img.data;
    const start = (y0 * w + x0) * 4;
    const [sr, sg, sb] = [d[start], d[start + 1], d[start + 2]];
    const [fr, fg, fb] = hexToRgb(color);
    if (Math.abs(sr - fr) + Math.abs(sg - fg) + Math.abs(sb - fb) < 6)
      return false;

    const TOL = 60;
    const seen = new Uint8Array(w * h);
    const match = (i: number) => {
      const o = i * 4;
      return (
        Math.abs(d[o] - sr) +
          Math.abs(d[o + 1] - sg) +
          Math.abs(d[o + 2] - sb) <=
        TOL
      );
    };
    const paint = (i: number) => {
      const o = i * 4;
      d[o] = fr;
      d[o + 1] = fg;
      d[o + 2] = fb;
      d[o + 3] = 255;
    };

    const stack = [y0 * w + x0];
    seen[y0 * w + x0] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      paint(i);
      const x = i % w;
      const neighbors = [
        x > 0 ? i - 1 : -1,
        x < w - 1 ? i + 1 : -1,
        i - w,
        i + w,
      ];
      for (const n of neighbors) {
        if (n < 0 || n >= w * h || seen[n]) continue;
        seen[n] = 1;
        if (walls?.[n]) {
          paint(n); // warnai juga di bawah garis agar tidak ada celah putih
          continue;
        }
        if (match(n)) stack.push(n);
      }
    }
    g.putImageData(img, 0, 0);
    return true;
  };

  /* ───── Pointer: gambar, geser, cubit ───── */
  const pointers = useRef(new Map<number, Pt>());
  const pinch = useRef<{ dist: number; mid: Pt; base: typeof view } | null>(
    null,
  );
  const pan = useRef<{ start: Pt; base: typeof view } | null>(null);
  const drawing = useRef(false);
  const [gesturing, setGesturing] = useState(false);

  const insideStage = (x: number, y: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };

  const twoFinger = () => {
    const [a, b] = [...pointers.current.values()];
    return {
      dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  };

  const lastMove = useRef<{ x: number; y: number; t: number } | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => stopScribble(), []);

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer sudah tidak aktif */
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2) {
      // Jari kedua: batalkan goresan yang baru mulai, lalu cubit untuk zoom
      if (drawing.current) {
        stopScribble();
        const g = pctx();
        const prev = undoStack.current.pop();
        if (g && prev) g.putImageData(prev, 0, 0);
        syncHist();
        drawing.current = false;
        last.current = null;
      }
      pan.current = null;
      pinch.current = { ...twoFinger(), base: viewRef.current };
      setGesturing(true);
      return;
    }
    if (pointers.current.size > 2) return;

    const wantsPan =
      tool === "hand" ||
      spaceHeld ||
      e.button === 1 ||
      !insideStage(e.clientX, e.clientY);
    if (wantsPan) {
      pan.current = {
        start: { x: e.clientX, y: e.clientY },
        base: viewRef.current,
      };
      setGesturing(true);
      return;
    }
    if (status !== "ready" || e.button > 0) return;

    const p = toCanvas(e.clientX, e.clientY);
    snapshot();
    if (tool === "bucket") {
      if (bucket(p.x, p.y)) {
        play("sparkle");
        markDirty();
      } else {
        undoStack.current.pop();
        syncHist();
      }
      return;
    }
    if (tool === "sticker") {
      const g = pctx();
      if (!g) return;
      g.save();
      g.font = `${brush * 4 + 40}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(sticker.emoji, p.x, p.y);
      g.restore();
      play("stamp");
      speak(sticker.name);
      markDirty();
      return;
    }
    drawing.current = true;
    last.current = p;
    stroke(p, { x: p.x + 0.01, y: p.y + 0.01 }, e.pressure || 0.5);
    startScribble(tool);
    moveScribble(0.4); // bunyi "tek" kecil saat pena menyentuh kertas
    lastMove.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pinch.current && pointers.current.size >= 2) {
      const { dist, mid } = twoFinger();
      const s = pinch.current;
      const vp = viewportRef.current!.getBoundingClientRect();
      const cx = vp.left + vp.width / 2;
      const cy = vp.top + vp.height / 2;
      const ux = (s.mid.x - cx - s.base.x) / s.base.z;
      const uy = (s.mid.y - cy - s.base.y) / s.base.z;
      const z = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, s.base.z * (dist / s.dist)),
      );
      setView(clampView(z, mid.x - cx - z * ux, mid.y - cy - z * uy));
      return;
    }
    if (pan.current) {
      const { start, base } = pan.current;
      setView(
        clampView(
          base.z,
          base.x + e.clientX - start.x,
          base.y + e.clientY - start.y,
        ),
      );
      return;
    }
    if (!drawing.current || !last.current) return;
    const lm = lastMove.current;
    if (lm) {
      const dt = Math.max(1, e.timeStamp - lm.t);
      moveScribble(Math.hypot(e.clientX - lm.x, e.clientY - lm.y) / dt);
      lastMove.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (idleTimer.current) clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(idleScribble, 90);
    }
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of evs) {
      const p = toCanvas(ev.clientX, ev.clientY);
      stroke(last.current, p, ev.pressure || 0.5);
      last.current = p;
    }
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) {
      pan.current = null;
      setGesturing(false);
    }
    if (drawing.current) {
      drawing.current = false;
      last.current = null;
      stopScribble();
      if (idleTimer.current) clearTimeout(idleTimer.current);
      markDirty();
    }
  };

  /* ───── Ekspor ───── */
  const download = () => {
    const a = document.createElement("a");
    a.href = finalCanvas().toDataURL("image/png");
    a.download = `${fileName}.png`;
    a.click();
    play("sparkle");
  };

  /** Gambar hasil anak di atas latar putih (warna + garis) */
  const finalCanvas = () => {
    const c = composite();
    const out = document.createElement("canvas");
    out.width = c.width;
    out.height = c.height;
    const g = out.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, out.width, out.height);
    g.drawImage(c, 0, 0);
    return out;
  };

  const fileName =
    title
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "karya";

  /** Cetak karya anak lewat iframe tersembunyi (tidak diblokir seperti jendela pop-up) */
  const print = () => {
    printImage(finalCanvas().toDataURL("image/png"), title, size.w > size.h);
    play("sparkle");
  };

  /** Unduh karya anak sebagai PDF berwarna */
  const downloadPdf = async () => {
    const blob = await canvasToPdf(finalCanvas());
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${fileName}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    play("sparkle");
  };

  const finish = async () => {
    if (!prog.ready) {
      // Belum cukup: ajak lanjut, tanpa kata "salah"
      play("oops");
      speak(mode === "coloring" ? "Ayo warnai lagi!" : "Ayo gambar lagi!");
      setNudge(true);
      setTimeout(() => setNudge(false), 2600);
      return;
    }
    await persist(true).catch(() => undefined);
    setWorked(false);
    setDone(true);
  };

  const ratio = size.w / size.h;
  const panning = tool === "hand" || spaceHeld;
  const cursor = panning
    ? gesturing
      ? "grabbing"
      : "grab"
    : tool === "bucket"
      ? "cell"
      : tool === "sticker"
        ? "copy"
        : "crosshair";

  const SHORT: Partial<Record<Tool, string>> = {
    brush: "Kuas",
    bucket: "Ember",
    eraser: "Hapus",
  };
  const openReference = () => {
    play("pop");
    setShowRef(true);
  };
  const clearCanvas = () => {
    snapshot();
    fillWhite();
    play("oops");
    markDirty();
  };
  const ActiveToolIcon = tools.find((t) => t.id === tool)?.icon ?? Brush;

  return (
    <div className="flex h-[calc(100dvh-84px)] flex-col">
      {/* Judul & aksi kecil */}
      <div className="flex items-center gap-2 px-3 pt-2 sm:px-5">
        <div className="mr-auto min-w-0">
          <h1 className="truncate font-display text-xl font-semibold leading-tight">
            {title}
          </h1>
          <SaveStatus state={saveState} dirty={dirty} />
        </div>
        {reference.url && (
          <button
            type="button"
            onClick={openReference}
            className="btn3d btn-sun inline-flex h-11 cursor-pointer items-center gap-2 rounded-2xl p-1 text-[15px] sm:pr-3 lg:hidden"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={reference.url}
              alt=""
              className="h-8 w-8 rounded-lg bg-white object-cover"
            />
            <span className="hidden sm:inline">Contoh</span>
          </button>
        )}
        <div className="hidden items-center gap-1 lg:flex">
          <IconBtn label="Bersihkan kanvas" icon={Trash2} onClick={clearCanvas} />
          <IconBtn label="Unduh gambar (PNG)" icon={Download} onClick={download} />
          <IconBtn label="Unduh karyaku (PDF berwarna)" icon={FileDown} onClick={() => void downloadPdf()} />
          {pdfUrl && <IconBtn label="Lembar kosong untuk dicetak (PDF)" icon={FileText} onClick={() => window.open(pdfUrl, "_blank", "noopener")} />}
        </div>
        {/* HP: aksi tambahan dalam satu menu agar judul tetap satu baris */}
        <div className="relative lg:hidden">
          <button
            type="button"
            onClick={() => {
              setMenuOpen((v) => !v);
              play("pop");
            }}
            aria-expanded={menuOpen}
            aria-label="Menu lainnya"
            className="btn3d btn-white grid h-11 w-11 cursor-pointer place-items-center rounded-2xl"
          >
            <MoreHorizontal size={22} strokeWidth={2.6} />
          </button>
          {menuOpen && (
            <>
              <button type="button" aria-label="Tutup menu" className="fixed inset-0 z-30 cursor-default" onClick={() => setMenuOpen(false)} />
              <div className="chunk absolute right-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-2xl p-1.5" role="menu">
                <MenuItem icon={Save} label="Simpan karya" onPick={() => setMenuOpen(false)} onClick={() => void persist().then(() => play("sparkle"))} />
                <MenuItem icon={Printer} label="Cetak" onPick={() => setMenuOpen(false)} onClick={print} />
                <MenuItem icon={Trash2} label="Bersihkan kanvas" onPick={() => setMenuOpen(false)} onClick={clearCanvas} />
                <MenuItem icon={Download} label="Unduh gambar" onPick={() => setMenuOpen(false)} onClick={download} />
                <MenuItem icon={FileDown} label="Unduh PDF" onPick={() => setMenuOpen(false)} onClick={() => void downloadPdf()} />
                {pdfUrl && <MenuItem icon={FileText} label="Lembar kosong (PDF)" onPick={() => setMenuOpen(false)} onClick={() => window.open(pdfUrl, "_blank", "noopener")} />}
              </div>
            </>
          )}
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => void finish()}
            aria-label={`Selesai, ${Math.round(prog.ratio * 100)}% ${mode === "coloring" ? "terwarnai" : "tercoret"}${prog.ready ? `, ${prog.stars} bintang` : ", belum cukup"}`}
            className={`btn3d inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-2xl px-3 text-[17px] transition-colors ${prog.ready ? "bg-mint text-white" : "bg-white text-navy/70"}`}
          >
            <ProgressRing value={prog.toward} ready={prog.ready} />
            <span className="hidden min-[380px]:inline">Selesai</span>
            {prog.ready && (
              <span className="text-[13px] leading-none tracking-tighter text-buttercup" aria-hidden>
                {"★".repeat(prog.stars)}
              </span>
            )}
          </button>
          {nudge && (
            <p role="status" className="chunk absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl bg-white px-3 py-2 text-sm font-bold text-navy">
              {mode === "coloring" ? "Ayo warnai lagi! 🖍️ Isi lebih banyak bagian gambar dulu." : "Ayo gambar lagi! ✏️ Tambah beberapa goresan dulu."}
            </p>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 sm:px-5 lg:flex-row">
        {/* Kotak alat berlabel */}
        {/* HP: alat aktif + ukuran + batal/ulang; semua alat di laci */}
        <div className="chunk relative flex shrink-0 items-center gap-2 rounded-[22px] p-2 lg:hidden">
          <button
            type="button"
            onClick={() => {
              setDrawer((v) => !v);
              play("pop");
            }}
            aria-expanded={drawer}
            className="flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-2xl border-[2.5px] border-navy bg-turquoise pl-2.5 pr-2 font-display text-[16px] font-semibold text-white shadow-[0_3px_0_var(--color-navy)]"
          >
            <ActiveToolIcon size={22} strokeWidth={2.4} />
            {SHORT[tool] ?? tools.find((t) => t.id === tool)?.label}
            <ChevronDown size={18} strokeWidth={3} className={`transition ${drawer ? "rotate-180" : ""}`} />
          </button>
          <span
            className="grid h-10 w-10 shrink-0 place-items-center"
            aria-hidden
          >
            <span
              className="rounded-full border-2 border-navy"
              style={{
                width: Math.max(6, Math.min(36, brush * (tool === "pencil" ? 0.35 : 0.6))),
                height: Math.max(6, Math.min(36, brush * (tool === "pencil" ? 0.35 : 0.6))),
                background: tool === "eraser" ? "#fff" : color,
              }}
            />
          </span>
          <input
            type="range"
            min={4}
            max={64}
            value={brush}
            onChange={(e) => setBrush(Number(e.target.value))}
            className="slider min-w-0 flex-1"
            aria-label="Ukuran alat"
          />
          <IconBtn label="Urungkan" icon={Undo2} onClick={() => restore(undoStack, redoStack)} disabled={!hist.undo} />
          <IconBtn label="Ulangi" icon={Redo2} onClick={() => restore(redoStack, undoStack)} disabled={!hist.redo} />
          {drawer && (
            <>
              <button type="button" aria-label="Tutup laci alat" className="fixed inset-0 z-30 cursor-default bg-navy/10" onClick={() => setDrawer(false)} />
              <div className="chunk absolute inset-x-0 top-full z-40 mt-2 grid grid-cols-4 gap-2 rounded-[22px] p-2.5" role="toolbar" aria-label="Alat">
                {tools.map((t) => (
                  <ToolTile
                    key={t.id}
                    label={SHORT[t.id] ?? t.label}
                    title={`${t.label} — ${t.hint}`}
                    icon={t.icon}
                    active={tool === t.id}
                    wide
                    onClick={() => {
                      setTool(t.id);
                      setDrawer(false);
                      play("pop");
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div
          className="chunk hidden shrink-0 gap-1.5 rounded-[22px] p-2 lg:grid lg:w-[156px] lg:auto-rows-min lg:grid-cols-2 lg:content-start"
          role="toolbar"
          aria-label="Alat"
        >
          {tools.map((t) => (
            <ToolTile
              key={t.id}
              label={SHORT[t.id] ?? t.label}
              title={`${t.label} — ${t.hint}`}
              icon={t.icon}
              active={tool === t.id}
              onClick={() => {
                setTool(t.id);
                play("pop");
              }}
            />
          ))}
          <ToolTile
            label="Batal"
            title="Urungkan (Ctrl+Z)"
            icon={Undo2}
            onClick={() => restore(undoStack, redoStack)}
            disabled={!hist.undo}
          />
          <ToolTile
            label="Ulang"
            title="Ulangi (Ctrl+Y)"
            icon={Redo2}
            onClick={() => restore(redoStack, undoStack)}
            disabled={!hist.redo}
          />
        </div>

        {/* Kanvas + kontrol zoom (HP: tegak di kanan, desktop: melayang di pojok) */}
        <div className="relative flex min-h-0 min-w-0 flex-1 gap-2">
          <div
            ref={viewportRef}
            className="relative flex min-h-0 min-w-0 flex-1 touch-none items-center justify-center overflow-hidden rounded-[22px]"
            style={{ cursor }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onAuxClick={(e) => e.preventDefault()}
          >
            <div
              ref={stageRef}
              className="no-select relative w-[min(100%,calc((100dvh-360px)*var(--r)))] overflow-hidden rounded-[20px] border-[3px] border-navy bg-white shadow-[0_6px_0_#d6dfeb] lg:w-[min(100%,calc((100dvh-290px)*var(--r)))]"
              style={{
                aspectRatio: `${size.w} / ${size.h}`,
                ["--r" as string]: ratio,
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`,
                transition: gesturing ? "none" : "transform 120ms ease-out",
              }}
            >
              <canvas
                ref={paintRef}
                width={size.w}
                height={size.h}
                className="absolute inset-0 h-full w-full"
                aria-label={`Kanvas ${title}`}
              />
              {lineArtUrl && (
                <canvas
                  ref={lineRef}
                  width={size.w}
                  height={size.h}
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden
                />
              )}
              {status !== "ready" && (
                <div className="absolute inset-0 grid place-items-center bg-white/85 text-sm font-bold text-muted">
                  {status === "loading" ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin" /> Menyiapkan
                      gambar…
                    </span>
                  ) : (
                    "Gambar gagal dimuat"
                  )}
                </div>
              )}
            </div>

            {restored && (
              <div
                className="absolute left-1/2 top-2 flex -translate-x-1/2 animate-[pop_.2s_ease-out] items-center gap-2 rounded-full border-2 border-navy bg-buttercup py-1 pl-4 pr-1 text-sm font-bold text-navy shadow-[0_3px_0_var(--color-navy)]"
                onPointerDown={(e) => e.stopPropagation()}
              >
                Melanjutkan karyamu
                <button
                  type="button"
                  onClick={() => void startOver()}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 hover:bg-mist"
                >
                  <RotateCcw size={13} /> Mulai baru
                </button>
                <button
                  type="button"
                  onClick={() => setRestored(false)}
                  className="cursor-pointer rounded-full px-2 py-1 hover:bg-white/50"
                  aria-label="Tutup"
                >
                  ✕
                </button>
              </div>
            )}
          </div>
          {/* Kontrol zoom */}
          <div
            className="chunk flex shrink-0 flex-col items-center gap-0.5 self-center rounded-2xl p-1 lg:absolute lg:bottom-2 lg:right-2 lg:z-10 lg:flex-row"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <IconBtn
              label="Perbesar"
              icon={Plus}
              onClick={() => zoomCenter(1.25)}
              disabled={view.z >= MAX_ZOOM}
            />
            <button
              type="button"
              onClick={() => setView({ z: 1, x: 0, y: 0 })}
              className="h-9 min-w-10 cursor-pointer rounded-lg px-1 text-[11px] font-extrabold tabular-nums hover:bg-mist lg:order-2 lg:min-w-14 lg:text-xs"
              title="Pas layar"
            >
              {Math.round(view.z * 100)}%
            </button>
            <IconBtn
              label="Perkecil"
              icon={Minus}
              onClick={() => zoomCenter(1 / 1.25)}
              disabled={view.z <= MIN_ZOOM}
              className="lg:order-1"
            />
            <IconBtn
              label="Pas layar"
              icon={Maximize2}
              onClick={() => setView({ z: 1, x: 0, y: 0 })}
              disabled={view.z === 1}
              className="lg:order-4"
            />
          </div>
        </div>

        {/* Stiker & ukuran (layar lebar) */}
        <aside className="chunk hidden w-48 shrink-0 flex-col gap-4 rounded-[22px] p-3 lg:flex">
          <SizePicker
            brush={brush}
            setBrush={setBrush}
            preview={tool === "eraser" ? "#fff" : color}
            scale={tool === "pencil" ? 0.35 : 1}
          />
          {referenceUrl && (
            <div>
              <p className="mb-2 font-display text-base font-semibold">
                Contoh warna
              </p>
              <button
                type="button"
                onClick={openReference}
                disabled={!reference.url}
                title="Lihat contoh lebih besar"
                className="group relative block w-full cursor-zoom-in overflow-hidden rounded-2xl border-[2.5px] border-navy bg-white shadow-[0_3px_0_var(--color-navy)] transition hover:-translate-y-0.5"
              >
                {reference.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={reference.url}
                    alt="Contoh gambar berwarna"
                    className="aspect-square w-full object-contain p-1"
                    draggable={false}
                  />
                ) : (
                  <span className="grid aspect-square place-items-center text-muted">
                    <Loader2 className="animate-spin" />
                  </span>
                )}
                <span className="absolute bottom-1.5 right-1.5 grid h-8 w-8 place-items-center rounded-full border-2 border-navy bg-buttercup text-navy">
                  <Maximize2 size={15} strokeWidth={2.6} />
                </span>
              </button>
            </div>
          )}
          {tool === "sticker" ? (
            <StickerPicker sticker={sticker} setSticker={setSticker} />
          ) : (
            <p className="text-sm font-semibold text-navy/70">
              {tools.find((t) => t.id === tool)?.hint}. Perbesar dengan roda
              mouse atau cubit dua jari.
            </p>
          )}
        </aside>
      </div>

      {/* Palet & tombol besar */}
      <div className="flex shrink-0 items-center gap-3 border-t-[3px] border-navy bg-white px-3 py-2.5 sm:px-5">
        <div
          className="flex min-w-0 flex-1 items-center gap-2.5 overflow-x-auto py-1.5 pl-1 [scrollbar-width:thin]"
          role="radiogroup"
          aria-label="Pilih warna"
        >
          {colors.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={`Warna ${c}`}
              onClick={() => {
                setColor(c);
                play("pop");
              }}
              className={`h-11 w-11 shrink-0 cursor-pointer rounded-full border-[2.5px] border-navy transition sm:h-12 sm:w-12 ${color === c ? "scale-110 ring-4 ring-buttercup ring-offset-2" : "hover:scale-105"}`}
              style={{ background: c }}
            />
          ))}
          <label
            className="relative grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full border-[2.5px] border-dashed border-navy text-navy sm:h-12 sm:w-12"
            title="Warna lain"
          >
            <Plus size={20} strokeWidth={3} />
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value.toUpperCase())}
              className="absolute inset-0 cursor-pointer opacity-0"
              aria-label="Warna lain"
            />
          </label>
          {tool === "sticker" && (
            <div className="flex shrink-0 gap-1 lg:hidden">
              {STICKERS.map((st) => (
                <button
                  key={st.emoji}
                  type="button"
                  aria-label={st.name}
                  onClick={() => setSticker(st)}
                  className={`grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-2xl ${sticker.emoji === st.emoji ? "bg-buttercup" : "hover:bg-mist"}`}
                >
                  {st.emoji}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => void persist().then(() => play("sparkle"))}
          disabled={saveState === "saving"}
          className="btn3d btn-teal hidden h-12 shrink-0 cursor-pointer items-center gap-2 rounded-2xl px-4 text-lg disabled:opacity-60 sm:inline-flex sm:px-5"
        >
          <span className="hidden sm:inline">Simpan Karya</span>{" "}
          <Save size={22} />
        </button>
        <button
          type="button"
          onClick={print}
          className="btn3d btn-sun hidden h-12 shrink-0 cursor-pointer items-center gap-2 rounded-2xl px-4 text-lg sm:inline-flex sm:px-5"
        >
          <span className="hidden sm:inline">Cetak</span> <Printer size={22} />
        </button>
      </div>

      {showRef && reference.url && (
        <ReferencePopup
          url={reference.url}
          title={title}
          onClose={() => setShowRef(false)}
        />
      )}

      <Celebration
        open={done}
        stars={Math.max(1, prog.stars)}
        message={mode === "coloring" ? "Warnanya cantik!" : "Karyamu keren!"}
        onAgain={() => setDone(false)}
      />
    </div>
  );
}

function SaveStatus({
  state,
  dirty,
}: {
  state: "idle" | "saving" | "saved";
  dirty: boolean;
}) {
  // Semua keadaan memakai baris yang sama tingginya (h-4) agar kepala studio
  // dan kanvas tidak bergeser naik-turun saat status berganti.
  const [icon, text, tone] =
    state === "saving"
      ? [<Loader2 key="i" size={11} className="animate-spin" />, "Menyimpan…", "text-muted"]
      : state === "saved" && !dirty
        ? [<CloudCheck key="i" size={12} />, "Tersimpan di Karyaku", "text-mint"]
        : dirty
          ? [null, "Belum disimpan", "text-tangerine-600"]
          : [null, "Karya disimpan otomatis", "text-muted"];
  return (
    <p className={`flex h-4 items-center gap-1 overflow-hidden whitespace-nowrap text-[11px] font-bold leading-4 ${tone}`} aria-live="polite">
      {icon}
      <span className="truncate">{text}</span>
    </p>
  );
}

function line(g: CanvasRenderingContext2D, a: Pt, b: Pt) {
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(b.x, b.y);
  g.stroke();
}

function ToolTile({
  label,
  title,
  icon: Icon,
  active,
  onClick,
  disabled,
  wide,
}: {
  label: string;
  title: string;
  icon: LucideIcon;
  active?: boolean;
  onClick: () => void;
  disabled?: boolean;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={label}
      aria-pressed={active}
      className={`flex h-[64px] ${wide ? "w-full" : "w-[64px]"} shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl border-[2.5px] font-display text-[13px] font-semibold transition disabled:cursor-default disabled:opacity-35 ${
        active
          ? "border-navy bg-turquoise text-white shadow-[0_3px_0_var(--color-navy)]"
          : "border-[#c9d5e4] bg-white text-navy hover:border-navy"
      }`}
    >
      <Icon size={24} strokeWidth={2.2} />
      {label}
    </button>
  );
}

/** Pop-up gambar contoh berwarna: besar, mudah ditutup, bisa diperbesar */
function ReferencePopup({
  url,
  title,
  onClose,
}: {
  url: string;
  title: string;
  onClose: () => void;
}) {
  const [big, setBig] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-navy/50 p-3 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal
      aria-label="Contoh gambar berwarna"
    >
      <div
        className="chunk flex max-h-full w-full max-w-3xl animate-[pop_.18s_ease-out] flex-col rounded-[28px] p-3 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-center gap-2">
          <span className="text-2xl" aria-hidden>
            🖼️
          </span>
          <p className="mr-auto font-display text-xl font-semibold">
            Contoh warna: {title}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="btn3d btn-white grid h-11 w-11 cursor-pointer place-items-center rounded-2xl"
          >
            <X size={22} strokeWidth={3} />
          </button>
        </div>
        <div
          className={`min-h-0 flex-1 rounded-2xl bg-[#FFF8EC] ${big ? "overflow-auto" : "overflow-hidden"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt="Contoh gambar berwarna"
            onClick={() => setBig((b) => !b)}
            className={
              big
                ? "max-w-none cursor-zoom-out"
                : "mx-auto max-h-[70dvh] w-full cursor-zoom-in object-contain"
            }
            style={big ? { width: "200%" } : undefined}
            draggable={false}
          />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="btn3d btn-teal mt-3 h-12 cursor-pointer rounded-2xl text-lg"
        >
          Ayo lanjut mewarnai! 🖍️
        </button>
      </div>
    </div>
  );
}

function SizePicker({
  brush,
  setBrush,
  preview,
  scale,
}: {
  brush: number;
  setBrush: (n: number) => void;
  preview: string;
  scale: number;
}) {
  return (
    <div>
      <p className="mb-2 flex justify-between font-display text-base font-semibold">
        Ukuran <span className="text-muted">{brush}</span>
      </p>
      <input
        type="range"
        min={4}
        max={64}
        value={brush}
        onChange={(e) => setBrush(Number(e.target.value))}
        className="slider w-full"
        aria-label="Ukuran alat"
      />
      <div className="mt-2 grid h-16 place-items-center rounded-2xl bg-[#FFF8EC]">
        <span
          className="rounded-full border-2 border-navy/20"
          style={{
            width: Math.min(56, brush * scale),
            height: Math.min(56, brush * scale),
            background: preview,
          }}
        />
      </div>
    </div>
  );
}

function StickerPicker({
  sticker,
  setSticker,
}: {
  sticker: (typeof STICKERS)[number];
  setSticker: (s: (typeof STICKERS)[number]) => void;
}) {
  return (
    <div>
      <p className="mb-2 font-display text-base font-semibold">Stiker</p>
      <div className="grid grid-cols-4 gap-1">
        {STICKERS.map((s) => (
          <button
            key={s.emoji}
            type="button"
            aria-label={s.name}
            onClick={() => setSticker(s)}
            className={`grid aspect-square cursor-pointer place-items-center rounded-xl text-2xl ${sticker.emoji === s.emoji ? "bg-buttercup ring-2 ring-navy" : "hover:bg-mist"}`}
          >
            {s.emoji}
          </button>
        ))}
      </div>
    </div>
  );
}

function MenuItem({ icon: Icon, label, onClick, onPick }: { icon: LucideIcon; label: string; onClick: () => void; onPick: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        onPick();
        onClick();
      }}
      className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left font-display text-[16px] font-semibold hover:bg-mist"
    >
      <Icon size={20} /> {label}
    </button>
  );
}

function IconBtn({
  label,
  icon: Icon,
  onClick,
  disabled,
  className = "",
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`grid h-10 w-10 cursor-pointer place-items-center rounded-xl text-navy transition hover:bg-mist disabled:cursor-default disabled:opacity-35 ${className}`}
    >
      <Icon size={18} />
    </button>
  );
}

/** Cincin kemajuan di tombol Selesai: penuh = bintang 3 */
function ProgressRing({ value, ready }: { value: number; ready: boolean }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid h-6 w-6 place-items-center" aria-hidden>
      <svg viewBox="0 0 24 24" className="absolute inset-0 -rotate-90">
        <circle cx="12" cy="12" r={r} fill="none" strokeWidth="3" className={ready ? "stroke-white/35" : "stroke-navy/15"} />
        <circle
          cx="12"
          cy="12"
          r={r}
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0.04, value))}
          className={`transition-[stroke-dashoffset] duration-500 ${ready ? "stroke-white" : "stroke-tangerine"}`}
        />
      </svg>
      {ready && <Check size={12} strokeWidth={4} />}
    </span>
  );
}
