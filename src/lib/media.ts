"use client";

import { useEffect, useState } from "react";

/**
 * Konten dapat berupa gambar (SVG/PNG/JPG/WebP) atau PDF.
 * PDF dirender halaman pertamanya ke kanvas lewat pdf.js (dimuat hanya saat perlu).
 */

export function isPdf(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.startsWith("data:application/pdf") || /\.pdf($|[?#])/i.test(url);
}

async function renderPdf(url: string, maxSide: number): Promise<HTMLCanvasElement> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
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
  if (isPdf(url)) return renderPdf(url, maxSide);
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
