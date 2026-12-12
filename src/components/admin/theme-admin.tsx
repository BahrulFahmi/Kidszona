"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useConfirm } from "@/lib/confirm";
import { repo } from "@/lib/repo";
import type { Theme } from "@/lib/types";
import { Badge, Button, Field, Modal, Spinner, inputCls } from "../ui";
import { PageHeader } from "./admin-shell";
import { AssetInput, formatDate, fromLocalInput, slugify, toLocalInput, useAdminData } from "./admin-utils";

const loadThemes = async () => {
  const [themes, activities] = await Promise.all([repo.listThemes(true), repo.adminListActivities()]);
  return { themes, activities, now: Date.now() };
};

/** Sabtu berikutnya 06:00 waktu lokal, setelah tema terakhir */
function nextSaturdayAfter(iso: string | undefined) {
  const base = iso ? new Date(iso) : new Date();
  const d = new Date(base);
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  d.setHours(6, 0, 0, 0);
  return d.toISOString();
}

export function ThemeAdmin() {
  const { data, error, reload } = useAdminData(loadThemes);
  const [editing, setEditing] = useState<Theme | "new" | null>(null);
  const { confirm, notify } = useConfirm();

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!data) return <Spinner />;

  const remove = async (t: Theme) => {
    const ok = await confirm({ title: `Hapus tema "${t.title}"?`, message: "Konten di dalamnya tetap ada, hanya tidak lagi bertema.", confirmLabel: "Hapus", tone: "danger" });
    if (!ok) return;
    try {
      await repo.deleteTheme(t.slug);
      reload();
    } catch (e) {
      await notify("Gagal menghapus tema", e instanceof Error ? e.message : undefined);
    }
  };

  const latest = [...data.themes].sort((a, b) => Date.parse(b.publish_at) - Date.parse(a.publish_at))[0];
  const current = data.themes.filter((t) => Date.parse(t.publish_at) <= data.now).sort((a, b) => Date.parse(b.publish_at) - Date.parse(a.publish_at))[0];

  return (
    <>
      <PageHeader
        title="Tema mingguan"
        description="Tema tayang otomatis sesuai tanggal. Tema terbaru yang sudah tayang menjadi 'Tema minggu ini'."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus size={16} /> Tema baru
          </Button>
        }
      />
      <div className="overflow-hidden surface rounded-2xl">
        <ul className="divide-y divide-line">
          {[...data.themes]
            .sort((a, b) => Date.parse(b.publish_at) - Date.parse(a.publish_at))
            .map((t) => {
              const live = Date.parse(t.publish_at) <= data.now;
              const count = data.activities.filter((a) => a.theme_slug === t.slug).length;
              return (
                <li key={t.slug} className="flex items-center gap-4 px-4 py-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl text-2xl" style={{ background: `${t.color}22` }}>
                    {t.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- URL dari Supabase Storage / unggahan admin
                      <img src={t.image_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      t.emoji
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-bold">
                      {t.title}
                      {current?.slug === t.slug ? <Badge tone="new">Minggu ini</Badge> : live ? <Badge tone="success">Tayang</Badge> : <Badge tone="warn">Terjadwal</Badge>}
                    </p>
                    <p className="text-xs text-muted">
                      {formatDate(t.publish_at)} · {count} konten
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setEditing(t)} aria-label={`Ubah ${t.title}`}>
                    <Pencil size={15} />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => remove(t)} aria-label={`Hapus ${t.title}`} className="text-red-600">
                    <Trash2 size={15} />
                  </Button>
                </li>
              );
            })}
        </ul>
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Tema baru" : "Ubah tema"}>
        {editing !== null && (
          <ThemeForm
            initial={editing === "new" ? null : editing}
            suggestedDate={nextSaturdayAfter(latest?.publish_at)}
            onDone={() => {
              setEditing(null);
              reload();
            }}
          />
        )}
      </Modal>
    </>
  );
}

function ThemeForm({ initial, suggestedDate, onDone }: { initial: Theme | null; suggestedDate: string; onDone: () => void }) {
  const [t, setT] = useState<Theme>(initial ?? { slug: "", title: "", tagline: "", emoji: "⭐", color: "#FF8A3D", publish_at: suggestedDate });
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<Theme>) => setT((x) => ({ ...x, ...patch }));

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        try {
          await repo.saveTheme({ ...t, slug: slugify(t.slug), tagline: t.tagline || null }, initial?.slug);
          onDone();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Gagal menyimpan");
        }
      }}
    >
      <div className="grid grid-cols-[80px_1fr] gap-4">
        <Field label="Emoji">
          <input value={t.emoji} onChange={(e) => set({ emoji: e.target.value })} className={`${inputCls} text-center text-xl`} />
        </Field>
        <Field label="Judul tema">
          <input required value={t.title} onChange={(e) => set({ title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })} className={inputCls} placeholder="mis. Kebun Binatang" />
        </Field>
      </div>
      <Field label="Slug">
        <input required value={t.slug} onChange={(e) => { setSlugTouched(true); set({ slug: e.target.value }); }} className={inputCls} placeholder="pekan-04-kebun-binatang" />
      </Field>
      <Field label="Tagline" hint="Opsional, tampil di banner beranda.">
        <input value={t.tagline ?? ""} onChange={(e) => set({ tagline: e.target.value })} className={inputCls} />
      </Field>
      <Field label="Foto banner (opsional)" hint="Rasio 1:1 (persegi), mis. 600×600 px. Menggantikan emoji besar di banner beranda.">
        <AssetInput value={t.image_url ?? ""} onChange={(url) => set({ image_url: url })} folder="themes" accept="image/*" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tanggal tayang" hint="Disarankan Sabtu 06:00.">
          <input type="datetime-local" required value={toLocalInput(t.publish_at)} onChange={(e) => e.target.value && set({ publish_at: fromLocalInput(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Warna banner">
          <input type="color" value={t.color} onChange={(e) => set({ color: e.target.value })} className="h-10 w-full cursor-pointer rounded-xl border border-line" />
        </Field>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
      <Button type="submit" className="w-full">
        Simpan tema
      </Button>
    </form>
  );
}
