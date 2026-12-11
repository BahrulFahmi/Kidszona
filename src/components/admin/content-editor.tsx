"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { canvasToFile, downscale, isPdf, rasterize } from "@/lib/media";
import { repo } from "@/lib/repo";
import { PALETTE } from "@/lib/sample-data";
import {
  ENGINE_LABEL,
  type Activity,
  type ActivityConfig,
  type AgeGroup,
  type CategoryRow,
  type FlashItem,
  type MemoryItem,
  type StoryPage,
  type Subcategory,
  type Theme,
} from "@/lib/types";
import { Button, Field, Thumb, inputCls } from "../ui";
import { AssetInput, fromLocalInput, toLocalInput } from "./admin-utils";

interface Props {
  initial: Activity | null;
  categories: CategoryRow[];
  subcategories: Subcategory[];
  themes: Theme[];
  onSaved: () => void;
  onCancel: () => void;
}

export function ContentEditor({
  initial,
  categories,
  subcategories,
  themes,
  onSaved,
  onCancel,
}: Props) {
  const cfg = (initial?.config ?? {}) as Record<string, unknown>;
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState(
    initial?.category ?? categories[0]?.slug ?? "",
  );
  const [subId, setSubId] = useState(initial?.subcategory_id ?? "");
  const [themeSlug, setThemeSlug] = useState(initial?.theme_slug ?? "");
  const [age, setAge] = useState<AgeGroup>(initial?.age_group ?? "all");
  const [premium, setPremium] = useState(initial?.is_premium ?? false);
  const [publishAt, setPublishAt] = useState(() =>
    toLocalInput(initial?.publish_at ?? new Date().toISOString()),
  );
  const [thumb, setThumb] = useState(initial?.thumbnail_url ?? "");
  const [pdf, setPdf] = useState(initial?.printable_pdf_url ?? "");

  // konfigurasi per mesin
  const [reference, setReference] = useState(
    (cfg.reference_url as string) ?? "",
  );
  const [lineArt, setLineArt] = useState(
    (cfg.svg_url as string) ?? (cfg.template_url as string) ?? "",
  );
  const [writingItems, setWritingItems] = useState(
    ((cfg.items as unknown[]) ?? [])
      .filter((x) => typeof x === "string")
      .join(", "),
  );
  const [memoryItems, setMemoryItems] = useState<MemoryItem[]>(
    Array.isArray(cfg.items) && typeof cfg.items[0] === "object"
      ? (cfg.items as MemoryItem[])
      : [{ emoji: "", name: "" }],
  );
  const [puzzleImage, setPuzzleImage] = useState(
    (cfg.image_url as string) ?? "",
  );
  const [grid, setGrid] = useState<2 | 3 | 4>(
    (cfg.grid_size as 2 | 3 | 4) ?? 2,
  );
  const [storyPages, setStoryPages] = useState<StoryPage[]>(
    Array.isArray(cfg.pages)
      ? (cfg.pages as StoryPage[])
      : [{ image: "", text: "" }],
  );
  const [moral, setMoral] = useState((cfg.moral as string) ?? "");
  const [storyPdf, setStoryPdf] = useState((cfg.pdf_url as string) ?? "");
  const [storyMode, setStoryMode] = useState<"pdf" | "pages">(
    cfg.pdf_url || !initial ? "pdf" : "pages",
  );
  const [flashItems, setFlashItems] = useState<FlashItem[]>(
    Array.isArray(cfg.items) && typeof cfg.items[0] === "object"
      ? (cfg.items as FlashItem[])
      : [{ emoji: "", name: "" }],
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const engine = categories.find((c) => c.slug === category)?.engine;
  const subs = subcategories.filter((s) => s.category === category);

  const buildConfig = (): ActivityConfig => {
    switch (engine) {
      case "coloring":
        if (!lineArt) throw new Error("Unggah gambar garis untuk mewarnai.");
        return reference
          ? {
              svg_url: lineArt,
              default_palette: PALETTE,
              reference_url: reference,
            }
          : { svg_url: lineArt, default_palette: PALETTE };
      case "drawing":
        return lineArt ? { template_url: lineArt } : {};
      case "writing": {
        const items = writingItems
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (!items.length)
          throw new Error("Isi minimal satu huruf/kata untuk ditebalkan.");
        return { items };
      }
      case "memory": {
        const items = memoryItems.filter(
          (m) => m.name.trim() && (m.emoji?.trim() || m.image_url),
        );
        if (items.length < 2)
          throw new Error(
            "Game memori butuh minimal 2 item (nama + emoji/gambar).",
          );
        const levels = [4, 8, 12].filter((n) => n / 2 <= items.length);
        return { items, levels };
      }
      case "puzzle":
        if (!puzzleImage) throw new Error("Unggah gambar puzzle.");
        return { image_url: puzzleImage, grid_size: grid };
      case "story": {
        if (storyMode === "pdf") {
          if (!storyPdf) throw new Error("Unggah PDF cerita.");
          return moral.trim()
            ? { pages: [], pdf_url: storyPdf, moral: moral.trim() }
            : { pages: [], pdf_url: storyPdf };
        }
        const pages = storyPages
          .map((p) => ({ ...p, text: p.text.trim() }))
          .filter((p) => p.text || p.image);
        if (!pages.length) throw new Error("Cerita butuh minimal 1 halaman.");
        return moral.trim() ? { pages, moral: moral.trim() } : { pages };
      }
      case "flashcard": {
        const items = flashItems
          .filter((m) => m.name.trim() && (m.emoji?.trim() || m.image_url))
          .map(
            (m) =>
              Object.fromEntries(
                Object.entries({ ...m, name: m.name.trim() }).filter(
                  ([, v]) => v !== "" && v !== undefined,
                ),
              ) as unknown as FlashItem,
          );
        if (items.length < 2)
          throw new Error("Butuh minimal 2 kartu (nama + emoji/gambar).");
        return { items };
      }
      default:
        throw new Error("Pilih kategori.");
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const config = buildConfig();
      let thumbnail =
        thumb ||
        (engine === "coloring" || engine === "drawing"
          ? lineArt
          : engine === "puzzle"
            ? puzzleImage
            : engine === "story"
              ? storyMode === "pdf"
                ? storyPdf
                : storyPages.find((p) => p.image)?.image
              : engine === "flashcard"
                ? flashItems[0]?.image_url || flashItems[0]?.emoji
                : memoryItems[0]?.emoji) ||
        "";
      if (!thumbnail) throw new Error("Tambahkan gambar sampul.");
      setBusy(true);
      // Sampul dari PDF → dirender sekali jadi gambar kecil agar grid tetap ringan
      if (isPdf(thumbnail)) {
        const c = downscale(await rasterize(thumbnail, 640), 480);
        thumbnail = await repo.uploadFile(
          await canvasToFile(c, "sampul.jpg", "image/jpeg", 0.85),
          "thumbnails",
        );
      }
      await repo.saveActivity({
        id: initial?.id,
        title: title.trim(),
        category,
        subcategory_id: subs.some((x) => x.id === subId) ? subId : null,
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
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputCls}
            placeholder="mis. Kupu-kupu di taman"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Kategori menu"
            hint={engine ? ENGINE_LABEL[engine] : undefined}
          >
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSubId("");
              }}
              className={inputCls}
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Sub kategori"
            hint={
              subs.length
                ? "Opsional"
                : "Belum ada. Tambahkan di menu Kategori menu."
            }
          >
            <select
              value={subId}
              onChange={(e) => setSubId(e.target.value)}
              className={inputCls}
              disabled={!subs.length}
            >
              <option value="">— Tanpa sub kategori —</option>
              {subs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.emoji} {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Tema mingguan" hint="Opsional">
            <select
              value={themeSlug}
              onChange={(e) => setThemeSlug(e.target.value)}
              className={inputCls}
            >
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
          <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-muted">
            Isi aktivitas
          </p>
          {engine === "coloring" && (
            <Field
              label="Gambar mewarnai"
              hint="Gambar (SVG/PNG/JPG) atau PDF bergaris hitam. Latar putih otomatis dibuat transparan; anak mewarnai di bawah garis."
            >
              <AssetInput
                value={lineArt}
                onChange={setLineArt}
                folder="coloring"
                accept="image/*,application/pdf"
              />
            </Field>
          )}
          {engine === "coloring" && (
            <div className="mt-3">
              <Field
                label="Gambar contoh berwarna (PDF)"
                hint="Opsional. Tampil di bawah ukuran pensil; anak bisa mengetuknya untuk melihat contoh lebih besar."
              >
                <AssetInput
                  value={reference}
                  onChange={setReference}
                  folder="reference"
                  accept="application/pdf"
                />
              </Field>
            </div>
          )}
          {engine === "drawing" && (
            <Field
              label="Bingkai / template"
              hint="Opsional, gambar atau PDF. Kosongkan untuk kanvas putih bebas."
            >
              <AssetInput
                value={lineArt}
                onChange={setLineArt}
                folder="drawing"
                accept="image/*,application/pdf"
              />
            </Field>
          )}
          {engine === "writing" && (
            <Field
              label="Huruf, angka, atau kata"
              hint="Pisahkan dengan koma, mis. A, B, C atau IBU, BOLA"
            >
              <input
                value={writingItems}
                onChange={(e) => setWritingItems(e.target.value.toUpperCase())}
                className={inputCls}
                placeholder="A, B, C, D, E"
              />
            </Field>
          )}
          {engine === "puzzle" && (
            <div className="space-y-3">
              <Field
                label="Gambar puzzle"
                hint="Gambar atau PDF (halaman pertama). Dipotong otomatis mengikuti rasio gambar."
              >
                <AssetInput
                  value={puzzleImage}
                  onChange={setPuzzleImage}
                  folder="puzzle"
                  accept="image/*,application/pdf"
                />
              </Field>
              <Field
                label="Jumlah potongan bawaan"
                hint="Anak tetap bisa memilih 4, 9, atau 16 potong."
              >
                <select
                  value={grid}
                  onChange={(e) => setGrid(Number(e.target.value) as 2 | 3 | 4)}
                  className={inputCls}
                >
                  <option value={2}>2 × 2 (4 potong)</option>
                  <option value={3}>3 × 3 (9 potong)</option>
                  <option value={4}>4 × 4 (16 potong)</option>
                </select>
              </Field>
              {puzzleImage && (
                <div>
                  <p className="mb-1.5 text-sm font-bold">Pratinjau potongan</p>
                  <div className="relative w-48 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
                    <Thumb src={puzzleImage} className="block w-full" />
                    <span
                      className="absolute inset-0"
                      style={{
                        backgroundImage:
                          "linear-gradient(to right, rgba(255,255,255,.95) 2px, transparent 2px), linear-gradient(to bottom, rgba(255,255,255,.95) 2px, transparent 2px)",
                        backgroundSize: `${100 / grid}% ${100 / grid}%`,
                        backgroundPosition: "-1px -1px",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
          {engine === "story" && (
            <div className="space-y-3">
              <div className="inline-flex gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
                {(
                  [
                    ["pdf", "Unggah PDF (jadi slide)"],
                    ["pages", "Tulis halaman (dibacakan)"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setStoryMode(m)}
                    className={`h-8 cursor-pointer rounded-lg px-3 text-sm font-bold ${storyMode === m ? "bg-navy text-white" : "text-muted hover:text-navy"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {storyMode === "pdf" ? (
                <Field
                  label="File PDF cerita"
                  hint="Setiap halaman PDF menjadi satu slide. Anak membalik halaman dengan panah lanjut & kembali (atau geser di layar sentuh)."
                >
                  <AssetInput
                    value={storyPdf}
                    onChange={setStoryPdf}
                    folder="story"
                    accept="application/pdf"
                  />
                </Field>
              ) : (
                <>
                  <p className="text-sm font-bold">Halaman cerita</p>
                  {storyPages.map((p, i) => {
                    const setPage = (patch: Partial<StoryPage>) =>
                      setStoryPages(
                        storyPages.map((x, j) =>
                          j === i ? { ...x, ...patch } : x,
                        ),
                      );
                    const move = (d: number) => {
                      const next = [...storyPages];
                      [next[i], next[i + d]] = [next[i + d], next[i]];
                      setStoryPages(next);
                    };
                    return (
                      <div
                        key={i}
                        className="rounded-xl border border-line bg-white p-3"
                      >
                        <div className="mb-2 flex items-center gap-1">
                          <span className="mr-auto text-xs font-extrabold text-muted">
                            Halaman {i + 1}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Naikkan"
                            onClick={() => move(-1)}
                            disabled={i === 0}
                          >
                            <ArrowUp size={14} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Turunkan"
                            onClick={() => move(1)}
                            disabled={i === storyPages.length - 1}
                          >
                            <ArrowDown size={14} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Hapus halaman"
                            onClick={() =>
                              setStoryPages(
                                storyPages.filter((_, j) => j !== i),
                              )
                            }
                            disabled={storyPages.length <= 1}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-[180px_1fr]">
                          <AssetInput
                            value={p.image}
                            onChange={(v) => setPage({ image: v })}
                            folder="story"
                            allowEmoji
                          />
                          <textarea
                            value={p.text}
                            onChange={(e) => setPage({ text: e.target.value })}
                            rows={4}
                            className={`${inputCls} h-auto py-2`}
                            placeholder="Kalimat pendek yang akan dibacakan, mis. Kelinci kecil melompat ke kebun wortel."
                          />
                        </div>
                      </div>
                    );
                  })}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setStoryPages([...storyPages, { image: "", text: "" }])
                    }
                    disabled={storyPages.length >= 20}
                  >
                    <Plus size={15} /> Tambah halaman ({storyPages.length}/20)
                  </Button>
                </>
              )}
              <Field
                label="Pesan moral"
                hint="Opsional, muncul di akhir cerita."
              >
                <input
                  value={moral}
                  onChange={(e) => setMoral(e.target.value)}
                  className={inputCls}
                  placeholder="mis. Berbagi itu menyenangkan."
                />
              </Field>
              {storyMode === "pages" && (
                <p className="text-xs text-muted">
                  Ilustrasi bisa gambar/foto atau emoji. Tips: 1–2 kalimat per
                  halaman agar mudah diikuti anak.
                </p>
              )}
            </div>
          )}
          {engine === "flashcard" && (
            <div className="space-y-2">
              <p className="text-sm font-bold">Kartu</p>
              {flashItems.map((m, i) => {
                const setItem = (patch: Partial<FlashItem>) =>
                  setFlashItems(
                    flashItems.map((x, j) =>
                      j === i ? { ...x, ...patch } : x,
                    ),
                  );
                return (
                  <div
                    key={i}
                    className="grid gap-2 rounded-xl border border-line bg-white p-2.5 sm:grid-cols-[64px_1fr_1fr_auto]"
                  >
                    <input
                      value={m.emoji ?? ""}
                      onChange={(e) => setItem({ emoji: e.target.value })}
                      className={`${inputCls} text-center text-lg`}
                      placeholder="🐱"
                      aria-label="Emoji"
                    />
                    <input
                      value={m.name}
                      onChange={(e) => setItem({ name: e.target.value })}
                      className={inputCls}
                      placeholder="Nama, mis. Kucing"
                      aria-label="Nama"
                    />
                    <input
                      value={m.sound ?? ""}
                      onChange={(e) => setItem({ sound: e.target.value })}
                      className={inputCls}
                      placeholder="Bunyi, mis. Meong!"
                      aria-label="Bunyi"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Hapus kartu"
                      onClick={() =>
                        setFlashItems(flashItems.filter((_, j) => j !== i))
                      }
                      disabled={flashItems.length <= 1}
                    >
                      <Trash2 size={15} />
                    </Button>
                    <input
                      value={m.fact ?? ""}
                      onChange={(e) => setItem({ fact: e.target.value })}
                      className={`${inputCls} sm:col-span-3 sm:col-start-2`}
                      placeholder="Fakta singkat, mis. Kucing suka tidur siang."
                      aria-label="Fakta"
                    />
                    <div className="sm:col-span-3 sm:col-start-2">
                      <AssetInput
                        value={m.image_url ?? ""}
                        onChange={(v) => setItem({ image_url: v || undefined })}
                        folder="flashcard"
                      />
                    </div>
                  </div>
                );
              })}
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setFlashItems([...flashItems, { emoji: "", name: "" }])
                }
                disabled={flashItems.length >= 30}
              >
                <Plus size={15} /> Tambah kartu ({flashItems.length})
              </Button>
              <p className="text-xs text-muted">
                Gambar/foto opsional; bila diisi, menggantikan emoji. Nama,
                bunyi, dan fakta dibacakan.
              </p>
            </div>
          )}
          {engine === "memory" && (
            <div className="space-y-2">
              <p className="text-sm font-bold">Pasangan kartu</p>
              {memoryItems.map((m, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={m.emoji ?? ""}
                    onChange={(e) =>
                      setMemoryItems(
                        memoryItems.map((x, j) =>
                          j === i ? { ...x, emoji: e.target.value } : x,
                        ),
                      )
                    }
                    className={`${inputCls} w-16 text-center text-lg`}
                    placeholder="🐱"
                    aria-label="Emoji"
                  />
                  <input
                    value={m.name}
                    onChange={(e) =>
                      setMemoryItems(
                        memoryItems.map((x, j) =>
                          j === i ? { ...x, name: e.target.value } : x,
                        ),
                      )
                    }
                    className={inputCls}
                    placeholder="Nama benda (dilafalkan)"
                    aria-label="Nama"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Hapus item"
                    onClick={() =>
                      setMemoryItems(memoryItems.filter((_, j) => j !== i))
                    }
                    disabled={memoryItems.length <= 1}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              ))}
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setMemoryItems([...memoryItems, { emoji: "", name: "" }])
                }
                disabled={memoryItems.length >= 6}
              >
                <Plus size={15} /> Tambah item ({memoryItems.length}/6)
              </Button>
              <p className="text-xs text-muted">
                2 item = level 4 kartu, 4 item = 8 kartu, 6 item = 12 kartu.
              </p>
            </div>
          )}
        </div>

        <Field
          label="Lembar cetak PDF"
          hint="Opsional. Muncul sebagai tombol unduh di studio menggambar/mewarnai."
        >
          <AssetInput
            value={pdf}
            onChange={setPdf}
            folder="pdf"
            accept="application/pdf"
          />
        </Field>
      </div>

      <div className="space-y-4">
        <Field
          label="Sampul kartu"
          hint="Kosongkan untuk memakai gambar aktivitas."
        >
          <AssetInput
            value={thumb}
            onChange={setThumb}
            folder="thumbnails"
            allowEmoji
          />
        </Field>
        <Field label="Usia">
          <select
            value={age}
            onChange={(e) => setAge(e.target.value as AgeGroup)}
            className={inputCls}
          >
            <option value="all">Semua usia</option>
            <option value="3-5">3–5 tahun</option>
            <option value="6-9">6–9 tahun</option>
          </select>
        </Field>
        <Field
          label="Tanggal tayang"
          hint="Konten muncul otomatis pada waktu ini."
        >
          <input
            type="datetime-local"
            required
            value={publishAt}
            onChange={(e) => setPublishAt(e.target.value)}
            className={inputCls}
          />
        </Field>
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-white p-3">
          <span>
            <span className="block text-sm font-bold">Konten premium</span>
            <span className="text-xs text-muted">Hanya untuk pelanggan</span>
          </span>
          <input
            type="checkbox"
            checked={premium}
            onChange={(e) => setPremium(e.target.checked)}
            className="h-5 w-5 cursor-pointer accent-[#FF8A3D]"
          />
        </label>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">
            {error}
          </p>
        )}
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
