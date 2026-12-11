"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Shuffle } from "lucide-react";
import { play, playUrl } from "@/lib/sound";
import type { PuzzleConfig } from "@/lib/types";
import { Celebration } from "../celebration";
import { Button } from "../ui";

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

export function PuzzleGame({ title, config }: { title: string; config: PuzzleConfig }) {
  const [grid, setGrid] = useState<2 | 3>(config.grid_size === 3 ? 3 : 2);
  // tiles[slot] = nomor potongan yang menempati slot
  const [tiles, setTiles] = useState<number[] | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [won, setWon] = useState(false);

  const start = (g: 2 | 3) => {
    setGrid(g);
    setTiles(scramble(g * g));
    setPicked(null);
    setWon(false);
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

  return (
    <div className="flex min-h-[calc(100dvh-56px)] flex-col">
      <div className="flex items-center gap-2 border-b border-line bg-white px-4 py-2">
        <h1 className="mr-auto truncate font-display text-lg font-semibold">{title}</h1>
        {tiles && (
          <Button variant="ghost" size="sm" onClick={() => start(grid)}>
            <Shuffle size={15} /> Acak lagi
          </Button>
        )}
      </div>

      {!tiles ? (
        <div className="mx-auto mt-12 flex max-w-xl flex-col items-center gap-5 px-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={config.image_url} alt={title} className="w-56 rounded-2xl border border-line shadow-sm" />
          <p className="font-display text-xl font-semibold">Berapa potong?</p>
          <div className="flex gap-3">
            {([2, 3] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => start(g)}
                className={`card-lift flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-2xl font-display text-white ${g === 2 ? "bg-mint" : "bg-berry"}`}
              >
                <span className="text-3xl font-semibold">{g * g}</span>
                <span className="text-sm">
                  {g}×{g}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-4 md:flex-row">
          <div
            className="grid aspect-square w-full gap-1 rounded-2xl bg-navy/85 p-1 shadow-sm"
            style={{ gridTemplateColumns: `repeat(${grid}, minmax(0, 1fr))`, maxWidth: "min(560px, calc(100dvh - 140px))" }}
          >
            {tiles.map((piece, slot) => {
              const row = Math.floor(piece / grid);
              const col = piece % grid;
              const pos = 100 / (grid - 1);
              return (
                <motion.button
                  layout
                  key={piece}
                  type="button"
                  onClick={() => tap(slot)}
                  aria-label={`Potongan ${piece + 1}${piece === slot ? ", sudah benar" : ""}`}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  animate={{ scale: picked === slot ? 0.92 : 1 }}
                  className={`no-select aspect-square cursor-pointer rounded-lg ${picked === slot ? "ring-4 ring-buttercup" : ""}`}
                  style={{
                    backgroundImage: `url(${config.image_url})`,
                    backgroundSize: `${grid * 100}% ${grid * 100}%`,
                    backgroundPosition: `${col * pos}% ${row * pos}%`,
                  }}
                />
              );
            })}
          </div>
          <div className="text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={config.image_url} alt="Contoh gambar utuh" className="w-32 rounded-xl border border-line" />
            <p className="mt-1 text-xs font-bold text-muted">Contoh</p>
          </div>
        </div>
      )}

      <Celebration open={won} stars={grid === 3 ? 2 : 1} message="Puzzle selesai!" onAgain={() => start(grid)} />
    </div>
  );
}
