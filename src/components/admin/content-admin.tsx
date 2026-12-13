"use client";

import { useEffect, useState } from "react";
import { Crown, Eye, Gift, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useConfirm } from "@/lib/confirm";
import { repo } from "@/lib/repo";
import { weekStart, type Activity, type CategoryRow, type FreePick } from "@/lib/types";
import { Badge, Button, Modal, Spinner, Thumb, inputCls } from "../ui";
import { PageHeader } from "./admin-shell";
import { formatDate, useAdminData } from "./admin-utils";
import { ContentEditor } from "./content-editor";

const loadContent = async () => {
  const [activities, categories, subcategories, themes, picks] = await Promise.all([
    repo.adminListActivities(),
    repo.listCategories(true),
    repo.listSubcategories(true),
    repo.listThemes(true),
    repo.listFreePicks(),
  ]);
  return { activities, categories, subcategories, themes, picks, now: Date.now() };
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
  const thisWeek = weekStart(new Date(data.now));
  const freeNow = new Set(data.picks.filter((p) => p.week_start === thisWeek).map((p) => p.activity_id));
  const isFree = (a: Activity) => !!a.always_free || freeNow.has(a.id);
  const byOthers = data.activities
    .filter((a) => !stat || (stat === "live") === isLive(a))
    .filter((a) => !plan || (plan === "free") === isFree(a))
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

      <FreePicks activities={data.activities} categories={data.categories} picks={data.picks} now={data.now} onChange={reload} />

      <section className="surface mb-4 space-y-4 rounded-2xl p-4" aria-label="Filter konten">
        {/* Cari + ringkasan hasil */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-3 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul konten…" className={`${inputCls} pl-9`} />
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="whitespace-nowrap text-sm font-bold">
              {rows.length} <span className="font-semibold text-muted">dari {data.activities.length} konten</span>
            </span>
            {active > 0 && (
              <button type="button" onClick={resetFilters} className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl px-3 text-sm font-bold text-tangerine hover:bg-tangerine/10">
                <X size={14} /> Hapus filter ({active})
              </button>
            )}
          </div>
        </div>

        {/* Kategori: chip berjejer, turun ke baris berikutnya bila penuh */}
        <div>
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted">Kategori</p>
          <div role="group" aria-label="Kategori" className="flex flex-wrap gap-2">
            <Chip on={!cat} onClick={() => setCat("")} count={byOthers.length}>
              Semua
            </Chip>
            {data.categories.map((c) => (
              <Chip key={c.slug} on={cat === c.slug} onClick={() => setCat(cat === c.slug ? "" : c.slug)} count={byOthers.filter((a) => a.category === c.slug).length} dot={c.color}>
                {c.name}
              </Chip>
            ))}
          </div>
        </div>

        {/* Filter lain: kolom sejajar */}
        <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2 xl:grid-cols-4">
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
                {v === "premium" && <Crown size={12} className="shrink-0 text-tangerine" />}
                {l}
              </Seg>
            ))}
          </Group>
          <Group label="Usia">
            {(
              [
                ["", "Semua"],
                ["3-5", "3–5"],
                ["6-9", "6–9"],
                ["all", "Umum"],
              ] as const
            ).map(([v, l]) => (
              <Seg key={v} on={age === v} onClick={() => setAge(v)}>
                {l}
              </Seg>
            ))}
          </Group>
          <label className="block min-w-0">
            <span className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-muted">Tema</span>
            <select value={theme} onChange={(e) => setTheme(e.target.value)} className={`${inputCls} h-10 w-full`}>
              <option value="">Semua tema</option>
              <option value="-">Tanpa tema</option>
              {data.themes.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.emoji} {t.title}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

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
                    <span className="truncate">{a.title}</span> <AccessMark a={a} freeNow={freeNow} />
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
                          {a.title} <AccessMark a={a} freeNow={freeNow} />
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

function Chip({ on, onClick, count, dot, children }: { on: boolean; onClick: () => void; count: number; dot?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex h-9 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-sm font-bold transition ${
        on ? "border-navy bg-navy text-white shadow-sm" : "border-line bg-white text-navy hover:border-navy/40 hover:bg-mist/50"
      }`}
    >
      {dot && <span className="h-2.5 w-2.5 rounded-full ring-2 ring-white/70" style={{ background: dot }} />}
      {children}
      <span className={`min-w-5 rounded-full px-1.5 text-center text-[11px] tabular-nums ${on ? "bg-white/20 text-white" : "bg-mist text-muted"}`}>{count}</span>
    </button>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="min-w-0">
      <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted">{label}</p>
      <div className="flex h-10 gap-1 rounded-xl bg-mist p-1">{children}</div>
    </div>
  );
}

function Seg({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 text-[13px] font-bold transition ${on ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy"}`}
    >
      {children}
    </button>
  );
}

