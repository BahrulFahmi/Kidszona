"use client";

import { useEffect, useState } from "react";
import { Crown, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useConfirm } from "@/lib/confirm";
import { repo } from "@/lib/repo";
import type { Activity } from "@/lib/types";
import { Badge, Button, Modal, Spinner, Thumb, inputCls } from "../ui";
import { PageHeader } from "./admin-shell";
import { formatDate, useAdminData } from "./admin-utils";
import { ContentEditor } from "./content-editor";

const loadContent = async () => {
  const [activities, categories, subcategories, themes] = await Promise.all([
    repo.adminListActivities(),
    repo.listCategories(true),
    repo.listSubcategories(true),
    repo.listThemes(true),
  ]);
  return { activities, categories, subcategories, themes, now: Date.now() };
};

export function ContentAdmin() {
  const { data, error, reload } = useAdminData(loadContent);
  const [editing, setEditing] = useState<Activity | "new" | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const { confirm, notify } = useConfirm();

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("baru")) queueMicrotask(() => setEditing("new"));
  }, []);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!data) return <Spinner />;

  const rows = data.activities
    .filter((a) => !cat || a.category === cat)
    .filter((a) => a.title.toLowerCase().includes(q.trim().toLowerCase()));

  const remove = async (a: Activity) => {
    const ok = await confirm({
      title: `Hapus "${a.title}"?`,
      message: "Konten dan file unggahannya akan dihapus permanen dan tidak bisa dikembalikan.",
      confirmLabel: "Hapus permanen",
      tone: "danger",
    });
    if (!ok) return;
    setBusyId(a.id);
    try {
      await repo.deleteActivity(a.id);
      reload();
    } catch (e) {
      await notify("Gagal menghapus konten", e instanceof Error ? e.message : undefined);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Konten"
        description="Tambah, ubah, dan jadwalkan aktivitas untuk anak."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus size={16} /> Konten baru
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-3 top-3 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul…" className={`${inputCls} pl-9`} />
        </div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={`${inputCls} w-auto`} aria-label="Filter kategori">
          <option value="">Semua kategori</option>
          {data.categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto surface rounded-2xl">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-line bg-mist/60 text-left text-xs font-extrabold uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3">Konten</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3">Tema</th>
              <th className="px-4 py-3">Usia</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((a) => {
              const live = Date.parse(a.publish_at) <= data.now;
              const category = data.categories.find((c) => c.slug === a.category);
              return (
                <tr key={a.id} className="hover:bg-mist/40">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <Thumb src={a.thumbnail_url} className="h-11 w-11 shrink-0 rounded-lg border border-line bg-mist p-0.5 text-2xl" />
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate font-bold">
                          {a.title} {a.is_premium && <Crown size={14} className="text-tangerine" />}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <span className="h-2 w-2 rounded-full" style={{ background: category?.color }} /> {category?.name ?? a.category}
                    </span>
                    {(() => {
                      const sub = data.subcategories.find((s) => s.id === a.subcategory_id);
                      return sub ? <p className="ml-3.5 text-xs text-muted">{sub.emoji} {sub.name}</p> : null;
                    })()}
                  </td>
                  <td className="px-4 py-2.5 text-muted">{data.themes.find((t) => t.slug === a.theme_slug)?.title ?? "—"}</td>
                  <td className="px-4 py-2.5">{a.age_group === "all" ? "Semua" : a.age_group}</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={live ? "success" : "warn"}>{live ? "Tayang" : "Terjadwal"}</Badge>
                    <p className="mt-0.5 text-[11px] text-muted">{formatDate(a.publish_at)}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(a)} aria-label={`Ubah ${a.title}`}>
                        <Pencil size={15} />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => remove(a)} disabled={busyId === a.id} aria-label={`Hapus ${a.title}`} className="text-red-600">
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted">
                  Tidak ada konten.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Konten baru" : "Ubah konten"} width="max-w-3xl">
        {editing !== null && (
          <ContentEditor
            initial={editing === "new" ? null : editing}
            categories={data.categories}
            subcategories={data.subcategories}
            themes={data.themes}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>
    </>
  );
}
