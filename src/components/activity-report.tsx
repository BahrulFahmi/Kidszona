"use client";

import { useMemo, useState } from "react";
import { Check, Clock, Crown, Lock, PlayCircle, Trophy } from "lucide-react";
import { clearActivityLog, useActivityLog, type Visit } from "@/lib/activity-log";
import { useConfirm } from "@/lib/confirm";
import type { Engine } from "@/lib/types";
import { Button, Panel } from "./ui";
import { EngineIcon } from "./engine-icon";

const ENGINE_NAME: Record<Engine, string> = {
  drawing: "Menggambar",
  coloring: "Mewarnai",
  writing: "Menulis",
  memory: "Game memori",
  puzzle: "Puzzle",
  story: "Cerita",
  flashcard: "Mengenal",
};

/** Keterampilan yang dilatih tiap jenis aktivitas (sama dengan landing) */
const SKILLS: Record<Engine, string[]> = {
  coloring: ["Motorik halus", "Mengenal warna", "Fokus"],
  drawing: ["Kreativitas", "Ekspresi diri", "Koordinasi mata–tangan"],
  writing: ["Pra-menulis", "Huruf & angka", "Motorik halus"],
  story: ["Kosakata", "Menyimak", "Nilai kebaikan"],
  flashcard: ["Kosakata", "Pengetahuan sekitar", "Daya ingat"],
  puzzle: ["Pemecahan masalah", "Logika ruang", "Kesabaran"],
  memory: ["Daya ingat", "Konsentrasi", "Pengenalan pola"],
};

const DAY = 864e5;

function dur(ms: number) {
  const m = Math.round(ms / 60000);
  if (m < 1) return "<1 mnt";
  if (m < 60) return `${m} mnt`;
  return `${Math.floor(m / 60)} j ${m % 60} mnt`;
}

function ago(t: number, now: number) {
  const d = Math.floor((now - t) / 60000);
  if (d < 1) return "baru saja";
  if (d < 60) return `${d} mnt lalu`;
  if (d < 1440) return `${Math.floor(d / 60)} jam lalu`;
  const days = Math.floor(d / 1440);
  return days === 1 ? "kemarin" : `${days} hari lalu`;
}

