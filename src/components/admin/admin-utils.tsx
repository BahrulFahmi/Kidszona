"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, ImagePlus, Loader2, Music, Trash2 } from "lucide-react";
import { isPdf } from "@/lib/media";
import { repo } from "@/lib/repo";
import { Thumb, inputCls } from "../ui";

/** Muat data admin dengan status & fungsi muat ulang. `load` harus fungsi stabil (level modul). */
export function useAdminData<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    load()
      .then((d) => {
        if (!alive) return;
        setData(d);
        setError(null);
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "Gagal memuat"));
    return () => {
      alive = false;
    };
  }, [load, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, reload };
}

/** ISO → nilai input datetime-local (waktu lokal) */
export function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(v: string) {
  return new Date(v).toISOString();
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Unggah file ke storage, atau tempel URL/emoji manual */
export function AssetInput({
  value,
  onChange,
  folder,
  accept = "image/*,application/pdf",
  allowEmoji = false,
}: {
  value: string;
  onChange: (url: string) => void;
  folder: string;
  accept?: string;
  allowEmoji?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setBusy(true);
    setErr(null);
    try {
      onChange(await repo.uploadFile(file, folder));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Unggah gagal");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-start gap-3">
      <div className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-mist text-3xl shadow-[inset_0_2px_6px_rgba(29,53,87,.08)]">
        {value ? <Thumb src={value} className="h-full w-full p-1" /> : <ImagePlus size={20} className="text-muted" />}
        {isPdf(value) && (
          <span className="absolute bottom-0.5 left-0.5 inline-flex items-center gap-0.5 rounded bg-red-600 px-1 text-[9px] font-extrabold text-white">
            <FileText size={9} /> PDF
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex gap-2">
          <input
            value={value.startsWith("data:") ? (isPdf(value) ? "(PDF terunggah)" : "(file terunggah)") : value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={allowEmoji ? "URL gambar/PDF atau emoji" : "https://… atau unggah gambar/PDF"}
            className={inputCls}
            readOnly={value.startsWith("data:")}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-sm font-bold hover:bg-mist disabled:opacity-50"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />} Unggah
          </button>
          <input
            ref={fileRef}
            type="file"
            accept={accept}
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
          />
        </div>
        {value.startsWith("data:") && (
          <button type="button" className="cursor-pointer text-xs font-bold text-muted hover:text-navy" onClick={() => onChange("")}>
            Hapus file
          </button>
        )}
        {err && <p className="text-xs font-bold text-red-600">{err}</p>}
      </div>
    </div>
  );
}

/** Pilihan berjejer (pengganti dropdown): satu ketukan, semua opsi terlihat */
export function Choice<T extends string | number>({
  value,
  onChange,
  options,
  disabled = false,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: React.ReactNode }[];
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold transition disabled:cursor-default disabled:opacity-50 ${
              active ? "border-navy bg-navy text-white shadow-sm" : "border-line bg-white text-navy hover:border-navy/40 hover:bg-mist"
            }`}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Unggah audio (MP3/M4A/WAV/OGG) dengan pemutar pratinjau */
export function AudioInput({ value, onChange, folder = "audio" }: { value: string; onChange: (url: string) => void; folder?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setErr(null);
    if (!file.type.startsWith("audio/")) return setErr("Pilih file audio (MP3, M4A, WAV, atau OGG).");
    if (file.size > 15_000_000) return setErr("Audio maksimal 15 MB.");
    setBusy(true);
    try {
      onChange(await repo.uploadFile(file, folder));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Unggah gagal");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white p-1 pl-2">
        <Music size={16} className="shrink-0 text-muted" />
        {value ? (
          <audio controls preload="none" src={value} className="h-8 min-w-0 flex-1" />
        ) : (
          <span className="min-w-0 flex-1 truncate text-sm text-muted">Belum ada audio</span>
        )}
        {value && (
          <button type="button" onClick={() => onChange("")} aria-label="Hapus audio" title="Hapus audio" className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mist hover:text-red-600">
            <Trash2 size={15} />
          </button>
        )}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-mist px-3 text-sm font-bold hover:bg-line disabled:opacity-50"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Music size={15} />} {value ? "Ganti" : "Unggah"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = "";
          }}
        />
      </div>
      {err && <p className="text-xs font-bold text-red-600">{err}</p>}
    </div>
  );
}
