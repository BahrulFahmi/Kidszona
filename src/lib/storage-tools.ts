"use client";

import { optimizeUpload, pdfToSlides } from "./optimize";
import { collectUrls, repo, storagePath, type StorageObject } from "./repo";
import type { Activity, CategoryRow, Theme } from "./types";

/** Kuota storage paket gratis Supabase */
export const STORAGE_QUOTA = 1024 * 1024 * 1024;
/** File baru yang belum tersimpan di konten jangan dihapus dulu (admin mungkin masih mengedit) */
const ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000;

export interface StorageData {
  objects: StorageObject[];
  activities: Activity[];
  categories: CategoryRow[];
  themes: Theme[];
}

export async function loadStorageData(): Promise<StorageData> {
  const [objects, activities, categories, themes] = await Promise.all([
    repo.adminStorageObjects(),
    repo.adminListActivities(),
    repo.listCategories(true),
    repo.listThemes(true),
  ]);
  return { objects, activities, categories, themes };
}

/** Semua path file yang masih dipakai konten, kategori, atau tema */
function usedPaths(d: StorageData) {
  const urls = collectUrls([d.activities, d.categories.map((c) => c.image_url), d.themes.map((t) => t.image_url)]);
  return new Set(urls.map(storagePath).filter((p): p is string => !!p));
}

const folderOf = (path: string) => path.split("/")[0];
const isPdfObj = (o: StorageObject) => o.mimetype === "application/pdf" || /\.pdf$/i.test(o.name);

/** File yang layak diperkecil: gambar besar, atau PDF yang hanya dipakai sebagai gambar/slide */
function worthOptimizing(o: StorageObject) {
  const folder = folderOf(o.name);
  if (folder === "pdf" || folder.startsWith("audio")) return false; // lembar cetak tetap PDF
  // PDF cerita selalu dipecah per halaman; PDF kecil lain bisa malah membesar bila jadi PNG
  if (isPdfObj(o)) return folder === "story" || o.size > 500_000;
  if (o.mimetype === "image/webp") return o.size > 400_000;
  return /^image\/(png|jpe?g)$/.test(o.mimetype ?? "") && o.size > 200_000;
}

export function analyzeStorage(d: StorageData, now = Date.now()) {
  const used = usedPaths(d);
  const total = d.objects.reduce((a, o) => a + o.size, 0);
  const orphans = d.objects.filter((o) => !used.has(o.name) && now - Date.parse(o.created_at) > ORPHAN_GRACE_MS);
  const candidates = d.objects.filter((o) => used.has(o.name) && worthOptimizing(o));
  return { total, count: d.objects.length, orphans, candidates };
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

const swap = <T,>(row: T, from: string, to: string): T => JSON.parse(JSON.stringify(row).split(from).join(to)) as T;

/** Ganti URL lama dengan baru di semua konten/kategori/tema yang memakainya, lalu simpan */
async function replaceEverywhere(d: StorageData, from: string, to: string, story?: { slides: string[] }) {
  for (const a of d.activities) {
    let next = a;
    if (story && a.config && (a.config as { pdf_url?: string }).pdf_url === from) {
      const { pdf_url: _old, ...rest } = a.config as Record<string, unknown>;
      void _old;
      next = { ...a, config: { ...rest, slides: story.slides } as Activity["config"] };
    }
    if (JSON.stringify(next).includes(from)) next = swap(next, from, to);
    if (next === a) continue;
    const { created_at: _c, ...input } = next;
    void _c;
    await repo.saveActivity(input);
    Object.assign(a, next);
  }
  for (const c of d.categories) {
    if (c.image_url !== from) continue;
    await repo.saveCategory({ ...c, image_url: to }, c.slug);
    c.image_url = to;
  }
  for (const t of d.themes) {
    if (t.image_url !== from) continue;
    await repo.saveTheme({ ...t, image_url: to }, t.slug);
    t.image_url = to;
  }
}

/**
 * Perkecil satu file yang sudah dipakai: unggah versi hemat, arahkan semua pemakai ke file baru,
 * baru setelah itu hapus file lama. Mengembalikan byte yang dihemat (0 bila tidak ada perubahan).
 */
export async function optimizeObject(d: StorageData, o: StorageObject, onStep?: (msg: string) => void): Promise<number> {
  const url = repo.publicUrl(o.name);
  const folder = folderOf(o.name);
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Gagal mengunduh ${o.name}`);
  const blob = await res.blob();
  const file = new File([blob], o.name.split("/").pop() ?? "file", { type: o.mimetype ?? blob.type });

  const storyUse = d.activities.some((a) => (a.config as { pdf_url?: string } | null)?.pdf_url === url);
  if (isPdfObj(o) && storyUse) {
    const pages = await pdfToSlides(new Uint8Array(await file.arrayBuffer()), (i, n) => onStep?.(`halaman ${i}/${n}`));
    const slides: string[] = [];
    for (const p of pages) slides.push(await repo.uploadFile(p, "story"));
    const newSize = pages.reduce((a, p) => a + p.size, 0);
    await replaceEverywhere(d, url, slides[0], { slides });
    await repo.removeFiles([o.name]);
    return Math.max(0, o.size - newSize);
  }

  const small = await optimizeUpload(file, folder);
  if (small === file || small.size > o.size * 0.8) return 0;
  const next = await repo.uploadFile(small, folder);
  await replaceEverywhere(d, url, next);
  await repo.removeFiles([o.name]);
  return o.size - small.size;
}
