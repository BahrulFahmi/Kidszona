"use client";

import { useEffect, useState } from "react";

/** Konfirmasi setelah akun dihapus (dibaca dari ?akun=dihapus setelah mount) */
export function DeletedNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("akun") !== "dihapus") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hanya sekali setelah mount
    setShow(true);
    window.history.replaceState(null, "", "/");
  }, []);
  if (!show) return null;
  return (
    <div role="status" className="mx-auto mt-4 flex max-w-3xl items-center gap-3 rounded-2xl border border-mint/40 bg-mint/10 px-4 py-3 text-sm font-bold text-navy">
      Akun dan data Anda sudah dihapus. Terima kasih telah menggunakan Dunia Main & Kreasi.
      <button type="button" onClick={() => setShow(false)} className="ml-auto cursor-pointer rounded-lg px-2 py-1 hover:bg-white/60" aria-label="Tutup">
        ✕
      </button>
    </div>
  );
}
