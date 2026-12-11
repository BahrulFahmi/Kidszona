"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { repo } from "@/lib/repo";
import { PALETTE } from "@/lib/sample-data";
import {
  ENGINE_LABEL,
  type Activity,
  type ActivityConfig,
  type AgeGroup,
  type CategoryRow,
  type MemoryItem,
  type Theme,
} from "@/lib/types";
import { Button, Field, inputCls } from "../ui";
import { AssetInput, fromLocalInput, toLocalInput } from "./admin-utils";

interface Props {
  initial: Activity | null;
  categories: CategoryRow[];
  themes: Theme[];
  onSaved: () => void;
  onCancel: () => void;
}

export function ContentEditor({ initial, categories, themes, onSaved, onCancel }: Props) {
  const cfg = (initial?.config ?? {}) as Record<string, unknown>;
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState(initial?.category ?? categories[0]?.slug ?? "");
  const [themeSlug, setThemeSlug] = useState(initial?.theme_slug ?? "");
  const [age, setAge] = useState<AgeGroup>(initial?.age_group ?? "all");
  const [premium, setPremium] = useState(initial?.is_premium ?? false);
  const [publishAt, setPublishAt] = useState(() => toLocalInput(initial?.publish_at ?? new Date().toISOString()));
  const [thumb, setThumb] = useState(initial?.thumbnail_url ?? "");
  const [pdf, setPdf] = useState(initial?.printable_pdf_url ?? "");

  // konfigurasi per mesin
  const [lineArt, setLineArt] = useState((cfg.svg_url as string) ?? (cfg.template_url as string) ?? "");
  const [writingItems, setWritingItems] = useState(((cfg.items as unknown[]) ?? []).filter((x) => typeof x === "string").join(", "));
  const [memoryItems, setMemoryItems] = useState<MemoryItem[]>(
    Array.isArray(cfg.items) && typeof cfg.items[0] === "object" ? (cfg.items as MemoryItem[]) : [{ emoji: "", name: "" }],
  );
  const [puzzleImage, setPuzzleImage] = useState((cfg.image_url as string) ?? "");
  const [grid, setGrid] = useState<2 | 3>((cfg.grid_size as 2 | 3) ?? 2);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const engine = categories.find((c) => c.slug === category)?.engine;

  const buildConfig = (): ActivityConfig => {
    switch (engine) {
      case "coloring":
        if (!lineArt) throw new Error("Unggah gambar garis untuk mewarnai.");
        return { svg_url: lineArt, default_palette: PALETTE };
      case "drawing":
        return lineArt ? { template_url: lineArt } : {};
      case "writing": {
        const items = writingItems.split(",").map((s) => s.trim()).filter(Boolean);
        if (!items.length) throw new Error("Isi minimal satu huruf/kata untuk ditebalkan.");
        return { items };
      }
      case "memory": {
        const items = memoryItems.filter((m) => m.name.trim() && (m.emoji?.trim() || m.image_url));
        if (items.length < 2) throw new Error("Game memori butuh minimal 2 item (nama + emoji/gambar).");
        const levels = [4, 8, 12].filter((n) => n / 2 <= items.length);
        return { items, levels };
      }
      case "puzzle":
        if (!puzzleImage) throw new Error("Unggah gambar puzzle.");
        return { image_url: puzzleImage, grid_size: grid };
      default:
        throw new Error("Pilih kategori.");
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const config = buildConfig();
      const thumbnail = thumb || (engine === "coloring" || engine === "drawing" ? lineArt : engine === "puzzle" ? puzzleImage : memoryItems[0]?.emoji) || "";
      if (!thumbnail) throw new Error("Tambahkan gambar sampul.");
      setBusy(true);
      await repo.saveActivity({
        id: initial?.id,
        title: title.trim(),
        category,
        theme_slug: themeSlug || null,
        age_group: age,
        thumbnail_url: thumbnail,
        printable_pdf_url: pdf || null,
        is_premium: premium,
        publish_at: fromLocalInput(publishAt),
        config,
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-5 md:grid-cols-[1fr_260px]">
      <div className="space-y-4">
        <Field label="Judul">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} placeholder="mis. Kupu-kupu di taman" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kategori menu" hint={engine ? ENGINE_LABEL[engine] : undefined}>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Tema mingguan" hint="Opsional">
            <select value={themeSlug} onChange={(e) => setThemeSlug(e.target.value)} className={inputCls}>
              <option value="">— Tanpa tema —</option>
              {themes.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.emoji} {t.title}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {/* Isi sesuai mesin */}
        <div className="rounded-2xl border border-line bg-mist/40 p-4">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-muted">Isi aktivitas</p>
          {engine === "coloring" && (
            <Field label="Gambar garis (line-art)" hint="SVG/PNG dengan latar transparan dan garis gelap. Anak mewarnai di bawah garis ini.">
              <AssetInput value={lineArt} onChange={setLineArt} folder="coloring" accept="image/svg+xml,image/png" />
            </Field>
          )}
          {engine === "drawing" && (
            <Field label="Bingkai / template" hint="Opsional. Kosongkan untuk kanvas putih bebas.">
              <AssetInput value={lineArt} onChange={setLineArt} folder="drawing" accept="image/svg+xml,image/png" />
            </Field>
          )}
          {engine === "writing" && (
            <Field label="Huruf, angka, atau kata" hint="Pisahkan dengan koma, mis. A, B, C atau IBU, BOLA">
              <input value={writingItems} onChange={(e) => setWritingItems(e.target.value.toUpperCase())} className={inputCls} placeholder="A, B, C, D, E" />
            </Field>
          )}
          {engine === "puzzle" && (
            <div className="space-y-3">
              <Field label="Gambar puzzle" hint="Sebaiknya persegi (mis. 1200×1200).">
                <AssetInput value={puzzleImage} onChange={setPuzzleImage} folder="puzzle" />
              </Field>
              <Field label="Jumlah potongan bawaan">
                <select value={grid} onChange={(e) => setGrid(Number(e.target.value) as 2 | 3)} className={inputCls}>
                  <option value={2}>2 × 2 (4 potong)</option>
                  <option value={3}>3 × 3 (9 potong)</option>
                </select>
              </Field>
            </div>
          )}
          {engine === "memory" && (
            <div className="space-y-2">
              <p className="text-sm font-bold">Pasangan kartu</p>
              {memoryItems.map((m, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={m.emoji ?? ""}
                    onChange={(e) => setMemoryItems(memoryItems.map((x, j) => (j === i ? { ...x, emoji: e.target.value } : x)))}
                    className={`${inputCls} w-16 text-center text-lg`}
                    placeholder="🐱"
                    aria-label="Emoji"
                  />
                  <input
                    value={m.name}
                    onChange={(e) => setMemoryItems(memoryItems.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                    className={inputCls}
                    placeholder="Nama benda (dilafalkan)"
                    aria-label="Nama"
                  />
                  <Button variant="ghost" size="sm" aria-label="Hapus item" onClick={() => setMemoryItems(memoryItems.filter((_, j) => j !== i))} disabled={memoryItems.length <= 1}>
                    <Trash2 size={15} />
                  </Button>
                </div>
              ))}
              <Button variant="secondary" size="sm" onClick={() => setMemoryItems([...memoryItems, { emoji: "", name: "" }])} disabled={memoryItems.length >= 6}>
                <Plus size={15} /> Tambah item ({memoryItems.length}/6)
              </Button>
              <p className="text-xs text-muted">2 item = level 4 kartu, 4 item = 8 kartu, 6 item = 12 kartu.</p>
            </div>
          )}
        </div>

        <Field label="Lembar cetak PDF" hint="Opsional, untuk Pusat Cetak.">
          <AssetInput value={pdf} onChange={setPdf} folder="pdf" accept="application/pdf" />
        </Field>
      </div>

      <div className="space-y-4">
        <Field label="Sampul kartu" hint="Kosongkan untuk memakai gambar aktivitas.">
          <AssetInput value={thumb} onChange={setThumb} folder="thumbnails" allowEmoji />
        </Field>
        <Field label="Usia">
          <select value={age} onChange={(e) => setAge(e.target.value as AgeGroup)} className={inputCls}>
            <option value="all">Semua usia</option>
            <option value="3-5">3–5 tahun</option>
            <option value="6-9">6–9 tahun</option>
          </select>
        </Field>
        <Field label="Tanggal tayang" hint="Konten muncul otomatis pada waktu ini.">
          <input type="datetime-local" required value={publishAt} onChange={(e) => setPublishAt(e.target.value)} className={inputCls} />
        </Field>
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-white p-3">
          <span>
            <span className="block text-sm font-bold">Konten premium</span>
            <span className="text-xs text-muted">Hanya untuk pelanggan</span>
          </span>
          <input type="checkbox" checked={premium} onChange={(e) => setPremium(e.target.checked)} className="h-5 w-5 cursor-pointer accent-[#FF8A3D]" />
        </label>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onCancel} className="flex-1">
            Batal
          </Button>
          <Button type="submit" disabled={busy} className="flex-1">
            {busy ? "Menyimpan…" : "Simpan"}
          </Button>
        </div>
      </div>
    </form>
  );
}
