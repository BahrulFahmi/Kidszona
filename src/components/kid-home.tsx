"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Crown, Pencil } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { isNew, useCatalog } from "@/lib/catalog";
import { useDrafts } from "@/lib/drafts";
import { engineArt } from "@/lib/kid-ui";
import { ageMatches, useSettings } from "@/lib/settings";
import { play } from "@/lib/sound";
import { useStars } from "@/lib/stars";
import { isLockedCard, isPremiumProfile, type ActivityCard, type CategoryRow } from "@/lib/types";
import { ContentGrid, GridSkeleton } from "./content-grid";
import { DraftCard, timeAgo } from "./karya";
import { Thumb } from "./ui";
import { EngineIcon } from "./engine-icon";
import { StarStrip } from "./star-strip";

export function KidHome() {
  const { profile } = useAuth();
  const { status, categories, themes, cards, now } = useCatalog();
  const { ageFilter } = useSettings();
  const { drafts } = useDrafts(profile?.id);
  const visible = cards.filter((c) => ageMatches(ageFilter, c.age_group));
  const current = themes[0];
  const weekly = current ? visible.filter((c) => c.theme_slug === current.slug) : [];
  const fresh = visible.filter((c) => isNew(c.publish_at, now));
  const pending = drafts.filter((d) => !d.finished);
  const premium = isPremiumProfile(profile);
  const progress = useStars();
  // Lanjutkan: karya tersimpan + kegiatan yang sudah dimainkan tapi belum selesai (terbaru dulu)
  const draftIds = new Set(pending.map((d) => d.activityId));
  const resume = [
    ...pending.map((d) => ({ key: d.key, at: d.updatedAt, draft: d, card: null as ActivityCard | null })),
    ...visible
      .filter((c) => progress.started[c.id] && !progress.earned[c.id] && !draftIds.has(c.id) && !isLockedCard(c, premium))
      .map((c) => ({ key: c.id, at: progress.started[c.id], draft: null, card: c })),
  ].sort((a, b) => b.at - a.at);
  const heroHref = weekly[0] ? `/dunia/main?id=${encodeURIComponent(weekly[0].id)}` : categories[0] ? `/dunia/kategori?k=${encodeURIComponent(categories[0].slug)}` : "/dunia";
  const heroNew = current && isNew(current.publish_at, now);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-3 py-5 sm:px-5">
      {/* ───── Lanjutkan karya: paling atas, geser ke samping ───── */}
      {resume.length > 0 && (
        <section>
          <SectionHead title="Lanjutkan yang belum selesai" emoji="🖍️" href={pending.length ? "/dunia/karyaku" : undefined} link={pending.length ? "Galeri" : undefined} />
          <div className="-mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {resume.slice(0, 6).map((r, i) => (
              <motion.div
                key={r.key}
                className={`w-[44%] shrink-0 snap-start sm:w-auto ${i >= 4 ? "sm:hidden" : ""} ${i === 3 ? "sm:hidden lg:block" : ""}`}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06, type: "spring", stiffness: 260, damping: 24 }}
              >
                {r.draft ? <DraftCard draft={r.draft} /> : r.card && <StartedCard card={r.card} at={r.at} />}
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* ───── Banner tema pekan ini ───── */}
      <section className="chunk relative mt-4 rounded-[28px] bg-[#EEF6FF]">
        <span
          className="btn3d absolute -top-0.5 left-5 z-10 inline-flex -translate-y-1/2 -rotate-2 items-center gap-1.5 rounded-xl bg-buttercup px-3.5 py-1 text-[15px] text-navy"
          style={{ boxShadow: "0 3px 0 var(--color-navy)" }}
        >
          {heroNew ? "BARU!" : "Pekan ini"} <span aria-hidden>⭐</span> {heroNew ? "Pekan ini" : ""}
        </span>
        <div className="grid items-center gap-4 p-5 pt-8 sm:p-7 sm:pt-9 md:grid-cols-[1.3fr_1fr]">
          <div>
            <h1 className="font-display text-3xl font-semibold leading-tight sm:text-[40px]">
              {current ? (
                <>
                  {current.title}! <span aria-hidden>{current.emoji}</span>
                </>
              ) : (
                "Mau main apa hari ini?"
              )}
            </h1>
            <p className="mt-1.5 text-lg font-semibold text-navy/75">
              {current?.tagline ? `${current.tagline}. ` : ""}Yuk main mewarnai, puzzle, dan game seru!
            </p>
            <Link href={heroHref} onClick={() => play("pop")} className="btn3d btn-orange mt-5 inline-flex h-14 items-center gap-2 rounded-2xl px-7 text-xl uppercase tracking-wide">
              Main sekarang! <ArrowRight size={24} strokeWidth={3} />
            </Link>
          </div>
          {current?.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element -- URL dari Supabase Storage / unggahan admin
            <img
              src={current.image_url}
              alt=""
              className="mx-auto aspect-square w-full max-w-[160px] rounded-[24px] border-[2.5px] border-navy object-cover shadow-[0_4px_0_var(--color-navy)] md:order-none md:max-w-[240px] max-md:-order-1"
            />
          ) : (
            <div className="relative mx-auto hidden aspect-square w-full max-w-[240px] md:block" aria-hidden>
              <span className="absolute bottom-0 left-1/2 h-24 w-[88%] -translate-x-1/2 rounded-[50%] bg-[#F7E3B5]" />
              <span className="floaty absolute bottom-6 left-1/2 -translate-x-1/2 text-[130px] leading-none drop-shadow-[0_10px_10px_rgba(29,53,87,.18)]">{current?.emoji ?? "🦖"}</span>
              <span className="floaty absolute left-6 top-2 text-4xl [animation-delay:-1s]">⭐</span>
              <span className="floaty absolute right-8 top-6 text-3xl [animation-delay:-2.5s]">✨</span>
              <span className="absolute bottom-3 left-2 text-5xl">🌴</span>
              <span className="absolute bottom-3 right-2 text-5xl">🌋</span>
            </div>
          )}
        </div>
      </section>

      <StarStrip />

      {/* ───── Kegiatan ───── */}
      <section>
        <SectionHead title="Pilih kegiatan" emoji="🎈" />
        {status === "loading" ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-60 animate-pulse rounded-[26px] bg-white/70" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {categories.map((c, i) => {
              const inCat = visible.filter((x) => x.category === c.slug);
              return (
                <motion.div
                  key={c.slug}
                  className="flex"
                  initial={{ opacity: 0, y: 26, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.05 + i * 0.06, type: "spring", stiffness: 240, damping: 20 }}
                >
                  <ActivityTile category={c} count={inCat.length} isNewCat={inCat.some((x) => isNew(x.publish_at, now))} tilt={i % 2 ? 1 : -1} />
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* ───── Baru ───── */}
      {fresh.length > 0 && (
        <section>
          <SectionHead title="Baru minggu ini" emoji="🎁" />
          <ContentGrid cards={fresh} />
        </section>
      )}

      {status === "error" && <p className="text-sm text-red-600">Konten gagal dimuat.</p>}
      {status === "loading" && <GridSkeleton n={5} />}

      {!premium && (
        <Link href="/dunia/orang-tua#langganan" className="chunk flex items-center gap-4 rounded-[24px] bg-[#FFF6DD] p-4 transition hover:-translate-y-0.5 sm:p-5">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-buttercup text-navy">
            <Crown size={26} />
          </span>
          <span className="flex-1">
            <span className="block font-display text-xl font-semibold">Buka semua kegiatan Premium</span>
            <span className="text-sm font-semibold text-navy/70">Minta ayah atau ibu membukanya lewat tombol Untuk Orang Tua.</span>
          </span>
          <ArrowRight className="hidden sm:block" />
        </Link>
      )}
    </div>
  );
}

