"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { isNew, useCatalog } from "@/lib/catalog";
import { ageMatches, useSettings } from "@/lib/settings";
import { CategoryIcon } from "./category-icon";
import { ContentGrid, GridSkeleton } from "./content-grid";
import { Badge } from "./ui";

export function KidHome() {
  const { profile } = useAuth();
  const { status, categories, themes, cards, now } = useCatalog();
  const { ageFilter } = useSettings();
  const visible = cards.filter((c) => ageMatches(ageFilter, c.age_group));
  const current = themes[0];
  const weekly = current ? visible.filter((c) => c.theme_slug === current.slug) : [];
  const firstName = (profile?.full_name ?? "").split(" ")[0];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6">
      <div>
        <p className="text-sm font-bold text-muted">Halo{firstName ? `, keluarga ${firstName}` : ""} 👋</p>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Mau berkreasi apa hari ini?</h1>
      </div>

      {/* Pintasan kategori */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={`/dunia/kategori?k=${encodeURIComponent(c.slug)}`}
            className="card-lift flex items-center gap-3 rounded-2xl border border-line bg-white p-3"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: c.color }}>
              <CategoryIcon name={c.icon} size={20} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-extrabold">{c.name}</span>
              <span className="text-xs text-muted">{visible.filter((x) => x.category === c.slug).length} aktivitas</span>
            </span>
          </Link>
        ))}
      </div>

      {/* Tema minggu ini */}
      {current && (
        <section className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex flex-wrap items-center gap-4 p-5" style={{ background: `linear-gradient(90deg, ${current.color}22, transparent)` }}>
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-3xl shadow-sm" aria-hidden>
              {current.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-tangerine">Tema minggu ini</p>
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
                {current.title} {isNew(current.publish_at, now) && <Badge tone="new">Baru</Badge>}
              </h2>
              {current.tagline && <p className="text-sm text-muted">{current.tagline}</p>}
            </div>
          </div>
          <div className="p-5 pt-2">
            <ContentGrid cards={weekly} empty="Belum ada aktivitas tema ini untuk usia yang dipilih." />
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Semua aktivitas</h2>
          {ageFilter !== "all" && (
            <Link href="/dunia/orang-tua" className="inline-flex items-center gap-1 text-sm font-bold text-muted hover:text-navy">
              Usia {ageFilter} th <ArrowRight size={14} />
            </Link>
          )}
        </div>
        {status === "loading" ? <GridSkeleton /> : status === "error" ? <p className="text-sm text-red-600">Konten gagal dimuat.</p> : <ContentGrid cards={visible} />}
      </section>
    </div>
  );
}
