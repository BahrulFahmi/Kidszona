"use client";

import { useEffect } from "react";

/** Daftarkan service worker hanya di produksi, agar dev server tidak tersangkut cache */
export function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
