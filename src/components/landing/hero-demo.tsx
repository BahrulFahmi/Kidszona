"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/** Bagian gambar yang diwarnai satu per satu: [bentuk, warna, titik krayon] */
type Part = { id: string; color: string; at: [number, number]; el: (fill: string) => React.ReactNode };

const S = { stroke: "#1D3557", strokeWidth: 3.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const PARTS: Part[] = [
  { id: "sun", color: "#FFD166", at: [330, 62], el: (f) => <motion.circle cx={330} cy={62} r={30} {...S} animate={{ fill: f }} /> },
  { id: "roof", color: "#FF5D8F", at: [120, 120], el: (f) => <motion.polygon points="48,148 120,84 192,148" {...S} animate={{ fill: f }} /> },
  { id: "house", color: "#FF8A3D", at: [85, 175], el: (f) => <motion.rect x={60} y={146} width={120} height={96} rx={4} {...S} animate={{ fill: f }} /> },
  { id: "window", color: "#4CC9F0", at: [152, 172], el: (f) => <motion.rect x={140} y={160} width={26} height={26} rx={3} {...S} animate={{ fill: f }} /> },
  { id: "door", color: "#9C6644", at: [118, 215], el: (f) => <motion.rect x={102} y={192} width={32} height={50} rx={3} {...S} animate={{ fill: f }} /> },
  { id: "crown", color: "#52B788", at: [292, 150], el: (f) => <motion.circle cx={292} cy={150} r={44} {...S} animate={{ fill: f }} /> },
  { id: "trunk", color: "#9C6644", at: [292, 222], el: (f) => <motion.rect x={282} y={192} width={20} height={52} rx={3} {...S} animate={{ fill: f }} /> },
  { id: "ground", color: "#8BD17C", at: [210, 262], el: (f) => <motion.path d="M0 240 Q100 222 200 238 T400 234 V300 H0Z" {...S} animate={{ fill: f }} /> },
];

const PALETTE = ["#FF5D8F", "#FF8A3D", "#FFD166", "#8BD17C", "#52B788", "#4CC9F0", "#9C6644"];

/** Tablet mini yang memperagakan anak mewarnai: bagian demi bagian terisi warna */
export function HeroDemo() {
  const reduce = useReducedMotion();
  // step = jumlah bagian yang sudah diwarnai; PARTS.length = selesai (perayaan)
  const [step, setStep] = useState(0);
  const [stars, setStars] = useState(12);

  useEffect(() => {
    if (reduce) return;
    const done = step >= PARTS.length;
    const t = setTimeout(
      () => {
        if (done) {
          setStep(0);
          return;
        }
        setStep((s) => s + 1);
        if (step + 1 === PARTS.length) setStars((n) => n + 1);
      },
      done ? 2600 : 850,
    );
    return () => clearTimeout(t);
  }, [step, reduce]);

  const shown = reduce ? PARTS.length : step;
  const active = PARTS[Math.min(step, PARTS.length - 1)];
  const finished = shown >= PARTS.length;

  return (
    <div className="relative mx-auto w-full max-w-[520px]">
      {/* stiker melayang */}
      {[
        { e: "⭐", c: "-left-4 -top-5 text-5xl", d: 0 },
        { e: "🎨", c: "-right-3 top-10 text-5xl", d: 0.6 },
        { e: "🦖", c: "-bottom-6 -left-6 text-6xl", d: 1.2 },
        { e: "✏️", c: "-right-5 -bottom-4 text-5xl", d: 1.8 },
      ].map((s) => (
        <motion.span
          key={s.e}
          aria-hidden
          className={`pointer-events-none absolute z-10 drop-shadow-[0_6px_6px_rgba(29,53,87,.18)] ${s.c}`}
          animate={{ y: [0, -10, 0], rotate: [-6, 6, -6] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: s.d }}
        >
          {s.e}
        </motion.span>
      ))}

      {/* bingkai tablet */}
      <div className="relative rounded-[36px] border-[3px] border-navy bg-navy p-3 shadow-[0_10px_0_#14263f,0_40px_60px_-30px_rgba(29,53,87,.7)]">
        <div className="overflow-hidden rounded-[26px] bg-[#FFF8EC]">
          {/* bar atas */}
          <div className="flex items-center gap-2 border-b-2 border-navy/10 bg-white px-3 py-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#DDF5F1] text-base">🦖</span>
            <span className="font-display text-sm font-semibold">
              <span className="text-berry">Kids</span>
              <span className="text-turquoise">zona</span>
            </span>
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#FFF3D1] px-2.5 py-0.5 font-display text-sm font-semibold">
              ⭐
              <motion.span key={stars} initial={{ scale: 1.8 }} animate={{ scale: 1 }} className="tabular-nums">
                {stars}
              </motion.span>
            </span>
          </div>

          {/* kanvas */}
          <div className="relative px-3 pt-3">
            <div className="relative overflow-hidden rounded-2xl border-[2.5px] border-navy bg-white">
              <svg viewBox="0 0 400 300" className="block w-full" role="img" aria-label="Contoh anak mewarnai gambar rumah, pohon, dan matahari">
                <rect width="400" height="300" fill="#EEF7FF" />
                <g fill="#fff" {...S} strokeWidth={3}>
                  <ellipse cx="80" cy="52" rx="34" ry="16" />
                  <ellipse cx="108" cy="44" rx="22" ry="14" />
                </g>
                {PARTS.map((p, i) => (
                  <g key={p.id}>{p.el(i < shown ? p.color : "#FFFFFF")}</g>
                ))}
                {/* bunga kecil */}
                <g {...S} strokeWidth={2.5}>
                  <circle cx="215" cy="252" r="7" fill={finished ? "#FFD166" : "#fff"} />
                  <circle cx="232" cy="256" r="6" fill={finished ? "#FF5D8F" : "#fff"} />
                </g>

                {/* krayon yang bergerak ke bagian berikutnya */}
                {!reduce && !finished && (
                  <motion.g animate={{ x: active.at[0], y: active.at[1] }} transition={{ type: "spring", stiffness: 120, damping: 16 }}>
                    <motion.g animate={{ rotate: [0, -12, 8, -6, 0] }} transition={{ duration: 0.8, repeat: Infinity }}>
                      <text x={-4} y={-4} fontSize="40" style={{ userSelect: "none" }}>
                        🖍️
                      </text>
                    </motion.g>
                  </motion.g>
                )}
              </svg>

              {/* perayaan */}
              <AnimatePresence>
                {finished && !reduce && (
                  <motion.div
                    className="absolute inset-0 grid place-items-center bg-white/30"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <motion.div
                      className="chunk rounded-2xl px-5 py-3 text-center"
                      initial={{ scale: 0.4, rotate: -8 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 260, damping: 14 }}
                    >
                      <p className="font-display text-2xl font-semibold text-tangerine">Hebat! 🎉</p>
                      <p className="text-sm font-bold">+1 bintang</p>
                    </motion.div>
                    {Array.from({ length: 10 }, (_, k) => (
                      <motion.span
                        key={k}
                        aria-hidden
                        className="absolute text-xl"
                        initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
                        animate={{ x: Math.cos((k / 10) * Math.PI * 2) * 140, y: Math.sin((k / 10) * Math.PI * 2) * 90, opacity: 0, scale: 1.2 }}
                        transition={{ duration: 1.4, ease: "easeOut" }}
                      >
                        {k % 2 ? "⭐" : "✨"}
                      </motion.span>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* palet */}
          <div className="flex items-center justify-center gap-2 px-3 py-3">
            {PALETTE.map((c) => {
              const on = !finished && active.color === c;
              return (
                <motion.span
                  key={c}
                  className="block h-7 w-7 rounded-full border-[2.5px] border-navy sm:h-8 sm:w-8"
                  style={{ background: c }}
                  animate={{ scale: on ? 1.25 : 1, y: on ? -4 : 0 }}
                  transition={{ type: "spring", stiffness: 400, damping: 18 }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
