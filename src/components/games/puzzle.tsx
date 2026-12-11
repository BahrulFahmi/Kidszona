"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Eye, Loader2, Shuffle } from "lucide-react";
import { rasterize } from "@/lib/media";
import { play, playUrl } from "@/lib/sound";
import type { PuzzleConfig } from "@/lib/types";
import { Celebration } from "../celebration";
import { Button } from "../ui";

type Grid = 2 | 3 | 4;
const GRIDS: { g: Grid; color: string; label: string }[] = [
  { g: 2, color: "from-[#62C79A] to-mint", label: "Mudah" },
  { g: 3, color: "from-[#FF7FA6] to-berry", label: "Sedang" },
  { g: 4, color: "from-[#5E9BFF] to-[#3A86FF]", label: "Sulit" },
];

function scramble(n: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  do {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  } while (order.every((v, i) => v === i));
  return order;
}

/** Gambar/PDF konten → potongan puzzle otomatis (memakai rasio asli gambar) */
function usePuzzleSource(url: string) {
  const [state, setState] = useState<{ url: string; src: string | null; ratio: number; error: boolean }>({ url: "", src: null, ratio: 1, error: false });
  useEffect(() => {
    let alive = true;
    rasterize(url, 1400)
      .then((c) => alive && setState({ url, src: c.toDataURL("image/jpeg", 0.92), ratio: c.width / c.height, error: false }))
      .catch(() => alive && setState({ url, src: null, ratio: 1, error: true }));
    return () => {
      alive = false;
    };
  }, [url]);
  return state.url === url ? state : { url, src: null, ratio: 1, error: false };
}

