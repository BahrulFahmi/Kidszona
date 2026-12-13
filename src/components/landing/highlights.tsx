"use client";

import { motion, useReducedMotion } from "motion/react";
import { Lock, Volume2 } from "lucide-react";

/**
 * "Kenapa Kidszona": kelebihan utama dalam kotak bento, masing-masing dengan peraga kecil.
 * Semua yang ditampilkan adalah fitur yang memang ada di aplikasi.
 */
export function Highlights() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Tile className="sm:col-span-2" delay={0}>
        <Visual tone="#FFF6DD">
          <StarsMini />
        </Visual>
        <Copy
          title="Bintang, lencana, dan hadiah dari Anda"
          text="Setiap kegiatan yang selesai memberi bintang, sekali saja, jadi anak terdorong mencoba hal baru, bukan mengulang. Bintang membuka lencana, dan Anda bisa memasang target hadiah sendiri."
        />
      </Tile>

      <Tile delay={0.06}>
        <Visual tone="#FFE8EF">
          <div className="flex h-36 items-center justify-center">
            <p className="font-display text-[88px] font-semibold leading-none text-berry">0</p>
            <div className="ml-3 space-y-1.5 text-left text-sm font-extrabold text-navy/80">
              <p>iklan</p>
              <p>obrolan</p>
              <p>beli di dalam game</p>
            </div>
          </div>
        </Visual>
        <Copy title="Bersih dari gangguan" text="Tanpa iklan, tanpa chat dengan orang asing, tanpa tautan keluar yang bisa diklik anak." />
      </Tile>

      <Tile delay={0.12}>
        <Visual tone="#E6F7F5">
          <AgesMini />
        </Visual>
        <Copy title="Pas untuk usia 3–9 tahun" text="Pilih rentang usia di Panel Orang Tua, konten yang tampil ikut menyesuaikan." />
      </Tile>

      <Tile delay={0.06}>
        <Visual tone="#EEF2FF">
          <ReadAloudMini />
        </Visual>
        <Copy title="Dibacakan untuk anak" text="Cerita dan kartu mengenal bersuara, jadi anak yang belum lancar membaca bisa bermain sendiri." />
      </Tile>

      <Tile className="sm:col-span-2" delay={0.12}>
        <Visual tone="#F1ECFF">
          <GateMini />
        </Visual>
        <Copy
          title="Gerbang orang tua & batas waktu layar"
          text="Panel Orang Tua terkunci: buka dengan menahan tombol 3 detik atau menjawab soal perkalian. Atur 15, 20, atau 30 menit per sesi; saat habis, layar istirahat muncul."
        />
      </Tile>

      <Tile delay={0.18}>
        <Visual tone="#FFF0E3">
          <WeeklyMini />
        </Visual>
        <Copy title="Tema baru tiap pekan" text="Konten bertema tayang otomatis setiap pekan, selalu ada yang baru untuk dijelajahi." />
      </Tile>
    </div>
  );
}

