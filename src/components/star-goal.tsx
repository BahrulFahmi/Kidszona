"use client";

import { useState } from "react";
import { Gift, Trash2 } from "lucide-react";
import { useConfirm } from "@/lib/confirm";
import { BADGES, badgeProgress, goalProgress, useStars } from "@/lib/stars";
import { Button, Field, Panel, inputCls } from "./ui";

const PRESETS = [10, 20, 30, 50];

/** Panel Orang Tua: target hadiah dari bintang + lencana yang sudah didapat anak */
export function StarGoalPanel() {
  const s = useStars();
  const { confirm, notify } = useConfirm();
  const goal = goalProgress(s);
  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState(20);
  const [reward, setReward] = useState("");
  const [busy, setBusy] = useState(false);
  const badges = badgeProgress(s.stars);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      void notify("Gagal menyimpan", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(async () => {
      await s.setGoal(target, reward);
      setEditing(false);
    });

  return (
    <Panel title="Target hadiah" description="Tentukan hadiah dari Anda saat anak mengumpulkan sejumlah bintang. Bintang dihitung sejak target dibuat.">
      {goal && !editing ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#FFF1C7] text-2xl" aria-hidden>
              🎁
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{goal.reward}</p>
              <p className="text-sm text-muted">
                {goal.have} dari {goal.target} bintang
              </p>
            </div>
          </div>
          <Bar pct={goal.have / goal.target} />
          {goal.done && <p className="rounded-xl bg-[#E6F7F5] px-3 py-2 text-sm font-bold">Target tercapai! Saatnya memberikan hadiahnya. 🎉</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => { setTarget(goal.target); setReward(goal.done ? "" : goal.reward); setEditing(true); }}>
              <Gift size={16} /> {goal.done ? "Buat target baru" : "Ubah target"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={async () => {
                const ok = await confirm({ title: "Hapus target hadiah?", message: "Bintang anak tidak berkurang.", confirmLabel: "Hapus", tone: "danger" });
                if (ok) void run(() => s.setGoal(null, ""));
              }}
            >
              <Trash2 size={16} /> Hapus
            </Button>
          </div>
        </div>
      ) : editing || !goal ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <Field label="Hadiahnya" hint="Mis. main ke taman, es krim, buku cerita baru.">
            <input required maxLength={80} value={reward} onChange={(e) => setReward(e.target.value)} className={inputCls} placeholder="Main ke taman" />
          </Field>
          <div>
            <p className="mb-1.5 text-sm font-bold">Jumlah bintang</p>
            <div className="flex flex-wrap items-center gap-2">
              {PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setTarget(n)}
                  className={`h-10 min-w-12 cursor-pointer rounded-xl border px-3 text-sm font-bold ${target === n ? "border-navy bg-navy text-white" : "border-line hover:bg-mist"}`}
                >
                  ⭐ {n}
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={1000}
                value={target}
                onChange={(e) => setTarget(Math.max(1, Math.min(1000, Number(e.target.value) || 1)))}
                className={`${inputCls} w-24`}
                aria-label="Jumlah bintang lain"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? "Menyimpan…" : "Simpan target"}
            </Button>
            {editing && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>
                Batal
              </Button>
            )}
          </div>
        </form>
      ) : null}

      <div className="mt-5 border-t border-line pt-4">
        <p className="mb-2 text-sm font-bold">Lencana anak ({badges.got.length}/{BADGES.length})</p>
        <ul className="flex flex-wrap gap-2">
          {BADGES.map((b) => {
            const got = s.stars >= b.at;
            return (
              <li key={b.at} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${got ? "border-navy bg-[#FFF1C7]" : "border-line text-muted"}`}>
                <span className={got ? "" : "grayscale opacity-40"} aria-hidden>
                  {b.emoji}
                </span>
                {b.name} · {b.at}⭐
              </li>
            );
          })}
        </ul>
      </div>
    </Panel>
  );
}

export function Bar({ pct, className = "bg-buttercup" }: { pct: number; className?: string }) {
  return (
    <div className="h-3.5 overflow-hidden rounded-full border-2 border-navy bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct * 100)}>
      <div className={`h-full rounded-full transition-[width] duration-700 ${className}`} style={{ width: `${Math.max(0, Math.min(1, pct)) * 100}%` }} />
    </div>
  );
}
