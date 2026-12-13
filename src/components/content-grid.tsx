"use client";

import Link from "next/link";
import { Check, Lock, Pencil, Play } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useDrafts } from "@/lib/drafts";
import { isNew, useCatalog } from "@/lib/catalog";
import { play } from "@/lib/sound";
import { cardStatus, useStars, type CardStatus } from "@/lib/stars";
import { isLockedCard, isPremiumProfile, type ActivityCard } from "@/lib/types";
import { CategoryIcon } from "./category-icon";
import { Badge, Thumb } from "./ui";

const GRID = "grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6";

/** Grid kartu konten persegi — anak bebas memilih */
export function ContentGrid({ cards, empty = "Belum ada konten di sini." }: { cards: ActivityCard[]; empty?: string }) {
  const { categories, now } = useCatalog();
  const { profile } = useAuth();
  const premium = isPremiumProfile(profile);
  const progress = useStars();
  const { drafts } = useDrafts(profile?.id);
  const draftOf = new Map(drafts.map((d) => [d.activityId, d]));

  if (cards.length === 0) {
    return <div className="chunk-soft rounded-[24px] p-10 text-center font-display text-lg text-muted">{empty}</div>;
  }

  return (
    <ul className={GRID}>
      {cards.map((card) => {
        const cat = categories.find((c) => c.slug === card.category);
        const color = cat?.color ?? "#3A86FF";
        const locked = isLockedCard(card, premium);
        const status = cardStatus(progress, card.id, isNew(card.publish_at, now));
        // Sampul: hasil karya anak bila sudah selesai; sebelumnya contoh berwarna (mewarnai)
        const draft = draftOf.get(card.id);
        const ownWork = draft && (draft.finished || status?.kind === "done") ? draft.thumb : null;
        const cover = ownWork ?? (card.reference_url || card.thumbnail_url);
        return (
          <li key={card.id}>
            <Link
              href={`/dunia/main?id=${encodeURIComponent(card.id)}`}
              onClick={() => play("pop")}
              className="chunk group relative flex aspect-square flex-col overflow-hidden rounded-[24px] p-1.5 transition hover:-translate-y-1 active:translate-y-0.5"
            >
              {/* Bingkai gambar berwarna kategori */}
              <div
                className="relative flex-1 overflow-hidden rounded-[18px]"
                style={{
                  background: `radial-gradient(120% 90% at 30% 10%, #fff 0%, color-mix(in srgb, ${color} 14%, white) 55%, color-mix(in srgb, ${color} 26%, white) 100%)`,
                }}
              >
                <span className="absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-25" style={{ background: color }} aria-hidden />
                <span className="absolute -bottom-8 -left-5 h-16 w-16 rounded-full opacity-15" style={{ background: color }} aria-hidden />
                <Thumb
                  src={cover}
                  alt=""
                  className={`absolute inset-0 h-full w-full p-4 text-5xl drop-shadow-[0_6px_8px_rgba(29,53,87,.15)] transition-transform duration-300 group-hover:scale-[1.06] ${locked ? "opacity-55 grayscale-[30%]" : ""}`}
                />
                <div className="absolute left-2 top-2 flex gap-1">
                  <StatusBadge status={status} />
                  {card.archived && (
                    <Badge tone="premium" className="shadow-sm">
                      Arsip
                    </Badge>
                  )}
                </div>
                {(card.is_premium || card.archived) && (
                  <span
                    className={`absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full shadow-md ${locked ? "bg-navy text-buttercup" : "bg-buttercup text-navy"}`}
                    title={locked ? (card.archived ? "Arsip tema — khusus Premium" : "Premium — terkunci") : "Premium"}
                  >
                    {locked ? <Lock size={13} /> : "★"}
                  </span>
                )}
                {!locked && (
                  <span className="absolute bottom-2 right-2 grid h-10 w-10 translate-y-2 place-items-center rounded-full border-2 border-navy bg-tangerine text-white opacity-0 shadow-[0_3px_0_var(--color-navy)] transition group-hover:translate-y-0 group-hover:opacity-100">
                    <Play size={15} className="ml-0.5" fill="currentColor" />
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 px-2 pb-1 pt-2">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-white shadow-sm" style={{ background: color }} aria-hidden>
                  <CategoryIcon name={cat?.icon ?? "Sparkles"} size={13} />
                </span>
                <span className="min-w-0 flex-1 truncate font-display text-[15px] font-semibold">{card.title}</span>
                <span className="shrink-0 rounded-full bg-mist px-1.5 py-0.5 text-[10px] font-extrabold text-muted">{card.age_group === "all" ? "Semua" : `${card.age_group}`}</span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function GridSkeleton({ n = 10 }: { n?: number }) {
  return (
    <ul className={GRID}>
      {Array.from({ length: n }, (_, i) => (
        <li key={i} className="aspect-square animate-pulse rounded-[24px] bg-white/70" />
      ))}
    </ul>
  );
}

/** Badge status per akun: Baru → Dikerjakan → Selesai */
export function StatusBadge({ status }: { status: CardStatus }) {
  if (!status) return null;
  if (status.kind === "new")
    return (
      <Badge tone="new" className="shadow-sm">
        Baru
      </Badge>
    );
  if (status.kind === "doing")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-buttercup px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-navy shadow-sm">
        <Pencil size={11} strokeWidth={3} /> Dikerjakan
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-sm" title={`Selesai · ${status.stars} bintang`}>
      <Check size={12} strokeWidth={3.5} /> Selesai
      <span aria-label={`${status.stars} bintang`} className="tracking-tighter text-buttercup">
        {"★".repeat(status.stars)}
      </span>
    </span>
  );
}
