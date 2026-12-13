"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Crown } from "lucide-react";
import { startVisit } from "@/lib/activity-log";
import { useCatalog } from "@/lib/catalog";
import { useLeaveGuard } from "@/lib/confirm";
import { repo } from "@/lib/repo";
import { markStarted } from "@/lib/stars";
import type { Activity, ColoringConfig, DrawingConfig, FlashcardConfig, MemoryConfig, PuzzleConfig, StoryConfig, WritingConfig } from "@/lib/types";
import { Flashcards } from "./games/flashcards";
import { StoryBook } from "./games/story";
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

  // Catat waktu bermain untuk laporan orang tua (disimpan di perangkat)
  const loadedActivity = state.id === id ? state.activity : null;
  const loadedEngine = loadedActivity ? categories.find((c) => c.slug === loadedActivity.category)?.engine : undefined;
  useEffect(() => {
    if (!loadedActivity || !loadedEngine) return;
    return startVisit({ id: loadedActivity.id, title: loadedActivity.title, engine: loadedEngine });
  }, [loadedActivity, loadedEngine]);
  // Setelah 5 detik bermain (layar terlihat), status kartu jadi "Dikerjakan"
  useEffect(() => {
    if (!loadedActivity) return;
    const key = loadedActivity.id;
    let seen = 0;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      seen += 1;
      if (seen >= 5) {
        markStarted(key);
        clearInterval(t);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [loadedActivity]);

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
    if (card?.is_premium || card?.archived) return <Paywall title={card.title} archived={!card.is_premium} />;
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
      return (
        <PaintStudio
          key={activity.id}
          activityId={activity.id}
          mode="coloring"
          title={activity.title}
          lineArtUrl={cfg.svg_url}
          palette={cfg.default_palette}
          pdfUrl={activity.printable_pdf_url}
          referenceUrl={cfg.reference_url}
        />
      );
    }
    case "drawing":
      return (
        <PaintStudio
          key={activity.id}
          activityId={activity.id}
          mode="drawing"
          title={activity.title}
          lineArtUrl={(activity.config as DrawingConfig).template_url || undefined}
          pdfUrl={activity.printable_pdf_url}
        />
      );
    case "writing":
      return (
        <Guarded key={activity.id}>
          <WritingGame title={activity.title} config={activity.config as WritingConfig} />
        </Guarded>
      );
    case "memory":
      return (
        <Guarded key={activity.id}>
          <MemoryGame title={activity.title} config={activity.config as MemoryConfig} />
        </Guarded>
      );
    case "puzzle":
      return (
        <Guarded key={activity.id}>
          <PuzzleGame title={activity.title} config={activity.config as PuzzleConfig} />
        </Guarded>
      );
    case "story":
      return <StoryBook key={activity.id} title={activity.title} config={activity.config as StoryConfig} />;
    case "flashcard":
      return <Flashcards key={activity.id} title={activity.title} config={activity.config as FlashcardConfig} />;
    default:
      return <Message title="Segera hadir" text="Jenis aktivitas ini belum tersedia." />;
  }
}

/** Game tanpa draf: minta konfirmasi keluar hanya setelah anak mulai bermain */
function Guarded({ children }: { children: React.ReactNode }) {
  const [worked, setWorked] = useState(false);
  useLeaveGuard({ worked });
  return (
    <div className="contents" onPointerDownCapture={() => !worked && setWorked(true)} onKeyDownCapture={() => !worked && setWorked(true)}>
      {children}
    </div>
  );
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

function Paywall({ title, archived = false }: { title: string; archived?: boolean }) {
  return (
    <div className="mx-auto mt-16 max-w-md px-6">
      <div className="surface relative overflow-hidden rounded-3xl p-8 text-center">
        <span className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-buttercup/30 blur-2xl" aria-hidden />
        <span className="absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-berry/15 blur-2xl" aria-hidden />
        <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-b from-[#2B4A72] to-navy text-buttercup shadow-[0_10px_20px_-8px_rgba(29,53,87,.8)]">
          <Crown size={26} />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold">{archived ? `${title} ada di arsip tema` : `${title} adalah konten Premium`}</h1>
        <p className="mt-2 text-sm text-muted">
          {archived
            ? "Tema pekan lalu tersimpan di arsip khusus Premium. Minta Ayah atau Bunda membukanya, atau mainkan tema pekan ini."
            : "Minta Ayah atau Bunda membuka paket Premium untuk memainkan semua konten."}
        </p>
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
