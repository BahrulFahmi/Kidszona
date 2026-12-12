"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { play } from "@/lib/sound";
import { markVisitDone } from "@/lib/activity-log";
import { awardStars, badgeUnlocked, goalProgress, starsToGain, useStars } from "@/lib/stars";
import { Button, ButtonLink } from "./ui";

const COLORS = ["#FF8A3D", "#2EC4B6", "#FFD166", "#FF5D8F", "#52B788", "#8338EC"];

function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    g.scale(dpr, dpr);

    const bits = Array.from({ length: 120 }, () => ({
      x: w / 2 + (Math.random() - 0.5) * 100,
      y: h * 0.45,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 14 - 5,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      s: Math.random() * 6 + 5,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));

    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      g.clearRect(0, 0, w, h);
      for (const b of bits) {
        b.vy += 0.32;
        b.vx *= 0.99;
        b.x += b.vx;
        b.y += b.vy;
        b.r += b.vr;
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.r);
        g.fillStyle = b.c;
        g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
        g.restore();
      }
      if (t - start < 3500) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-50 h-full w-full" aria-hidden />;
}

interface Outcome {
  gain: number;
  badge: ReturnType<typeof badgeUnlocked>;
  /** Nama hadiah bila target orang tua baru saja tercapai */
  goal: string | null;
}

function outcome(s: ReturnType<typeof useStars>, gain: number): Outcome {
  const after = s.stars + gain;
  const before = goalProgress(s);
  const now = goalProgress(s, after);
  return { gain, badge: badgeUnlocked(s.stars, after), goal: now?.done && !before?.done ? now.reward : null };
}

/** Kunci kegiatan yang sedang dimainkan: id konten di /dunia/main?id=…, selain itu path halaman */
function activityKey() {
  return new URLSearchParams(window.location.search).get("id") ?? window.location.pathname;
}

/** Layar perayaan; memberi bintang hanya saat kegiatan pertama kali selesai. */
export function Celebration({ open, stars = 1, message = "Hebat sekali!", onAgain }: { open: boolean; stars?: number; message?: string; onAgain?: () => void }) {
  const progress = useStars();
  const given = useRef(false);
  // Hasil dihitung sekali saat layar muncul, sebelum bintang dicatat
  const [result, setResult] = useState<Outcome | null>(null);
  if (open && result === null) setResult(outcome(progress, starsToGain(activityKey(), stars)));
  if (!open && result !== null) setResult(null);
  const gain = result?.gain ?? 0;

  useEffect(() => {
    if (open && !given.current) {
      given.current = true;
      awardStars(activityKey(), stars);
      markVisitDone();
      play("clap");
    }
    if (!open) given.current = false;
  }, [open, stars]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="print-hide fixed inset-0 z-40 grid place-items-center bg-navy/40 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-label={message}>
          <Confetti />
          <motion.div
            initial={{ scale: 0.7, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 18 }}
            className="relative z-50 w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl"
          >
            <div className="flex justify-center gap-1 text-4xl" aria-hidden>
              {Array.from({ length: stars }, (_, i) => (
                <motion.span key={i} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.15 + i * 0.12, type: "spring", stiffness: 400, damping: 12 }}>
                  ⭐
                </motion.span>
              ))}
            </div>
            <p className="mt-2 font-display text-2xl font-semibold">{message}</p>
            <p className="text-sm text-muted">{gain ? `+${gain} bintang` : "Bintangnya sudah kamu dapat. Main lagi untuk latihan, ya!"}</p>
            {result?.badge && (
              <motion.p
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.5, type: "spring", stiffness: 300, damping: 14 }}
                className="mt-3 rounded-2xl bg-[#FFF1C7] px-3 py-2 font-display text-lg font-semibold"
              >
                <span className="text-3xl" aria-hidden>{result.badge.emoji}</span> Lencana baru: {result.badge.name}!
              </motion.p>
            )}
            {result?.goal && (
              <p className="mt-3 rounded-2xl bg-[#E6F7F5] px-3 py-2 text-sm font-bold">
                🎁 Target tercapai! Bilang ke Ayah/Ibu: <span className="text-navy">{result.goal}</span>
              </p>
            )}
            <div className="mt-5 flex justify-center gap-2">
              {onAgain && (
                <Button variant="secondary" onClick={onAgain}>
                  <RotateCcw size={16} /> Lagi
                </Button>
              )}
              <ButtonLink href="/dunia">Pilih aktivitas lain</ButtonLink>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
