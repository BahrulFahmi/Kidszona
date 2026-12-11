"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, animate, motion, useInView } from "motion/react";

/** Hormati pengaturan "kurangi gerakan" di perangkat */
export function LandingMotion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Muncul halus saat masuk layar */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className = "",
  as = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "li";
}) {
  const Comp = as === "li" ? motion.li : motion.div;
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Comp>
  );
}

/** Kata yang berganti bergantian di judul */
export function RotatingWord({ words }: { words: { text: string; color: string }[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % words.length), 2200);
    return () => clearInterval(t);
  }, [words.length]);
  const w = words[i];
  return (
    <span className="relative inline-grid align-bottom">
      {/* lebar mengikuti kata terpanjang agar baris tidak melompat */}
      {words.map((x) => (
        <span key={x.text} className="invisible col-start-1 row-start-1 whitespace-nowrap" aria-hidden>
          {x.text}
        </span>
      ))}
      {/* kata lama & baru bertumpuk di sel grid yang sama: tidak pernah kosong */}
      <AnimatePresence initial={false}>
        <motion.span
          key={w.text}
          className="col-start-1 row-start-1 whitespace-nowrap"
          style={{ color: w.color }}
          initial={{ y: "70%", opacity: 0, rotate: -4 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: "-70%", opacity: 0, rotate: 4, transition: { duration: 0.25, ease: "easeIn" } }}
          transition={{ type: "spring", stiffness: 380, damping: 26 }}
        >
          {w.text}
        </motion.span>
      </AnimatePresence>
      <span className="sr-only">{words.map((x) => x.text).join(", ")}</span>
    </span>
  );
}

/** Angka yang menghitung naik saat terlihat */
export function CountUp({ to, suffix = "", prefix = "" }: { to: number; suffix?: string; prefix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const c = animate(0, to, { duration: 1.2, ease: "easeOut", onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [seen, to]);
  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {v}
      {suffix}
    </span>
  );
}

/** Pita berjalan tanpa henti */
export function Marquee({ items }: { items: string[] }) {
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 animate-[marquee_38s_linear_infinite] gap-3 pr-3 motion-reduce:animate-none" aria-hidden={hidden || undefined}>
      {items.map((t) => (
        <span key={t} className="chunk-soft whitespace-nowrap rounded-full px-4 py-2 font-display text-base font-semibold">
          {t}
        </span>
      ))}
    </div>
  );
  return (
    <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
      {row(false)}
      {row(true)}
    </div>
  );
}
