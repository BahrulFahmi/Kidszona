"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { useCatalog } from "@/lib/catalog";
import { ageMatches, useSettings } from "@/lib/settings";
import { CategoryIcon } from "./category-icon";
import { ContentGrid, GridSkeleton } from "./content-grid";
import { inputCls } from "./ui";

export function CategoryView() {
  const params = useSearchParams();
  const slug = params.get("k");
  const theme = params.get("t");
  const { status, categories, themes, cards } = useCatalog();
  const { ageFilter } = useSettings();
  const [q, setQ] = useState("");

  const category = categories.find((c) => c.slug === slug);
  const inCat = cards.filter((c) => c.category === slug && ageMatches(ageFilter, c.age_group));
  const themeList = themes.filter((t) => inCat.some((c) => c.theme_slug === t.slug));
  const shown = inCat
    .filter((c) => !theme || c.theme_slug === theme)
    .filter((c) => c.title.toLowerCase().includes(q.trim().toLowerCase()));

  if (status === "ready" && !category) {
    return <p className="p-6 text-sm text-muted">Kategori tidak ditemukan.</p>;
  }

  const base = `/dunia/kategori?k=${encodeURIComponent(slug ?? "")}`;
  const chip = (active: boolean) =>
    `inline-flex h-8 items-center rounded-full border px-3 text-sm font-bold transition ${active ? "border-navy bg-navy text-white" : "border-line bg-white hover:bg-mist"}`;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-4">
        {category && (
          <span className="grid h-12 w-12 place-items-center rounded-2xl text-white" style={{ background: category.color }}>
            <CategoryIcon name={category.icon} size={24} />
          </span>
        )}
        <div className="flex-1">
          <h1 className="font-display text-2xl font-semibold">{category?.name ?? "…"}</h1>
          <p className="text-sm text-muted">{inCat.length} aktivitas · pilih kotak yang kamu suka</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-3 top-3 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari…" className={`${inputCls} pl-9`} aria-label="Cari aktivitas" />
        </div>
      </div>

      {themeList.length > 0 && (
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
