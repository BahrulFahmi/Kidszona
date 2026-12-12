"use client";

import { eachPdfPage } from "./media";

/*
 * Hemat storage & kuota unduhan: file diperkecil di browser sebelum diunggah.
 * - Gambar: sisi terpanjang dibatasi per folder, disimpan sebagai WebP (JPEG/PNG bila
 *   browser tak bisa membuat WebP). Gambar garis (mewarnai/menggambar) tetap PNG agar tajam.
 * - PDF untuk gambar (mewarnai, puzzle, contoh, sampul…): hanya halaman pertama yang dipakai,
 *   jadi diubah menjadi gambar.
 * - Lembar cetak (folder "pdf") dan audio tidak diubah.
 */

const MAX_SIDE: Record<string, number> = {
  categories: 600,
  themes: 600,
  thumbnails: 600,
  memory: 800,
  flashcard: 800,
};
const DEFAULT_SIDE = 1600;
/** Gambar garis: tetap PNG (tanpa kompresi lossy) agar batas warna tidak bocor */
const LINE_ART = new Set(["coloring", "drawing"]);
/** Folder yang dibiarkan apa adanya */
const KEEP = new Set(["pdf", "audio"]);
/** File kecil yang ukurannya sudah wajar tidak perlu diproses ulang */
const SMALL = 150_000;

export const maxSideFor = (folder: string) => MAX_SIDE[folder] ?? DEFAULT_SIDE;

const isPdfFile = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

function baseName(name: string) {
  return name.replace(/\.[^.]+$/, "") || "gambar";
}

function hasAlpha(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  const { data } = g.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < data.length; i += 4 * 7) if (data[i] < 250) return true;
  return false;
}

function toBlob(c: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((r) => c.toBlob(r, type, quality));
}

/** Kanvas → file terkecil yang pantas: PNG untuk gambar garis, WebP (atau JPEG/PNG) untuk lainnya */
export async function encodeCanvas(c: HTMLCanvasElement, name: string, folder: string): Promise<File> {
  const stem = baseName(name);
  if (LINE_ART.has(folder)) {
    const png = await toBlob(c, "image/png");
    if (!png) throw new Error("Gagal membuat gambar");
    return new File([png], `${stem}.png`, { type: "image/png" });
  }
  const webp = await toBlob(c, "image/webp", 0.82);
  if (webp && webp.type === "image/webp") return new File([webp], `${stem}.webp`, { type: "image/webp" });
  // Browser tanpa encoder WebP (Safari lama)
  if (hasAlpha(c)) {
    const png = await toBlob(c, "image/png");
    return new File([png!], `${stem}.png`, { type: "image/png" });
  }
  const jpg = await toBlob(c, "image/jpeg", 0.85);
  return new File([jpg!], `${stem}.jpg`, { type: "image/jpeg" });
}

function scaled(src: CanvasImageSource, w: number, h: number, maxSide: number) {
  const k = Math.min(1, maxSide / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

const STOP = new Error("stop");

/** Siapkan file sebelum diunggah ke folder tertentu. Gagal memproses = pakai file asli. */
export async function optimizeUpload(file: File, folder: string): Promise<File> {
  if (KEEP.has(folder) || file.type.startsWith("audio/")) return file;
  const maxSide = maxSideFor(folder);
  try {
    if (isPdfFile(file)) {
      if (folder === "story") return file; // cerita PDF diubah per halaman oleh editor
      let first: HTMLCanvasElement | null = null;
      await eachPdfPage(new Uint8Array(await file.arrayBuffer()), maxSide, async (c) => {
        first ??= c;
        throw STOP; // cukup halaman pertama
      }).catch((e) => {
        if (e !== STOP) throw e;
      });
      if (!first) return file;
      return await encodeCanvas(first, file.name, folder);
    }
    if (!file.type.startsWith("image/") || /svg|gif/i.test(file.type)) return file;
    const bmp = await createImageBitmap(file);
    const big = Math.max(bmp.width, bmp.height) > maxSide;
    if (!big && file.size <= SMALL) {
      bmp.close();
      return file;
    }
    const c = scaled(bmp, bmp.width, bmp.height, maxSide);
    bmp.close();
    const out = await encodeCanvas(c, file.name, folder);
    return big || out.size < file.size ? out : file;
  } catch {
    return file;
  }
}
/** Ubah PDF cerita menjadi gambar per halaman (WebP), siap diunggah */
export async function pdfToSlides(src: string | Uint8Array, onProgress?: (done: number, total: number) => void): Promise<File[]> {
  const files: File[] = [];
  await eachPdfPage(src, DEFAULT_SIDE, async (c, i, n) => {
    files.push(await encodeCanvas(c, `halaman-${String(i + 1).padStart(3, "0")}`, "story"));
    onProgress?.(i + 1, n);
  });
  return files;
}
