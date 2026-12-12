"use client";

import { useCallback, useEffect, useState } from "react";
import { HardDrive, Loader2, Sparkles, Trash2 } from "lucide-react";
import { useConfirm } from "@/lib/confirm";
import { repo } from "@/lib/repo";
import { STORAGE_QUOTA, analyzeStorage, formatBytes, loadStorageData, optimizeObject, type StorageData } from "@/lib/storage-tools";
import { Button, Panel } from "../ui";

/** Ringkasan admin: pemakaian storage, bersihkan file tak terpakai, perkecil file besar */
export function StoragePanel() {
  const { confirm, notify } = useConfirm();
  const [data, setData] = useState<StorageData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [work, setWork] = useState<string | null>(null);

  const load = useCallback(() => {
    loadStorageData()
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Gagal memuat data storage"));
  }, []);
  useEffect(load, [load]);

  if (repo.mode === "demo") return null;

  const a = data ? analyzeStorage(data) : null;
  const pct = a ? a.total / STORAGE_QUOTA : 0;
  const orphanBytes = a?.orphans.reduce((s, o) => s + o.size, 0) ?? 0;
  const bigBytes = a?.candidates.reduce((s, o) => s + o.size, 0) ?? 0;

  const clean = async () => {
    if (!a) return;
    const ok = await confirm({
      title: `Hapus ${a.orphans.length} file tak terpakai?`,
      message: `File ini tidak dipakai konten, kategori, atau tema mana pun (${formatBytes(orphanBytes)}). Penghapusan tidak bisa dibatalkan.`,
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;
    setWork("Menghapus…");
    try {
      await repo.removeFiles(a.orphans.map((o) => o.name));
    } catch (e) {
      void notify("Gagal menghapus", e instanceof Error ? e.message : undefined);
    } finally {
      setWork(null);
      load();
    }
  };

  const optimize = async () => {
    if (!a || !data) return;
    const ok = await confirm({
      title: `Perkecil ${a.candidates.length} file?`,
      message:
        "Gambar besar diubah ke ukuran & format hemat, dan PDF cerita dipecah menjadi gambar per halaman. Konten otomatis diarahkan ke file baru, lalu file lama dihapus. Jangan tutup halaman ini sampai selesai.",
      confirmLabel: "Perkecil",
    });
    if (!ok) return;
    let saved = 0;
    const failed: string[] = [];
    for (let i = 0; i < a.candidates.length; i++) {
      const o = a.candidates[i];
      const label = `File ${i + 1}/${a.candidates.length}`;
      setWork(label);
      try {
        saved += await optimizeObject(data, o, (m) => setWork(`${label} · ${m}`));
      } catch {
        failed.push(o.name);
      }
    }
    setWork(null);
    load();
    void notify(
      `Selesai, hemat ${formatBytes(saved)}`,
      failed.length ? `${failed.length} file gagal diproses dan dibiarkan apa adanya.` : "Semua konten sudah memakai file baru.",
    );
  };

  return (
    <Panel title="Penyimpanan file" description="Gambar, PDF, dan audio konten di Supabase Storage (paket gratis: 1 GB).">
      {error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : !a ? (
        <Loader2 size={18} className="animate-spin text-muted" />
      ) : (
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <HardDrive size={16} /> {formatBytes(a.total)} dari 1 GB
              </span>
              <span className="text-xs text-muted">{a.count} file</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
              <div className={`h-full rounded-full ${pct > 0.8 ? "bg-red-500" : pct > 0.6 ? "bg-tangerine" : "bg-turquoise"}`} style={{ width: `${Math.max(1, Math.min(100, pct * 100))}%` }} />
            </div>
            {pct > 0.8 && <p className="mt-1.5 text-xs font-bold text-red-600">Storage hampir penuh. Perkecil file besar, bersihkan file tak terpakai, atau naikkan paket Supabase.</p>}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-line p-3">
              <p className="text-sm font-bold">File besar: {a.candidates.length}</p>
              <p className="mb-2 text-xs text-muted">{a.candidates.length ? `${formatBytes(bigBytes)} bisa diperkecil` : "Semua file sudah hemat."}</p>
              <Button size="sm" variant="secondary" disabled={!a.candidates.length || !!work} onClick={() => void optimize()}>
                <Sparkles size={15} /> Perkecil
              </Button>
            </div>
            <div className="rounded-xl border border-line p-3">
              <p className="text-sm font-bold">Tak terpakai: {a.orphans.length}</p>
              <p className="mb-2 text-xs text-muted">{a.orphans.length ? `${formatBytes(orphanBytes)} · lebih dari 1 hari` : "Tidak ada file yatim."}</p>
              <Button size="sm" variant="secondary" disabled={!a.orphans.length || !!work} onClick={() => void clean()}>
                <Trash2 size={15} /> Bersihkan
              </Button>
            </div>
          </div>
          {work && (
            <p className="inline-flex items-center gap-2 text-sm font-bold text-muted">
              <Loader2 size={15} className="animate-spin" /> {work}
            </p>
          )}
          <p className="text-xs text-muted">Unggahan baru otomatis diperkecil. Lembar cetak PDF dan audio tidak diubah.</p>
        </div>
      )}
    </Panel>
  );
}
