"use client";

import { useMemo, useState } from "react";
import { Check, Clock, Crown, FileDown, Lock, PlayCircle, Trophy } from "lucide-react";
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

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Rapor perkembangan satu bulan kalender, dibuka di jendela cetak (simpan sebagai PDF) */
function printRapor(log: Visit[], monthStart: Date, family: string | null | undefined) {
  const from = monthStart.getTime();
  const to = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1).getTime();
  const v = log.filter((x) => x.at >= from && x.at < to);
  const month = monthStart.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  const total = v.reduce((a, x) => a + x.ms, 0);
  const days = new Set(v.map((x) => startOfDay(x.at))).size;
  const byEngine = new Map<Engine, { ms: number; n: number; done: number }>();
  v.forEach((x) => {
    const e = byEngine.get(x.engine) ?? { ms: 0, n: 0, done: 0 };
    byEngine.set(x.engine, { ms: e.ms + x.ms, n: e.n + 1, done: e.done + (x.done ? 1 : 0) });
  });
  const skills = new Map<string, number>();
  v.forEach((x) => (SKILLS[x.engine] ?? []).forEach((s) => skills.set(s, (skills.get(s) ?? 0) + x.ms)));
  const top = [...skills.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const byTitle = new Map<string, number>();
  v.forEach((x) => byTitle.set(x.title, (byTitle.get(x.title) ?? 0) + 1));
  const fav = [...byTitle.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const rows = [...byEngine.entries()]
    .sort((a, b) => b[1].ms - a[1].ms)
    .map(([e, x]) => `<tr><td>${ENGINE_NAME[e]}</td><td>${x.n}×</td><td>${x.done}</td><td>${dur(x.ms)}</td></tr>`)
    .join("");
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Rapor ${esc(month)} — Kidszona</title>
<style>
@page{size:A4;margin:16mm}body{font-family:system-ui,Segoe UI,sans-serif;color:#1D3557;margin:0}
h1{font-size:24px;margin:0}h2{font-size:15px;margin:22px 0 8px}.muted{color:#5b6b80;font-size:12px}
.head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #FF8A3D;padding-bottom:10px}
.kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:16px}.kpi div{background:#F1F5FA;border-radius:10px;padding:10px}
.kpi b{display:block;font-size:20px;margin-top:2px}table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e3e9f1}th{font-size:11px;text-transform:uppercase;color:#5b6b80}
.chips span{display:inline-block;border:1.5px solid #1D3557;border-radius:999px;padding:3px 10px;margin:0 6px 6px 0;font-size:12px;font-weight:600}
.badge{display:inline-block;background:#FFD166;border-radius:999px;padding:2px 10px;font-size:11px;font-weight:700}
</style></head><body>
<div class="head"><div><span class="badge">Sahabat Kidszona · Premium Tahunan</span><h1>Rapor Perkembangan</h1><div class="muted">${esc(month)}${family ? ` · Keluarga ${esc(family)}` : ""}</div></div><div class="muted">Dicetak ${new Date().toLocaleDateString("id-ID", { dateStyle: "long" })}</div></div>
${
  v.length === 0
    ? `<p style="margin-top:24px">Belum ada riwayat bermain di perangkat ini pada ${esc(month)}.</p>`
    : `<div class="kpi"><div>Waktu bermain<b>${dur(total)}</b></div><div>Hari aktif<b>${days}</b></div><div>Aktivitas dibuka<b>${v.length}</b></div><div>Diselesaikan<b>${v.filter((x) => x.done).length}</b></div></div>
<h2>Keterampilan yang paling dilatih</h2><div class="chips">${top.map(([s, ms]) => `<span>${esc(s)} · ${dur(ms)}</span>`).join("")}</div>
<h2>Per jenis aktivitas</h2><table><tr><th>Jenis</th><th>Dibuka</th><th>Selesai</th><th>Waktu</th></tr>${rows}</table>
<h2>Paling sering dimainkan</h2><table>${fav.map(([t, n]) => `<tr><td>${esc(t)}</td><td>${n}×</td></tr>`).join("")}</table>`
}
<p class="muted" style="margin-top:28px">Data dari riwayat bermain di perangkat ini. Gunakan "Simpan sebagai PDF" pada dialog cetak.</p>
<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`;
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}

/** Laporan dari riwayat bermain di perangkat (Premium); rapor bulanan PDF untuk paket Tahunan */
export function ActivityReport({
  premium = false,
  yearly = false,
  childName,
  onUpgrade,
}: {
  premium?: boolean;
  yearly?: boolean;
  childName?: string | null;
  onUpgrade?: () => void;
}) {
  const log = useActivityLog();
  const { confirm } = useConfirm();
  // Waktu acuan dibekukan saat panel dibuka agar render murni
  const [now] = useState(() => Date.now());
  const [pick, setPick] = useState<7 | 30>(7);
  const span = pick;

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

  if (!premium) {
    return (
      <Panel title="Laporan aktivitas anak" description="Pantau waktu bermain dan keterampilan yang dilatih anak.">
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-mist/60 p-6 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy text-buttercup">
            <Lock size={20} />
          </span>
          <p className="max-w-sm text-sm text-muted">Laporan bermain 7 & 30 hari serta keterampilan yang paling dilatih tersedia di paket Premium.</p>
          <Button size="sm" onClick={onUpgrade}>
            <Crown size={15} /> Lihat paket Premium
          </Button>
        </div>
      </Panel>
    );
  }

  const thisMonth = new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1);
  const lastMonth = new Date(thisMonth.getFullYear(), thisMonth.getMonth() - 1, 1);
  const monthName = (d: Date) => d.toLocaleDateString("id-ID", { month: "long" });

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
              {([7, 30] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={span === d}
                  aria-label={`${d} hari`}
                  onClick={() => setPick(d)}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-3 text-sm font-bold transition ${span === d ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy"}`}
                >
                  {d} hari
                </button>
              ))}
            </div>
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
            {r.skills.length ? (
                <ul className="flex flex-wrap gap-2">
                  {r.skills.map(([s, ms], k) => (
                    <li key={s} className={`rounded-full border-2 px-3 py-1 text-sm font-bold ${k === 0 ? "border-navy bg-buttercup/40" : "border-line bg-white"}`}>
                      {s} <span className="font-normal text-muted">· {dur(ms)}</span>
                    </li>
                  ))}
                </ul>
            ) : (
              <p className="text-sm text-muted">Belum ada data.</p>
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
      {/* Rapor bulanan PDF (paket Tahunan) */}
      <div className={`mt-6 rounded-2xl border p-4 ${yearly ? "border-tangerine/40 bg-gradient-to-br from-buttercup/20 to-white" : "border-dashed border-line"}`}>
        <p className="flex items-center gap-1.5 text-sm font-bold">
          <FileDown size={15} className="text-tangerine" /> Rapor perkembangan bulanan (PDF)
        </p>
        {yearly ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {[thisMonth, lastMonth].map((m) => (
              <Button key={m.getTime()} size="sm" variant="secondary" onClick={() => printRapor(log, m, childName)}>
                Rapor {monthName(m)}
              </Button>
            ))}
          </div>
        ) : (
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted">
            <Lock size={13} /> Bonus paket Premium Tahunan.
            <button type="button" onClick={onUpgrade} className="cursor-pointer font-bold text-tangerine hover:underline">
              Lihat paket
            </button>
          </p>
        )}
      </div>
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
