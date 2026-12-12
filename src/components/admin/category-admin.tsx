"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useConfirm } from "@/lib/confirm";
import { repo } from "@/lib/repo";
import { ENGINE_LABEL, type CategoryRow, type Engine, type Subcategory } from "@/lib/types";
import { CATEGORY_ICONS, CategoryIcon } from "../category-icon";
import { Badge, Button, Field, Modal, Spinner, inputCls } from "../ui";
import { PageHeader } from "./admin-shell";
import { AssetInput, slugify, useAdminData } from "./admin-utils";

const loadCategories = async () => {
  const [categories, subcategories, activities] = await Promise.all([repo.listCategories(true), repo.listSubcategories(true), repo.adminListActivities()]);
  return { categories, subcategories, activities };
};

const COLORS = ["#2EC4B6", "#FF5D8F", "#8338EC", "#FF8A3D", "#52B788", "#3A86FF", "#E63946", "#1D3557"];

export function CategoryAdmin() {
  const { data, error, reload } = useAdminData(loadCategories);
  const [editing, setEditing] = useState<CategoryRow | "new" | null>(null);
  const [editingSub, setEditingSub] = useState<SubDraft | null>(null);
  const { confirm, notify } = useConfirm();

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!data) return <Spinner />;

  const remove = async (c: CategoryRow) => {
    const count = data.activities.filter((a) => a.category === c.slug).length;
    if (count) {
      await notify(`Kategori "${c.name}" belum bisa dihapus`, `Masih ada ${count} konten di kategori ini. Pindahkan ke kategori lain atau hapus kontennya terlebih dahulu.`);
      return;
    }
    const ok = await confirm({ title: `Hapus kategori "${c.name}"?`, message: "Menu ini akan hilang dari sidebar anak.", confirmLabel: "Hapus", tone: "danger" });
    if (!ok) return;
    try {
      await repo.deleteCategory(c.slug);
      reload();
    } catch (e) {
      await notify("Gagal menghapus kategori", e instanceof Error ? e.message : undefined);
    }
  };

  return (
    <>
      <PageHeader
        title="Kategori menu"
        description="Atur dropdown aktivitas di sidebar anak: Menggambar, Mewarnai, Menulis, dan lainnya."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus size={16} /> Kategori baru
          </Button>
        }
      />
      <div className="grid gap-3 lg:grid-cols-2">
        {data.categories.map((c) => {
          const count = data.activities.filter((a) => a.category === c.slug).length;
          const subs = data.subcategories.filter((s) => s.category === c.slug);
          return (
            <div key={c.slug} className="surface rounded-2xl p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl text-white" style={{ background: c.color }}>
                {c.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- URL dari Supabase Storage / unggahan admin
                  <img src={c.image_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <CategoryIcon name={c.icon} size={20} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 truncate font-bold">
                  {c.name} {!c.is_active && <Badge>Nonaktif</Badge>}
                </p>
                <p className="truncate text-xs text-muted">
                  {ENGINE_LABEL[c.engine]} · {count} konten · urutan {c.sort_order}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setEditing(c)} aria-label={`Ubah ${c.name}`}>
                <Pencil size={15} />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => remove(c)} aria-label={`Hapus ${c.name}`} className="text-red-600">
                <Trash2 size={15} />
              </Button>
            </div>
            {/* Sub kategori */}
            <div className="mt-3 border-t border-line pt-3">
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-muted">Sub kategori</p>
              <div className="flex flex-wrap gap-1.5">
                {subs.map((s) => {
                  const n = data.activities.filter((a) => a.subcategory_id === s.id).length;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setEditingSub(s)}
                      title="Ubah sub kategori"
                      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition hover:bg-mist ${s.is_active ? "border-line bg-white" : "border-dashed border-line bg-mist/50 text-muted"}`}
                    >
                      <span aria-hidden>{s.emoji}</span> {s.name}
                      <span className="rounded-full bg-mist px-1.5 text-[10px] text-muted">{n}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() =>
                    setEditingSub({ category: c.slug, name: "", emoji: "✨", sort_order: (Math.max(0, ...subs.map((s) => s.sort_order)) || 0) + 10, is_active: true })
                  }
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-dashed border-tangerine/60 px-3 text-xs font-bold text-tangerine-600 hover:bg-tangerine/10"
                >
                  <Plus size={13} /> Sub kategori
                </button>
              </div>
            </div>
            </div>
          );
        })}
      </div>

      <Modal open={editingSub !== null} onClose={() => setEditingSub(null)} title={editingSub?.id ? "Ubah sub kategori" : "Sub kategori baru"} width="max-w-md">
        {editingSub && (
          <SubcategoryForm
            initial={editingSub}
            categoryName={data.categories.find((c) => c.slug === editingSub.category)?.name ?? ""}
            usedBy={editingSub.id ? data.activities.filter((a) => a.subcategory_id === editingSub.id).length : 0}
            onDone={() => {
              setEditingSub(null);
              reload();
            }}
          />
        )}
      </Modal>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Kategori baru" : "Ubah kategori"}>
        {editing !== null && (
          <CategoryForm
            initial={editing === "new" ? null : editing}
            nextOrder={Math.max(0, ...data.categories.map((c) => c.sort_order)) + 10}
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

type SubDraft = Omit<Subcategory, "id"> & { id?: string };
const SUB_EMOJIS = ["🦁", "🐠", "🐶", "🦋", "🚗", "✈️", "🍎", "🌸", "🏠", "⚽", "🔤", "🔢", "📝", "🎃", "🎄", "✨"];

function SubcategoryForm({ initial, categoryName, usedBy, onDone }: { initial: SubDraft; categoryName: string; usedBy: number; onDone: () => void }) {
  const [s, setS] = useState<SubDraft>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { confirm } = useConfirm();
  const set = (patch: Partial<SubDraft>) => setS((x) => ({ ...x, ...patch }));

  const remove = async () => {
    if (!s.id) return;
    const ok = await confirm({
      title: `Hapus sub kategori "${s.name}"?`,
      message: usedBy ? `${usedBy} konten di dalamnya tetap ada di kategori ${categoryName}, hanya tanpa sub kategori.` : "Sub kategori ini belum berisi konten.",
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;
    setBusy(true);
    try {
      await repo.deleteSubcategory(s.id);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus");
      setBusy(false);
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await repo.saveSubcategory({ ...s, name: s.name.trim() });
          onDone();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Gagal menyimpan");
          setBusy(false);
        }
      }}
    >
      <p className="text-sm text-muted">
        Di dalam kategori <b className="text-navy">{categoryName}</b>
      </p>
      <Field label="Nama sub kategori">
        <input required autoFocus value={s.name} onChange={(e) => set({ name: e.target.value })} className={inputCls} placeholder="mis. Kebun Binatang" />
      </Field>
      <div>
        <p className="mb-1.5 text-sm font-bold">Ikon</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {SUB_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => set({ emoji: em })}
              className={`grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-lg ${s.emoji === em ? "bg-buttercup/60 ring-2 ring-navy" : "hover:bg-mist"}`}
            >
              {em}
            </button>
          ))}
          <input value={s.emoji} onChange={(e) => set({ emoji: e.target.value })} className={`${inputCls} w-16 text-center`} aria-label="Emoji lain" maxLength={4} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Urutan" hint="Angka kecil tampil lebih atas.">
          <input type="number" value={s.sort_order} onChange={(e) => set({ sort_order: Number(e.target.value) })} className={inputCls} />
        </Field>
        <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-line p-2.5">
          <input type="checkbox" checked={s.is_active} onChange={(e) => set({ is_active: e.target.checked })} className="h-5 w-5 accent-[#FF8A3D]" />
          <span className="text-sm font-bold">Tampil di menu</span>
        </label>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
      <div className="flex gap-2">
        {s.id && (
          <Button variant="danger" onClick={() => void remove()} disabled={busy}>
            <Trash2 size={15} /> Hapus
          </Button>
        )}
        <Button type="submit" disabled={busy} className="flex-1">
          {busy ? "Menyimpan…" : "Simpan"}
        </Button>
      </div>
    </form>
  );
}

function CategoryForm({ initial, nextOrder, onDone }: { initial: CategoryRow | null; nextOrder: number; onDone: () => void }) {
  const [c, setC] = useState<CategoryRow>(
    initial ?? { slug: "", name: "", icon: "Sparkles", engine: "drawing", color: COLORS[0], sort_order: nextOrder, is_active: true },
  );
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<CategoryRow>) => setC((x) => ({ ...x, ...patch }));

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await repo.saveCategory({ ...c, slug: slugify(c.slug) }, initial?.slug);
          onDone();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Gagal menyimpan");
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama di menu">
          <input required value={c.name} onChange={(e) => set({ name: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })} className={inputCls} placeholder="mis. Berhitung" />
        </Field>
        <Field label="Slug (URL)">
          <input required value={c.slug} onChange={(e) => { setSlugTouched(true); set({ slug: e.target.value }); }} className={inputCls} />
        </Field>
      </div>
      <Field label="Jenis aktivitas" hint="Menentukan alat yang dipakai anak saat membuka konten di kategori ini.">
        <select value={c.engine} onChange={(e) => set({ engine: e.target.value as Engine })} className={inputCls}>
          {(Object.keys(ENGINE_LABEL) as Engine[]).map((k) => (
            <option key={k} value={k}>
              {ENGINE_LABEL[k]}
            </option>
          ))}
        </select>
      </Field>
      <div>
        <p className="mb-1.5 text-sm font-bold">Ikon</p>
        <div className="flex flex-wrap gap-1.5">
          {Object.keys(CATEGORY_ICONS).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => set({ icon: name })}
              aria-label={name}
              className={`grid h-10 w-10 cursor-pointer place-items-center rounded-xl border ${c.icon === name ? "border-navy bg-navy text-white" : "border-line hover:bg-mist"}`}
            >
              <CategoryIcon name={name} />
            </button>
          ))}
        </div>
      </div>
      <Field label="Foto kartu (opsional)" hint="Rasio 1:1 (persegi), mis. 600×600 px. Menggantikan ikon di kartu menu beranda.">
        <AssetInput value={c.image_url ?? ""} onChange={(url) => set({ image_url: url })} folder="categories" accept="image/*" />
      </Field>
      <div>
        <p className="mb-1.5 text-sm font-bold">Warna</p>
        <div className="flex flex-wrap gap-1.5">
          {COLORS.map((col) => (
            <button key={col} type="button" aria-label={col} onClick={() => set({ color: col })} className={`h-8 w-8 cursor-pointer rounded-full ${c.color === col ? "ring-2 ring-navy ring-offset-2" : ""}`} style={{ background: col }} />
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Urutan" hint="Angka kecil tampil lebih atas.">
          <input type="number" value={c.sort_order} onChange={(e) => set({ sort_order: Number(e.target.value) })} className={inputCls} />
        </Field>
        <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-line p-2.5">
          <input type="checkbox" checked={c.is_active} onChange={(e) => set({ is_active: e.target.checked })} className="h-5 w-5 accent-[#FF8A3D]" />
          <span className="text-sm font-bold">Tampil di menu</span>
        </label>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? "Menyimpan…" : "Simpan kategori"}
      </Button>
    </form>
  );
}
