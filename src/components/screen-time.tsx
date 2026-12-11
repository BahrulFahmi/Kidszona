"use client";

import { useEffect, useState } from "react";
import { useSettings } from "@/lib/settings";
import { ParentalGate } from "./parental-gate";

const START_KEY = "dmk.session.start";

/** Pengatur waktu layar: setelah batas tercapai, layar istirahat muncul sampai orang tua membuka. */
export function ScreenTimeGuard() {
  const { screenLimit } = useSettings();
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!screenLimit) return;
    const startRaw = sessionStorage.getItem(START_KEY);
    const start = startRaw ? Number(startRaw) : Date.now();
    if (!startRaw) sessionStorage.setItem(START_KEY, String(start));
    const check = () => setExpired(Date.now() - start >= screenLimit * 60_000);
    check();
    const id = setInterval(check, 15_000);
    return () => clearInterval(id);
  }, [screenLimit]);

  if (!screenLimit || !expired) return null;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 bg-gradient-to-br from-mist to-cloud p-6 text-center">
      <div className="text-7xl" aria-hidden>
        😴
      </div>
      <div>
        <h2 className="font-display text-3xl font-semibold">Waktunya istirahat!</h2>
        <p className="mt-2 text-muted">Kamu sudah bermain {screenLimit} menit. Ayo minum air dan regangkan badan.</p>
      </div>
      <ParentalGate
        title="Lanjutkan bermain?"
        description="Orang tua dapat membuka sesi baru."
        onPass={() => {
          sessionStorage.setItem(START_KEY, String(Date.now()));
          setExpired(false);
          window.location.reload();
        }}
      />
    </div>
  );
}