function AccessMark({ a, freeNow }: { a: Activity; freeNow: Set<string> }) {
  if (freeNow.has(a.id))
    return (
      <span title="Gratis pekan ini" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-mint/15 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
        <Gift size={11} /> Gratis pekan ini
      </span>
    );
  if (a.always_free)
    return (
      <span title="Selalu gratis" className="shrink-0 rounded-full bg-mist px-1.5 py-0.5 text-[10px] font-extrabold text-muted">
        Selalu gratis
      </span>
    );
  return <Crown size={14} aria-label="Premium" className="shrink-0 text-tangerine" />;
}

const fmtWeek = (w: string) => {
  const d = new Date(`${w}T00:00:00+07:00`);
  const end = new Date(d.getTime() + 6 * 864e5);
  const f = (x: Date) => x.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
  return `${f(d)} – ${f(end)}`;
};

/** Admin memilih 1 konten gratis per kategori untuk akun Gratis, per pekan (Senin–Minggu WIB) */
function FreePicks({
  activities,
  categories,
  picks,
  now,
  onChange,
}: {
  activities: Activity[];
  categories: CategoryRow[];
  picks: FreePick[];
  now: number;
  onChange: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [k, setK] = useState(0);
  const { notify } = useConfirm();
  const weeks = [0, 1, 2].map((n) => weekStart(new Date(now + n * 7 * 864e5)));
  const week = weeks[k];
  const cats = categories.filter((c) => activities.some((a) => a.category === c.slug && !a.always_free));
  const pickOf = (w: string, cat: string) => picks.find((p) => p.week_start === w && p.category === cat)?.activity_id ?? "";
  const filled = (w: string) => cats.filter((c) => pickOf(w, c.slug)).length;
  const save = async (cat: string, id: string) => {
    setBusy(cat);
    try {
      await repo.setFreePick(week, cat, id || null);
      onChange();
    } catch (e) {
      await notify("Gagal menyimpan konten gratis", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };
  return (
    <section className="surface mb-4 rounded-2xl p-4" aria-label="Konten gratis pekanan">
      <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-mint/15 text-emerald-700">
            <Gift size={16} />
          </span>
          <div>
            <p className="font-bold leading-tight">Konten gratis pekanan</p>
            <p className="text-xs text-muted">Akun Gratis bisa memainkan 1 konten per kategori setiap pekan (Senin–Minggu). Pekan lalu otomatis terkunci lagi.</p>
          </div>
        </div>
        <div role="tablist" aria-label="Pilih pekan" className="flex shrink-0 gap-1 rounded-xl bg-mist p-1">
          {weeks.map((w, n) => (
            <button
              key={w}
              type="button"
              role="tab"
              aria-selected={k === n}
              onClick={() => setK(n)}
              className={`flex cursor-pointer flex-col items-start rounded-lg px-3 py-1 text-left transition ${k === n ? "bg-white shadow-sm" : "hover:bg-white/60"}`}
            >
              <span className="text-[13px] font-bold">{n === 0 ? "Pekan ini" : n === 1 ? "Pekan depan" : "2 pekan lagi"}</span>
              <span className="text-[11px] text-muted">
                {fmtWeek(w)} · {filled(w)}/{cats.length}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cats.map((c) => {
          const cur = pickOf(week, c.slug);
          return (
            <label key={c.slug} className={`block rounded-xl border p-3 ${cur ? "border-mint bg-mint/5" : "border-line"}`}>
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-muted">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} /> {c.name}
              </span>
              <select value={cur} disabled={busy === c.slug} onChange={(e) => save(c.slug, e.target.value)} className={`${inputCls} h-10 w-full`} aria-label={`Konten gratis ${c.name}, ${fmtWeek(week)}`}>
                <option value="">— Tidak ada —</option>
                {activities
                  .filter((a) => a.category === c.slug && !a.always_free)
                  .sort((a, b) => a.title.localeCompare(b.title))
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
              </select>
            </label>
          );
        })}
      </div>
    </section>
  );
}
