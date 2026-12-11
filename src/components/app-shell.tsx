"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronDown,
  Home,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { CatalogProvider, useCatalog } from "@/lib/catalog";
import { useSettings } from "@/lib/settings";
import { isPremiumProfile, type CategoryRow, type Profile } from "@/lib/types";
import { CategoryIcon } from "./category-icon";
import { ScreenTimeGuard } from "./screen-time";
import { Badge, Logo, Spinner } from "./ui";

export function AppShell({ children }: { children: React.ReactNode }) {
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

  return (
    <CatalogProvider>
      <Shell profile={profile}>{children}</Shell>
    </CatalogProvider>
  );
}

function Shell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const focusMode = pathname === "/dunia/main";
  const rail = collapsed || focusMode;

  useEffect(() => {
    // Tutup menu ponsel saat berpindah halaman
    queueMicrotask(() => setMobileOpen(false));
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-1">
      {/* Sidebar desktop */}
      <aside className={`sticky top-0 hidden h-screen shrink-0 border-r border-line bg-white transition-[width] duration-200 lg:block ${rail ? "w-[72px]" : "w-64"}`}>
        <SidebarContent profile={profile} rail={rail} onToggle={focusMode ? undefined : () => setCollapsed((c) => !c)} />
      </aside>

      {/* Sidebar ponsel/tablet */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">
            <button type="button" aria-label="Tutup menu" onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 grid h-8 w-8 cursor-pointer place-items-center rounded-lg hover:bg-mist">
              <X size={18} />
            </button>
            <SidebarContent profile={profile} rail={false} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setMobileOpen(true)} />
        <div className="flex-1">{children}</div>
      </div>
      <ScreenTimeGuard />
    </div>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { stars, muted, update } = useSettings();
  return (
    <header className="print-hide sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-cloud/90 px-4 backdrop-blur sm:px-6">
      <button type="button" onClick={onMenu} aria-label="Buka menu" className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg hover:bg-mist lg:hidden">
        <Menu size={20} />
      </button>
      <div className="lg:hidden">
        <Logo compact />
      </div>
      <div className="flex-1" />
      <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-buttercup/40 px-3 text-sm font-extrabold" title="Bintang terkumpul">
        ⭐ {stars}
      </span>
      <button
        type="button"
        onClick={() => update({ muted: !muted })}
        aria-label={muted ? "Nyalakan suara" : "Matikan suara"}
        className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-line bg-white hover:bg-mist"
      >
        {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
      </button>
    </header>
  );
}

function SidebarContent({ profile, rail, onToggle }: { profile: Profile; rail: boolean; onToggle?: () => void }) {
  const pathname = usePathname();
  const { categories, status } = useCatalog();
  const { signOut } = useAuth();
  const router = useRouter();
  const premium = isPremiumProfile(profile);

  return (
    <div className="flex h-full flex-col">
      <div className={`flex h-14 items-center border-b border-line ${rail ? "justify-center" : "justify-between px-4"}`}>
        <Logo compact={rail} />
        {onToggle && !rail && (
          <button type="button" onClick={onToggle} aria-label="Ciutkan sidebar" className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mist">
            <PanelLeftClose size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-3" aria-label="Menu utama">
        {rail && onToggle && (
          <button type="button" onClick={onToggle} aria-label="Lebarkan sidebar" className="mb-2 grid h-10 w-full cursor-pointer place-items-center rounded-xl text-muted hover:bg-mist">
            <PanelLeftOpen size={18} />
          </button>
        )}
        <NavItem href="/dunia" icon={<Home size={18} />} label="Beranda" active={pathname === "/dunia"} rail={rail} />

        {!rail && <p className="mb-1 mt-5 px-3 text-[11px] font-extrabold uppercase tracking-wider text-muted">Aktivitas</p>}
        {rail && <div className="my-3 h-px bg-line" />}
        {status === "loading" && !rail && <p className="px-3 py-2 text-sm text-muted">Memuat…</p>}
        {categories.map((c) => (
          <CategoryDropdown key={c.slug} category={c} rail={rail} />
        ))}

        {!rail && <p className="mb-1 mt-5 px-3 text-[11px] font-extrabold uppercase tracking-wider text-muted">Akun</p>}
        {rail && <div className="my-3 h-px bg-line" />}
        <NavItem href="/dunia/orang-tua" icon={<Users size={18} />} label="Panel Orang Tua" active={pathname === "/dunia/orang-tua"} rail={rail} />
        {profile.role === "admin" && <NavItem href="/admin" icon={<Shield size={18} />} label="Panel Admin" active={false} rail={rail} />}
      </nav>

      <div className={`border-t border-line p-3 ${rail ? "flex flex-col items-center gap-2" : ""}`}>
        {!rail && !premium && (
          <Link href="/dunia/orang-tua#langganan" className="mb-3 block rounded-xl bg-gradient-to-br from-tangerine to-berry p-3 text-white">
            <p className="text-sm font-extrabold">Buka semua konten</p>
            <p className="text-xs text-white/85">Upgrade ke Premium</p>
          </Link>
        )}
        <div className={`flex items-center gap-3 ${rail ? "flex-col" : ""}`}>
          <Avatar profile={profile} />
          {!rail && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{profile.full_name || profile.email}</p>
              <Badge tone={premium ? "premium" : "muted"}>{profile.role === "admin" ? "Admin" : premium ? "Premium" : "Gratis"}</Badge>
            </div>
          )}
          <button
            type="button"
            aria-label="Keluar"
            title="Keluar"
            onClick={async () => {
              await signOut();
              router.replace("/masuk");
            }}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mist hover:text-navy"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function Avatar({ profile, size = 36 }: { profile: Profile; size?: number }) {
  const initial = (profile.full_name || profile.email || "?").trim().charAt(0).toUpperCase();
  if (profile.avatar_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={profile.avatar_url} alt="" width={size} height={size} className="shrink-0 rounded-full" referrerPolicy="no-referrer" />;
  }
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-turquoise font-bold text-white" style={{ width: size, height: size }}>
      {initial}
    </span>
  );
}

function NavItem({ href, icon, label, active, rail }: { href: string; icon: React.ReactNode; label: string; active: boolean; rail: boolean }) {
  return (
    <Link
      href={href}
      title={rail ? label : undefined}
      aria-current={active ? "page" : undefined}
      className={`mb-0.5 flex h-10 items-center gap-3 rounded-xl text-sm font-bold transition ${rail ? "justify-center" : "px-3"} ${
        active ? "bg-tangerine/10 text-tangerine-600" : "text-navy hover:bg-mist"
      }`}
    >
      {icon}
      {!rail && label}
    </Link>
  );
}

function CategoryDropdown({ category, rail }: { category: CategoryRow; rail: boolean }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const { themes, cards } = useCatalog();
  const activeCat = pathname === "/dunia/kategori" && params.get("k") === category.slug;
  const activeTheme = activeCat ? params.get("t") : null;
  const [open, setOpen] = useState(activeCat);

  const inCat = cards.filter((c) => c.category === category.slug);
  const themeList = themes.filter((t) => inCat.some((c) => c.theme_slug === t.slug));
  const href = `/dunia/kategori?k=${encodeURIComponent(category.slug)}`;

  const icon = (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-white" style={{ background: category.color }}>
      <CategoryIcon name={category.icon} size={15} />
    </span>
  );

  if (rail) {
    return (
      <Link href={href} title={category.name} className={`mb-0.5 flex h-10 items-center justify-center rounded-xl ${activeCat ? "bg-mist" : "hover:bg-mist"}`}>
        {icon}
      </Link>
    );
  }

  return (
    <div className="mb-0.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex h-10 w-full cursor-pointer items-center gap-3 rounded-xl px-2 text-left text-sm font-bold transition ${activeCat ? "bg-mist" : "hover:bg-mist"}`}
      >
        {icon}
        <span className="flex-1 truncate">{category.name}</span>
        <span className="text-xs font-bold text-muted">{inCat.length}</span>
        <ChevronDown size={16} className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="ml-[22px] mt-0.5 border-l border-line pl-3">
          <SubLink href={href} label="Semua" active={activeCat && !activeTheme} />
          {themeList.map((t) => (
            <SubLink key={t.slug} href={`${href}&t=${encodeURIComponent(t.slug)}`} label={`${t.emoji} ${t.title}`} active={activeTheme === t.slug} />
          ))}
        </div>
      )}
    </div>
  );
}

function SubLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link href={href} className={`block truncate rounded-lg px-2 py-1.5 text-[13px] font-semibold ${active ? "bg-tangerine/10 text-tangerine-600" : "text-muted hover:bg-mist hover:text-navy"}`}>
      {label}
    </Link>
  );
}
