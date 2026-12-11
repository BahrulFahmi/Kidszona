"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, HelpCircle, Sparkles, Volume2 } from "lucide-react";
import { narrate, play, playClip, stopSpeaking } from "@/lib/sound";
import type { FlashcardConfig, FlashItem } from "@/lib/types";
import { Celebration } from "../celebration";

const COLORS = ["#FF8A3D", "#2EC4B6", "#FF5D8F", "#8338EC", "#52B788", "#4CC9F0", "#FFB703"];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function Pic({ item, className = "" }: { item: FlashItem; className?: string }) {
  if (item.image_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.image_url} alt="" className={className.includes("object-") ? className : `object-contain ${className}`} draggable={false} />;
  }
  return (
    <span className={`leading-none ${className}`} aria-hidden>
      {item.emoji}
    </span>
  );
}

const sayItem = (it: FlashItem) => [it.name + ".", it.sound, it.fact].filter(Boolean).join(" ");

/** Mengenal benda: kartu besar yang dibacakan, lalu kuis "Mana yang …?" */
export function Flashcards({ title, config }: { title: string; config: FlashcardConfig }) {
  const items = config.items.filter((i) => i.name.trim());
  const [mode, setMode] = useState<"learn" | "quiz">("learn");
  return (
    <div className="flex min-h-[calc(100dvh-56px)] flex-col bg-gradient-to-b from-[#E9F7FF] to-[#FFFDF7]">
      <div className="flex flex-wrap items-center gap-2 px-4 py-2">
        <h1 className="mr-auto truncate font-display text-lg font-semibold">{title}</h1>
        <div className="flex rounded-full bg-white p-1 shadow-sm ring-1 ring-black/5">
          {(
            [
              ["learn", "Kenali", Sparkles],
              ["quiz", "Tebak", HelpCircle],
            ] as const
          ).map(([m, label, Icon]) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                stopSpeaking();
                play("pop");
                setMode(m);
              }}
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[15px] font-extrabold transition ${mode === m ? "bg-navy text-white shadow" : "text-navy hover:bg-mist"}`}
            >
              <Icon size={17} /> {label}
            </button>
          ))}
        </div>
      </div>
      {mode === "learn" ? <Learn items={items} onQuiz={() => setMode("quiz")} /> : <Quiz items={items} />}
    </div>
  );
}

function Learn({ items, onQuiz }: { items: FlashItem[]; onQuiz: () => void }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));
  const item = items[i];
  const color = COLORS[i % COLORS.length];

  const say = useCallback(() => {
    if (!item) return;
    // Ada rekaman suara asli: sebut nama → putar rekaman → bacakan fakta
    if (item.audio_url) {
      const url = item.audio_url;
      narrate(`${item.name}.`, { rate: 0.9, onEnd: () => playClip(url, () => item.fact && narrate(item.fact, { rate: 0.9 })) });
      return;
    }
    narrate(sayItem(item), { rate: 0.9 });
  }, [item]);

  useEffect(() => {
    const t = setTimeout(say, 350);
    return () => clearTimeout(t);
  }, [say]);
  useEffect(() => () => stopSpeaking(), []);

  const go = (d: number) => {
    const n = (i + d + items.length) % items.length;
    play("flip");
    setDir(d);
    setI(n);
    setSeen((s) => new Set(s).add(n));
  };

  if (!item) return <p className="p-6 text-center text-muted">Belum ada kartu.</p>;
  const allSeen = seen.size >= items.length;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-4">
      <div className="relative flex w-full max-w-lg items-center justify-center">
        <button type="button" aria-label="Sebelumnya" onClick={() => go(-1)} className="absolute -left-1 z-10 grid h-14 w-14 cursor-pointer place-items-center rounded-full bg-white text-navy shadow-lg ring-1 ring-black/5 hover:scale-110 sm:-left-16">
          <ChevronLeft size={32} strokeWidth={3} />
        </button>
        <AnimatePresence mode="wait" custom={dir}>
          <motion.button
            key={i}
            type="button"
            onClick={() => {
              play("pop");
              say();
            }}
            initial={{ opacity: 0, x: dir * 90, rotate: dir * 6 }}
            animate={{ opacity: 1, x: 0, rotate: 0 }}
            exit={{ opacity: 0, x: dir * -90, rotate: dir * -6 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className={`flex w-[min(78vw,340px)] cursor-pointer flex-col items-center justify-between overflow-hidden rounded-[36px] bg-white shadow-[0_24px_50px_-24px_rgba(29,53,87,.5)] ring-4 ring-white ${
              item.image_url ? "max-w-[max(220px,calc(100dvh-400px))]" : "aspect-[4/5]"
            }`}
          >
            {item.image_url ? (
              // Gambar 1:1 dari admin: penuh selebar kartu, tanpa latar tambahan
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image_url} alt="" draggable={false} className="aspect-square w-full bg-white object-cover" />
            ) : (
              <div className="grid w-full flex-1 place-items-center" style={{ background: `radial-gradient(circle at 50% 40%, color-mix(in srgb, ${color} 22%, white), color-mix(in srgb, ${color} 45%, white))` }}>
                <Pic item={item} className="max-h-[62%] max-w-[70%] text-[120px] drop-shadow-[0_12px_14px_rgba(0,0,0,.15)] sm:text-[140px]" />
              </div>
            )}
            <div className="w-full px-5 py-4 text-center">
              <p className="font-display text-4xl font-semibold" style={{ color }}>
                {item.name}
              </p>
              {item.sound && <p className="mt-0.5 text-lg font-extrabold text-navy/70">“{item.sound}”</p>}
            </div>
          </motion.button>
        </AnimatePresence>
        <button type="button" aria-label="Berikutnya" onClick={() => go(1)} className="absolute -right-1 z-10 grid h-14 w-14 cursor-pointer place-items-center rounded-full bg-gradient-to-b from-[#FF9D57] to-tangerine text-white shadow-lg hover:scale-110 sm:-right-16">
          <ChevronRight size={32} strokeWidth={3} />
        </button>
      </div>

      {item.fact && <p className="max-w-md text-center text-lg font-semibold text-navy/80">{item.fact}</p>}

      <button type="button" onClick={say} className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-base font-extrabold shadow-sm ring-1 ring-black/5 hover:bg-mist">
        <Volume2 size={20} /> Dengarkan lagi
      </button>

      <div className="flex gap-1.5">
        {items.map((_, k) => (
          <span key={k} className={`h-2.5 rounded-full transition-all ${k === i ? "w-7 bg-tangerine" : seen.has(k) ? "w-2.5 bg-tangerine/50" : "w-2.5 bg-navy/15"}`} />
        ))}
      </div>

      {allSeen && items.length >= 2 && (
        <motion.button
          type="button"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          onClick={() => {
            play("sparkle");
            onQuiz();
          }}
          className="btn-primary-grad inline-flex h-14 cursor-pointer items-center gap-2 rounded-full px-7 text-lg font-extrabold text-white shadow-lg"
        >
          <HelpCircle size={22} /> Ayo main tebak!
        </motion.button>
      )}
    </div>
  );
}

const ROUNDS = 5;

function Quiz({ items }: { items: FlashItem[] }) {
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(() => {
    void seed;
    const targets = shuffle(items).slice(0, Math.min(ROUNDS, items.length));
    return targets.map((t) => {
      const others = shuffle(items.filter((x) => x !== t)).slice(0, Math.min(2, items.length - 1));
      return { target: t, options: shuffle([t, ...others]) };
    });
  }, [items, seed]);
  const [r, setR] = useState(0);
  const [picked, setPicked] = useState<FlashItem | null>(null);
  const [wrong, setWrong] = useState<Set<FlashItem>>(new Set());
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const round = rounds[r];

  const ask = useCallback(() => {
    if (round) narrate(`Mana yang ${round.target.name}?`, { rate: 0.9 });
  }, [round]);

  useEffect(() => {
    const t = setTimeout(ask, 400);
    return () => clearTimeout(t);
  }, [ask]);
  useEffect(() => () => stopSpeaking(), []);

  if (items.length < 2) return <p className="p-6 text-center text-muted">Butuh minimal 2 kartu untuk bermain tebak.</p>;
  if (!round) return null;

  const choose = (o: FlashItem) => {
    if (picked) return;
    if (o === round.target) {
      play("sparkle");
      narrate(`Benar! Ini ${o.name}.`, { rate: 0.95 });
      setPicked(o);
      if (!wrong.size) setScore((s) => s + 1);
      setTimeout(() => {
        setPicked(null);
        setWrong(new Set());
        if (r + 1 >= rounds.length) setDone(true);
        else setR(r + 1);
      }, 1500);
    } else {
      play("oops");
      narrate(`Itu ${o.name}. Coba lagi!`, { rate: 0.95 });
      setWrong((w) => new Set(w).add(o));
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 p-4">
      <div className="flex items-center gap-2 text-sm font-extrabold text-navy/70">
        {rounds.map((_, k) => (
          <span key={k} className={`grid h-8 w-8 place-items-center rounded-full ${k < r ? "bg-mint text-white" : k === r ? "bg-tangerine text-white" : "bg-white ring-1 ring-black/10"}`}>
            {k < r ? "✓" : k + 1}
          </span>
        ))}
      </div>
      <button type="button" onClick={ask} className="inline-flex cursor-pointer items-center gap-3 rounded-full bg-white px-6 py-3 shadow-md ring-1 ring-black/5 hover:bg-mist">
        <Volume2 size={26} className="text-tangerine" />
        <span className="font-display text-2xl font-semibold sm:text-3xl">
          Mana yang <span className="text-tangerine">{round.target.name}</span>?
        </span>
      </button>
      <div className="grid w-full max-w-3xl grid-cols-3 gap-3 sm:gap-5">
        {round.options.map((o, k) => {
          const isRight = picked === o;
          const isWrong = wrong.has(o);
          return (
            <motion.button
              key={`${r}-${k}`}
              type="button"
              onClick={() => choose(o)}
              animate={isWrong ? { x: [0, -10, 10, -6, 6, 0] } : isRight ? { scale: [1, 1.12, 1.05] } : {}}
              transition={{ duration: 0.45 }}
              disabled={isWrong}
              aria-label={o.name}
              className={`grid aspect-square cursor-pointer place-items-center overflow-hidden rounded-[28px] bg-white shadow-[0_14px_30px_-18px_rgba(29,53,87,.55)] ring-4 transition hover:-translate-y-1 ${
                isRight ? "ring-mint" : isWrong ? "opacity-40 ring-red-300" : "ring-white"
              }`}
            >
              <Pic item={o} className={o.image_url ? "h-full w-full object-cover" : "max-h-[70%] max-w-[75%] text-[min(18vw,96px)]"} />
            </motion.button>
          );
        })}
      </div>
      <Celebration
        open={done}
        stars={Math.max(1, Math.round((score / rounds.length) * 3))}
        message={score === rounds.length ? "Semua benar sekali tebak! Hebat!" : `Hore, semua tebakan selesai! ${score} langsung benar.`}
        onAgain={() => {
          setDone(false);
          setR(0);
          setScore(0);
          setSeed((x) => x + 1);
        }}
      />
    </div>
  );
}