export function PuzzleGame({ title, config }: { title: string; config: PuzzleConfig }) {
  const source = usePuzzleSource(config.image_url);
  const [grid, setGrid] = useState<Grid>(config.grid_size ?? 2);
  // tiles[slot] = nomor potongan yang menempati slot
  const [tiles, setTiles] = useState<number[] | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const [peek, setPeek] = useState(false);

  const start = (g: Grid) => {
    setGrid(g);
    setTiles(scramble(g * g));
    setPicked(null);
    setWon(false);
    play("flip");
  };

  useEffect(() => {
    if (tiles && tiles.every((v, i) => v === i)) {
      playUrl(config.win_audio_url);
      const t = setTimeout(() => setWon(true), 600);
      return () => clearTimeout(t);
    }
  }, [tiles, config.win_audio_url]);

  const tap = (slot: number) => {
    if (!tiles || won) return;
    if (picked === null) {
      play("pop");
      setPicked(slot);
      return;
    }
    if (picked === slot) {
      setPicked(null);
      return;
    }
    const next = [...tiles];
    [next[picked], next[slot]] = [next[slot], next[picked]];
    setTiles(next);
    setPicked(null);
    play(next[slot] === slot || next[picked] === picked ? "sparkle" : "flip");
  };

  const correct = tiles ? tiles.filter((v, i) => v === i).length : 0;
  const { src, ratio } = source;
  // Lebar papan mengikuti rasio gambar agar potongan tidak gepeng
  const boardW = `min(100%, 640px, calc((100dvh - 190px) * ${ratio}))`;

  return (
    <div className="flex min-h-[calc(100dvh-56px)] flex-col">
      <div className="flex items-center gap-2 border-b border-white/70 bg-white/80 px-4 py-2 shadow-[0_6px_18px_-14px_rgba(29,53,87,.4)] backdrop-blur">
        <div className="mr-auto min-w-0">
          <h1 className="truncate font-display text-lg font-semibold leading-tight">{title}</h1>
          {tiles && (
            <p className="text-[11px] font-bold text-muted">
              {correct} dari {grid * grid} potongan sudah benar
            </p>
          )}
        </div>
        {tiles && (
          <>
            <Button variant="secondary" size="sm" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}>
              <Eye size={15} /> Intip
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setTiles(null)}>
              Ganti potongan
            </Button>
            <Button variant="ghost" size="sm" onClick={() => start(grid)}>
              <Shuffle size={15} /> Acak
            </Button>
          </>
        )}
      </div>

      {!src ? (
        <div className="grid flex-1 place-items-center text-sm font-bold text-muted">
          {source.error ? (
            "Gambar puzzle gagal dimuat"
          ) : (
            <span className="inline-flex items-center gap-2">
              <Loader2 size={16} className="animate-spin" /> Memotong gambar…
            </span>
          )}
        </div>
      ) : !tiles ? (
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-6 py-8 text-center">
          <p className="font-display text-2xl font-semibold">Mau dipotong jadi berapa?</p>
          <div className="grid w-full grid-cols-3 gap-4">
            {GRIDS.map(({ g, color, label }) => (
              <button
                key={g}
                type="button"
                onClick={() => start(g)}
                className="card-lift surface group flex cursor-pointer flex-col overflow-hidden rounded-2xl text-left"
              >
                <span className="relative block w-full overflow-hidden bg-mist" style={{ aspectRatio: String(ratio) }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
                  {/* garis potong */}
                  <span
                    className="absolute inset-0"
                    style={{
                      backgroundImage: `linear-gradient(to right, rgba(255,255,255,.95) 2px, transparent 2px), linear-gradient(to bottom, rgba(255,255,255,.95) 2px, transparent 2px)`,
                      backgroundSize: `${100 / g}% ${100 / g}%`,
                      backgroundPosition: "-1px -1px",
                    }}
                  />
                </span>
                <span className="flex items-center justify-between gap-2 p-3">
                  <span>
                    <span className="block font-display text-lg font-semibold leading-none">{g * g} potong</span>
                    <span className="text-xs font-bold text-muted">{label}</span>
                  </span>
                  <span className={`grid h-9 min-w-9 place-items-center rounded-xl bg-gradient-to-b px-2 text-xs font-extrabold text-white shadow-md ${color}`}>
                    {g}×{g}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-4 md:flex-row">
          <div className="relative" style={{ width: boardW }}>
            <div
              className="grid w-full gap-1 rounded-2xl bg-gradient-to-b from-[#2B4A72] to-navy p-1.5 shadow-[0_24px_48px_-20px_rgba(29,53,87,.7)]"
              style={{ gridTemplateColumns: `repeat(${grid}, minmax(0, 1fr))`, aspectRatio: String(ratio) }}
            >
              {tiles.map((piece, slot) => {
                const row = Math.floor(piece / grid);
                const col = piece % grid;
                const pos = 100 / (grid - 1);
                const ok = piece === slot;
                return (
                  <motion.button
                    layout
                    key={piece}
                    type="button"
                    onClick={() => tap(slot)}
                    aria-label={`Potongan ${piece + 1}${ok ? ", sudah benar" : ""}`}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    animate={{ scale: picked === slot ? 0.9 : 1 }}
                    className={`no-select relative cursor-pointer overflow-hidden rounded-md shadow-[inset_0_0_0_1px_rgba(255,255,255,.25)] ${picked === slot ? "z-10 ring-4 ring-buttercup" : ""}`}
                    style={{
                      backgroundImage: `url(${src})`,
                      backgroundSize: `${grid * 100}% ${grid * 100}%`,
                      backgroundPosition: `${col * pos}% ${row * pos}%`,
                    }}
                  >
                    {ok && !won && <span className="absolute bottom-1 right-1 grid h-4 w-4 place-items-center rounded-full bg-mint text-[9px] text-white shadow">✓</span>}
                  </motion.button>
                );
              })}
            </div>
            {peek && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" className="pointer-events-none absolute inset-0 h-full w-full rounded-2xl object-cover p-1.5 opacity-90" />
            )}
          </div>
          <div className="surface hidden rounded-2xl p-2 text-center md:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="Contoh gambar utuh" className="w-36 rounded-xl" style={{ aspectRatio: String(ratio) }} />
            <p className="mt-1 text-xs font-bold text-muted">Contoh</p>
          </div>
        </div>
      )}

      <Celebration open={won} stars={grid === 2 ? 1 : grid === 3 ? 2 : 3} message="Puzzle selesai!" onAgain={() => start(grid)} />
    </div>
  );
}
