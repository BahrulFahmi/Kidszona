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
import { AssetInput, AudioInput, Choice, fromLocalInput, toLocalInput } from "./admin-utils";
import { EngineIcon } from "../engine-icon";
import { AutoColorButton } from "./auto-color";
import { StoryPdfInput } from "./story-pdf-input";

interface Props {
  initial: Activity | null;
  categories: CategoryRow[];
  subcategories: Subcategory[];
  themes: Theme[];
  onSaved: () => void;
  onCancel: () => void;
}

/** Judul kelompok isian yang bukan satu input (pilihan, audio): tidak memakai <label> agar ketukan tidak salah sasaran */
function Group({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-bold">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-line bg-mist/40 p-4">
      <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{title}</p>
      {children}
    </section>
  );
}

/** Gambar dari PDF untuk kartu/halaman: dirender sekali jadi JPG agar tampil cepat di semua perangkat */
async function pdfToImage(url: string | undefined, folder: string) {
  if (!url || !isPdf(url)) return url;
  const c = downscale(await rasterize(url, 1400), 1200);
  return repo.uploadFile(await canvasToFile(c, "gambar.jpg", "image/jpeg", 0.88), folder);
}

const clean = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== undefined)) as T;

export function ContentEditor({ initial, categories, subcategories, themes, onSaved, onCancel }: Props) {
  const cfg = (initial?.config ?? {}) as Record<string, unknown>;
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState(initial?.category ?? categories[0]?.slug ?? "");
  const [subId, setSubId] = useState(initial?.subcategory_id ?? "");
  const [themeSlug, setThemeSlug] = useState(initial?.theme_slug ?? "");
  const [age, setAge] = useState<AgeGroup>(initial?.age_group ?? "all");
  const [alwaysFree, setAlwaysFree] = useState(initial?.always_free ?? false);
  const [publishAt, setPublishAt] = useState(() => toLocalInput(initial?.publish_at ?? new Date().toISOString()));
  const [thumb, setThumb] = useState(initial?.thumbnail_url ?? "");
  const [pdf, setPdf] = useState(initial?.printable_pdf_url ?? "");

  // konfigurasi per mesin
  const [reference, setReference] = useState((cfg.reference_url as string) ?? "");
  const [lineArt, setLineArt] = useState((cfg.svg_url as string) ?? (cfg.template_url as string) ?? "");
  const [writingItems, setWritingItems] = useState(
    ((cfg.items as unknown[]) ?? []).filter((x) => typeof x === "string").join(", "),
  );
  const [memoryItems, setMemoryItems] = useState<MemoryItem[]>(
    Array.isArray(cfg.items) && typeof cfg.items[0] === "object" ? (cfg.items as MemoryItem[]) : [{ emoji: "", name: "" }],
  );
  const [puzzleImage, setPuzzleImage] = useState((cfg.image_url as string) ?? "");
  const [grid, setGrid] = useState<2 | 3 | 4>((cfg.grid_size as 2 | 3 | 4) ?? 2);
  const [winAudio, setWinAudio] = useState((cfg.win_audio_url as string) ?? "");
  const [storyPages, setStoryPages] = useState<StoryPage[]>(
    Array.isArray(cfg.pages) && cfg.pages.length ? (cfg.pages as StoryPage[]) : [{ image: "", text: "" }],
  );
  const [moral, setMoral] = useState((cfg.moral as string) ?? "");
  const [storyPdf, setStoryPdf] = useState((cfg.pdf_url as string) ?? "");
  const [pageAudio, setPageAudio] = useState<string[]>(Array.isArray(cfg.page_audio) ? (cfg.page_audio as string[]) : []);
  const [slides, setSlides] = useState<string[]>(Array.isArray(cfg.slides) ? (cfg.slides as string[]) : []);
  const [storyMode, setStoryMode] = useState<"pdf" | "pages">(cfg.pdf_url || (Array.isArray(cfg.slides) && cfg.slides.length) || !initial ? "pdf" : "pages");
  const [flashItems, setFlashItems] = useState<FlashItem[]>(
    Array.isArray(cfg.items) && typeof cfg.items[0] === "object" ? (cfg.items as FlashItem[]) : [{ emoji: "", name: "" }],
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const engine = categories.find((c) => c.slug === category)?.engine;
  const subs = subcategories.filter((s) => s.category === category);

  const buildConfig = async (): Promise<ActivityConfig> => {
    switch (engine) {
      case "coloring":
        if (!lineArt) throw new Error("Unggah gambar garis untuk mewarnai.");
        return clean({ svg_url: lineArt, default_palette: PALETTE, reference_url: reference || undefined });
      case "drawing":
        return lineArt ? { template_url: lineArt } : {};
      case "writing": {
        const items = writingItems
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (!items.length) throw new Error("Isi minimal satu huruf/kata untuk ditebalkan.");
        return { items };
      }
      case "memory": {
        const missing = memoryItems.findIndex((m) => !m.name.trim() || !(m.emoji?.trim() || m.image_url));
        if (missing >= 0 && memoryItems.length > 1)
          throw new Error(`Kartu ${missing + 1} belum lengkap: isi kolom Nama dan emoji atau gambar.`);
        const items = memoryItems.filter((m) => m.name.trim() && (m.emoji?.trim() || m.image_url));
        if (items.length < 2) throw new Error("Game memori butuh minimal 2 item lengkap (Nama + emoji/gambar).");
        const ready = await Promise.all(
          items.map(async (m) => clean({ ...m, name: m.name.trim(), image_url: await pdfToImage(m.image_url, "memory") })),
        );
        const levels = [4, 8, 12].filter((n) => n / 2 <= ready.length);
        return { items: ready, levels };
      }
      case "puzzle":
        if (!puzzleImage) throw new Error("Unggah gambar puzzle.");
        return clean({ image_url: puzzleImage, grid_size: grid, win_audio_url: winAudio || undefined });
      case "story": {
        if (storyMode === "pdf") {
          if (!storyPdf && !slides.length) throw new Error("Unggah PDF cerita.");
          // buang audio kosong di akhir; yang di tengah tetap menjaga urutan halaman
          const audio = [...pageAudio];
          while (audio.length && !audio[audio.length - 1]) audio.pop();
          return clean({ pages: [], pdf_url: slides.length ? undefined : storyPdf, slides: slides.length ? slides : undefined, page_audio: audio.length ? audio : undefined, moral: moral.trim() || undefined });
        }
        const pages = await Promise.all(
          storyPages
            .map((p) => ({ ...p, text: p.text.trim() }))
            .filter((p) => p.text || p.image)
            .map(async (p) => clean({ ...p, image: (await pdfToImage(p.image, "story")) ?? "" })),
        );
        if (!pages.length) throw new Error("Cerita butuh minimal 1 halaman.");
        return clean({ pages, moral: moral.trim() || undefined });
      }
      case "flashcard": {
        const missing = flashItems.findIndex((m) => !m.name.trim() || !(m.emoji?.trim() || m.image_url));
        if (missing >= 0 && flashItems.length > 1)
          throw new Error(`Kartu ${missing + 1} belum lengkap: isi kolom Nama dan emoji atau gambar.`);
        const items = flashItems.filter((m) => m.name.trim() && (m.emoji?.trim() || m.image_url));
        if (items.length < 2) throw new Error("Butuh minimal 2 kartu lengkap (Nama + emoji/gambar).");
        return {
          items: await Promise.all(
            items.map(async (m) => clean({ ...m, name: m.name.trim(), image_url: await pdfToImage(m.image_url, "flashcard") })),
          ),
        };
      }
      default:
        throw new Error("Pilih kategori.");
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (!title.trim()) throw new Error("Isi judul konten.");
      const config = await buildConfig();
      let thumbnail =
        thumb ||
        (engine === "coloring" || engine === "drawing"
          ? lineArt
          : engine === "puzzle"
            ? puzzleImage
            : engine === "story"
              ? storyMode === "pdf"
                ? slides[0] || storyPdf
                : storyPages.find((p) => p.image)?.image
              : engine === "flashcard"
                ? flashItems[0]?.image_url || flashItems[0]?.emoji
                : memoryItems[0]?.emoji) ||
        "";
      if (!thumbnail) throw new Error("Tambahkan gambar sampul.");
      // Sampul dari PDF → dirender sekali jadi gambar kecil agar grid tetap ringan
      if (isPdf(thumbnail) || (!thumb && thumbnail === slides[0])) {
        const c = downscale(await rasterize(thumbnail, 640), 480);
        thumbnail = await repo.uploadFile(await canvasToFile(c, "sampul.jpg", "image/jpeg", 0.85), "thumbnails");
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
        is_premium: !alwaysFree,
        always_free: alwaysFree,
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

  const setPage = (i: number, patch: Partial<StoryPage>) => setStoryPages(storyPages.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const movePage = (i: number, d: number) => {
    const next = [...storyPages];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setStoryPages(next);
  };
  const setFlash = (i: number, patch: Partial<FlashItem>) => setFlashItems(flashItems.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const setMemory = (i: number, patch: Partial<MemoryItem>) => setMemoryItems(memoryItems.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <form onSubmit={save} className="mx-auto flex max-w-3xl flex-col gap-4">
      {/* ── Dasar ── */}
      <Section title="Dasar">
        <Field label="Judul">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} placeholder="mis. Kupu-kupu di taman" />
        </Field>
        <Group label="Kategori menu" hint={engine ? `Jenis aktivitas: ${ENGINE_LABEL[engine]}` : undefined}>
          <Choice
            value={category}
            onChange={(v) => {
              setCategory(v);
              setSubId("");
            }}
            options={categories.map((c) => ({ value: c.slug, label: c.name, icon: <EngineIcon name={c.engine} size={20} /> }))}
          />
        </Group>
        <Group label="Sub kategori" hint={subs.length ? "Opsional" : "Belum ada sub kategori. Tambahkan di menu Kategori menu."}>
          {subs.length > 0 && (
            <Choice
              value={subId}
              onChange={setSubId}
              options={[{ value: "", label: "Tanpa sub" }, ...subs.map((s) => ({ value: s.id, label: s.name, icon: <span aria-hidden>{s.emoji}</span> }))]}
            />
          )}
        </Group>
        {themes.length > 0 && (
          <Group label="Tema mingguan" hint="Opsional">
            <Choice
              value={themeSlug}
              onChange={setThemeSlug}
              options={[{ value: "", label: "Tanpa tema" }, ...themes.map((t) => ({ value: t.slug, label: t.title, icon: <span aria-hidden>{t.emoji}</span> }))]}
            />
          </Group>
        )}
      </Section>

      {/* ── Isi sesuai mesin ── */}
      <Section title="Isi aktivitas">
        {engine === "coloring" && (
          <>
            <Field label="Gambar mewarnai" hint="Gambar (SVG/PNG/JPG) atau PDF bergaris hitam. Latar putih otomatis dibuat transparan.">
              <AssetInput value={lineArt} onChange={setLineArt} folder="coloring" />
            </Field>
            <Field label="Gambar contoh berwarna" hint="Opsional, gambar atau PDF. Tampil di bawah ukuran pensil; anak bisa mengetuknya untuk melihat lebih besar.">
              <AssetInput value={reference} onChange={setReference} folder="reference" />
            </Field>
            <AutoColorButton lineArt={lineArt} onUse={setReference} />
          </>
        )}

        {engine === "drawing" && (
          <Field label="Bingkai / template" hint="Opsional, gambar atau PDF. Kosongkan untuk kanvas putih bebas.">
            <AssetInput value={lineArt} onChange={setLineArt} folder="drawing" />
          </Field>
        )}

        {engine === "writing" && (
          <Field label="Huruf, angka, atau kata" hint="Pisahkan dengan koma, mis. A, B, C atau IBU, BOLA">
            <input value={writingItems} onChange={(e) => setWritingItems(e.target.value.toUpperCase())} className={inputCls} placeholder="A, B, C, D, E" />
          </Field>
        )}

        {engine === "puzzle" && (
          <>
            <Field label="Gambar puzzle" hint="Gambar atau PDF (halaman pertama). Dipotong otomatis mengikuti rasio gambar.">
              <AssetInput value={puzzleImage} onChange={setPuzzleImage} folder="puzzle" />
            </Field>
            <Group label="Jumlah potongan bawaan" hint="Anak tetap bisa memilih 4, 9, atau 16 potong.">
              <Choice
                value={grid}
                onChange={setGrid}
                options={[
                  { value: 2, label: "4 potong" },
                  { value: 3, label: "9 potong" },
                  { value: 4, label: "16 potong" },
                ]}
              />
            </Group>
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
            <Group label="Suara saat puzzle selesai" hint="Opsional. MP3/M4A/WAV, maks. 15 MB.">
              <AudioInput value={winAudio} onChange={setWinAudio} />
            </Group>
          </>
        )}

        {engine === "story" && (
          <>
            <Choice
              value={storyMode}
              onChange={setStoryMode}
              options={[
                { value: "pdf", label: "Unggah PDF (jadi slide)" },
                { value: "pages", label: "Tulis halaman (dibacakan)" },
              ]}
            />
            {storyMode === "pdf" ? (
              <>
                <Field label="File PDF cerita" hint="Setiap halaman PDF diubah menjadi gambar (slide) dengan panah lanjut & kembali. PDF aslinya tidak disimpan.">
                  <StoryPdfInput
                    slides={slides}
                    legacyPdf={storyPdf}
                    onChange={(s, p) => {
                      setSlides(s);
                      setStoryPdf(p);
                    }}
                  />
                </Field>
                <Group label="Audio per halaman" hint="Opsional. Diputar otomatis saat halaman tampil; anak bisa memutar ulang dengan tombol Dengarkan.">
                  <div className="space-y-2">
                    {pageAudio.map((a, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="w-20 shrink-0 text-xs font-extrabold text-muted">Halaman {i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <AudioInput value={a} onChange={(v) => setPageAudio(pageAudio.map((x, j) => (j === i ? v : x)))} folder="audio/story" />
                        </div>
                        <Button variant="ghost" size="sm" aria-label="Hapus baris audio" onClick={() => setPageAudio(pageAudio.filter((_, j) => j !== i))}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    ))}
                    <Button variant="secondary" size="sm" onClick={() => setPageAudio([...pageAudio, ""])} disabled={pageAudio.length >= 60}>
                      <Plus size={15} /> Audio halaman {pageAudio.length + 1}
                    </Button>
                  </div>
                </Group>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-bold">Halaman cerita</p>
                {storyPages.map((p, i) => (
                  <div key={i} className="space-y-2 rounded-xl border border-line bg-white p-3">
                    <div className="flex items-center gap-1">
                      <span className="mr-auto text-xs font-extrabold text-muted">Halaman {i + 1}</span>
                      <Button variant="ghost" size="sm" aria-label="Naikkan" onClick={() => movePage(i, -1)} disabled={i === 0}>
                        <ArrowUp size={14} />
                      </Button>
                      <Button variant="ghost" size="sm" aria-label="Turunkan" onClick={() => movePage(i, 1)} disabled={i === storyPages.length - 1}>
                        <ArrowDown size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Hapus halaman"
                        onClick={() => setStoryPages(storyPages.filter((_, j) => j !== i))}
                        disabled={storyPages.length <= 1}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                    <AssetInput value={p.image} onChange={(v) => setPage(i, { image: v })} folder="story" allowEmoji />
                    <textarea
                      value={p.text}
                      onChange={(e) => setPage(i, { text: e.target.value })}
                      rows={3}
                      className={`${inputCls} h-auto py-2`}
                      placeholder="Kalimat pendek yang akan dibacakan, mis. Kelinci kecil melompat ke kebun wortel."
                    />
                    <AudioInput value={p.audio_url ?? ""} onChange={(v) => setPage(i, { audio_url: v || undefined })} folder="audio/story" />
                  </div>
                ))}
                <Button variant="secondary" size="sm" onClick={() => setStoryPages([...storyPages, { image: "", text: "" }])} disabled={storyPages.length >= 20}>
                  <Plus size={15} /> Tambah halaman ({storyPages.length}/20)
                </Button>
                <p className="text-xs text-muted">Ilustrasi bisa gambar, PDF, atau emoji. Audio opsional; bila diisi, menggantikan suara bacaan otomatis.</p>
              </div>
            )}
            <Field label="Pesan moral" hint="Opsional, muncul di akhir cerita.">
              <input value={moral} onChange={(e) => setMoral(e.target.value)} className={inputCls} placeholder="mis. Berbagi itu menyenangkan." />
            </Field>
          </>
        )}

        {engine === "flashcard" && (
          <div className="space-y-3">
            <p className="text-sm font-bold">Kartu</p>
            {flashItems.map((m, i) => (
              <div key={i} className="space-y-2 rounded-xl border border-line bg-white p-3">
                <div className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-end gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-muted">Emoji</span>
                    <input
                      value={m.emoji ?? ""}
                      onChange={(e) => setFlash(i, { emoji: e.target.value })}
                      className={`${inputCls} text-center text-lg`}
                      placeholder="🐱"
                    />
                  </label>
                  <label className="flex min-w-0 flex-col gap-1">
                    <span className="text-xs font-bold text-muted">Nama kartu {i + 1} (wajib)</span>
                    <input value={m.name} onChange={(e) => setFlash(i, { name: e.target.value })} className={inputCls} placeholder="Nama, mis. Kucing" />
                  </label>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Hapus kartu"
                    onClick={() => setFlashItems(flashItems.filter((_, j) => j !== i))}
                    disabled={flashItems.length <= 1}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="flex min-w-0 flex-col gap-1">
                    <span className="text-xs font-bold text-muted">Bunyi (opsional)</span>
                    <input value={m.sound ?? ""} onChange={(e) => setFlash(i, { sound: e.target.value })} className={inputCls} placeholder="mis. Meong!" />
                  </label>
                  <label className="flex min-w-0 flex-col gap-1">
                    <span className="text-xs font-bold text-muted">Fakta singkat (opsional)</span>
                    <input value={m.fact ?? ""} onChange={(e) => setFlash(i, { fact: e.target.value })} className={inputCls} placeholder="mis. Mangga rasanya manis." />
                  </label>
                </div>
                <AssetInput value={m.image_url ?? ""} onChange={(v) => setFlash(i, { image_url: v || undefined })} folder="flashcard" />
                <AudioInput value={m.audio_url ?? ""} onChange={(v) => setFlash(i, { audio_url: v || undefined })} folder="audio/flashcard" />
              </div>
            ))}
            <Button variant="secondary" size="sm" onClick={() => setFlashItems([...flashItems, { emoji: "", name: "" }])} disabled={flashItems.length >= 30}>
              <Plus size={15} /> Tambah kartu ({flashItems.length})
            </Button>
            <p className="text-xs text-muted">Gambar (atau PDF) opsional; bila diisi menggantikan emoji. Audio opsional, mis. suara asli hewan, diputar setelah nama disebut.</p>
          </div>
        )}

        {engine === "memory" && (
          <div className="space-y-3">
            <p className="text-sm font-bold">Pasangan kartu</p>
            {memoryItems.map((m, i) => (
              <div key={i} className="space-y-2 rounded-xl border border-line bg-white p-3">
                <div className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-end gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-muted">Emoji</span>
                    <input
                      value={m.emoji ?? ""}
                      onChange={(e) => setMemory(i, { emoji: e.target.value })}
                      className={`${inputCls} text-center text-lg`}
                      placeholder="🐱"
                    />
                  </label>
                  <label className="flex min-w-0 flex-col gap-1">
                    <span className="text-xs font-bold text-muted">Nama kartu {i + 1} (wajib)</span>
                    <input value={m.name} onChange={(e) => setMemory(i, { name: e.target.value })} className={inputCls} placeholder="Nama benda (dilafalkan)" />
                  </label>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Hapus item"
                    onClick={() => setMemoryItems(memoryItems.filter((_, j) => j !== i))}
                    disabled={memoryItems.length <= 1}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
                <AssetInput value={m.image_url ?? ""} onChange={(v) => setMemory(i, { image_url: v || undefined })} folder="memory" />
                <AudioInput value={m.audio_url ?? ""} onChange={(v) => setMemory(i, { audio_url: v || undefined })} folder="audio/memory" />
              </div>
            ))}
            <Button variant="secondary" size="sm" onClick={() => setMemoryItems([...memoryItems, { emoji: "", name: "" }])} disabled={memoryItems.length >= 6}>
              <Plus size={15} /> Tambah item ({memoryItems.length}/6)
            </Button>
            <p className="text-xs text-muted">2 item = level 4 kartu, 4 item = 8 kartu, 6 item = 12 kartu. Gambar/PDF dan audio opsional.</p>
          </div>
        )}
      </Section>

      {/* ── Tampilan & jadwal ── */}
      <Section title="Tampilan & jadwal">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Sampul kartu" hint="Gambar, PDF, atau emoji. Kosongkan untuk memakai gambar aktivitas.">
            <AssetInput value={thumb} onChange={setThumb} folder="thumbnails" allowEmoji />
          </Field>
          {(engine === "coloring" || engine === "drawing") && (
            <Field label="Lembar cetak PDF" hint="Opsional. Lembar kosong yang bisa diunduh di studio.">
              <AssetInput value={pdf} onChange={setPdf} folder="pdf" accept="application/pdf" />
            </Field>
          )}
        </div>
        <Group label="Usia">
          <Choice
            value={age}
            onChange={setAge}
            options={[
              { value: "all", label: "Semua usia" },
              { value: "3-5", label: "3–5 tahun" },
              { value: "6-9", label: "6–9 tahun" },
            ]}
          />
        </Group>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tanggal tayang" hint="Konten muncul otomatis pada waktu ini.">
            <input type="datetime-local" required value={publishAt} onChange={(e) => setPublishAt(e.target.value)} className={inputCls} />
          </Field>
          <label className="flex cursor-pointer items-center justify-between self-start rounded-xl border border-line bg-white p-3 sm:mt-6">
            <span>
              <span className="block text-sm font-bold">Selalu gratis</span>
              <span className="text-xs text-muted">Terbuka untuk akun Gratis setiap pekan. Biarkan mati untuk konten Premium.</span>
            </span>
            <input type="checkbox" checked={alwaysFree} onChange={(e) => setAlwaysFree(e.target.checked)} className="h-5 w-5 shrink-0 cursor-pointer accent-[#FF8A3D]" />
          </label>
        </div>
      </Section>

      {/* ── Tombol: selalu terlihat di bawah ── */}
      <div className="sticky -bottom-5 z-10 -mx-5 -mb-5 flex flex-wrap items-center gap-2 border-t border-line bg-white/95 px-5 py-3 backdrop-blur">
        {error && <p className="w-full rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
        <Button variant="secondary" onClick={onCancel} className="ml-auto min-w-28">
          Batal
        </Button>
        <Button type="submit" disabled={busy} className="min-w-36">
          {busy ? "Menyimpan…" : "Simpan"}
        </Button>
      </div>
    </form>
  );
}
