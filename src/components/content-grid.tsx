"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { isNew, useCatalog } from "@/lib/catalog";
import { play } from "@/lib/sound";
import { isPremiumProfile, type ActivityCard } from "@/lib/types";
import { Badge, Thumb } from "./ui";

/** Grid kartu konten persegi — anak bebas memilih */
export function ContentGrid({ cards, empty = "Belum ada konten di sini." }: { cards: ActivityCard[]; empty?: string }) {
  const { categories, now } = useCatalog();
  const { profile } = useAuth();
  const premium = isPremiumProfile(profile);

  if (cards.length === 0) {
    return <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">{empty}</div>;
  }

  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
      {cards.map((card) => {
        const cat = categories.find((c) => c.slug === card.category);
        const locked = card.is_premium && !premium;
        return (
          <li key={card.id}>
            <Link
              href={`/dunia/main?id=${encodeURIComponent(card.id)}`}
              onClick={() => play("pop")}
              className="card-lift group relative flex aspect-square flex-col overflow-hidden rounded-2xl border border-line bg-white"
            >
              <div className="relative flex-1 overflow-hidden" style={{ background: `${cat?.color ?? "#F0F7FF"}14` }}>
                <Thumb src={card.thumbnail_url} alt="" className={`absolute inset-0 h-full w-full p-4 text-5xl transition-transform duration-300 group-hover:scale-105 ${locked ? "opacity-60" : ""}`} />
                <div className="absolute left-2 top-2 flex gap-1">{isNew(card.publish_at, now) && <Badge tone="new">Baru</Badge>}</div>
                {card.is_premium && (
                  <span className={`absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full ${locked ? "bg-navy text-buttercup" : "bg-buttercup text-navy"}`} title={locked ? "Premium — terkunci" : "Premium"}>
                    {locked ? <Lock size={14} /> : "★"}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 border-t border-line px-3 py-2">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: cat?.color ?? "#1D3557" }} />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{card.title}</span>
                <span className="shrink-0 text-[11px] font-bold text-muted">{card.age_group === "all" ? "Semua" : `${card.age_group} th`}</span>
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
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
      {Array.from({ length: n }, (_, i) => (
        <li key={i} className="aspect-square animate-pulse rounded-2xl bg-mist" />
      ))}
    </ul>
  );
}
