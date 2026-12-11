"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eraser, Volume2 } from "lucide-react";
import { play, speak } from "@/lib/sound";
import type { WritingConfig } from "@/lib/types";
import { Celebration } from "../celebration";
import { Button } from "../ui";

const W = 1600;
const H = 900;
const INK_COLORS = ["#1D3557", "#FF8A3D", "#2EC4B6", "#FF5D8F", "#8338EC", "#52B788"];
const PASS_COVERAGE = 0.6;
const MAX_SPILL = 0.45;
const SAMPLE = 3;

function fontFamily() {
  const f = getComputedStyle(document.body).getPropertyValue("--font-fredoka").trim();
  return f ? `${f}, Nunito, sans-serif` : "sans-serif";
}

/** Latihan menebalkan huruf, angka, atau kata */
export function WritingGame({ title, config }: { title: string; config: WritingConfig }) {
  const items = config.items?.length ? config.items : ["A"];
  const guideRef = useRef<HTMLCanvasElement>(null);
  const inkRef = useRef<HTMLCanvasElement>(null);
  const mask = useRef<Uint8Array | null>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  // ketebalan tinta mengikuti ukuran huruf agar anak cukup menebalkan satu kali
  const inkWidth = useRef(90);

  const [index, setIndex] = useState(0);
  const [doneItems, setDoneItems] = useState<Set<number>>(new Set());
  const [ink, setInk] = useState(INK_COLORS[0]);
  const [coverage, setCoverage] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [won, setWon] = useState(false);

  const text = items[index];

  const drawGuide = useCallback(() => {
    const g = guideRef.current?.getContext("2d");
    if (!g) return;
    const family = fontFamily();
    g.clearRect(0, 0, W, H);

    // garis bantu buku tulis
    const top = 170;
    const base = 730;
    const mid = (top + base) / 2;
    g.lineWidth = 4;
    g.strokeStyle = "#CFE0F5";
    [top, base].forEach((y) => {
      g.beginPath();
      g.moveTo(60, y);
      g.lineTo(W - 60, y);
      g.stroke();
    });
    g.setLineDash([18, 16]);
    g.beginPath();
    g.moveTo(60, mid);
    g.lineTo(W - 60, mid);
    g.stroke();
    g.setLineDash([]);

    // ukuran huruf menyesuaikan panjang kata
    let fontSize = 780;
    g.font = `600 ${fontSize}px ${family}`;
    const width = g.measureText(text).width;
    if (width > W - 200) fontSize = Math.floor(fontSize * ((W - 200) / width));
    g.font = `600 ${fontSize}px ${family}`;
    inkWidth.current = Math.max(28, fontSize * 0.12);
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    const baseline = base;

    g.fillStyle = "#EEF2F8";
    g.fillText(text, W / 2, baseline);
    g.setLineDash([14, 12]);
    g.lineWidth = 5;
    g.strokeStyle = "#FF8A3D";
    g.strokeText(text, W / 2, baseline);
    g.setLineDash([]);

    // mask huruf untuk penilaian
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const o = off.getContext("2d", { willReadFrequently: true })!;
    o.font = g.font;
    o.textAlign = "center";
    o.fillStyle = "#000";
    o.fillText(text, W / 2, baseline);
    const data = o.getImageData(0, 0, W, H).data;
    const m = new Uint8Array(W * H);
    for (let i = 0; i < m.length; i++) m[i] = data[i * 4 + 3] > 100 ? 1 : 0;
    mask.current = m;
  }, [text]);

  const clearInk = useCallback(() => {
    inkRef.current?.getContext("2d")?.clearRect(0, 0, W, H);
    setCoverage(0);
    setFeedback(null);
  }, []);

  useEffect(() => {
    let alive = true;
    // tunggu font siap agar bentuk huruf benar
    void document.fonts.ready.then(() => {
      if (!alive) return;
      drawGuide();
      clearInk();
    });
    speak(text.length === 1 ? (/\d/.test(text) ? `Angka ${text}` : `Huruf ${text}`) : text);
    return () => {
      alive = false;
    };
  }, [text, drawGuide, clearInk]);

  const measure = () => {
    const g = inkRef.current?.getContext("2d", { willReadFrequently: true });
    const m = mask.current;
    if (!g || !m) return { coverage: 0, spill: 0 };
    const data = g.getImageData(0, 0, W, H).data;
    let maskN = 0;
    let covered = 0;
    let inkN = 0;
    let outside = 0;
    for (let y = 0; y < H; y += SAMPLE) {
      for (let x = 0; x < W; x += SAMPLE) {
        const i = y * W + x;
        const hasInk = data[i * 4 + 3] > 40;
        if (m[i]) {
          maskN++;
          if (hasInk) covered++;
        }
        if (hasInk) {
          inkN++;
          if (!m[i]) outside++;
        }
      }
    }
    return { coverage: maskN ? covered / maskN : 0, spill: inkN ? outside / inkN : 0 };
  };

  const toCanvas = (e: { clientX: number; clientY: number }) => {
    const r = inkRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const strokeTo = (p: { x: number; y: number }) => {
    const g = inkRef.current?.getContext("2d");
    if (!g || !last.current) return;
    g.strokeStyle = ink;
    g.lineWidth = inkWidth.current;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(last.current.x, last.current.y);
    g.lineTo(p.x, p.y);
    g.stroke();
    last.current = p;
  };

  const onUp = () => {
    if (!last.current) return;
    last.current = null;
    const r = measure();
    setCoverage(r.coverage);
    if (r.coverage >= PASS_COVERAGE && r.spill <= MAX_SPILL && !doneItems.has(index)) {
      const next = new Set(doneItems).add(index);
      setDoneItems(next);
      setFeedback("Hebat! Rapi sekali ✨");
      play("sparkle");
      if (next.size === items.length) setTimeout(() => setWon(true), 700);
    } else if (r.spill > MAX_SPILL && r.coverage > 0.3) {
      setFeedback("Coba ikuti garis putus-putusnya ya");
    } else if (!doneItems.has(index)) {
      setFeedback(null);
    }
  };

  const go = (i: number) => {
    setIndex((i + items.length) % items.length);
    play("flip");
  };

  const passed = doneItems.has(index);

  return (
    <div className="flex h-[calc(100dvh-56px)] flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-4 py-2">
        <h1 className="mr-auto truncate font-display text-lg font-semibold">{title}</h1>
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Pilih latihan">
          {items.map((it, i) => (
            <button
              key={`${it}-${i}`}
              type="button"
              role="tab"
              aria-selected={i === index}
              onClick={() => go(i)}
              className={`h-9 min-w-9 cursor-pointer rounded-lg px-2 font-display text-sm font-semibold transition ${
                i === index ? "bg-navy text-white" : doneItems.has(i) ? "bg-mint/15 text-mint" : "bg-mist hover:bg-line"
              }`}
            >
              {doneItems.has(i) && i !== index ? "✓" : it}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-3">
          <div
            className="no-select relative w-[min(100%,calc((100dvh-440px)*var(--r)))] touch-none overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:w-[min(100%,calc((100dvh-200px)*var(--r)))]"
            style={{ aspectRatio: `${W} / ${H}`, ["--r" as string]: W / H, cursor: "crosshair" }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              last.current = toCanvas(e);
              strokeTo({ x: last.current.x + 0.01, y: last.current.y });
            }}
            onPointerMove={(e) => {
              if (!last.current) return;
              const evs = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
              evs.forEach((ev) => strokeTo(toCanvas(ev)));
            }}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <canvas ref={guideRef} width={W} height={H} className="absolute inset-0 h-full w-full" aria-hidden />
            <canvas ref={inkRef} width={W} height={H} className="absolute inset-0 h-full w-full" aria-label={`Tebalkan ${text}`} />
            {passed && <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-mint px-3 py-1 text-sm font-extrabold text-white">✓ Selesai</span>}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => go(index - 1)} aria-label="Sebelumnya">
              <ChevronLeft size={18} />
            </Button>
            <Button variant="secondary" onClick={clearInk}>
              <Eraser size={16} /> Hapus
            </Button>
            <Button variant={passed ? "accent" : "secondary"} onClick={() => go(index + 1)} aria-label="Berikutnya">
              Lanjut <ChevronRight size={18} />
            </Button>
          </div>
        </div>

        <aside className="grid shrink-0 gap-4 rounded-2xl border border-line bg-white p-3 sm:grid-cols-2 lg:flex lg:w-56 lg:flex-col">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted">Warna tinta</p>
            <div className="grid grid-cols-6 gap-1.5">
              {INK_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Tinta ${c}`}
                  onClick={() => setInk(c)}
                  className={`aspect-square cursor-pointer rounded-lg border ${ink === c ? "ring-2 ring-navy ring-offset-2" : "border-black/10"}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 flex justify-between text-xs font-extrabold uppercase tracking-wider text-muted">
              Ketelitian <span>{Math.round(coverage * 100)}%</span>
            </p>
            <div className="h-2.5 overflow-hidden rounded-full bg-mist">
              <div className="h-full rounded-full bg-gradient-to-r from-tangerine to-mint transition-all" style={{ width: `${Math.min(100, (coverage / PASS_COVERAGE) * 100)}%` }} />
            </div>
            <p className="mt-2 min-h-5 text-sm font-bold text-navy">{feedback ?? "Tebalkan garis putus-putus"}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => speak(text)}>
            <Volume2 size={16} /> Dengarkan
          </Button>
          <p className="text-xs text-muted">
            {doneItems.size} dari {items.length} selesai
          </p>
        </aside>
      </div>
      <Celebration open={won} stars={2} message="Tulisanmu rapi!" onAgain={() => { setDoneItems(new Set()); setWon(false); setIndex(0); clearInk(); }} />
    </div>
  );
}
