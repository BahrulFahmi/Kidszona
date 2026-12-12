"use client";

import Link from "next/link";
import { ArrowRight, Crown } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { isNew, useCatalog } from "@/lib/catalog";
import { useDrafts } from "@/lib/drafts";
import { engineArt } from "@/lib/kid-ui";
import { ageMatches, useSettings } from "@/lib/settings";
import { play } from "@/lib/sound";
import { isPremiumProfile, type CategoryRow } from "@/lib/types";
import { ContentGrid, GridSkeleton } from "./content-grid";
import { DraftCard } from "./karya";
import { EngineIcon } from "./engine-icon";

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
  const heroHref = weekly[0] ? `/dunia/main?id=${encodeURIComponent(weekly[0].id)}` : categories[0] ? `/dunia/kategori?k=${encodeURIComponent(categories[0].slug)}` : "/dunia";
  const heroNew = current && isNew(current.publish_at, now);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-3 py-5 sm:px-5">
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
          <div className="relative hidden h-52 md:block" aria-hidden>
            <span className="absolute bottom-0 left-1/2 h-24 w-[88%] -translate-x-1/2 rounded-[50%] bg-[#F7E3B5]" />
            <span className="floaty absolute bottom-6 left-1/2 -translate-x-1/2 text-[130px] leading-none drop-shadow-[0_10px_10px_rgba(29,53,87,.18)]">{current?.emoji ?? "🦖"}</span>
            <span className="floaty absolute left-6 top-2 text-4xl [animation-delay:-1s]">⭐</span>
            <span className="floaty absolute right-8 top-6 text-3xl [animation-delay:-2.5s]">✨</span>
            <span className="absolute bottom-3 left-2 text-5xl">🌴</span>
            <span className="absolute bottom-3 right-2 text-5xl">🌋</span>
          </div>
        </div>
      </section>

      {/* ───── Lanjutkan karya ───── */}
      {pending.length > 0 && (
        <section>
          <SectionHead title="Lanjutkan karyamu" emoji="🖍️" href="/dunia/karyaku" link="Galeri" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {pending.slice(0, 4).map((d) => (
              <DraftCard key={d.key} draft={d} />
            ))}
          </div>
        </section>
      )}

      {/* ───── Kegiatan ───── */}
      <section>
        <SectionHead title="Pilih kegiatan" emoji="🎈" />
        {status === "loading" ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-[26px] bg-white/70" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c, i) => {
              const inCat = visible.filter((x) => x.category === c.slug);
              return <ActivityTile key={c.slug} category={c} count={inCat.length} isNewCat={inCat.some((x) => isNew(x.publish_at, now))} tilt={i % 2 ? 1 : -1} />;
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
    <Link href={href} onClick={() => play("pop")} className="chunk group relative flex items-center gap-4 rounded-[26px] p-3.5 transition hover:-translate-y-1">
      {isNewCat && (
        <span className="absolute -right-2 -top-3 z-10 rotate-6 rounded-xl border-2 border-navy bg-buttercup px-2.5 py-0.5 font-display text-sm font-semibold shadow-[0_3px_0_var(--color-navy)]">
          BARU!
        </span>
      )}
      <span
        className="grid h-28 w-28 shrink-0 place-items-center rounded-[22px] text-[46px] leading-none transition duration-300 group-hover:rotate-0 group-hover:scale-105"
        style={{ background: `color-mix(in srgb, ${c.color} 18%, white)`, transform: `rotate(${tilt * 3}deg)` }}
        aria-hidden
      >
        <EngineIcon name={c.engine} size={78} className="drop-shadow-[0_6px_6px_rgba(29,53,87,.18)]" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <span className="font-display text-[22px] font-semibold leading-tight">{c.name}</span>
        <span className="rounded-full border-2 px-2.5 py-0.5 text-[13px] font-extrabold" style={{ borderColor: c.color, color: `color-mix(in srgb, ${c.color} 65%, black)` }}>
          {count} kegiatan
        </span>
        <span className={`btn3d ${art.btn} mt-1 inline-flex h-11 w-full items-center justify-center rounded-2xl px-3 text-[17px]`}>{art.cta}</span>
      </span>
    </Link>
  );
}

function SectionHead({ title, emoji, href, link }: { title: string; emoji?: string; href?: string; link?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 font-display text-[26px] font-semibold">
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
