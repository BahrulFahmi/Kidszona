"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { play, playClip, speak } from "@/lib/sound";
import type { MemoryConfig, MemoryItem } from "@/lib/types";
import { Celebration } from "../celebration";
import { Button } from "../ui";

interface Card {
  key: number;
  pair: number;
  item: MemoryItem;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(items: MemoryItem[], cards: number): Card[] {
  const pairs = shuffle(items).slice(0, cards / 2);
  return shuffle(pairs.flatMap((item, pair) => [{ pair, item }, { pair, item }])).map((c, key) => ({ ...c, key }));
}

const LEVEL_LABEL: Record<number, string> = { 4: "Mudah", 8: "Sedang", 12: "Seru" };

export function MemoryGame({ title, config }: { title: string; config: MemoryConfig }) {
  const maxCards = Math.min(12, config.items.length * 2);
  const levels = (config.levels ?? [4, 8, 12]).filter((n) => n % 2 === 0 && n <= maxCards);
  const [deck, setDeck] = useState<Card[] | null>(null);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const lock = useRef(false);

  const start = (n: number) => {
    setDeck(buildDeck(config.items, n));
    setOpen([]);
    setMatched(new Set());
    setMoves(0);
    setWon(false);
    lock.current = false;
  };

  const flip = (card: Card) => {
    if (!deck || lock.current || open.includes(card.key) || matched.has(card.pair)) return;
    play("flip");
    if (card.item.audio_url) playClip(card.item.audio_url);
    else speak(card.item.name);
    const next = [...open, card.key];
    setOpen(next);
    if (next.length < 2) return;
    setMoves((m) => m + 1);
    const [a, b] = next.map((k) => deck.find((c) => c.key === k)!);
    lock.current = true;
    setTimeout(
      () => {
        if (a.pair === b.pair) {
          play("sparkle");
          setMatched((m) => new Set(m).add(a.pair));
        } else play("oops");
        setOpen([]);
        lock.current = false;
      },
      a.pair === b.pair ? 400 : 900,
    );
  };

  useEffect(() => {
    if (deck && matched.size === deck.length / 2) {
      const t = setTimeout(() => setWon(true), 500);
      return () => clearTimeout(t);
    }
  }, [matched, deck]);

  return (
    <div className="flex min-h-[calc(100dvh-56px)] flex-col">
      <div className="flex items-center gap-2 border-b border-line bg-white px-4 py-2">
        <h1 className="mr-auto truncate font-display text-lg font-semibold">{title}</h1>
        {deck && (
          <>
            <span className="text-sm font-bold text-muted">{moves} langkah</span>
            <Button variant="ghost" size="sm" onClick={() => setDeck(null)}>
              <RotateCcw size={15} /> Ganti level
            </Button>
          </>
        )}
      </div>

      {!deck ? (
        <div className="mx-auto mt-16 flex max-w-xl flex-col items-center gap-5 px-6 text-center">
          <p className="font-display text-xl font-semibold">Pilih jumlah kartu</p>
          <div className="flex flex-wrap justify-center gap-3">
            {levels.map((n, i) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  play("pop");
                  start(n);
                }}
                className={`btn3d flex h-28 w-28 cursor-pointer flex-col items-center justify-center rounded-3xl font-display text-white ${["bg-mint", "bg-turquoise", "bg-berry"][i % 3]}`}
              >
                <span className="text-3xl font-semibold">{n}</span>
                <span className="text-sm font-semibold">{LEVEL_LABEL[n] ?? "kartu"}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center p-4">
          <div className="grid w-full gap-3" style={{ gridTemplateColumns: `repeat(${deck.length <= 4 ? 2 : 4}, minmax(0, 1fr))`, maxWidth: deck.length <= 4 ? 360 : 640 }}>
            {deck.map((card) => {
              const faceUp = open.includes(card.key) || matched.has(card.pair);
              const isMatched = matched.has(card.pair);
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => flip(card)}
                  aria-label={faceUp ? card.item.name : "Kartu tertutup"}
                  className="no-select aspect-square cursor-pointer [perspective:800px]"
                >
                  <motion.div className="relative h-full w-full [transform-style:preserve-3d]" animate={{ rotateY: faceUp ? 180 : 0 }} transition={{ type: "spring", stiffness: 260, damping: 22 }}>
                    <div
                      className="absolute inset-0 grid place-items-center rounded-2xl border-[2.5px] border-[#E9A93B] bg-buttercup text-4xl text-white shadow-[0_4px_0_#E9A93B] [backface-visibility:hidden]"
                      style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,.45) 2px, transparent 2.5px)", backgroundSize: "18px 18px" }}
                    >
                      <span aria-hidden className="drop-shadow-[0_2px_0_#E9A93B]">★</span>
                    </div>
                    <div
                      className={`absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-2xl border-[2.5px] [backface-visibility:hidden] [transform:rotateY(180deg)] ${
                        isMatched ? "border-mint bg-[#E6F7F5]" : "border-navy bg-[#FFF8EC]"
                      }`}
                    >
                      {card.item.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={card.item.image_url} alt="" className="h-3/5 w-3/5 object-contain" draggable={false} />
                      ) : (
                        <span className="text-4xl sm:text-5xl" aria-hidden>
                          {card.item.emoji}
                        </span>
                      )}
                      <span className="px-1 text-center font-display text-sm font-semibold uppercase sm:text-base">{card.item.name}</span>
                    </div>
                  </motion.div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <Celebration open={won} stars={deck ? Math.max(1, levels.indexOf(deck.length) + 1) : 1} message="Ingatanmu hebat!" onAgain={() => deck && start(deck.length)} />
    </div>
  );
}
