"use client";

import { useRef, useState } from "react";
import { Check, Dices, Wand2, X } from "lucide-react";
import { autoColor } from "@/lib/autocolor";
import { canvasToFile } from "@/lib/media";
import { repo } from "@/lib/repo";
import { Button } from "../ui";

/**
 * Membuat "gambar contoh berwarna" otomatis dari gambar mewarnai (gambar/PDF).
 * Admin bisa mengacak ulang warna sampai cocok, lalu menyimpannya sebagai contoh.
 */
export function AutoColorButton({ lineArt, onUse }: { lineArt: string; onUse: (url: string) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [fillOutside, setFillOutside] = useState(false);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const seed = useRef(1);

  const run = async (nextSeed: number, outside = fillOutside) => {
    seed.current = nextSeed;
    setBusy(true);
    setErr(null);
    try {
      const c = await autoColor(lineArt, { seed: nextSeed, fillOutside: outside });
      canvas.current = c;
      setPreview(c.toDataURL("image/jpeg", 0.85));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal mewarnai gambar");
    } finally {
      setBusy(false);
    }
  };

  const start = () => {
    setOpen(true);
    setPreview(null);
    void run(Math.floor(Math.random() * 1e9));
  };

  const use = async () => {
    if (!canvas.current) return;
    setSaving(true);
    setErr(null);
    try {
      const file = await canvasToFile(canvas.current, "contoh-berwarna.jpg", "image/jpeg", 0.9);
      onUse(await repo.uploadFile(file, "reference"));
      setOpen(false);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal menyimpan gambar");
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <Button type="button" variant="secondary" size="sm" onClick={start} disabled={!lineArt} title={lineArt ? undefined : "Unggah gambar mewarnai dulu"}>
        <Wand2 size={15} /> Warnai otomatis
      </Button>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-line bg-white p-3">
      <div className="relative grid min-h-48 place-items-center overflow-hidden rounded-xl border border-line bg-mist">
        {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau data URL lokal */}
        {preview && <img src={preview} alt="Pratinjau contoh berwarna" className={`max-h-80 w-auto object-contain transition ${busy ? "opacity-40" : ""}`} />}
        {busy && <span className="absolute h-8 w-8 animate-spin rounded-full border-4 border-line border-t-tangerine" aria-label="Mewarnai" />}
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={fillOutside}
          onChange={(e) => {
            setFillOutside(e.target.checked);
            void run(seed.current, e.target.checked);
          }}
          className="h-4 w-4 accent-[#FF8A3D]"
        />
        Warnai juga latar luar
      </label>
      <p className="text-xs text-muted">Warna dipilih acak per bidang tertutup. Bila ada warna yang bocor, garis di gambar aslinya mungkin terputus.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={use} disabled={busy || saving || !preview}>
          <Check size={15} /> {saving ? "Menyimpan…" : "Pakai sebagai contoh"}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={() => void run(Math.floor(Math.random() * 1e9))} disabled={busy || saving}>
          <Dices size={15} /> Acak ulang warna
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)} disabled={saving}>
          <X size={15} /> Tutup
        </Button>
      </div>
    </div>
  );
}
