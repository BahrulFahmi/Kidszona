"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import { Lock, LockOpen } from "lucide-react";

/** Tiga peraga kontrol orang tua: laporan, waktu layar, gerbang orang tua */
export function ParentDemo() {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      <Card title="Laporan mingguan" text="Lihat berapa lama anak bermain dan aktivitas favoritnya.">
        <ReportMini />
      </Card>
      <Card title="Batas waktu layar" text="Pilih 15, 20, atau 30 menit. Saat habis, layar istirahat muncul.">
        <TimerMini />
      </Card>
      <Card title="Gerbang orang tua" text="Pengaturan hanya terbuka dengan menahan tombol 3 detik.">
        <GateMini />
      </Card>
    </div>
  );
}

function Card({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <motion.div
      className="chunk flex flex-col overflow-hidden rounded-[28px]"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="grid h-52 place-items-center bg-[#F4F8FD] p-4">{children}</div>
      <div className="border-t-2 border-navy/10 p-5">
        <h3 className="font-display text-xl font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-muted">{text}</p>
      </div>
    </motion.div>
  );
}

const DAYS = [
  { d: "Sen", m: 18 },
  { d: "Sel", m: 25 },
  { d: "Rab", m: 12 },
  { d: "Kam", m: 30 },
  { d: "Jum", m: 22 },
  { d: "Sab", m: 28 },
  { d: "Min", m: 15 },
];

function ReportMini() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true });
  return (
    <div ref={ref} className="w-full max-w-[260px]" aria-hidden>
      <div className="flex h-28 items-end gap-2">
        {DAYS.map((x, k) => (
          <div key={x.d} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <motion.span
              className={`w-full rounded-t-md ${k === 3 ? "bg-tangerine" : "bg-turquoise/75"}`}
              initial={{ height: 0 }}
              animate={{ height: seen ? `${(x.m / 30) * 100}%` : 0 }}
              transition={{ delay: 0.2 + k * 0.08, type: "spring", stiffness: 120, damping: 14 }}
            />
            <span className="text-[10px] font-bold text-muted">{x.d}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2 text-[11px] font-bold">
        <span className="rounded-full bg-white px-2 py-1 ring-1 ring-line">🎨 Mewarnai 1 j</span>
        <span className="rounded-full bg-white px-2 py-1 ring-1 ring-line">📚 Cerita 35 mnt</span>
      </div>
    </div>
  );
}

function TimerMini() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const [left, setLeft] = useState(15);
  useEffect(() => {
    if (!seen) return;
    const t = setInterval(() => setLeft((n) => (n <= 0 ? 15 : n - 1)), 320);
    return () => clearInterval(t);
  }, [seen]);
  const resting = left === 0;
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <div ref={ref} className="relative grid place-items-center" aria-hidden>
      {resting ? (
        <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
          <p className="text-5xl">😴</p>
          <p className="mt-1 font-display text-lg font-semibold">Waktunya istirahat!</p>
        </motion.div>
      ) : (
        <>
          <svg width="120" height="120" viewBox="0 0 120 120" className="-rotate-90">
            <circle cx="60" cy="60" r={r} fill="none" stroke="#E6EBF2" strokeWidth="12" />
            <circle
              cx="60"
              cy="60"
              r={r}
              fill="none"
              stroke="#2EC4B6"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - left / 15)}
              style={{ transition: "stroke-dashoffset .3s linear" }}
            />
          </svg>
          <span className="absolute text-center">
            <span className="block font-display text-3xl font-semibold tabular-nums">{left}</span>
            <span className="text-[11px] font-bold text-muted">menit lagi</span>
          </span>
        </>
      )}
    </div>
  );
}

function GateMini() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const [phase, setPhase] = useState<"hold" | "open">("hold");
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const t = setTimeout(
      () => {
        if (phase === "hold") setPhase("open");
        else {
          setPhase("hold");
          setCycle((n) => n + 1);
        }
      },
      phase === "hold" ? 3200 : 1800,
    );
    return () => clearTimeout(t);
  }, [phase, seen]);

  return (
    <div ref={ref} className="flex flex-col items-center gap-3" aria-hidden>
      <motion.span
        className={`grid h-16 w-16 place-items-center rounded-2xl border-[2.5px] border-navy ${phase === "open" ? "bg-mint text-white" : "bg-white text-navy"}`}
        animate={phase === "open" ? { rotate: [0, -10, 10, 0], scale: [1, 1.15, 1] } : {}}
      >
        {phase === "open" ? <LockOpen size={28} /> : <Lock size={28} />}
      </motion.span>
      <div className="relative h-11 w-52 overflow-hidden rounded-2xl border-[2.5px] border-navy bg-white">
        {phase === "hold" && seen && (
          <motion.span
            key={cycle}
            className="absolute inset-y-0 left-0 bg-buttercup"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 3, ease: "linear" }}
          />
        )}
        <span className="relative grid h-full place-items-center font-display text-sm font-semibold">
          {phase === "open" ? "Terbuka untuk orang tua ✓" : "Tahan 3 detik…"}
        </span>
      </div>
    </div>
  );
}
