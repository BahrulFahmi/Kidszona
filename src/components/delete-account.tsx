"use client";

import { useState } from "react";
import Link from "next/link";
import { FileText, ShieldCheck, Trash2 } from "lucide-react";
import { ACTIVITY_LOG_KEY } from "@/lib/activity-log";
import { useAuth } from "@/lib/auth";
import { deleteAllDrafts } from "@/lib/drafts";
import { repo } from "@/lib/repo";
import { HelpButton } from "./help-button";
import { Button, Modal, Panel, inputCls } from "./ui";

const LOCAL_KEYS = ["dmk.settings.v1", "dmk.session.start", ACTIVITY_LOG_KEY];

/** Akun & privasi: tautan dokumen hukum dan hapus akun beserta semua data */
export function AccountPrivacy() {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    if (!profile) return;
    setBusy(true);
    setError(null);
    try {
      await repo.deleteAccount();
      // Bersihkan karya & pengaturan di perangkat ini
      await deleteAllDrafts(profile.id).catch(() => undefined);
      LOCAL_KEYS.forEach((k) => localStorage.removeItem(k));
      window.location.replace("/?akun=dihapus");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menghapus akun.");
      setBusy(false);
    }
  };

  return (
    <Panel title="Akun & privasi" description="Data apa yang kami simpan dan hak Anda atas data tersebut.">
      <div className="flex flex-wrap gap-2">
        <Link href="/privasi" target="_blank" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold hover:bg-mist">
          <ShieldCheck size={16} /> Kebijakan Privasi
        </Link>
        <Link href="/syarat" target="_blank" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold hover:bg-mist">
          <FileText size={16} /> Syarat Layanan
        </Link>
        <HelpButton />
        <button
          type="button"
          onClick={() => {
            setTyped("");
            setError(null);
            setOpen(true);
          }}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-bold text-red-600 hover:bg-red-100 sm:ml-auto"
        >
          <Trash2 size={16} /> Hapus akun & data
        </button>
      </div>

      <Modal open={open} onClose={() => !busy && setOpen(false)} title="Hapus akun & semua data?">
        <div className="space-y-4 text-sm">
          <p>Tindakan ini permanen dan tidak bisa dibatalkan. Yang akan dihapus:</p>
          <ul className="ml-5 list-disc space-y-1">
            <li>
              Akun <strong>{profile?.email}</strong> beserta nama dan status paket, termasuk sisa masa Premium.
            </li>
            <li>Semua karya dan draf anak di perangkat ini.</li>
            <li>Pengaturan dan riwayat bermain di perangkat ini (bintang, batas waktu layar, suara, laporan aktivitas).</li>
          </ul>
          <p className="text-muted">Karya di perangkat lain tidak ikut terhapus sampai data situs di perangkat tersebut dibersihkan.</p>
          <label className="flex flex-col gap-1.5">
            <span className="font-bold">
              Ketik <span className="rounded bg-mist px-1.5 font-mono">HAPUS</span> untuk melanjutkan
            </span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} className={inputCls} autoComplete="off" placeholder="HAPUS" />
          </label>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 font-semibold text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
              Batal
            </Button>
            <Button variant="danger" onClick={() => void remove()} disabled={busy || typed.trim().toUpperCase() !== "HAPUS"}>
              {busy ? "Menghapus…" : "Hapus permanen"}
            </Button>
          </div>
        </div>
      </Modal>
    </Panel>
  );
}
