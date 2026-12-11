"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Brush,
  Check,
  Download,
  Eraser,
  Highlighter,
  PaintBucket,
  Pen,
  Pencil,
  Printer,
  Redo2,
  Sticker,
  Trash2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { play, speak } from "@/lib/sound";
import { Celebration } from "../celebration";

type Tool = "pencil" | "marker" | "crayon" | "brush" | "bucket" | "eraser" | "sticker";

const TOOLS: { id: Tool; label: string; icon: LucideIcon; hint: string }[] = [
  { id: "pencil", label: "Pensil", icon: Pencil, hint: "Garis tipis & rapi" },
  { id: "marker", label: "Spidol", icon: Pen, hint: "Warna pekat" },
  { id: "crayon", label: "Krayon", icon: Highlighter, hint: "Tekstur krayon" },
  { id: "brush", label: "Kuas cat air", icon: Brush, hint: "Lembut & transparan" },
  { id: "bucket", label: "Ember cat", icon: PaintBucket, hint: "Isi satu bidang" },
  { id: "eraser", label: "Penghapus", icon: Eraser, hint: "Hapus warna" },
  { id: "sticker", label: "Stiker", icon: Sticker, hint: "Tempel stiker" },
];

export const STUDIO_PALETTE = [
  "#1D3557", "#5C6B7A", "#FFFFFF", "#8D5524", "#C68642", "#F1C27D",
  "#E63946", "#FF5D8F", "#FFB4C8", "#FF8A3D", "#FFB347", "#FFD166",
  "#52B788", "#2D6A4F", "#A7E07A", "#2EC4B6", "#4CC9F0", "#3A86FF",
  "#8338EC", "#C77DFF", "#000000",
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

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Studio lukis berbasis alat.
 * - mode "coloring": gambar garis berada di lapisan atas, anak mewarnai di lapisan bawah.
 * - mode "drawing": kanvas kosong atau dengan bingkai/template opsional.
 */
export function PaintStudio({
  title,
  mode,
  lineArtUrl,
  palette,
}: {
  title: string;
  mode: "coloring" | "drawing";
  lineArtUrl?: string;
  palette?: string[];
}) {
  const paintRef = useRef<HTMLCanvasElement>(null);
  const lineRef = useRef<HTMLCanvasElement>(null);
  const wallMask = useRef<Uint8Array | null>(null);
  const [size, setSize] = useState({ w: LONG_SIDE, h: 1000 });
  const [status, setStatus] = useState<"loading" | "ready" | "error">(lineArtUrl ? "loading" : "ready");

  const [tool, setTool] = useState<Tool>(mode === "coloring" ? "crayon" : "pencil");
  const [color, setColor] = useState("#FF8A3D");
  const [brush, setBrush] = useState(18);
  const [sticker, setSticker] = useState(STICKERS[0]);
  const [done, setDone] = useState(false);

  const undoStack = useRef<ImageData[]>([]);
  const redoStack = useRef<ImageData[]>([]);
  const [hist, setHist] = useState({ undo: 0, redo: 0 });
  const syncHist = () => setHist({ undo: undoStack.current.length, redo: redoStack.current.length });
  const last = useRef<{ x: number; y: number } | null>(null);

  const colors = palette?.length ? Array.from(new Set([...palette, ...STUDIO_PALETTE])) : STUDIO_PALETTE;
  const tools = mode === "coloring" ? TOOLS.filter((t) => t.id !== "sticker") : TOOLS;

  const pctx = () => paintRef.current?.getContext("2d", { willReadFrequently: true }) ?? null;

  const fillWhite = useCallback(() => {
    const g = pctx();
    if (!g) return;
    g.save();
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.restore();
  }, []);

  /* Muat gambar garis → tentukan ukuran kanvas */
  const [lineImg, setLineImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!lineArtUrl) {
      queueMicrotask(fillWhite);
      return;
    }
    let alive = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!alive) return;
      const ratio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
      setSize({
        w: ratio >= 1 ? LONG_SIDE : Math.round(LONG_SIDE * ratio),
        h: ratio >= 1 ? Math.round(LONG_SIDE / ratio) : LONG_SIDE,
      });
      setLineImg(img);
    };
    img.onerror = () => alive && setStatus("error");
    img.src = lineArtUrl;
    return () => {
      alive = false;
    };
  }, [lineArtUrl, fillWhite]);

  /* Setelah kanvas berukuran benar: gambar garis + buat mask dinding untuk ember */
  useEffect(() => {
    const lc = lineRef.current;
    const g = lc?.getContext("2d", { willReadFrequently: true });
    if (!lineImg || !lc || !g || lc.width !== size.w || lc.height !== size.h) return;
    const { w, h } = size;
    g.clearRect(0, 0, w, h);
    g.drawImage(lineImg, 0, 0, w, h);
    try {
      const data = g.getImageData(0, 0, w, h).data;
      const mask = new Uint8Array(w * h);
      for (let i = 0; i < mask.length; i++) {
        const lum = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3;
        mask[i] = data[i * 4 + 3] > 90 && lum < 200 ? 1 : 0;
      }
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
  }, [lineImg, size, fillWhite]);

  const snapshot = () => {
    const g = pctx();
    if (!g) return;
    undoStack.current.push(g.getImageData(0, 0, size.w, size.h));
    if (undoStack.current.length > MAX_HISTORY) undoStack.current.shift();
    redoStack.current = [];
    syncHist();
  };

  const restore = (from: React.RefObject<ImageData[]>, to: React.RefObject<ImageData[]>) => {
    const g = pctx();
    const img = from.current.pop();
    if (!g || !img) return;
    to.current.push(g.getImageData(0, 0, size.w, size.h));
    g.putImageData(img, 0, 0);
    play("flip");
    syncHist();
  };

  const toCanvas = (clientX: number, clientY: number) => {
    const rect = paintRef.current!.getBoundingClientRect();
    return { x: ((clientX - rect.left) / rect.width) * size.w, y: ((clientY - rect.top) / rect.height) * size.h };
  };

  /* ───── Alat gores ───── */
  const stroke = (a: { x: number; y: number }, b: { x: number; y: number }, pressure: number) => {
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
            g.fillRect(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 2.4, 2.4);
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
    if (!g) return;
    const { w, h } = size;
    const x0 = Math.floor(px);
    const y0 = Math.floor(py);
    if (x0 < 0 || y0 < 0 || x0 >= w || y0 >= h) return;
    const walls = wallMask.current;
    if (walls?.[y0 * w + x0]) return;

    const img = g.getImageData(0, 0, w, h);
    const d = img.data;
    const start = (y0 * w + x0) * 4;
    const [sr, sg, sb] = [d[start], d[start + 1], d[start + 2]];
    const [fr, fg, fb] = hexToRgb(color);
    if (Math.abs(sr - fr) + Math.abs(sg - fg) + Math.abs(sb - fb) < 6) return;

    const TOL = 60;
    const seen = new Uint8Array(w * h);
    const match = (i: number) => {
      const o = i * 4;
      return Math.abs(d[o] - sr) + Math.abs(d[o + 1] - sg) + Math.abs(d[o + 2] - sb) <= TOL;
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
      const neighbors = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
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
  };

  /* ───── Pointer ───── */
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (status !== "ready") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toCanvas(e.clientX, e.clientY);
    snapshot();
    if (tool === "bucket") {
      bucket(p.x, p.y);
      play("sparkle");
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
      return;
    }
    last.current = p;
    stroke(p, { x: p.x + 0.01, y: p.y + 0.01 }, e.pressure || 0.5);
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!last.current) return;
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of evs) {
      const p = toCanvas(ev.clientX, ev.clientY);
      stroke(last.current, p, ev.pressure || 0.5);
      last.current = p;
    }
  };

  const onUp = () => {
    last.current = null;
  };

  /* ───── Ekspor ───── */
  const composite = () => {
    const c = document.createElement("canvas");
    c.width = size.w;
    c.height = size.h;
    const g = c.getContext("2d")!;
    g.drawImage(paintRef.current!, 0, 0);
    if (lineRef.current) g.drawImage(lineRef.current, 0, 0);
    return c;
  };

  const save = () => {
    const a = document.createElement("a");
    a.href = composite().toDataURL("image/png");
    a.download = `${title.replace(/\s+/g, "-").toLowerCase()}.png`;
    a.click();
    play("sparkle");
  };

  const print = () => {
    const url = composite().toDataURL("image/png");
    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) return;
    w.document.write(
      `<title>${title}</title><style>@page{size:A4;margin:10mm}body{margin:0;display:grid;place-items:center;height:100vh}img{max-width:100%;max-height:100vh}</style><img src="${url}" onload="setTimeout(()=>{print();close()},200)">`,
    );
    w.document.close();
  };

  const ratio = size.w / size.h;
  const cursor = tool === "bucket" ? "cell" : tool === "sticker" ? "copy" : "crosshair";

  return (
    <div className="flex h-[calc(100dvh-56px)] flex-col">
      {/* Bilah aksi */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-4 py-2">
        <h1 className="mr-auto truncate font-display text-lg font-semibold">{title}</h1>
        <IconBtn label="Urungkan" icon={Undo2} onClick={() => restore(undoStack, redoStack)} disabled={!hist.undo} />
        <IconBtn label="Ulangi" icon={Redo2} onClick={() => restore(redoStack, undoStack)} disabled={!hist.redo} />
        <IconBtn
          label="Bersihkan"
          icon={Trash2}
          onClick={() => {
            snapshot();
            fillWhite();
            play("oops");
          }}
        />
        <span className="mx-1 h-6 w-px bg-line" />
        <IconBtn label="Simpan PNG" icon={Download} onClick={save} />
        <IconBtn label="Cetak" icon={Printer} onClick={print} />
        <button
          type="button"
          onClick={() => setDone(true)}
          className="ml-1 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-mint px-4 text-sm font-bold text-white hover:brightness-95"
        >
          <Check size={16} /> Selesai
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row">
        {/* Kotak alat */}
        <div className="flex shrink-0 gap-1.5 overflow-x-auto rounded-2xl border border-line bg-white p-1.5 lg:flex-col" role="toolbar" aria-label="Alat">
          {tools.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTool(t.id);
                play("pop");
              }}
              title={`${t.label} — ${t.hint}`}
              aria-label={t.label}
              aria-pressed={tool === t.id}
              className={`grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl transition ${
                tool === t.id ? "bg-navy text-white shadow" : "text-navy hover:bg-mist"
              }`}
            >
              <t.icon size={20} />
            </button>
          ))}
        </div>

        {/* Kanvas */}
        <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center rounded-2xl bg-[radial-gradient(#e6ebf2_1px,transparent_1px)] [background-size:16px_16px]">
          <div
            className="no-select relative w-[min(100%,calc((100dvh-440px)*var(--r)))] touch-none overflow-hidden rounded-xl border border-line bg-white shadow-sm lg:w-[min(100%,calc((100dvh-150px)*var(--r)))]"
            style={{ aspectRatio: `${size.w} / ${size.h}`, ["--r" as string]: ratio, cursor }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <canvas ref={paintRef} width={size.w} height={size.h} className="absolute inset-0 h-full w-full" aria-label={`Kanvas ${title}`} />
            {lineArtUrl && <canvas ref={lineRef} width={size.w} height={size.h} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />}
            {status !== "ready" && (
              <div className="absolute inset-0 grid place-items-center bg-white/80 text-sm font-bold text-muted">
                {status === "loading" ? "Menyiapkan gambar…" : "Gambar gagal dimuat"}
              </div>
            )}
          </div>
        </div>

        {/* Panel warna & ukuran */}
        <aside className="grid shrink-0 gap-4 rounded-2xl border border-line bg-white p-3 sm:grid-cols-2 lg:flex lg:w-56 lg:flex-col">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted">Warna</p>
            <div className="grid grid-cols-11 gap-1.5 sm:grid-cols-7 lg:grid-cols-6" role="radiogroup" aria-label="Pilih warna">
              {colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  aria-label={`Warna ${c}`}
                  onClick={() => setColor(c)}
                  className={`aspect-square w-full cursor-pointer rounded-lg border transition ${
                    color === c ? "scale-110 border-navy ring-2 ring-navy ring-offset-2" : "border-black/10 hover:scale-105"
                  }`}
                  style={{ background: c }}
                />
              ))}
            </div>
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs font-bold text-muted">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value.toUpperCase())} className="h-7 w-9 cursor-pointer rounded border border-line" />
              Warna lain
            </label>
          </div>

          <div>
            <p className="mb-2 flex justify-between text-xs font-extrabold uppercase tracking-wider text-muted">
              Ukuran <span>{brush}</span>
            </p>
            <input type="range" min={4} max={64} value={brush} onChange={(e) => setBrush(Number(e.target.value))} className="slider w-full" aria-label="Ukuran alat" />
            <div className="mt-2 grid h-16 place-items-center rounded-xl bg-mist">
              <span className="rounded-full" style={{ width: Math.min(56, brush * (tool === "pencil" ? 0.35 : 1)), height: Math.min(56, brush * (tool === "pencil" ? 0.35 : 1)), background: tool === "eraser" ? "#fff" : color, border: "1px solid #0001" }} />
            </div>
          </div>

          {tool === "sticker" && (
            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted">Stiker</p>
              <div className="grid grid-cols-5 gap-1.5">
                {STICKERS.map((s) => (
                  <button
                    key={s.emoji}
                    type="button"
                    aria-label={s.name}
                    onClick={() => setSticker(s)}
                    className={`grid aspect-square cursor-pointer place-items-center rounded-lg text-xl ${sticker.emoji === s.emoji ? "bg-buttercup/60" : "hover:bg-mist"}`}
                  >
                    {s.emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
          <p className="hidden text-xs text-muted lg:block">{tools.find((t) => t.id === tool)?.hint}</p>
        </aside>
      </div>

      <Celebration open={done} message={mode === "coloring" ? "Warnanya cantik!" : "Karyamu keren!"} onAgain={() => setDone(false)} />
    </div>
  );
}

function line(g: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }) {
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(b.x, b.y);
  g.stroke();
}

function IconBtn({ label, icon: Icon, onClick, disabled }: { label: string; icon: LucideIcon; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl text-navy transition hover:bg-mist disabled:cursor-default disabled:opacity-35"
    >
      <Icon size={18} />
    </button>
  );
}
