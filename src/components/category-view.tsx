"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { useCatalog } from "@/lib/catalog";
import { ageMatches, useSettings } from "@/lib/settings";
import { ContentGrid, GridSkeleton } from "./content-grid";
import { inputCls } from "./ui";
import { EngineIcon } from "./engine-icon";

export function CategoryView() {
  const params = useSearchParams();
  const slug = params.get("k");
  const theme = params.get("t");
  const subId = params.get("s");
  const { status, categories, subcategories, themes, cards } = useCatalog();
  const { ageFilter } = useSettings();
  const [q, setQ] = useState("");

  const category = categories.find((c) => c.slug === slug);
  const inCat = cards.filter((c) => c.category === slug && ageMatches(ageFilter, c.age_group));
  const subList = subcategories.filter((s) => s.category === slug);
  const sub = subList.find((s) => s.id === subId);
  const inSub = inCat.filter((c) => !subId || c.subcategory_id === subId);
  const themeList = themes.filter((t) => inSub.some((c) => c.theme_slug === t.slug));
  const shown = inSub
    .filter((c) => !theme || c.theme_slug === theme)
    .filter((c) => c.title.toLowerCase().includes(q.trim().toLowerCase()));

  if (status === "ready" && !category) {
    return <p className="p-6 text-sm text-muted">Kategori tidak ditemukan.</p>;
  }

  const root = `/dunia/kategori?k=${encodeURIComponent(slug ?? "")}`;
  const base = subId ? `${root}&s=${encodeURIComponent(subId)}` : root;
  const chip = (active: boolean) =>
    `inline-flex h-9 items-center rounded-full px-3.5 text-sm font-bold transition ${active ? "bg-gradient-to-b from-[#2B4A72] to-navy text-white shadow-[0_6px_14px_-6px_rgba(29,53,87,.8)]" : "bg-white shadow-sm ring-1 ring-black/5 hover:bg-mist"}`;

  const subChip = (active: boolean) =>
    `btn3d inline-flex h-12 items-center gap-2 rounded-2xl px-4 text-[16px] ${active ? "bg-[var(--c)] text-white" : "btn-white"}`;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 p-4 sm:p-6" style={{ ["--c" as string]: category?.color ?? "#3A86FF" }}>
      <div
        className="chunk relative mt-2 flex flex-wrap items-center gap-4 overflow-hidden rounded-[28px] p-5 sm:p-6"
        style={{ background: `color-mix(in srgb, ${category?.color ?? "#3A86FF"} 16%, white)` }}
      >
        {category && (
          <>
            <span className="absolute -right-6 -top-8 rotate-12 opacity-20">
              <EngineIcon name={category.engine} size={160} />
            </span>
            <span className="relative grid h-16 w-16 place-items-center overflow-hidden rounded-2xl border-[2.5px] border-navy bg-white shadow-[0_3px_0_var(--color-navy)]">
              {category.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element -- URL dari Supabase Storage / unggahan admin
                <img src={category.image_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <EngineIcon name={category.engine} size={46} />
              )}
            </span>
          </>
        )}
        <div className="relative flex-1">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            {category?.name ?? "…"}
            {sub && <span className="text-navy/70"> · {sub.emoji} {sub.name}</span>}
          </h1>
          <p className="text-base font-bold text-navy/70">{inSub.length} kegiatan · pilih yang kamu suka!</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-3 top-3 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari…" className={`${inputCls} h-12 border-[2.5px] border-navy pl-9`} aria-label="Cari aktivitas" />
        </div>
      </div>

      {subList.length > 0 && (
        <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-2 pt-1" aria-label="Sub kategori">
          <Link href={root} className={`${subChip(!subId)} shrink-0`}>
            <span className="text-xl" aria-hidden>🌈</span> Semua
            <span className="rounded-full bg-black/10 px-2 text-xs">{inCat.length}</span>
          </Link>
          {subList.map((s) => (
            <Link key={s.id} href={`${root}&s=${encodeURIComponent(s.id)}`} className={`${subChip(subId === s.id)} shrink-0`}>
              <span className="text-xl" aria-hidden>{s.emoji}</span> {s.name}
              <span className="rounded-full bg-black/10 px-2 text-xs">{inCat.filter((c) => c.subcategory_id === s.id).length}</span>
            </Link>
          ))}
        </div>
      )}

      {themeList.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter tema">
          <Link href={base} className={chip(!theme)}>
            Semua
          </Link>
          {themeList.map((t) => (
            <Link key={t.slug} href={`${base}&t=${encodeURIComponent(t.slug)}`} className={chip(theme === t.slug)}>
              {t.emoji} {t.title}
            </Link>
          ))}
        </div>
      )}

      {status === "loading" ? <GridSkeleton /> : <ContentGrid cards={shown} empty="Tidak ada aktivitas yang cocok." />}
    </div>
  );
}
