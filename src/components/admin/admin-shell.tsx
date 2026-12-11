"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, CalendarDays, FileImage, FolderTree, LayoutDashboard, ShieldAlert, Users } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { repo } from "@/lib/repo";
import { Avatar } from "../app-shell";
import { ButtonLink, Logo, Spinner } from "../ui";

const NAV = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/admin/konten", label: "Konten", icon: FileImage },
  { href: "/admin/kategori", label: "Kategori menu", icon: FolderTree },
  { href: "/admin/tema", label: "Tema mingguan", icon: CalendarDays },
  { href: "/admin/pengguna", label: "Pengguna", icon: Users },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !profile) router.replace(`/masuk?next=${encodeURIComponent(pathname)}`);
  }, [loading, profile, pathname, router]);

  if (loading || !profile) {
    return (
      <div className="grid min-h-screen flex-1 place-items-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (profile.role !== "admin") {
    return (
      <div className="mx-auto mt-24 max-w-sm px-6 text-center">
        <ShieldAlert size={40} className="mx-auto text-berry" />
        <h1 className="mt-3 font-display text-2xl font-semibold">Akses ditolak</h1>
        <p className="mt-1 text-sm text-muted">Halaman ini khusus admin.</p>
        <ButtonLink href="/dunia" className="mt-5">Kembali ke aplikasi</ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-1 bg-[#F7F9FC]">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-white md:flex">
        <div className="flex h-14 items-center border-b border-line px-4">
          <Logo />
        </div>
        <p className="px-5 pb-1 pt-4 text-[11px] font-extrabold uppercase tracking-wider text-muted">Admin</p>
        <nav className="flex-1 px-3">
          {NAV.map((n) => {
            const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`mb-0.5 flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-bold ${active ? "bg-navy text-white" : "text-navy hover:bg-mist"}`}
              >
                <n.icon size={18} /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-line p-3">
          <Link href="/dunia" className="mb-3 flex h-9 items-center gap-2 rounded-lg px-2 text-sm font-bold text-muted hover:bg-mist hover:text-navy">
            <ArrowLeft size={16} /> Ke aplikasi anak
          </Link>
          <div className="flex items-center gap-2.5 px-1">
            <Avatar profile={profile} size={32} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{profile.full_name}</p>
              <p className="truncate text-xs text-muted">{profile.email}</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* nav ringkas untuk layar kecil */}
        <div className="flex gap-1 overflow-x-auto border-b border-line bg-white p-2 md:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-bold ${pathname === n.href ? "bg-navy text-white" : "hover:bg-mist"}`}>
              {n.label}
            </Link>
          ))}
        </div>
        {repo.mode === "demo" && (
          <div className="border-b border-turquoise/30 bg-turquoise/10 px-6 py-2 text-xs font-bold text-navy">
            Mode demo — perubahan disimpan di browser ini. Hubungkan Supabase untuk data nyata.
          </div>
        )}
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-semibold">{title}</h1>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}
