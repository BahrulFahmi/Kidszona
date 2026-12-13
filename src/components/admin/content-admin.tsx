"use client";

import { useEffect, useState } from "react";
import { Crown, Eye, Pencil, Plus, Search, Trash2, X } from "lucide-react";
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

// Buka di tab baru seperti yang dilihat anak. Konten terjadwal belum bisa dibuka anak.
function PreviewBtn({ a, live, wide }: { a: Activity; live: boolean; wide?: boolean }) {
  return (
    live ? (
      <a
        href={`/dunia/main?id=${encodeURIComponent(a.id)}`}
        target="_blank"
        rel="noopener"
        title="Lihat sebagai anak"
        aria-label={`Lihat ${a.title} sebagai anak`}
        className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-bold text-navy transition hover:bg-mist ${wide ? "flex-1 border-2 border-line" : ""}`}
      >
        <Eye size={15} /> {wide && "Lihat sebagai anak"}
      </a>
    ) : (
      <span title="Belum tayang, anak belum bisa membukanya" className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-bold text-muted/60 ${wide ? "flex-1 border-2 border-dashed border-line" : ""}`}>
        <Eye size={15} /> {wide && "Belum tayang"}
      </span>
    )
  );
}

export function ContentAdmin() {
  const { data, error, reload } = useAdminData(loadContent);
  const [editing, setEditing] = useState<Activity | "new" | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [stat, setStat] = useState<"" | "live" | "scheduled">("");
  const [plan, setPlan] = useState<"" | "free" | "premium">("");
  const [age, setAge] = useState<"" | "3-5" | "6-9" | "all">("");
  const [theme, setTheme] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const { confirm, notify } = useConfirm();

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("baru")) queueMicrotask(() => setEditing("new"));
  }, []);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!data) return <Spinner />;

  const isLive = (a: Activity) => Date.parse(a.publish_at) <= data.now;
  const byOthers = data.activities
    .filter((a) => !stat || (stat === "live") === isLive(a))
    .filter((a) => !plan || (plan === "premium") === a.is_premium)
    .filter((a) => !age || a.age_group === age)
    .filter((a) => !theme || (theme === "-" ? !a.theme_slug : a.theme_slug === theme))
    .filter((a) => a.title.toLowerCase().includes(q.trim().toLowerCase()));
  const rows = byOthers.filter((a) => !cat || a.category === cat);
  const active = [cat, stat, plan, age, theme, q.trim()].filter(Boolean).length;
  const resetFilters = () => {
    setCat("");
    setStat("");
    setPlan("");
    setAge("");
    setTheme("");
    setQ("");
  };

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

      <div className="mb-4 space-y-3">
        {/* Baris 1: cari + kategori berjejer (geser ke samping di layar sempit) */}
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative w-full shrink-0 lg:w-64">
            <Search size={16} className="absolute left-3 top-3 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul…" className={`${inputCls} pl-9`} />
          </div>
          <ChipRow label="Kategori">
            <Chip on={!cat} onClick={() => setCat("")} count={byOthers.length}>
              Semua
            </Chip>
            {data.categories.map((c) => (
              <Chip key={c.slug} on={cat === c.slug} onClick={() => setCat(cat === c.slug ? "" : c.slug)} count={byOthers.filter((a) => a.category === c.slug).length} dot={c.color}>
                {c.name}
              </Chip>
            ))}
          </ChipRow>
        </div>

        {/* Baris 2: status, paket, usia, tema */}
        <ChipRow label="Filter lain">
          <Group label="Status">
            {(
              [
                ["", "Semua"],
                ["live", "Tayang"],
                ["scheduled", "Terjadwal"],
              ] as const
            ).map(([v, l]) => (
              <Seg key={v} on={stat === v} onClick={() => setStat(v)}>
                {l}
              </Seg>
            ))}
          </Group>
          <Group label="Paket">
            {(
              [
                ["", "Semua"],
                ["free", "Gratis"],
                ["premium", "Premium"],
              ] as const
            ).map(([v, l]) => (
              <Seg key={v} on={plan === v} onClick={() => setPlan(v)}>
                {v === "premium" && <Crown size={12} className="text-tangerine" />} {l}
              </Seg>
            ))}
          </Group>
          <Group label="Usia">
            {(
              [
                ["", "Semua"],
                ["3-5", "3–5"],
                ["6-9", "6–9"],
                ["all", "Semua usia"],
              ] as const
            ).map(([v, l]) => (
              <Seg key={v} on={age === v} onClick={() => setAge(v)}>
                {l}
              </Seg>
            ))}
          </Group>
          <label className="flex shrink-0 items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-muted">
            Tema
            <select value={theme} onChange={(e) => setTheme(e.target.value)} className={`${inputCls} h-9 w-auto py-0 text-sm normal-case tracking-normal`}>
              <option value="">Semua tema</option>
              <option value="-">Tanpa tema</option>
              {data.themes.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.emoji} {t.title}
                </option>
              ))}
            </select>
          </label>
        </ChipRow>

        <div className="flex items-center gap-3 text-sm">
          <span className="font-bold">{rows.length} konten</span>
          {active > 0 && (
            <button type="button" onClick={resetFilters} className="inline-flex cursor-pointer items-center gap-1 font-bold text-tangerine hover:underline">
              <X size={14} /> Hapus filter ({active})
            </button>
          )}
        </div>
      </div>

      <ul className="grid gap-3 md:hidden">
        {rows.map((a) => {
          const live = Date.parse(a.publish_at) <= data.now;
          const category = data.categories.find((c) => c.slug === a.category);
          const sub = data.subcategories.find((x) => x.id === a.subcategory_id);
          return (
            <li key={a.id} className="surface rounded-2xl p-3">
              <div className="flex gap-3">
                <Thumb src={a.thumbnail_url} className="h-16 w-16 shrink-0 rounded-xl border border-line bg-mist p-0.5 text-3xl" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-bold leading-tight">
                    <span className="truncate">{a.title}</span> {a.is_premium && <Crown size={14} className="shrink-0 text-tangerine" />}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: category?.color }} />
                    <span className="truncate">
                      {category?.name ?? a.category}
                      {sub && ` · ${sub.emoji} ${sub.name}`}
                    </span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
                    <Badge tone={live ? "success" : "warn"}>{live ? "Tayang" : "Terjadwal"}</Badge>
                    <span>{formatDate(a.publish_at)}</span>
                    <span>· {a.age_group === "all" ? "Semua usia" : `${a.age_group} th`}</span>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex gap-1.5 border-t border-line pt-3">
                <PreviewBtn a={a} live={live} wide />
                <Button variant="secondary" size="sm" onClick={() => setEditing(a)} aria-label={`Ubah ${a.title}`}>
                  <Pencil size={15} /> Ubah
                </Button>
                <Button variant="ghost" size="sm" onClick={() => remove(a)} disabled={busyId === a.id} aria-label={`Hapus ${a.title}`} className="text-red-600">
                  <Trash2 size={15} />
                </Button>
              </div>
            </li>
          );
        })}
        {rows.length === 0 && <li className="surface rounded-2xl px-4 py-10 text-center text-muted">Tidak ada konten.</li>}
      </ul>

      <div className="hidden overflow-x-auto surface rounded-2xl md:block">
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
                      <PreviewBtn a={a} live={live} />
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

/** Baris filter berjejer ke samping; di layar sempit bisa digeser */
function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="-mx-4 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:thin] sm:mx-0 sm:px-0">
      {children}
    </div>
  );
}

function Chip({ on, onClick, count, dot, children }: { on: boolean; onClick: () => void; count: number; dot?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3 text-sm font-bold transition ${
        on ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/40"
      }`}
    >
      {dot && <span className="h-2.5 w-2.5 rounded-full" style={{ background: dot }} />}
      {children}
      <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${on ? "bg-white/20" : "bg-mist text-muted"}`}>{count}</span>
    </button>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-2 pr-3">
      <span className="text-xs font-extrabold uppercase tracking-wider text-muted">{label}</span>
      <div className="inline-flex gap-0.5 rounded-xl bg-mist p-1">{children}</div>
    </div>
  );
}

function Seg({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[13px] font-bold transition ${on ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy"}`}
    >
      {children}
    </button>
  );
}