function ActivityTile({ category: c, count, isNewCat, tilt }: { category: CategoryRow; count: number; isNewCat: boolean; tilt: number }) {
  const art = engineArt(c.engine);
  const href = `/dunia/kategori?k=${encodeURIComponent(c.slug)}`;
  return (
    <Link
      href={href}
      onClick={() => play("pop")}
      className="chunk group relative flex w-full flex-col rounded-[26px] p-2.5 transition hover:-translate-y-1 active:translate-y-0.5 sm:p-3"
    >
      {isNewCat && (
        <span className="absolute -right-2 -top-3 z-10 rotate-6 rounded-xl border-2 border-navy bg-buttercup px-2.5 py-0.5 font-display text-sm font-semibold shadow-[0_3px_0_var(--color-navy)]">
          BARU!
        </span>
      )}
      <span
        className="relative grid aspect-square place-items-center overflow-hidden rounded-[20px]"
        style={{ background: `radial-gradient(circle at 50% 40%, color-mix(in srgb, ${c.color} 10%, white), color-mix(in srgb, ${c.color} 30%, white))` }}
      >
        {c.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- URL dari Supabase Storage / unggahan admin
          <img src={c.image_url} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        ) : (
          <>
            <span className="absolute -bottom-6 h-12 w-[80%] rounded-[50%] opacity-60" style={{ background: `color-mix(in srgb, ${c.color} 35%, white)` }} aria-hidden />
            <span className="transition duration-300 group-hover:rotate-0 group-hover:scale-110" style={{ transform: `rotate(${tilt * 4}deg)` }}>
              <EngineIcon name={c.engine} size={88} className="drop-shadow-[0_6px_6px_rgba(29,53,87,.18)] sm:h-[104px] sm:w-[104px]" />
            </span>
          </>
        )}
      </span>
      <span className="mt-2.5 px-1 font-display text-[19px] font-semibold leading-tight sm:text-[22px]">{c.name}</span>
      <span className="mb-2.5 mt-0.5 px-1 text-[13px] font-extrabold" style={{ color: `color-mix(in srgb, ${c.color} 65%, black)` }}>
        {count} kegiatan
      </span>
      <span className={`btn3d ${art.btn} mt-auto inline-flex h-11 w-full items-center justify-center whitespace-nowrap rounded-2xl px-2 text-[14px] min-[380px]:text-[15px] sm:text-[17px]`}>{art.cta}</span>
    </Link>
  );
}

