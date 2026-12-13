"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { CheckCircle2, Download, Pencil, Printer, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useConfirm } from "@/lib/confirm";
import { deleteDraft, useDrafts, type Draft } from "@/lib/drafts";
import { printImage, safeFileName } from "@/lib/media";
import { isYearlyProfile } from "@/lib/types";
import { play } from "@/lib/sound";
import { EngineIcon } from "./engine-icon";
import { Spinner } from "./ui";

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

const FRAMES = ["#FF8A3D", "#2EC4B6", "#FF5D8F", "#8338EC", "#3A86FF", "#52B788"];

/** Karya dipajang berbingkai, dengan tombol lanjutkan, cetak, unduh, hapus */
/** Bingkai emas eksklusif paket Tahunan */
const GOLD = "linear-gradient(135deg,#FFE9A8 0%,#E9B949 35%,#FFF3C4 55%,#C9962B 100%)";

function FramedArt({ draft, index, onDelete, gold = false }: { draft: Draft; index: number; onDelete: () => void; gold?: boolean }) {
  const frame = gold ? GOLD : FRAMES[index % FRAMES.length];
  const tilt = [-2, 1.5, -1, 2, -1.5, 1][index % 6];
  const src = () => (draft.image ? URL.createObjectURL(draft.image) : draft.thumb);
  const doPrint = () => {
    play("pop");
    const url = src();
    printImage(url, draft.title, draft.width > draft.height);
    if (url.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  const doDownload = () => {
    play("sparkle");
    const url = src();
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeFileName(draft.title)}.jpg`;
    a.click();
    if (url.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const href = `/dunia/main?id=${encodeURIComponent(draft.activityId)}`;

  return (
    <motion.li
      className="group flex flex-col items-center"
      initial={{ opacity: 0, y: 24, rotate: 0 }}
      animate={{ opacity: 1, y: 0, rotate: tilt }}
      whileHover={{ rotate: 0, y: -4 }}
      transition={{ delay: Math.min(index, 8) * 0.05, type: "spring", stiffness: 220, damping: 18 }}
    >
      {/* paku + tali gantungan */}
      <span className="relative z-10 -mb-1 h-4 w-4 rounded-full border-2 border-navy bg-buttercup shadow-[0_2px_0_var(--color-navy)]" aria-hidden />
      <span className="h-3 w-px bg-navy/50" aria-hidden />
      <div className={`relative w-full rounded-[18px] border-[3px] border-navy shadow-[0_6px_0_var(--color-navy)] ${gold ? "p-2.5" : "p-2"}`} style={{ background: frame }}>
        {gold && (
          <span className="absolute -left-2.5 -top-2.5 z-10 grid h-8 w-8 place-items-center rounded-full border-2 border-navy bg-[#FFF6D6] text-base shadow-[0_2px_0_var(--color-navy)]" title="Bingkai Sahabat Kidszona" aria-hidden>
            🏅
          </span>
        )}
        <button
          type="button"
          onClick={onDelete}
          className="absolute -right-2.5 -top-2.5 z-10 grid h-8 w-8 cursor-pointer place-items-center rounded-full border-2 border-navy bg-white text-red-600 shadow-[0_2px_0_var(--color-navy)] hover:bg-red-50"
          aria-label={`Hapus ${draft.title}`}
          title="Hapus"
        >
          <Trash2 size={15} strokeWidth={2.6} />
        </button>
        <Link href={href} className="relative block overflow-hidden rounded-[10px] border-[3px] border-navy bg-white" aria-label={`Lanjutkan ${draft.title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={draft.thumb} alt={draft.title} className="aspect-[4/3] w-full object-contain p-1.5" />
          {draft.finished && (
            <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-full border-2 border-navy bg-mint px-2 py-0.5 text-[11px] font-extrabold text-white">
              <CheckCircle2 size={12} /> Selesai
            </span>
          )}
        </Link>
      </div>
      <p className="mt-3 w-full truncate text-center font-display text-[17px] font-semibold">{draft.title}</p>
      <p className="text-[11px] font-bold text-muted">{timeAgo(draft.updatedAt)}</p>
      <div className="mt-2 flex gap-1.5">
        <Link href={href} className="btn3d btn-teal grid h-10 w-10 place-items-center rounded-xl sm:h-11 sm:w-11 sm:rounded-2xl" aria-label={`Lanjutkan ${draft.title}`} title="Lanjutkan">
          <Pencil size={19} strokeWidth={2.6} />
        </Link>
        <button type="button" onClick={doPrint} className="btn3d btn-sun grid h-10 w-10 cursor-pointer place-items-center rounded-xl sm:h-11 sm:w-11 sm:rounded-2xl" aria-label={`Cetak ${draft.title}`} title="Cetak">
          <Printer size={19} strokeWidth={2.6} />
        </button>
        <button type="button" onClick={doDownload} className="btn3d btn-white grid h-10 w-10 cursor-pointer place-items-center rounded-xl sm:h-11 sm:w-11 sm:rounded-2xl" aria-label={`Unduh ${draft.title}`} title="Unduh gambar">
          <Download size={19} strokeWidth={2.6} />
        </button>
      </div>
    </motion.li>
  );
}

export function KaryakuPage() {
  const { profile } = useAuth();
  const { confirm } = useConfirm();
  const { status, drafts, reload } = useDrafts(profile?.id);
  const yearly = isYearlyProfile(profile);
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
      <div className="chunk relative mt-2 flex items-center gap-4 overflow-hidden rounded-[28px] bg-[#F3EBFF] p-5 sm:p-6">
        <span className="absolute -right-6 -top-8 rotate-12 opacity-20" aria-hidden>
          <EngineIcon name="gallery" size={160} />
        </span>
        <span className="relative grid h-16 w-16 shrink-0 place-items-center rounded-2xl border-[2.5px] border-navy bg-white shadow-[0_3px_0_var(--color-navy)]">
          <EngineIcon name="gallery" size={46} />
        </span>
        <div className="relative">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">Galeri Karyaku</h1>
          <p className="text-base font-bold text-navy/70">
            {drafts.length ? `${drafts.length} karya dipajang · ketuk untuk melanjutkan` : "Karyamu tersimpan otomatis di sini"}
          </p>
        </div>
      </div>

      {status === "loading" ? (
        <div className="grid h-40 place-items-center">
          <Spinner className="h-7 w-7" />
        </div>
      ) : drafts.length === 0 ? (
        <div className="chunk flex flex-col items-center gap-3 rounded-[28px] p-10 text-center">
          <span className="floaty">
            <EngineIcon name="coloring" size={84} />
          </span>
          <p className="font-display text-2xl font-semibold">Dinding galeri masih kosong</p>
          <p className="max-w-sm text-muted">Ayo mewarnai atau menggambar. Karyamu akan dipajang di sini!</p>
          <Link href="/dunia/kategori?k=mewarnai" className="btn3d btn-orange mt-2 inline-flex h-12 items-center rounded-2xl px-6 text-lg">
            Mulai berkarya
          </Link>
        </div>
      ) : (
        <>
          <Wall title="Belum selesai" emoji="🖍️" items={pending} onDelete={remove} gold={yearly} />
          <Wall title="Sudah selesai" emoji="🏆" items={finished} onDelete={remove} offset={pending.length} gold={yearly} />
        </>
      )}
    </div>
  );
}

function Wall({ title, emoji, items, onDelete, offset = 0, gold = false }: { title: string; emoji: string; items: Draft[]; onDelete: (d: Draft) => void; offset?: number; gold?: boolean }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className="mb-2 flex items-center gap-2 font-display text-2xl font-semibold">
        <span aria-hidden>{emoji}</span> {title} <span className="text-base text-muted">({items.length})</span>
      </h2>
      {/* dinding: garis tipis seperti papan pajangan */}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-7 rounded-[28px] border-2 border-dashed border-navy/15 bg-white/40 p-4 sm:grid-cols-3 sm:gap-x-6 sm:p-6 lg:grid-cols-4 xl:grid-cols-5">
        {items.map((d, i) => (
          <FramedArt key={d.key} draft={d} index={i + offset} onDelete={() => onDelete(d)} gold={gold} />
        ))}
      </ul>
    </section>
  );
}
