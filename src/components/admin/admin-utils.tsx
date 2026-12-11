"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, ImagePlus, Loader2 } from "lucide-react";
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
  accept = "image/*",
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
            placeholder={allowEmoji ? "URL gambar atau emoji" : "https://… atau unggah file"}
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