function SectionHead({ title, emoji, href, link }: { title: string; emoji?: string; href?: string; link?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 font-display text-[22px] font-semibold sm:text-[26px]">
        {emoji && <span aria-hidden>{emoji}</span>} {title}
      </h2>
      {href && link && (
        <Link href={href} className="btn3d btn-white inline-flex h-10 items-center gap-1 rounded-xl px-3.5 text-sm">
          {link} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}

/** Kegiatan yang sudah dimulai tapi belum selesai (tanpa karya tersimpan) */
function StartedCard({ card, at }: { card: ActivityCard; at: number }) {
  return (
    <div className="chunk card-lift group relative overflow-hidden rounded-3xl p-1.5">
      <Link href={`/dunia/main?id=${encodeURIComponent(card.id)}`} onClick={() => play("pop")} className="block">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-mist">
          <Thumb src={card.thumbnail_url} alt="" className="absolute inset-0 h-full w-full p-3 text-5xl transition-transform duration-300 group-hover:scale-105" />
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-buttercup px-2 py-0.5 text-[10px] font-extrabold uppercase text-navy shadow-sm">
            <Pencil size={11} /> Dikerjakan
          </span>
        </div>
        <div className="px-2 pb-1 pt-2">
          <p className="truncate text-sm font-extrabold">{card.title}</p>
          <p className="text-[11px] font-bold text-muted">Dimulai {timeAgo(at)}</p>
        </div>
      </Link>
    </div>
  );
}
