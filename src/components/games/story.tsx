"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play, Volume2 } from "lucide-react";
import { usePdfSlides } from "@/lib/media";
import { narrate, play, playClip, stopSpeaking } from "@/lib/sound";
import { useSettings } from "@/lib/settings";
import type { StoryConfig } from "@/lib/types";
import { Celebration } from "../celebration";

const BGS = ["#FFF3D6", "#E3F6F4", "#FFE4EC", "#EDE5FF", "#E4F4E9", "#E2F3FB"];
const isUrl = (s: string) => /^(https?:|\/|data:|blob:)/.test(s);

/** Buku cerita bergambar: dibacakan, kata yang dibaca disorot, halaman dibalik dengan tombol besar */
export function StoryBook({ title, config }: { title: string; config: StoryConfig }) {
  if (config.slides?.length || config.pdf_url)
    return <PdfStory title={title} url={config.pdf_url ?? ""} slides={config.slides} moral={config.moral} audio={config.page_audio} />;
  return <TextStory title={title} config={config} />;
}

/** Cerita dari PDF: tiap halaman jadi slide dengan panah lanjut & kembali */
function PdfStory({ title, url, slides, moral, audio = [] }: { title: string; url: string; slides?: string[]; moral?: string; audio?: string[] }) {
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState(1);
  const [done, setDone] = useState(false);
  const pdf = usePdfSlides(slides?.length ? null : url, page);
  const { count, pages, error, loading } = slides?.length ? { count: slides.length, pages: slides as Record<number, string>, error: false, loading: false } : pdf;
  const touch = useRef<number | null>(null);

  const go = useCallback(
    (to: number) => {
      if (!count) return;
      if (to >= count) {
        play("clap");
        setDone(true);
        return;
      }
      if (to < 0) return;
      play("flip");
      setDir(to > page ? 1 : -1);
      setPage(to);
    },
    [count, page],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(page + 1);
      if (e.key === "ArrowLeft") go(page - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, page]);

  const src = pages[page];

  // Audio halaman: diputar otomatis saat halaman tampil
  const clip = audio[page];
  const [playing, setPlaying] = useState(false);
  const stopClipRef = useRef<() => void>(() => {});
  const playPage = useCallback(() => {
    stopClipRef.current();
    if (!clip) return;
    setPlaying(true);
    stopClipRef.current = playClip(clip, () => setPlaying(false));
  }, [clip]);
  useEffect(() => {
    if (done || !src) return;
    const t = setTimeout(playPage, 300);
    return () => {
      clearTimeout(t);
      stopClipRef.current();
      setPlaying(false);
    };
  }, [playPage, done, src]);
  useEffect(() => () => stopSpeaking(), []);

  return (
    <div className="flex h-[calc(100dvh-84px)] flex-col">
      <div className="flex items-center gap-2 px-4 pt-2">
        <h1 className="mr-auto truncate font-display text-xl font-semibold">{title}</h1>
        {clip && (
          <button
            type="button"
            onClick={() => {
              if (playing) {
                stopClipRef.current();
                setPlaying(false);
              } else playPage();
            }}
            className="btn3d btn-sun inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 font-display text-base"
            aria-label={playing ? "Hentikan suara" : "Dengarkan"}
          >
            {playing ? "⏸ Berhenti" : "🔊 Dengarkan"}
          </button>
        )}
        {count > 0 && (
          <span className="rounded-full border-2 border-navy bg-white px-3 py-0.5 font-display text-base font-semibold">
            {page + 1} / {count}
          </span>
        )}
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-16 py-3 sm:px-24"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 50) go(page + (dx < 0 ? 1 : -1));
        }}
      >
        {error ? (
          <p className="chunk-soft rounded-2xl p-6 font-display text-lg text-muted">Cerita gagal dimuat.</p>
        ) : loading || !src ? (
          <div className="chunk grid aspect-[4/3] h-[60%] max-h-full place-items-center rounded-[24px]">
            <span className="h-10 w-10 animate-spin rounded-full border-4 border-line border-t-tangerine" aria-label="Memuat" />
          </div>
        ) : (
          <AnimatePresence mode="wait" custom={dir}>
            <motion.img
              key={page}
              src={src}
              alt={`Halaman ${page + 1}`}
              draggable={false}
              initial={{ opacity: 0, x: dir * 80 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -80 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
              className="no-select max-h-full max-w-full rounded-[22px] border-[3px] border-navy bg-white object-contain shadow-[0_6px_0_#d6dfeb]"
            />
          </AnimatePresence>
        )}

        {count > 0 && (
          <>
            {page > 0 && <NavArrow side="left" onClick={() => go(page - 1)} label="Halaman sebelumnya" />}
            <NavArrow side="right" onClick={() => go(page + 1)} label={page === count - 1 ? "Selesai" : "Halaman berikutnya"} />
          </>
        )}
      </div>

      {count > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 px-4 pb-4" aria-label={`Halaman ${page + 1} dari ${count}`}>
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              aria-label={`Ke halaman ${i + 1}`}
              className={`h-3.5 cursor-pointer rounded-full border-2 border-navy transition-all ${i === page ? "w-9 bg-tangerine" : i < page ? "w-3.5 bg-tangerine/50" : "w-3.5 bg-white"}`}
            />
          ))}
        </div>
      )}

      <Celebration
        open={done}
        stars={2}
        message={moral ? `Pesan cerita: ${moral}` : "Ceritanya selesai! Hebat!"}
        onAgain={() => {
          setDone(false);
          setPage(0);
        }}
      />
    </div>
  );
}

