"use client";

import { useEffect, useState } from "react";
import { installPolyfills } from "./polyfills";

/**
 * Konten dapat berupa gambar (SVG/PNG/JPG/WebP) atau PDF.
 * PDF dirender halaman pertamanya ke kanvas lewat pdf.js (dimuat hanya saat perlu).
 */

export function isPdf(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.startsWith("data:application/pdf") || /\.pdf($|[?#])/i.test(url);
}

async function renderPdf(url: string, maxSide: number): Promise<HTMLCanvasElement> {
  installPolyfills();
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.compat.mjs";
  const data = url.startsWith("data:") ? dataUrlToBytes(url) : undefined;
  const task = pdfjs.getDocument(data ? { data } : { url });
  const doc = await task.promise;
  try {
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const scale = maxSide / Math.max(base.width, base.height);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: g, viewport }).promise;
    return canvas;
  } finally {
    void task.destroy();
  }
}

/**
 * Render setiap halaman PDF ke kanvas (latar putih), satu per satu agar hemat memori.
 * `src`: URL/data URL PDF atau isi file.
 */
export async function eachPdfPage(
  src: string | Uint8Array,
  maxSide: number,
  each: (canvas: HTMLCanvasElement, index: number, count: number) => Promise<void>,
): Promise<number> {
  installPolyfills();
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.compat.mjs";
  const data = typeof src === "string" ? (src.startsWith("data:") ? dataUrlToBytes(src) : undefined) : src;
  const task = pdfjs.getDocument(data ? { data } : { url: src as string });
  const doc = await task.promise;
  try {
    for (let i = 0; i < doc.numPages; i++) {
      const page = await doc.getPage(i + 1);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(3, maxSide / Math.max(base.width, base.height)) });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const g = canvas.getContext("2d")!;
      g.fillStyle = "#FFFFFF";
      g.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: g, viewport }).promise;
      await each(canvas, i, doc.numPages);
      page.cleanup();
    }
    return doc.numPages;
  } finally {
    void task.destroy();
  }
}

function dataUrlToBytes(url: string) {
  const bin = atob(url.slice(url.indexOf(",") + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gambar gagal dimuat"));
    img.src = url;
  });
}

/** Gambar atau PDF → kanvas dengan sisi terpanjang `maxSide` */
export async function rasterize(url: string, maxSide = 1600): Promise<HTMLCanvasElement> {
  // HP dengan memori kecil kadang gagal merender kanvas besar: coba lagi lebih kecil
  if (isPdf(url)) return renderPdf(url, maxSide).catch(() => renderPdf(url, Math.min(maxSide, 1000)));
  const img = await loadImage(url);
  const w = img.naturalWidth || 1000;
  const h = img.naturalHeight || 1000;
  const k = maxSide / Math.max(w, h);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * k);
  canvas.height = Math.round(h * k);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const cache = new Map<string, Promise<string>>();

/** URL yang bisa dipakai <img>/CSS: gambar dikembalikan apa adanya, PDF dirender ke PNG */
export function toImageUrl(url: string, maxSide = 1200): Promise<string> {
  if (!isPdf(url)) return Promise.resolve(url);
  const key = `${maxSide}:${url}`;
  let p = cache.get(key);
  if (!p) {
    p = rasterize(url, maxSide).then((c) => c.toDataURL("image/png"));
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

/** Hook: URL gambar siap tampil (null selama PDF dirender) */
export function useImageUrl(url: string | null | undefined, maxSide = 1200) {
  const [state, setState] = useState<{ src: string; out: string | null; error: boolean }>({ src: "", out: null, error: false });
  useEffect(() => {
    if (!url || !isPdf(url)) return;
    let alive = true;
    toImageUrl(url, maxSide)
      .then((out) => alive && setState({ src: url, out, error: false }))
      .catch(() => alive && setState({ src: url, out: null, error: true }));
    return () => {
      alive = false;
    };
  }, [url, maxSide]);
  if (!url) return { url: null, error: false };
  if (!isPdf(url)) return { url, error: false };
  return state.src === url ? { url: state.out, error: state.error } : { url: null, error: false };
}

/** Kanvas → File PNG/JPEG (untuk diunggah sebagai sampul) */
export function canvasToFile(canvas: HTMLCanvasElement, name: string, type = "image/png", quality = 0.9): Promise<File> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(new File([b], name, { type })) : reject(new Error("Gagal membuat gambar"))), type, quality),
  );
}

