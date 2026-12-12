"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, Trash2 } from "lucide-react";
import { pdfToSlides } from "@/lib/optimize";
import { repo } from "@/lib/repo";
import { Button } from "../ui";

/**
 * Unggah PDF cerita: tiap halaman diubah menjadi gambar WebP di browser lalu diunggah.
 * Anak hanya mengunduh halaman yang dibuka, dan PDF aslinya tidak disimpan.
 */
export function StoryPdfInput({
  slides,
  legacyPdf,
  onChange,
}: {
  slides: string[];
  /** PDF lama (sebelum fitur ini) yang masih dipakai */
  legacyPdf: string;
  onChange: (slides: string[], pdf: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handle = async (file: File) => {
    setErr(null);
    try {
      setProgress("Membaca PDF…");
      const pages = await pdfToSlides(new Uint8Array(await file.arrayBuffer()), (d, n) => setProgress(`Mengubah halaman ${d}/${n}…`));
      const urls: string[] = [];
      for (let i = 0; i < pages.length; i++) {
        setProgress(`Mengunggah halaman ${i + 1}/${pages.length}…`);
        urls.push(await repo.uploadFile(pages[i], "story"));
      }
      onChange(urls, "");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "PDF gagal diproses");
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" size="sm" disabled={!!progress} onClick={() => fileRef.current?.click()}>
          {progress ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
          {progress ?? (slides.length || legacyPdf ? "Ganti PDF" : "Pilih PDF cerita")}
        </Button>
        {(slides.length > 0 || legacyPdf) && !progress && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange([], "")}>
            <Trash2 size={15} /> Hapus
          </Button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handle(f);
            e.target.value = "";
          }}
        />
      </div>
      {slides.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {slides.map((s, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- pratinjau kecil dari storage
            <img key={s} src={s} alt={`Halaman ${i + 1}`} className="h-20 shrink-0 rounded-lg border border-line bg-white object-contain" loading="lazy" />
          ))}
        </div>
      )}
      {slides.length > 0 && <p className="text-xs font-bold text-muted">{slides.length} halaman siap tampil.</p>}
      {!slides.length && legacyPdf && (
        <p className="text-xs font-bold text-muted">Masih memakai file PDF utuh. Pilih PDF lagi, atau pakai &quot;Optimalkan file&quot; di Ringkasan admin, agar dipecah per halaman dan lebih hemat.</p>
      )}
      {err && <p className="text-xs font-bold text-red-600">{err}</p>}
    </div>
  );
}
