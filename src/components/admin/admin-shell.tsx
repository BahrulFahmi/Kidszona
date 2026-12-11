"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, CalendarDays, FileImage, FolderTree, LayoutDashboard, LogOut, ShieldAlert, Users } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase/client";
import { useConfirm } from "@/lib/confirm";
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
  const { profile, loading, signOut } = useAuth();
  const { confirmSignOut } = useConfirm();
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
    <div className="flex min-h-screen flex-1 bg-[radial-gradient(1200px_500px_at_100%_-10%,#FFE8D6_0%,transparent_60%),linear-gradient(#F7F9FC,#F2F5FA)]">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-gradient-to-b from-[#1D3557] to-[#14243D] text-white shadow-[8px_0_30px_-12px_rgba(20,36,61,.5)] md:flex">
        <div className="flex h-16 items-center px-4 [&_span.font-display]:text-white">
          <Logo />
        </div>
        <p className="px-5 pb-2 pt-3 text-[11px] font-extrabold uppercase tracking-[.18em] text-white/45">Panel Admin</p>
        <nav className="flex-1 px-3">
          {NAV.map((n) => {
            const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`mb-1 flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-bold transition ${active ? "bg-white text-navy shadow-lg shadow-black/20" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
              >
                <n.icon size={18} /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <Link href="/dunia" className="mb-3 flex h-9 items-center gap-2 rounded-lg px-2 text-sm font-bold text-white/70 hover:bg-white/10 hover:text-white">
            <ArrowLeft size={16} /> Ke aplikasi anak
          </Link>
          <div className="flex items-center gap-2.5 px-1">
            <Avatar profile={profile} size={32} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{profile.full_name}</p>
              <p className="truncate text-xs text-white/55">{profile.email}</p>
            </div>
            <button
              type="button"
              aria-label="Keluar dari akun"
              title="Keluar dari akun"
              onClick={() => void confirmSignOut(signOut)}
              className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* nav ringkas untuk layar kecil */}
        <div className="flex gap-1 overflow-x-auto border-b border-line bg-white/90 p-2 backdrop-blur md:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-bold ${pathname === n.href ? "bg-navy text-white" : "hover:bg-mist"}`}>
              {n.label}
            </Link>
          ))}
          <button type="button" onClick={() => void confirmSignOut(signOut)} className="ml-auto shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-sm font-bold text-red-600 hover:bg-red-50">
            Keluar
          </button>
        </div>
        {repo.mode === "demo" && (
          <div className="border-b border-turquoise/30 bg-turquoise/10 px-6 py-2 text-xs font-bold text-navy">
            Mode demo — perubahan disimpan di browser ini. Hubungkan Supabase untuk data nyata.
          </div>
        )}
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {!supabaseConfigured && (
            <p className="mb-4 rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900">
              Mode demo: data hanya tersimpan di browser ini, tidak ke Supabase.
            </p>
          )}
          {children}
        </main>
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
