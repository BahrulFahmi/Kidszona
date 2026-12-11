"use client";

import { useMemo, useState } from "react";
import { Check, Clock, PlayCircle, Trophy } from "lucide-react";
import { clearActivityLog, useActivityLog, type Visit } from "@/lib/activity-log";
import { useConfirm } from "@/lib/confirm";
import { engineArt } from "@/lib/kid-ui";
import type { Engine } from "@/lib/types";
import { Button, Panel } from "./ui";

const ENGINE_NAME: Record<Engine, string> = {
  drawing: "Menggambar",
  coloring: "Mewarnai",
  writing: "Menulis",
  memory: "Game memori",
  puzzle: "Puzzle",
  story: "Cerita",
  flashcard: "Mengenal",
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

/** Laporan 7 hari terakhir dari riwayat bermain di perangkat */
export function ActivityReport() {
  const log = useActivityLog();
  const { confirm } = useConfirm();
  // Waktu acuan dibekukan saat panel dibuka agar render murni
  const [now] = useState(() => Date.now());

  const r = useMemo(() => {
    const today = startOfDay(now);
    const from = today - 6 * DAY;
    const week = log.filter((v) => v.at >= from);
    const days = Array.from({ length: 7 }, (_, i) => {
      const start = from + i * DAY;
      const ms = week.filter((v) => v.at >= start && v.at < start + DAY).reduce((a, v) => a + v.ms, 0);
      return { start, ms, today: start === today };
    });
    const byEngine = new Map<Engine, { ms: number; n: number }>();
    week.forEach((v) => {
      const e = byEngine.get(v.engine) ?? { ms: 0, n: 0 };
      byEngine.set(v.engine, { ms: e.ms + v.ms, n: e.n + 1 });
    });
    return {
      totalMs: week.reduce((a, v) => a + v.ms, 0),
      opened: week.length,
      done: week.filter((v) => v.done).length,
      days,
      maxDay: Math.max(...days.map((d) => d.ms), 1),
      engines: [...byEngine.entries()].sort((a, b) => b[1].ms - a[1].ms),
      recent: [...log].sort((a, b) => b.at - a.at).slice(0, 6),
    };
  }, [log, now]);

  const empty = log.length === 0;

  return (
    <Panel
      title="Laporan aktivitas anak"
      description="7 hari terakhir. Tersimpan hanya di perangkat ini."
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
          <div className="grid grid-cols-3 gap-3">
            <Mini icon={<Clock size={16} />} label="Waktu bermain" value={dur(r.totalMs)} />
            <Mini icon={<PlayCircle size={16} />} label="Aktivitas dibuka" value={String(r.opened)} />
            <Mini icon={<Trophy size={16} />} label="Diselesaikan" value={String(r.done)} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Waktu per hari */}
            <figure>
              <figcaption className="mb-3 text-sm font-bold">Waktu bermain per hari</figcaption>
              <div className="flex h-36 items-end gap-2" role="img" aria-label={r.days.map((d) => `${new Date(d.start).toLocaleDateString("id-ID", { weekday: "long" })}: ${dur(d.ms)}`).join(", ")}>
                {r.days.map((d) => (
                  <div key={d.start} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-[10px] font-bold tabular-nums text-muted">{d.ms ? Math.max(1, Math.round(d.ms / 60000)) : ""}</span>
                    <span
                      className={`w-full max-w-9 rounded-t-lg ${d.today ? "bg-tangerine" : "bg-turquoise/70"}`}
                      style={{ height: `${d.ms ? Math.max(4, (d.ms / r.maxDay) * 100) : 0}%` }}
                    />
                    <span className={`text-[11px] font-bold ${d.today ? "text-navy" : "text-muted"}`}>
                      {d.today ? "Hari ini" : new Date(d.start).toLocaleDateString("id-ID", { weekday: "short" })}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">Angka di atas batang = menit.</p>
            </figure>

            {/* Jenis favorit */}
            <div>
              <p className="mb-3 text-sm font-bold">Paling sering dimainkan</p>
              {r.engines.length ? (
                <ul className="space-y-2.5">
                  {r.engines.slice(0, 5).map(([engine, v]) => (
                    <li key={engine} className="text-sm">
                      <div className="mb-1 flex items-center gap-2">
                        <span aria-hidden>{engineArt(engine).emoji}</span>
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
                <p className="text-sm text-muted">Belum ada aktivitas dalam 7 hari terakhir.</p>
              )}
            </div>
          </div>

          {/* Terakhir dimainkan */}
          <div>
            <p className="mb-2 text-sm font-bold">Terakhir dimainkan</p>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
              {r.recent.map((v: Visit) => (
                <li key={`${v.id}-${v.at}`} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                  <span className="text-xl" aria-hidden>
                    {engineArt(v.engine).emoji}
                  </span>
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
