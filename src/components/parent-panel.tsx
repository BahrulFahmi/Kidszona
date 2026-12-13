"use client";

import { useEffect, useState } from "react";
import { BarChart3, Check, Crown, LogOut, Settings2, Shield, Star, Timer, Trophy, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { GuardedLink, useConfirm } from "@/lib/confirm";
import { PLANS, TRIAL_DAYS } from "@/lib/plans";
import { repo } from "@/lib/repo";
import { useSettings, type Settings } from "@/lib/settings";
import { useStars } from "@/lib/stars";
import { isPremiumProfile, isYearlyProfile, type AgeGroup } from "@/lib/types";
import { Avatar } from "./app-shell";
import { ActivityReport } from "./activity-report";
import { AccountPrivacy } from "./delete-account";
import { ParentalGate } from "./parental-gate";
import { StarGoalPanel } from "./star-goal";
import { Badge, Button, Field, Panel, inputCls } from "./ui";

const AGES: { value: AgeGroup; label: string }[] = [
  { value: "all", label: "Semua usia" },
  { value: "3-5", label: "3–5 tahun" },
  { value: "6-9", label: "6–9 tahun" },
];
const LIMITS: { value: Settings["screenLimit"]; label: string }[] = [
  { value: 0, label: "Tanpa batas" },
  { value: 15, label: "15 menit" },
  { value: 20, label: "20 menit" },
  { value: 30, label: "30 menit" },
];

export function ParentPanel() {
  const [unlocked, setUnlocked] = useState(false);

  // Kunci lagi setiap kali panel ditinggalkan: pindah halaman (Next menyimpan
  // halaman lama secara tersembunyi, efek dibersihkan saat itu) atau pindah tab/aplikasi.
  useEffect(() => {
    if (!unlocked) return;
    const onHide = () => document.visibilityState === "hidden" && setUnlocked(false);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      setUnlocked(false);
    };
  }, [unlocked]);

  if (!unlocked) {
    return (
      <div className="p-6 pt-16">
        <ParentalGate onPass={() => setUnlocked(true)} />
      </div>
    );
  }
  return <ParentDashboard />;
}