function TextStory({ title, config }: { title: string; config: StoryConfig }) {
  const pages = config.pages.filter((p) => p.text.trim() || p.image);
  const { muted } = useSettings();
  const [page, setPage] = useState(-1); // -1 = sampul
  const [dir, setDir] = useState(1);
  const [word, setWord] = useState(-1);
  const [auto, setAuto] = useState(true);
  const [reading, setReading] = useState(false);
  const [done, setDone] = useState(false);
  const stopRef = useRef<() => void>(() => {});

  const current = page >= 0 ? pages[page] : null;

  const read = useCallback(
    (i: number) => {
      stopRef.current();
      const p = pages[i];
      if (!p) return;
      setWord(-1);
      setReading(true);
      if (p.audio_url) {
        stopRef.current = playClip(p.audio_url, () => setReading(false));
        return;
      }
      stopRef.current = narrate(p.text, {
        onWord: (ci) => setWord(ci),
        onEnd: () => {
          setReading(false);
          setWord(-1);
        },
      });
    },
    [pages],
  );

  const go = (to: number) => {
    stopRef.current();
    setReading(false);
    setWord(-1);
    if (to >= pages.length) {
      play("clap");
      setDone(true);
      return;
    }
    play("flip");
    setDir(to > page ? 1 : -1);
    setPage(Math.max(-1, to));
  };

  // Bacakan otomatis setiap halaman baru
  useEffect(() => {
    if (page < 0 || !auto || muted) return;
    const t = setTimeout(() => read(page), 450);
    return () => clearTimeout(t);
  }, [page, auto, muted, read]);

  useEffect(() => () => stopSpeaking(), []);

  // Panah keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(page + 1);
      if (e.key === "ArrowLeft" && page > -1) go(page - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const bg = current?.bg ?? BGS[(page + BGS.length) % BGS.length];

  return (
    <div className="flex min-h-[calc(100dvh-56px)] flex-col" style={{ background: `linear-gradient(180deg, ${bg}, #fffdf7)` }}>
      <div className="flex items-center gap-2 px-4 py-2">
        <h1 className="mr-auto truncate font-display text-lg font-semibold">{title}</h1>
        {page >= 0 && (
          <button
            type="button"
            onClick={() => setAuto((a) => !a)}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-bold shadow-sm ${auto ? "bg-navy text-white" : "bg-white text-navy ring-1 ring-black/5"}`}
          >
            {auto ? <Pause size={15} /> : <Play size={15} />} {auto ? "Dibacakan" : "Baca sendiri"}
          </button>
        )}
      </div>

      <div className="relative flex flex-1 items-center justify-center px-3 pb-3 sm:px-6">
        <AnimatePresence mode="wait" custom={dir}>
          {page < 0 ? (
            <motion.button
              key="cover"
              type="button"
              onClick={() => go(0)}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, x: -80 }}
              className="surface group flex w-full max-w-md cursor-pointer flex-col items-center gap-4 rounded-[32px] p-8 text-center"
            >
              <Illustration src={pages[0]?.image ?? "📖"} big />
              <h2 className="font-display text-3xl font-semibold">{title}</h2>
              <span className="btn-primary-grad inline-flex h-14 items-center gap-2 rounded-full px-8 text-lg font-extrabold text-white shadow-lg transition group-hover:scale-105">
                <Play size={22} fill="currentColor" /> Mulai cerita
              </span>
            </motion.button>
          ) : (
            current && (
              <motion.div
                key={page}
                custom={dir}
                initial={{ opacity: 0, x: dir * 120, rotate: dir * 2 }}
                animate={{ opacity: 1, x: 0, rotate: 0 }}
                exit={{ opacity: 0, x: dir * -120, rotate: dir * -2 }}
                transition={{ type: "spring", stiffness: 220, damping: 26 }}
                className="surface flex w-full max-w-4xl flex-col items-center gap-4 rounded-[32px] p-5 sm:p-8 lg:flex-row lg:gap-8"
              >
                <div className="grid w-full place-items-center rounded-3xl p-4 lg:w-1/2" style={{ background: bg }}>
                  <Illustration src={current.image} big />
                </div>
                <div className="flex w-full flex-col gap-4 lg:w-1/2">
                  <p className="font-display text-2xl leading-relaxed text-navy sm:text-[28px]">
                    <Highlighted text={current.text} at={word} />
                  </p>
                  <button
                    type="button"
                    onClick={() => read(page)}
                    className={`inline-flex h-12 w-fit cursor-pointer items-center gap-2 rounded-full px-5 text-base font-extrabold shadow-sm ring-1 ring-black/5 ${reading ? "bg-buttercup" : "bg-white hover:bg-mist"}`}
                  >
                    <Volume2 size={20} className={reading ? "animate-pulse" : ""} /> {reading ? "Sedang dibaca…" : "Dengarkan"}
                  </button>
                </div>
              </motion.div>
            )
          )}
        </AnimatePresence>

        {page >= 0 && (
          <>
            <NavArrow side="left" onClick={() => go(page - 1)} label="Halaman sebelumnya" className="max-lg:hidden" />
            <NavArrow side="right" onClick={() => go(page + 1)} label={page === pages.length - 1 ? "Selesai" : "Halaman berikutnya"} className="max-lg:hidden" />
          </>
        )}
      </div>

      {page >= 0 && (
        <div className="flex items-center justify-center gap-3 px-3 pb-4">
          <NavArrow inline side="left" onClick={() => go(page - 1)} label="Halaman sebelumnya" className="lg:hidden" />
          <div className="flex flex-1 items-center justify-center gap-2 lg:flex-none" aria-label={`Halaman ${page + 1} dari ${pages.length}`}>
            {pages.map((_, i) => (
              <span key={i} className={`h-3 rounded-full transition-all ${i === page ? "w-8 bg-tangerine" : i < page ? "w-3 bg-tangerine/50" : "w-3 bg-navy/15"}`} />
            ))}
          </div>
          <NavArrow inline side="right" onClick={() => go(page + 1)} label={page === pages.length - 1 ? "Selesai" : "Halaman berikutnya"} className="lg:hidden" />
        </div>
      )}

      <Celebration
        open={done}
        stars={2}
        message={config.moral ? `Pesan cerita: ${config.moral}` : "Ceritanya selesai! Kamu pendengar yang hebat!"}
        onAgain={() => {
          setDone(false);
          setPage(-1);
        }}
      />
    </div>
  );
}

function Highlighted({ text, at }: { text: string; at: number }) {
  // Pecah per kata sambil menyimpan posisi karakter
  const parts: { w: string; start: number }[] = [];
  const re = /\S+|\s+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) parts.push({ w: m[0], start: m.index });
  return (
    <>
      {parts.map((p, i) => {
        const next = parts[i + 1]?.start ?? text.length;
        const active = at >= p.start && at < next && p.w.trim();
        return (
          <span key={i} className={active ? "rounded-md bg-buttercup px-0.5 text-navy" : undefined}>
            {p.w}
          </span>
        );
      })}
    </>
  );
}

export function Illustration({ src, big = false }: { src: string; big?: boolean }) {
  if (isUrl(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={`${big ? "max-h-[38vh] lg:max-h-[52vh]" : "h-20"} w-auto max-w-full rounded-2xl object-contain`} draggable={false} />;
  }
  // Ukuran mengikuti jumlah emoji supaya tetap satu baris
  const n = Math.max(1, Array.from(new Intl.Segmenter().segment(src.trim())).length);
  const size = big ? `min(${Math.round(72 / n)}vw, ${Math.round(300 / n)}px)` : undefined;
  return (
    <span
      className={`${big ? "" : "text-6xl"} animate-[floaty_4s_ease-in-out_infinite] whitespace-nowrap leading-none drop-shadow-[0_10px_12px_rgba(0,0,0,.12)]`}
      style={size ? { fontSize: size } : undefined}
      aria-hidden
    >
      {src}
    </span>
  );
}

/** `inline`: tidak melayang di samping kartu (dipakai di baris bawah pada layar sempit). */
function NavArrow({ side, onClick, label, inline, className = "" }: { side: "left" | "right"; onClick: () => void; label: string; inline?: boolean; className?: string }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`btn3d grid shrink-0 cursor-pointer place-items-center rounded-full text-white ${
        inline ? "h-14 w-14" : "absolute top-1/2 z-10 h-16 w-16 -translate-y-1/2 sm:h-[72px] sm:w-[72px]"
      } ${side === "left" ? `bg-navy/80 ${inline ? "" : "left-1 sm:left-3"}` : `btn-orange ${inline ? "" : "right-1 sm:right-3"}`} ${className}`}
    >
      <Icon size={36} strokeWidth={3} />
    </button>
  );
}
