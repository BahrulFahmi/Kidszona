"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Crown } from "lucide-react";
import { useCatalog } from "@/lib/catalog";
import { repo } from "@/lib/repo";
import type { Activity, ColoringConfig, DrawingConfig, MemoryConfig, PuzzleConfig, WritingConfig } from "@/lib/types";
import { MemoryGame } from "./games/memory";
import { PaintStudio } from "./games/paint-studio";
import { PuzzleGame } from "./games/puzzle";
import { WritingGame } from "./games/writing";
import { ButtonLink, Spinner } from "./ui";

export function ActivityPlayer() {
  const id = useSearchParams().get("id");
  const { categories, cards, status: catStatus } = useCatalog();
  const [state, setState] = useState<{ id: string | null; activity: Activity | null; status: "loading" | "ready" | "error" }>({ id: null, activity: null, status: "loading" });

  useEffect(() => {
    if (!id) return;
    let alive = true;
    repo
      .getActivity(id)
      .then((activity) => alive && setState({ id, activity, status: "ready" }))
      .catch(() => alive && setState({ id, activity: null, status: "error" }));
    return () => {
      alive = false;
    };
  }, [id]);

  const loading = !!id && (state.id !== id || state.status === "loading" || catStatus === "loading");
  if (loading) {
    return (
      <div className="grid h-[60vh] place-items-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const activity = state.id === id ? state.activity : null;
  if (!activity) {
    // Tidak bisa dibuka: premium terkunci atau tidak ada
    const card = cards.find((c) => c.id === id);
    if (card?.is_premium) return <Paywall title={card.title} />;
    return (
      <Message title="Aktivitas tidak ditemukan" text="Mungkin belum terbit atau sudah dihapus.">
        <ButtonLink href="/dunia">Kembali ke beranda</ButtonLink>
      </Message>
    );
  }

  const engine = categories.find((c) => c.slug === activity.category)?.engine;
  switch (engine) {
    case "coloring": {
      const cfg = activity.config as ColoringConfig;
      return <PaintStudio key={activity.id} mode="coloring" title={activity.title} lineArtUrl={cfg.svg_url} palette={cfg.default_palette} />;
    }
    case "drawing":
      return <PaintStudio key={activity.id} mode="drawing" title={activity.title} lineArtUrl={(activity.config as DrawingConfig).template_url || undefined} />;
    case "writing":
      return <WritingGame key={activity.id} title={activity.title} config={activity.config as WritingConfig} />;
    case "memory":
      return <MemoryGame key={activity.id} title={activity.title} config={activity.config as MemoryConfig} />;
    case "puzzle":
      return <PuzzleGame key={activity.id} title={activity.title} config={activity.config as PuzzleConfig} />;
    default:
      return <Message title="Segera hadir" text="Jenis aktivitas ini belum tersedia." />;
  }
}

function Message({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto mt-20 flex max-w-sm flex-col items-center gap-3 px-6 text-center">
      <h1 className="font-display text-2xl font-semibold">{title}</h1>
      <p className="text-sm text-muted">{text}</p>
      {children}
    </div>
  );
}

function Paywall({ title }: { title: string }) {
  return (
    <div className="mx-auto mt-16 max-w-md px-6">
      <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-sm">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-navy text-buttercup">
          <Crown size={26} />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold">{title} adalah konten Premium</h1>
        <p className="mt-2 text-sm text-muted">Minta Ayah atau Bunda membuka paket Premium untuk memainkan semua konten.</p>
        <div className="mt-6 flex justify-center gap-2">
          <ButtonLink href="/dunia" variant="secondary">
            Pilih yang lain
          </ButtonLink>
          <ButtonLink href="/dunia/orang-tua#langganan">Lihat Premium</ButtonLink>
        </div>
      </div>
    </div>
  );
}
