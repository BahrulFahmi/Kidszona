"use client";

import Link from "next/link";
import { CheckCircle2, FolderHeart, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useConfirm } from "@/lib/confirm";
import { deleteDraft, useDrafts, type Draft } from "@/lib/drafts";
import { ButtonLink, Spinner } from "./ui";

export function timeAgo(t: number) {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} hari lalu`;
  return new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

/** Kartu karya tersimpan */
export function DraftCard({ draft, onDelete }: { draft: Draft; onDelete?: () => void }) {
  return (
    <div className="chunk card-lift group relative overflow-hidden rounded-3xl p-1.5">
      <Link href={`/dunia/main?id=${encodeURIComponent(draft.activityId)}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-mist">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={draft.thumb} alt="" className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105" />
          <span
            className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase shadow-sm ${
              draft.finished ? "bg-mint text-white" : "bg-buttercup text-navy"
            }`}
          >
            {draft.finished ? <CheckCircle2 size={11} /> : <Pencil size={11} />} {draft.finished ? "Selesai" : "Belum selesai"}
          </span>
        </div>
        <div className="px-2 pb-1 pt-2">
          <p className="truncate text-sm font-extrabold">{draft.title}</p>
          <p className="text-[11px] font-bold text-muted">Disimpan {timeAgo(draft.updatedAt)}</p>
        </div>
      </Link>
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Hapus ${draft.title}`}
          className="absolute right-3 top-3 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/90 text-red-600 opacity-0 shadow-md transition hover:bg-red-50 group-hover:opacity-100 focus:opacity-100"
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );
}

export function KaryakuPage() {
  const { profile } = useAuth();
  const { confirm } = useConfirm();
  const { status, drafts, reload } = useDrafts(profile?.id);
  const pending = drafts.filter((d) => !d.finished);
  const finished = drafts.filter((d) => d.finished);

  const remove = async (d: Draft) => {
    const ok = await confirm({
      title: `Hapus "${d.title}"?`,
      message: "Karya ini akan dihapus dari perangkat dan tidak bisa dikembalikan.",
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok || !profile) return;
    await deleteDraft(profile.id, d.activityId);
    reload();
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#8338EC] via-[#A35BF0] to-berry p-6 text-white shadow-[0_20px_40px_-20px_rgba(131,56,236,.8)] sm:p-8">
        <span className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/15" aria-hidden />
        <span className="absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-white/10" aria-hidden />
        <FolderHeart size={30} className="relative" />
        <h1 className="relative mt-2 font-display text-3xl font-semibold">Karyaku</h1>
        <p className="relative max-w-md text-sm text-white/85">Gambar dan mewarnai tersimpan otomatis di sini. Ketuk karya untuk melanjutkannya.</p>
      </div>

      {status === "loading" ? (
        <div className="grid h-40 place-items-center">
          <Spinner className="h-7 w-7" />
        </div>
      ) : drafts.length === 0 ? (
        <div className="surface flex flex-col items-center gap-3 rounded-3xl p-10 text-center">
          <span className="text-5xl" aria-hidden>
            🎨
          </span>
          <p className="font-display text-xl font-semibold">Belum ada karya</p>
          <p className="max-w-sm text-sm text-muted">Mulai menggambar atau mewarnai — karyamu akan tersimpan otomatis.</p>
          <ButtonLink href="/dunia">Pilih aktivitas</ButtonLink>
        </div>
      ) : (
        <>
          <Section title="Belum selesai" items={pending} onDelete={remove} />
          <Section title="Sudah selesai" items={finished} onDelete={remove} />
        </>
      )}
    </div>
  );
}

function Section({ title, items, onDelete }: { title: string; items: Draft[]; onDelete: (d: Draft) => void }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className="mb-3 font-display text-xl font-semibold">
        {title} <span className="text-base text-muted">({items.length})</span>
      </h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {items.map((d) => (
          <DraftCard key={d.key} draft={d} onDelete={() => onDelete(d)} />
        ))}
      </div>
    </section>
  );
}
