"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { EngineIcon } from "../engine-icon";

const ITEMS = [
  {
    engine: "coloring" as const,
    title: "Mewarnai",
    color: "#2EC4B6",
    text: "Gambar bertema dengan krayon, spidol, kuas, ember cat, dan contoh warna yang bisa diperbesar.",
    skills: ["Motorik halus", "Mengenal warna", "Fokus"],
  },
  {
    engine: "drawing" as const,
    title: "Menggambar",
    color: "#FF5D8F",
    text: "Kanvas bebas dengan stiker dan zoom. Karya tersimpan otomatis dan bisa dicetak berwarna.",
    skills: ["Kreativitas", "Ekspresi diri", "Koordinasi mata–tangan"],
  },
  {
    engine: "writing" as const,
    title: "Menulis",
    color: "#8338EC",
    text: "Menebalkan huruf, angka, dan kata dengan panduan arah goresan.",
    skills: ["Pra-menulis", "Huruf & angka", "Arah goresan"],
  },
  {
    engine: "story" as const,
    title: "Cerita Anak",
    color: "#FF8A3D",
    text: "Buku cerita bergambar yang dibacakan, halaman demi halaman, dengan pesan moral di akhir.",
    skills: ["Kosakata", "Menyimak", "Nilai kebaikan"],
  },
  {
    engine: "flashcard" as const,
    title: "Mengenal",
    color: "#4CC9F0",
    text: "Kartu hewan, buah, sayur, dan kendaraan dengan suara, lalu kuis tebak gambar.",
    skills: ["Kosakata", "Pengetahuan sekitar", "Daya ingat"],
  },
  {
    engine: "puzzle" as const,
    title: "Puzzle",
    color: "#52B788",
    text: "Susun gambar 4, 9, atau 16 potong sesuai kemampuan anak.",
    skills: ["Pemecahan masalah", "Logika ruang", "Kesabaran"],
  },
  {
    engine: "memory" as const,
    title: "Game Memori",
    color: "#FFB703",
    text: "Cari pasangan kartu yang sama sambil mendengar nama bendanya.",
    skills: ["Daya ingat", "Konsentrasi", "Pengenalan pola"],
  },
];

/** Pilihan aktivitas + pratinjau beranimasi; berganti otomatis sampai pengunjung memilih */
export function ActivityShowcase() {
  const [i, setI] = useState(0);
  // Selalu berganti otomatis; memilih aktivitas hanya memulai hitungan dari situ.
  // Setelah dipilih manual, tampil sedikit lebih lama agar sempat dibaca.
  const [held, setHeld] = useState(false);
  const wait = held ? 7000 : 3800;
  useEffect(() => {
    const t = setTimeout(() => {
      setHeld(false);
      setI((n) => (n + 1) % ITEMS.length);
    }, wait);
    return () => clearTimeout(t);
  }, [i, wait]);
  const it = ITEMS[i];

  return (
    <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div role="tablist" aria-label="Jenis aktivitas" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:flex-col">
        {ITEMS.map((x, k) => {
          const on = k === i;
          return (
            <button
              key={x.title}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => {
                setI(k);
                setHeld(true);
              }}
              className={`group relative flex min-w-0 cursor-pointer items-center gap-2 overflow-hidden rounded-2xl border-[2.5px] px-2 py-2 text-left last:odd:col-span-2 sm:gap-3 sm:px-3 transition lg:px-4 lg:py-3 ${
                on ? "border-navy bg-white shadow-[0_4px_0_var(--color-navy)]" : "border-navy/25 bg-white/70 hover:border-navy/60 hover:bg-white"
              }`}
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl sm:h-11 sm:w-11" style={{ background: `color-mix(in srgb, ${x.color} 20%, white)` }}>
                <EngineIcon name={x.engine} size={30} />
              </span>
              <span className="truncate font-display text-base font-semibold sm:text-lg">{x.title}</span>
              {on && (
                <motion.span
                  key={`bar-${i}-${wait}`}
                  className="absolute bottom-0 left-0 h-1 rounded-full"
                  style={{ background: x.color }}
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: wait / 1000, ease: "linear" }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="relative min-h-[360px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={it.title}
            role="tabpanel"
            className="chunk relative overflow-hidden rounded-[32px]"
            initial={{ opacity: 0, y: 24, rotate: -1.5 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: -16, rotate: 1.5 }}
            transition={{ type: "spring", stiffness: 220, damping: 24 }}
          >
            <div className="relative grid h-52 place-items-center overflow-hidden sm:h-60" style={{ background: `radial-gradient(circle at 50% 45%, color-mix(in srgb, ${it.color} 18%, white), color-mix(in srgb, ${it.color} 42%, white))` }}>
              {[0, 1, 2].map((r) => (
                <motion.span
                  key={r}
                  aria-hidden
                  className="absolute rounded-full border-[3px] border-white/70"
                  initial={{ width: 60, height: 60, opacity: 0.8 }}
                  animate={{ width: 360, height: 360, opacity: 0 }}
                  transition={{ duration: 3, repeat: Infinity, delay: r, ease: "easeOut" }}
                />
              ))}
              <motion.span
                aria-hidden
                className="relative drop-shadow-[0_14px_14px_rgba(0,0,0,.15)]"
                initial={{ scale: 0.5, rotate: -10 }}
                animate={{ scale: [1, 1.06, 1], rotate: [0, -3, 3, 0] }}
                transition={{ scale: { duration: 2.4, repeat: Infinity }, rotate: { duration: 3, repeat: Infinity } }}
              >
                <EngineIcon name={it.engine} size={150} />
              </motion.span>
            </div>
            <div className="p-6">
              <h3 className="font-display text-2xl font-semibold" style={{ color: it.color }}>
                {it.title}
              </h3>
              <p className="mt-1 text-muted">{it.text}</p>
              <p className="mt-4 text-xs font-extrabold uppercase tracking-wider text-muted">Yang dilatih</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {it.skills.map((s, k) => (
                  <motion.span
                    key={s}
                    className="rounded-full border-2 border-navy bg-white px-3 py-1 text-sm font-bold"
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.15 + k * 0.1, type: "spring", stiffness: 400, damping: 18 }}
                  >
                    {s}
                  </motion.span>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