function Tile({ children, className = "", delay }: { children: React.ReactNode; className?: string; delay: number }) {
  return (
    <motion.div
      className={`chunk flex flex-col overflow-hidden rounded-[28px] ${className}`}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Visual({ tone, children }: { tone: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center px-5 py-4" style={{ background: tone }}>
      <div className="w-full">{children}</div>
    </div>
  );
}

function Copy({ title, text }: { title: string; text: string }) {
  return (
    <div className="border-t-2 border-navy/10 bg-white px-5 py-4">
      <h3 className="font-display text-xl font-semibold leading-snug">{title}</h3>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </div>
  );
}

/* ───────── Peraga ───────── */

const BADGES = ["🌟", "🧭", "🎨", "🏅", "🦉", "🚀", "👑"];

function StarsMini() {
  const still = useReducedMotion();
  return (
    <div className="grid h-36 items-center gap-3 sm:grid-cols-2">
      <div className="rounded-2xl border-2 border-navy bg-white p-3 shadow-[0_3px_0_var(--color-navy)]">
        <p className="flex items-center gap-2 font-display font-semibold">
          <span className="text-2xl" aria-hidden>
            🧭
          </span>{" "}
          Penjelajah
        </p>
        <Bar pct={0.7} color="#FFD166" still={still} />
        <p className="mt-1.5 flex gap-1 text-base" aria-hidden>
          {BADGES.map((b, i) => (
            <span key={b} className={i < 2 ? "" : "grayscale opacity-30"}>
              {b}
            </span>
          ))}
        </p>
      </div>
      <div className="hidden rounded-2xl border-2 border-navy bg-[#E6F7F5] p-3 shadow-[0_3px_0_var(--color-navy)] sm:block">
        <p className="flex items-center gap-2 font-display font-semibold">
          <motion.span
            className="text-2xl"
            aria-hidden
            animate={still ? undefined : { rotate: [0, -10, 10, 0] }}
            transition={{ duration: 0.8, repeat: Infinity, repeatDelay: 2 }}
          >
            🎁
          </motion.span>
          Main ke taman
        </p>
        <Bar pct={0.8} color="#2EC4B6" still={still} />
        <p className="mt-1.5 text-xs font-extrabold text-navy/70">⭐ 8 / 10 · hadiah dari Ayah/Ibu</p>
      </div>
    </div>
  );
}

function Bar({ pct, color, still }: { pct: number; color: string; still: boolean | null }) {
  return (
    <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-navy bg-white">
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: still ? `${pct * 100}%` : "8%" }}
        whileInView={{ width: `${pct * 100}%` }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

function AgesMini() {
  return (
    <div className="flex h-36 flex-col items-center justify-center gap-2.5">
      {[
        { t: "Semua usia", on: false },
        { t: "3–5 tahun", on: true },
        { t: "6–9 tahun", on: false },
      ].map((a) => (
        <span
          key={a.t}
          className={`w-36 rounded-xl border-2 border-navy py-1.5 text-center text-sm font-extrabold ${a.on ? "bg-navy text-white shadow-[0_3px_0_#0f1f36]" : "bg-white"}`}
        >
          {a.t}
        </span>
      ))}
    </div>
  );
}

function ReadAloudMini() {
  const still = useReducedMotion();
  return (
    <div className="flex h-36 items-center justify-center gap-3">
      <span className="grid h-16 w-16 place-items-center rounded-2xl border-2 border-navy bg-white text-4xl shadow-[0_3px_0_var(--color-navy)]" aria-hidden>
        🐰
      </span>
      <span className="grid h-12 w-12 place-items-center rounded-full border-2 border-navy bg-buttercup">
        <Volume2 size={22} />
      </span>
      <span className="flex h-10 items-center gap-1" aria-hidden>
        {[0.5, 1, 0.7, 0.9, 0.4].map((h, i) => (
          <motion.span
            key={i}
            className="w-1.5 rounded-full bg-[#3A86FF]"
            style={{ height: `${h * 100}%` }}
            animate={still ? undefined : { scaleY: [0.4, 1, 0.4] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12 }}
          />
        ))}
      </span>
    </div>
  );
}

function GateMini() {
  const still = useReducedMotion();
  return (
    <div className="grid h-36 items-center gap-4 sm:grid-cols-[1fr_auto]">
      <div className="mx-auto w-full max-w-xs">
        <div className="relative h-14 overflow-hidden rounded-2xl border-2 border-navy bg-white shadow-[0_3px_0_var(--color-navy)]">
          <motion.span
            className="absolute inset-y-0 left-0 bg-[#C9B8FF]"
            animate={still ? { width: "60%" } : { width: ["0%", "100%", "100%", "0%"] }}
            transition={{ duration: 4, times: [0, 0.75, 0.9, 1], repeat: Infinity, ease: "linear" }}
          />
          <span className="relative flex h-full items-center justify-center gap-2 font-display font-semibold">
            <Lock size={18} /> Tahan untuk membuka
          </span>
        </div>
        <p className="mt-2 text-center text-xs font-extrabold text-navy/60">Tahan 3 detik, atau jawab soal perkalian</p>
      </div>
      <div className="hidden gap-1.5 sm:flex sm:flex-col">
        {["15 menit", "20 menit", "30 menit"].map((t, i) => (
          <span key={t} className={`rounded-lg border-2 border-navy px-2.5 py-0.5 text-xs font-extrabold ${i === 1 ? "bg-navy text-white" : "bg-white"}`}>
            ⏱ {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function WeeklyMini() {
  return (
    <div className="flex h-36 items-center justify-center">
      <div className="relative">
        {[
          { e: "🦖", t: "Dinosaurus", r: -8, x: -18, y: 6 },
          { e: "🐠", t: "Bawah Laut", r: 4, x: 12, y: -4 },
          { e: "🚀", t: "Luar Angkasa", r: -2, x: 0, y: 0 },
        ].map((c, i) => (
          <motion.span
            key={c.t}
            className={`flex w-48 items-center gap-2 whitespace-nowrap rounded-2xl border-2 border-navy bg-white px-3 py-2 font-display font-semibold shadow-[0_3px_0_var(--color-navy)] ${i < 2 ? "absolute inset-0" : "relative"}`}
            style={{ rotate: c.r, x: c.x, y: c.y }}
            whileHover={{ y: c.y - 6 }}
          >
            <span className="text-2xl" aria-hidden>
              {c.e}
            </span>{" "}
            {c.t}
            {i === 2 && <span className="absolute -right-3 -top-3 rotate-6 rounded-lg border-2 border-navy bg-buttercup px-1.5 text-xs">BARU!</span>}
          </motion.span>
        ))}
      </div>
    </div>
  );
}