/** Perkecil kanvas ke sisi terpanjang `maxSide` */
export function downscale(src: HTMLCanvasElement, maxSide: number) {
  const k = Math.min(1, maxSide / Math.max(src.width, src.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(src.width * k));
  c.height = Math.max(1, Math.round(src.height * k));
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

/**
 * Buat PDF A4 satu halaman berisi gambar kanvas (JPEG), tanpa pustaka tambahan.
 * Gambar dipusatkan dan diperbesar sebesar mungkin dengan margin 10 mm.
 */
export async function canvasToPdf(canvas: HTMLCanvasElement): Promise<Blob> {
  const jpeg = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/jpeg", 0.92));
  const img = new Uint8Array(await jpeg.arrayBuffer());
  const landscape = canvas.width > canvas.height;
  const [pw, ph] = landscape ? [841.89, 595.28] : [595.28, 841.89];
  const m = 28.35; // 10 mm
  const s = Math.min((pw - 2 * m) / canvas.width, (ph - 2 * m) / canvas.height);
  const w = canvas.width * s;
  const h = canvas.height * s;
  const x = (pw - w) / 2;
  const y = (ph - h) / 2;
  const content = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im0 Do Q`;

  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (p: Uint8Array | string) => {
    const b = typeof p === "string" ? enc.encode(p) : p;
    parts.push(b);
    length += b.length;
  };
  const obj = (n: number, body: string | (Uint8Array | string)[]) => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
    (Array.isArray(body) ? body : [body]).forEach(push);
    push("\nendobj\n");
  };

  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4, [
    `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`,
    img,
    "\nendstream",
  ]);
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = length;
  push(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

/**
 * Slide dari PDF: setiap halaman jadi satu gambar.
 * Halaman dirender saat dibutuhkan (halaman aktif + tetangganya) supaya PDF besar tetap ringan.
 */
export function usePdfSlides(url: string | null | undefined, current: number, maxSide = 1800) {
  const [state, setState] = useState<{ src: string; count: number; pages: Record<number, string>; error: boolean }>({ src: "", count: 0, pages: {}, error: false });
  const [doc, setDoc] = useState<{ src: string; get: (i: number) => Promise<string>; close: () => void } | null>(null);

  // Buka dokumen sekali
  useEffect(() => {
    if (!url) return;
    let alive = true;
    let close = () => {};
    (async () => {
      installPolyfills();
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.compat.mjs";
      const data = url.startsWith("data:") ? dataUrlToBytes(url) : undefined;
      const task = pdfjs.getDocument(data ? { data } : { url });
      close = () => void task.destroy();
      const pdf = await task.promise;
      if (!alive) return close();
      const get = async (i: number) => {
        const page = await pdf.getPage(i + 1);
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(3, maxSide / Math.max(base.width, base.height));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const g = canvas.getContext("2d")!;
        g.fillStyle = "#FFFFFF";
        g.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvas, canvasContext: g, viewport }).promise;
        return canvas.toDataURL("image/jpeg", 0.9);
      };
      setDoc({ src: url, get, close });
      setState({ src: url, count: pdf.numPages, pages: {}, error: false });
    })().catch(() => alive && setState({ src: url, count: 0, pages: {}, error: true }));
    return () => {
      alive = false;
      close();
    };
  }, [url, maxSide]);

  // Render halaman aktif & tetangga
  useEffect(() => {
    if (!doc || doc.src !== state.src || !state.count) return;
    let alive = true;
    const want = [current, current + 1, current - 1].filter((i) => i >= 0 && i < state.count && !state.pages[i]);
    (async () => {
      for (const i of want) {
        const img = await doc.get(i).catch(() => null);
        if (!alive) return;
        if (img) setState((s) => (s.src === doc.src ? { ...s, pages: { ...s.pages, [i]: img } } : s));
      }
    })();
    return () => {
      alive = false;
    };
  }, [doc, current, state.count, state.src, state.pages]);

  const ready = !!url && state.src === url;
  return { count: ready ? state.count : 0, pages: ready ? state.pages : {}, error: ready && state.error, loading: !ready };
}

/** Cetak satu gambar (data/blob URL) lewat iframe tersembunyi: tidak diblokir seperti jendela pop-up */
export function printImage(url: string, title: string, landscape: boolean) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(
    `<!doctype html><title>${title.replace(/</g, "")}</title><style>@page{size:A4 ${landscape ? "landscape" : "portrait"};margin:10mm}html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center;-webkit-print-color-adjust:exact;print-color-adjust:exact}img{max-width:100%;max-height:100%;object-fit:contain}</style><img src="${url}">`,
  );
  doc.close();
  const img = doc.querySelector("img")!;
  const go = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60_000);
  };
  if (img.complete) setTimeout(go, 100);
  else img.onload = () => setTimeout(go, 100);
}

/** Nama file aman dari judul */
export function safeFileName(title: string) {
  return (
    title
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "karya"
  );
}