function Segmented<T extends string | number>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl bg-mist p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-8 cursor-pointer rounded-lg px-3 text-sm font-bold transition ${value === o.value ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

type Tab = "laporan" | "pengaturan" | "langganan" | "akun";
const TABS: { id: Tab; label: string; icon: typeof Star }[] = [
  { id: "laporan", label: "Laporan", icon: BarChart3 },
  { id: "pengaturan", label: "Pengaturan", icon: Settings2 },
  { id: "langganan", label: "Langganan", icon: Crown },
  { id: "akun", label: "Akun", icon: UserRound },
];
// Tautan seperti /dunia/orang-tua#langganan langsung membuka tab itu.
const tabFromHash = (): Tab => {
  const h = window.location.hash.slice(1);
  return TABS.some((t) => t.id === h) ? (h as Tab) : "laporan";
};

function ParentDashboard() {
  const { profile, refresh, signOut } = useAuth();
  const { confirmSignOut, notify } = useConfirm();
  const s = useSettings();
  const stars = useStars();
  const { confirm } = useConfirm();
  const [name, setName] = useState(profile?.full_name ?? "");
  const [saved, setSaved] = useState(false);
  // Dasbor hanya dirender di klien setelah gerbang orang tua dibuka, jadi aman membaca hash.
  const [tab, setTab] = useState<Tab>(tabFromHash);
  if (!profile) return null;
  const premium = isPremiumProfile(profile);
  const yearly = isYearlyProfile(profile);
  const pick = (t: Tab) => {
    setTab(t);
    history.replaceState(null, "", `#${t}`);
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-start gap-3">
        <div className="mr-auto">
          <h1 className="font-display text-2xl font-semibold">Panel Orang Tua</h1>
          <p className="text-sm text-muted">Atur pengalaman bermain anak, waktu layar, dan langganan.</p>
        </div>
        {profile.role === "admin" && (
          <GuardedLink href="/admin" className="btn3d btn-white inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-[15px]">
            <Shield size={17} /> Panel Admin
          </GuardedLink>
        )}
        <button type="button" onClick={() => void confirmSignOut(signOut)} className="btn3d btn-white inline-flex h-11 cursor-pointer items-center gap-2 rounded-2xl px-4 text-[15px] text-red-600">
          <LogOut size={17} /> Keluar akun
        </button>
      </div>

      <div role="tablist" aria-label="Bagian panel" className="grid grid-cols-4 gap-1 rounded-2xl border-2 border-navy bg-white p-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            onClick={() => pick(id)}
            className={`flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold transition min-[420px]:text-xs sm:h-11 sm:flex-row sm:gap-2 sm:text-[15px] ${tab === id ? "bg-buttercup text-navy shadow-[0_2px_0_#1D3557]" : "text-muted hover:bg-mist hover:text-navy"}`}
          >
            <Icon size={17} /> {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="space-y-5">
        {tab === "laporan" && (
          <>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            <Stat icon={<Star size={18} />} label="Bintang terkumpul" value={stars.stars} tone="#FFD166" />
            <Stat icon={<Trophy size={18} />} label="Aktivitas selesai" value={stars.completed} tone="#52B788" />
            <Stat icon={<Timer size={18} />} label="Batas waktu layar" value={s.screenLimit ? `${s.screenLimit} mnt` : "—"} tone="#2EC4B6" />
          </div>
            <StarGoalPanel />
            <ActivityReport premium={premium} yearly={yearly} childName={profile.full_name} onUpgrade={() => pick("langganan")} />
          </>
        )}

        {tab === "pengaturan" && (
          <Panel title="Pengaturan anak" description="Berlaku di perangkat ini.">
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-sm font-bold">Rentang usia konten</p>
                <Segmented options={AGES} value={s.ageFilter} onChange={(v) => s.update({ ageFilter: v })} />
              </div>
              <div>
                <p className="mb-2 text-sm font-bold">Batas waktu layar per sesi</p>
                <Segmented options={LIMITS} value={s.screenLimit} onChange={(v) => {
                  sessionStorage.removeItem("dmk.session.start");
                  s.update({ screenLimit: v });
                }} />
                <p className="mt-1.5 text-xs text-muted">Saat waktu habis, layar istirahat muncul dan hanya orang tua yang bisa melanjutkan.</p>
              </div>
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <span>
                  <span className="block text-sm font-bold">Mode tenang</span>
                  <span className="text-xs text-muted">Matikan efek suara dan pelafalan.</span>
                </span>
                <input type="checkbox" checked={s.muted} onChange={(e) => s.update({ muted: e.target.checked })} className="h-5 w-5 cursor-pointer accent-[#FF8A3D]" />
              </label>
              <Button variant="secondary" size="sm" onClick={async () => {
                const ok = await confirm({
                  title: "Atur ulang bintang?",
                  message: "Semua bintang, lencana, dan hitungan aktivitas selesai di akun ini kembali ke nol. Bintang bisa didapat lagi dari awal.",
                  confirmLabel: "Atur ulang",
                  tone: "danger",
                });
                if (ok) stars.reset().catch((e) => void notify("Gagal mengatur ulang", e instanceof Error ? e.message : undefined));
              }}>
                Atur ulang bintang & statistik
              </Button>
            </div>
          </Panel>
        )}

        {tab === "langganan" && (
          <Panel
            title="Langganan"
            description="Kelola paket keluarga Anda."
            actions={<Badge tone={premium ? "premium" : "muted"}>{premium ? "Premium aktif" : "Paket gratis"}</Badge>}
          >
            {premium && profile.premium_until && (
              <p className="mb-4 text-sm">
                {profile.created_at && Date.parse(profile.premium_until) - Date.parse(profile.created_at) <= (TRIAL_DAYS + 1) * 864e5 ? "Uji coba " : ""}Premium {yearly ? "Tahunan " : ""}berlaku hingga <strong>{new Date(profile.premium_until).toLocaleDateString("id-ID", { dateStyle: "long" })}</strong>.
              </p>
            )}
            <div className="grid gap-4 lg:grid-cols-3">
              {PLANS.map((p) => {
                const current = p.id === "free" ? !premium : p.id === "yearly" ? yearly : premium && !yearly;
                return (
                  <div key={p.id} className={`flex flex-col rounded-2xl border p-5 ${p.id === "yearly" ? "border-tangerine/60 bg-gradient-to-br from-tangerine/10 to-berry/5" : p.id === "monthly" ? "border-tangerine/30" : "border-line"}`}>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
                        {p.id !== "free" && <Crown size={18} className="shrink-0 text-tangerine" />} {p.name}
                      </h3>
                      {current ? <Badge tone="success" className="shrink-0 whitespace-nowrap">Paket Anda</Badge> : p.id === "yearly" && <Badge tone="premium" className="shrink-0 whitespace-nowrap">Paling hemat</Badge>}
                    </div>
                    <p className="mt-1">
                      <span className="font-display text-2xl font-semibold">{p.price}</span> <span className="text-sm text-muted">{p.period}</span>
                    </p>
                    {p.note && <p className="text-xs font-bold text-tangerine">{p.note}</p>}
                    <ul className="mt-3 flex-1 space-y-1.5 text-sm">
                      {p.features.map((f) => (
                        <li key={f} className="flex gap-2">
                          <Check size={16} className="mt-0.5 shrink-0 text-mint" /> {f}
                        </li>
                      ))}
                    </ul>
                    {p.id !== "free" && !current && (!premium || p.id === "yearly") && (
                      <Button className="mt-4 w-full" disabled title="Pembayaran online segera tersedia">
                        {p.id === "yearly" ? "Pilih Tahunan" : "Pilih Bulanan"}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
            {!premium && <p className="mt-3 text-xs text-muted">Pembayaran online segera tersedia. Sementara itu, aktivasi Premium dilakukan oleh admin.</p>}
          </Panel>
        )}

        {tab === "akun" && (
          <>
          <Panel title="Akun" description="Informasi akun orang tua.">
            <div className="mb-4 flex items-center gap-3">
              <Avatar profile={profile} size={44} />
              <div className="min-w-0">
                <p className="truncate font-bold">{profile.full_name || "Tanpa nama"}</p>
                <p className="truncate text-sm text-muted">{profile.email}</p>
              </div>
            </div>
            <form
              className="flex items-end gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                await repo.updateMyName(name.trim());
                await refresh();
                setSaved(true);
              }}
            >
              <div className="flex-1">
                <Field label="Nama tampilan">
                  <input value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} className={inputCls} />
                </Field>
              </div>
              <Button type="submit" variant="secondary">{saved ? <><Check size={16} /> Tersimpan</> : "Simpan"}</Button>
            </form>
          </Panel>
            <AccountPrivacy />
          </>
        )}
      </div>

      <p className="pb-4 text-center text-xs text-muted">Kami tidak menampilkan iklan dan tidak meminta data pribadi anak. Karya anak tersimpan di perangkat ini.</p>
    </div>
  );
}

function Stat({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: React.ReactNode; tone: string }) {
  return (
    <div className="flex flex-col items-start gap-2 surface rounded-2xl p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
      <span className="grid h-8 w-8 place-items-center rounded-xl text-navy sm:h-10 sm:w-10" style={{ background: `${tone}33` }}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-bold leading-tight text-muted sm:text-xs">{label}</p>
        <p className="font-display text-lg font-semibold sm:text-xl">{value}</p>
      </div>
    </div>
  );
}
