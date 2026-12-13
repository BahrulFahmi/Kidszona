"use client";

import Link from "next/link";
import { CalendarClock, Crown, FileImage, FolderTree, Plus, Users } from "lucide-react";
import { repo } from "@/lib/repo";
import { Badge, ButtonLink, Panel, Spinner, Thumb } from "../ui";
import { PageHeader } from "./admin-shell";
import { StoragePanel } from "./storage-panel";
import { formatDate, useAdminData } from "./admin-utils";

const loadOverview = async () => {
  const [activities, categories, themes, users] = await Promise.all([
    repo.adminListActivities(),
    repo.listCategories(true),
    repo.listThemes(true),
    repo.listUsers(),
  ]);
  return { activities, categories, themes, users, now: Date.now() };
};

export function AdminOverview() {
  const { data, error } = useAdminData(loadOverview);
  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!data) return <Spinner />;

  const scheduled = data.activities.filter((a) => Date.parse(a.publish_at) > data.now);
  const premiumUsers = data.users.filter((u) => u.plan === "premium").length;
  const upcomingThemes = data.themes.filter((t) => Date.parse(t.publish_at) > data.now).sort((a, b) => Date.parse(a.publish_at) - Date.parse(b.publish_at));

  return (
    <>
      <PageHeader title="Ringkasan" description="Kondisi konten dan pengguna saat ini." actions={<ButtonLink href="/admin/konten?baru=1"><Plus size={16} /> Konten baru</ButtonLink>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat href="/admin/konten" icon={<FileImage size={18} />} label="Total konten" value={data.activities.length} sub={`${scheduled.length} terjadwal`} />
        <Stat href="/admin/kategori" icon={<FolderTree size={18} />} label="Kategori menu" value={data.categories.length} sub={`${data.categories.filter((c) => c.is_active).length} aktif`} />
        <Stat href="/admin/tema" icon={<CalendarClock size={18} />} label="Tema" value={data.themes.length} sub={`${upcomingThemes.length} akan tayang`} />
        <Stat href="/admin/pengguna" icon={<Users size={18} />} label="Pengguna" value={data.users.length} sub={`${premiumUsers} premium`} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Jadwal tayang berikutnya" description="Tema & konten yang akan muncul otomatis.">
          {upcomingThemes.length === 0 && scheduled.length === 0 ? (
            <p className="text-sm text-muted">Belum ada yang dijadwalkan. Siapkan tema untuk pekan depan.</p>
          ) : (
            <ul className="divide-y divide-line">
              {upcomingThemes.map((t) => (
                <li key={t.slug} className="flex items-center gap-3 py-2.5">
                  <span className="text-2xl">{t.emoji}</span>
                  <div className="flex-1">
                    <p className="text-sm font-bold">{t.title}</p>
                    <p className="text-xs text-muted">{formatDate(t.publish_at)}</p>
                  </div>
                  <Badge tone="warn">Tema</Badge>
                </li>
              ))}
              {scheduled.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-2.5">
                  <Thumb src={a.thumbnail_url} className="h-9 w-9 rounded-lg bg-mist text-xl" />
                  <div className="flex-1">
                    <p className="text-sm font-bold">{a.title}</p>
                    <p className="text-xs text-muted">{formatDate(a.publish_at)}</p>
                  </div>
                  <Badge>Konten</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Konten terbaru" actions={<Link href="/admin/konten" className="text-sm font-bold text-tangerine">Lihat semua</Link>}>
          <ul className="divide-y divide-line">
            {data.activities.slice(0, 7).map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-2.5">
                <Thumb src={a.thumbnail_url} className="h-9 w-9 rounded-lg bg-mist text-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{a.title}</p>
                  <p className="text-xs text-muted">{data.categories.find((c) => c.slug === a.category)?.name ?? a.category}</p>
                </div>
                {!a.always_free && <Crown size={15} className="text-tangerine" />}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <div className="mt-5">
        <StoragePanel />
      </div>
    </>
  );
}

function Stat({ href, icon, label, value, sub }: { href: string; icon: React.ReactNode; label: string; value: number; sub: string }) {
  return (
    <Link href={href} className="card-lift surface rounded-2xl p-4">
      <div className="flex items-center gap-2 text-muted">
        {icon}
        <span className="text-xs font-extrabold uppercase tracking-wider">{label}</span>
      </div>
      <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
      <p className="text-xs text-muted">{sub}</p>
    </Link>
  );
}
