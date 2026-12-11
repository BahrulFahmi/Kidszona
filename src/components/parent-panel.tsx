"use client";

import { useEffect, useState } from "react";
import { Check, Crown, LogOut, Shield, Star, Timer, Trophy } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { GuardedLink, useConfirm } from "@/lib/confirm";
import { PLANS } from "@/lib/plans";
import { repo } from "@/lib/repo";
import { useSettings, type Settings } from "@/lib/settings";
import { isPremiumProfile, type AgeGroup } from "@/lib/types";
import { Avatar } from "./app-shell";
import { ActivityReport } from "./activity-report";
import { AccountPrivacy } from "./delete-account";
import { ParentalGate } from "./parental-gate";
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

function ParentDashboard() {
  const { profile, refresh, signOut } = useAuth();
  const { confirmSignOut } = useConfirm();
  const s = useSettings();
  const [name, setName] = useState(profile?.full_name ?? "");
  const [saved, setSaved] = useState(false);
  if (!profile) return null;
  const premium = isPremiumProfile(profile);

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

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={<Star size={18} />} label="Bintang terkumpul" value={s.stars} tone="#FFD166" />
        <Stat icon={<Trophy size={18} />} label="Aktivitas selesai" value={s.completed} tone="#52B788" />
        <Stat icon={<Timer size={18} />} label="Batas waktu layar" value={s.screenLimit ? `${s.screenLimit} mnt` : "—"} tone="#2EC4B6" />
      </div>

      <ActivityReport />

      <div className="grid gap-5 lg:grid-cols-2">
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
            <Button variant="secondary" size="sm" onClick={() => s.update({ stars: 0, completed: 0 })}>
              Atur ulang bintang & statistik
            </Button>
          </div>
        </Panel>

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
      </div>

      <section id="langganan">
        <Panel
          title="Langganan"
          description="Kelola paket keluarga Anda."
          actions={<Badge tone={premium ? "premium" : "muted"}>{premium ? "Premium aktif" : "Paket gratis"}</Badge>}
        >
          {premium && profile.premium_until && (
            <p className="mb-4 text-sm">
              Premium berlaku hingga <strong>{new Date(profile.premium_until).toLocaleDateString("id-ID", { dateStyle: "long" })}</strong>.
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {PLANS.map((p) => {
              const current = (p.id === "premium") === premium;
              return (
                <div key={p.id} className={`rounded-2xl border p-5 ${p.id === "premium" ? "border-tangerine/50 bg-gradient-to-br from-tangerine/5 to-berry/5" : "border-line"}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
                      {p.id === "premium" && <Crown size={18} className="text-tangerine" />} {p.name}
                    </h3>
                    {current && <Badge tone="success">Paket Anda</Badge>}
                  </div>
                  <p className="mt-1">
                    <span className="font-display text-2xl font-semibold">{p.price}</span> <span className="text-sm text-muted">{p.period}</span>
                  </p>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2">
                        <Check size={16} className="mt-0.5 shrink-0 text-mint" /> {f}
                      </li>
                    ))}
                  </ul>
                  {p.id === "premium" && !premium && (
                    <Button className="mt-4 w-full" disabled title="Pembayaran online segera tersedia">
                      Upgrade ke Premium
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
          {!premium && <p className="mt-3 text-xs text-muted">Pembayaran online segera tersedia. Sementara itu, aktivasi Premium dilakukan oleh admin.</p>}
        </Panel>
      </section>

      <AccountPrivacy />

      <p className="pb-4 text-center text-xs text-muted">Kami tidak menampilkan iklan dan tidak meminta data pribadi anak. Karya anak tersimpan di perangkat ini.</p>
    </div>
  );
}

function Stat({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: React.ReactNode; tone: string }) {
  return (
    <div className="flex items-center gap-3 surface rounded-2xl p-4">
      <span className="grid h-10 w-10 place-items-center rounded-xl text-navy" style={{ background: `${tone}33` }}>
        {icon}
      </span>
      <div>
        <p className="text-xs font-bold text-muted">{label}</p>
        <p className="font-display text-xl font-semibold">{value}</p>
      </div>
    </div>
  );
}
