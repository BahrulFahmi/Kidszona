"use client";

import { useEffect } from "react";

/**
 * iPhone/iPad Safari mengabaikan user-scalable=no, jadi gerakan cubit di
 * halaman dicegah di sini. Kanvas tetap bisa di-zoom karena memakai pointer
 * event sendiri (bukan zoom halaman).
 */
export function ZoomLock() {
  useEffect(() => {
    const stop = (e: Event) => e.preventDefault();
    document.addEventListener("gesturestart", stop, { passive: false });
    document.addEventListener("gesturechange", stop, { passive: false });
    // Dua jari di luar kanvas: jangan biarkan browser memperbesar halaman
    const multi = (e: TouchEvent) => {
      if (e.touches.length > 1 && !(e.target instanceof Element && e.target.closest(".touch-none"))) e.preventDefault();
    };
    document.addEventListener("touchmove", multi, { passive: false });
    return () => {
      document.removeEventListener("gesturestart", stop);
      document.removeEventListener("gesturechange", stop);
      document.removeEventListener("touchmove", multi);
    };
  }, []);
  return null;
}
