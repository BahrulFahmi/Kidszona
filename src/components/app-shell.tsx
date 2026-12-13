"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, Lock, Shield, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { CatalogProvider, useCatalog } from "@/lib/catalog";
import { GuardedLink, useConfirm } from "@/lib/confirm";
import { useStars } from "@/lib/stars";
import { useSettings } from "@/lib/settings";
import { play } from "@/lib/sound";
import { isYearlyProfile, type Profile } from "@/lib/types";
import { ScreenTimeGuard } from "./screen-time";
import { Spinner } from "./ui";
import { EngineIcon, type IconName } from "./engine-icon";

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
  const inActivity = pathname === "/dunia/main";
  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <TopBar profile={profile} />
      <div className={`flex-1 ${inActivity ? "" : "pb-28"}`}>{children}</div>
      {!inActivity && <BottomDock />}
      <ScreenTimeGuard />
    </div>
  );
}

/** Tombol kembali jingga di kiri atas saat membuka aktivitas */
function BackButton() {
  const { leaveTo } = useConfirm();
  const { cards } = useCatalog();
  const id = useSearchParams().get("id");
  const card = cards.find((c) => c.id === id);
  const href = card
    ? `/dunia/kategori?k=${encodeURIComponent(card.category)}${card.subcategory_id ? `&s=${encodeURIComponent(card.subcategory_id)}` : ""}`
    : "/dunia";
  return (
    <button type="button" onClick={() => leaveTo(href)} aria-label="Kembali" title="Kembali" className="btn3d btn-orange grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-2xl">
      <ArrowLeft size={26} strokeWidth={3} />
    </button>
  );
}

function TopBar({ profile }: { profile: Profile }) {
  const { muted, update } = useSettings();
  const { stars } = useStars();
  const pathname = usePathname();
  const inActivity = pathname === "/dunia/main";
  return (
    <header className="print-hide sticky top-0 z-30 px-3 pt-3 sm:px-5">
      <div className="chunk flex h-16 items-center gap-2 rounded-[22px] px-2.5 sm:gap-3 sm:px-4">
        {inActivity && <BackButton />}
        <KidLogo compact={inActivity} />
        <div className="flex-1" />
        <span className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#FFF1C7] px-3.5 font-display text-xl font-semibold" title="Bintang terkumpul">
          <span aria-hidden>⭐</span> {stars}
        </span>
        {isYearlyProfile(profile) && (
          <span
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-[#E9B949] bg-gradient-to-b from-[#FFF6D6] to-[#FFE08A] px-2.5 font-display text-[15px] font-semibold text-navy shadow-[0_2px_0_#C9962B]"
            title="Lencana Sahabat Kidszona — Premium Tahunan"
          >
            <span aria-hidden className="text-xl">🏅</span>
            <span className="hidden lg:inline">Sahabat Kidszona</span>
          </span>
        )}
        <GuardedLink href="/dunia/karyaku" className={`btn3d btn-white hidden h-11 items-center gap-2 rounded-2xl px-4 text-[15px] md:inline-flex ${pathname === "/dunia/karyaku" ? "!bg-[#E6F7F5]" : ""}`}>
          <span aria-hidden>🧺</span> Galeri Karya
        </GuardedLink>
        <button
          type="button"
          onClick={() => update({ muted: !muted })}
          aria-label={muted ? "Nyalakan suara" : "Matikan suara"}
          className="btn3d btn-white grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-2xl"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
        {profile.role === "admin" && (
          <GuardedLink href="/admin" aria-label="Panel Admin" title="Panel Admin" className="btn3d btn-white hidden h-11 w-11 place-items-center rounded-2xl sm:grid">
            <Shield size={19} />
          </GuardedLink>
        )}
        <GuardedLink href="/dunia/orang-tua" title="Untuk Orang Tua" className="btn3d btn-sun inline-flex h-11 items-center gap-2 rounded-2xl px-3 text-[15px] sm:px-4">
          <span className="hidden lg:inline">Untuk Orang Tua</span>
          <Lock size={18} strokeWidth={2.6} />
        </GuardedLink>
      </div>
    </header>
  );
}

function KidLogo({ compact }: { compact: boolean }) {
  return (
    <GuardedLink href="/dunia" className="flex min-w-0 items-center gap-2">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#DDF5F1] text-[28px] leading-none" aria-hidden>
        🦖
      </span>
      <span className={`truncate font-display text-[22px] font-semibold leading-none text-navy ${compact ? "hidden xl:block" : "hidden sm:block"}`}>
        <span className="text-berry">Kids</span><span className="text-turquoise">zona</span>
      </span>
    </GuardedLink>
  );
}

/** Dock bawah: ikon besar bergambar, satu ketukan langsung ke kegiatan */
function BottomDock() {
  const pathname = usePathname();
  const params = useSearchParams();
  const { categories } = useCatalog();
  const activeCat = pathname === "/dunia/kategori" ? params.get("k") : null;
  const items = [
    { href: "/dunia", icon: "home" as IconName, label: "Beranda", active: pathname === "/dunia" },
    ...categories.map((c) => ({ href: `/dunia/kategori?k=${encodeURIComponent(c.slug)}`, icon: c.engine as IconName, label: c.name, active: activeCat === c.slug })),
    { href: "/dunia/karyaku", icon: "gallery" as IconName, label: "Galeri", active: pathname === "/dunia/karyaku" },
  ];
  return (
    <nav className="print-hide fixed inset-x-0 bottom-0 z-30 flex justify-center px-2 pb-2 sm:pb-3" aria-label="Menu utama">
      <div className="chunk flex max-w-full gap-1 overflow-x-auto rounded-[24px] p-1.5 [scrollbar-width:none]">
        {items.map((it) => (
          <GuardedLink
            key={it.href}
            href={it.href}
            onClick={() => play("pop")}
            aria-current={it.active ? "page" : undefined}
            className={`flex min-w-[76px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[18px] px-2 py-1.5 transition active:scale-95 ${
              it.active ? "bg-turquoise text-white shadow-[inset_0_-3px_0_rgba(0,0,0,.15)]" : "text-navy hover:bg-[#FFF1DE]"
            }`}
          >
            <span className={`grid h-9 w-9 place-items-center rounded-xl transition ${it.active ? "scale-110 bg-white" : ""}`}>
              <EngineIcon name={it.icon} size={30} />
            </span>
            <span className="max-w-[84px] truncate font-display text-[13px] font-semibold">{it.label}</span>
          </GuardedLink>
        ))}
      </div>
    </nav>
  );
}

export function Avatar({ profile, size = 36 }: { profile: Profile; size?: number }) {
  const initial = (profile.full_name || profile.email || "?").trim().charAt(0).toUpperCase();
  if (profile.avatar_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={profile.avatar_url} alt="" width={size} height={size} className="shrink-0 rounded-full ring-2 ring-white" referrerPolicy="no-referrer" />;
  }
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#4FD8CB] to-turquoise font-bold text-white shadow-[0_4px_10px_-3px_rgba(46,196,182,.7)] ring-2 ring-white"
      style={{ width: size, height: size }}
    >
      {initial}
    </span>
  );
}