const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Laporan dari riwayat bermain di perangkat: 7 hari (semua), 30 hari & keterampilan (Premium) */
export function ActivityReport({ premium = false, onUpgrade }: { premium?: boolean; onUpgrade?: () => void }) {
  const log = useActivityLog();
  const { confirm } = useConfirm();
  // Waktu acuan dibekukan saat panel dibuka agar render murni
  const [now] = useState(() => Date.now());
  const [pick, setPick] = useState<7 | 30>(7);
  const span = premium ? pick : 7;

  const r = useMemo(() => {
    const today = startOfDay(now);
    const from = today - (span - 1) * DAY;
    const week = log.filter((v) => v.at >= from);
    const days = Array.from({ length: span }, (_, i) => {
      const start = from + i * DAY;
      const ms = week.filter((v) => v.at >= start && v.at < start + DAY).reduce((a, v) => a + v.ms, 0);
      return { start, ms, today: start === today };
    });
    const byEngine = new Map<Engine, { ms: number; n: number }>();
    week.forEach((v) => {
      const e = byEngine.get(v.engine) ?? { ms: 0, n: 0 };
      byEngine.set(v.engine, { ms: e.ms + v.ms, n: e.n + 1 });
    });
    const bySkill = new Map<string, number>();
    week.forEach((v) => (SKILLS[v.engine] ?? []).forEach((s) => bySkill.set(s, (bySkill.get(s) ?? 0) + v.ms)));
    return {
      skills: [...bySkill.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6),
      totalMs: week.reduce((a, v) => a + v.ms, 0),
      opened: week.length,
      done: week.filter((v) => v.done).length,
      days,
      maxDay: Math.max(...days.map((d) => d.ms), 1),
      engines: [...byEngine.entries()].sort((a, b) => b[1].ms - a[1].ms),
      recent: [...log].sort((a, b) => b.at - a.at).slice(0, 6),
    };
  }, [log, now, span]);

  const empty = log.length === 0;

  return (
    <Panel
      title="Laporan aktivitas anak"
      description={`${span} hari terakhir. Tersimpan hanya di perangkat ini.`}
      actions={
        !empty && (
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              const ok = await confirm({ title: "Hapus riwayat bermain?", message: "Laporan aktivitas di perangkat ini akan dikosongkan.", confirmLabel: "Hapus", tone: "danger" });
              if (ok) clearActivityLog();
            }}
          >
            Hapus riwayat
          </Button>
        )
      }
    >
      {empty ? (
        <p className="rounded-2xl bg-mist/60 p-5 text-center text-sm text-muted">Belum ada riwayat. Laporan muncul setelah anak bermain minimal beberapa detik.</p>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex gap-1 rounded-xl bg-mist p-1" role="group" aria-label="Rentang laporan">
              {([7, 30] as const).map((d) => {
                const lockedRange = d === 30 && !premium;
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={span === d}
                    aria-label={lockedRange ? `${d} hari (Premium)` : `${d} hari`}
                    disabled={lockedRange}
                    onClick={() => setPick(d)}
                    title={lockedRange ? "Khusus Premium" : undefined}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${span === d ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy"}`}
                  >
                    {lockedRange && <Lock size={12} />} {d} hari
                  </button>
                );
              })}
            </div>
            {!premium && (
              <button type="button" onClick={onUpgrade} className="cursor-pointer text-xs font-bold text-tangerine hover:underline">
                Laporan 30 hari & keterampilan tersedia di Premium
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Mini icon={<Clock size={16} />} label="Waktu bermain" value={dur(r.totalMs)} />
            <Mini icon={<PlayCircle size={16} />} label="Aktivitas dibuka" value={String(r.opened)} />
            <Mini icon={<Trophy size={16} />} label="Diselesaikan" value={String(r.done)} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Waktu per hari */}
            <figure>
              <figcaption className="mb-3 text-sm font-bold">Waktu bermain per hari</figcaption>
              <div className={`flex h-36 items-end ${span > 7 ? "gap-0.5" : "gap-2"}`} role="img" aria-label={r.days.map((d) => `${new Date(d.start).toLocaleDateString("id-ID", { weekday: "long" })}: ${dur(d.ms)}`).join(", ")}>
                {r.days.map((d, k) => (
                  <div key={d.start} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-[10px] font-bold tabular-nums text-muted">{span <= 7 && d.ms ? Math.max(1, Math.round(d.ms / 60000)) : ""}</span>
                    <span
                      className={`w-full max-w-9 rounded-t-lg ${d.today ? "bg-tangerine" : "bg-turquoise/70"}`}
                      style={{ height: `${d.ms ? Math.max(4, (d.ms / r.maxDay) * 100) : 0}%` }}
                    />
                    <span className={`whitespace-nowrap text-[11px] font-bold ${d.today ? "text-navy" : "text-muted"}`}>
                      {span > 7
                        ? d.today
                          ? "Kini"
                          : k % 7 === 1
                            ? new Date(d.start).getDate()
                            : "\u00a0"
                        : d.today
                          ? "Hari ini"
                          : new Date(d.start).toLocaleDateString("id-ID", { weekday: "short" })}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">{span > 7 ? "Angka di bawah = tanggal." : "Angka di atas batang = menit."}</p>
            </figure>

            {/* Jenis favorit */}
            <div>
              <p className="mb-3 text-sm font-bold">Paling sering dimainkan</p>
              {r.engines.length ? (
                <ul className="space-y-2.5">
                  {r.engines.slice(0, 5).map(([engine, v]) => (
                    <li key={engine} className="text-sm">
                      <div className="mb-1 flex items-center gap-2">
                        <EngineIcon name={engine} size={22} />
                        <span className="mr-auto font-bold">{ENGINE_NAME[engine]}</span>
                        <span className="tabular-nums text-muted">
                          {dur(v.ms)} · {v.n}×
                        </span>
                      </div>
                      <span className="block h-2 overflow-hidden rounded-full bg-mist">
                        <span className="block h-full rounded-full bg-berry/70" style={{ width: `${(v.ms / (r.engines[0][1].ms || 1)) * 100}%` }} />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Belum ada aktivitas dalam {span} hari terakhir.</p>
              )}
            </div>
          </div>

          {/* Keterampilan (Premium) */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-bold">
              <Crown size={14} className="text-tangerine" /> Keterampilan yang paling dilatih
            </p>
            {premium ? (
              r.skills.length ? (
                <ul className="flex flex-wrap gap-2">
                  {r.skills.map(([s, ms], k) => (
                    <li key={s} className={`rounded-full border-2 px-3 py-1 text-sm font-bold ${k === 0 ? "border-navy bg-buttercup/40" : "border-line bg-white"}`}>
                      {s} <span className="font-normal text-muted">· {dur(ms)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Belum ada data.</p>
              )
            ) : (
              <p className="flex items-center gap-2 rounded-2xl bg-mist/60 p-3 text-sm text-muted">
                <Lock size={14} /> Lihat keterampilan yang paling sering dilatih anak dengan Premium.
              </p>
            )}
          </div>

          {/* Terakhir dimainkan */}
          <div>
            <p className="mb-2 text-sm font-bold">Terakhir dimainkan</p>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
              {r.recent.map((v: Visit) => (
                <li key={`${v.id}-${v.at}`} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                  <EngineIcon name={v.engine} size={30} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{v.title}</span>
                    <span className="text-xs text-muted">
                      {ENGINE_NAME[v.engine]} · {ago(v.at, now)}
                    </span>
                  </span>
                  <span className="tabular-nums text-muted">{dur(v.ms)}</span>
                  {v.done && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-mint/15 px-2 py-0.5 text-xs font-bold text-mint" title="Diselesaikan">
                      <Check size={12} /> Selesai
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Panel>
  );
}

function Mini({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-mist/60 p-3">
      <p className="flex items-center gap-1.5 text-xs font-bold text-muted">
        {icon} {label}
      </p>
      <p className="mt-1 font-display text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}
