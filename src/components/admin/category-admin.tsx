"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { repo } from "@/lib/repo";
import { ENGINE_LABEL, type CategoryRow, type Engine } from "@/lib/types";
import { CATEGORY_ICONS, CategoryIcon } from "../category-icon";
import { Badge, Button, Field, Modal, Spinner, inputCls } from "../ui";
import { PageHeader } from "./admin-shell";
import { slugify, useAdminData } from "./admin-utils";

const loadCategories = async () => {
  const [categories, activities] = await Promise.all([repo.listCategories(true), repo.adminListActivities()]);
  return { categories, activities };
};

const COLORS = ["#2EC4B6", "#FF5D8F", "#8338EC", "#FF8A3D", "#52B788", "#3A86FF", "#E63946", "#1D3557"];

export function CategoryAdmin() {
  const { data, error, reload } = useAdminData(loadCategories);
  const [editing, setEditing] = useState<CategoryRow | "new" | null>(null);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!data) return <Spinner />;

  const remove = async (c: CategoryRow) => {
    if (!confirm(`Hapus kategori "${c.name}"?`)) return;
    try {
      await repo.deleteCategory(c.slug);
      reload();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Gagal menghapus. Pindahkan/hapus kontennya terlebih dahulu.");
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
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.categories.map((c) => {
          const count = data.activities.filter((a) => a.category === c.slug).length;
          return (
            <div key={c.slug} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white" style={{ background: c.color }}>
                <CategoryIcon name={c.icon} size={20} />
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
          );
        })}
      </div>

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
