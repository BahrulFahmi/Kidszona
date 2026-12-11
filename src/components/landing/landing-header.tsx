"use client";

import { useEffect, useState } from "react";
import { HeaderCta } from "../header-cta";
import { Logo } from "../ui";

/** Header melayang berbentuk kapsul; mengecil saat halaman digulir */
export function LandingHeader() {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className="pointer-events-none sticky top-0 z-30 px-3 pt-3 sm:px-5">
      {/* Kapsul melayang: lebih ringkas & solid saat halaman digulir */}
      <div
        className={`pointer-events-auto mx-auto flex items-center justify-between rounded-full border-[2.5px] border-navy bg-white/90 backdrop-blur-xl transition-all duration-300 ${
          solid ? "h-14 max-w-5xl px-3 shadow-[0_5px_0_var(--color-navy),0_18px_30px_-18px_rgba(29,53,87,.55)]" : "h-16 max-w-6xl px-4 shadow-[0_4px_0_#d6dfeb]"
        }`}
      >
        <Logo />
        <nav className="flex items-center gap-1">
          {[
            ["#aktivitas", "Aktivitas"],
            ["#orang-tua", "Orang tua"],
            ["#harga", "Harga"],
            ["#faq", "FAQ"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="hidden rounded-full px-3 py-2 text-sm font-bold hover:bg-mist md:block">
              {label}
            </a>
          ))}
          <span className="ml-1 flex items-center gap-2">
            <HeaderCta />
          </span>
        </nav>
      </div>
    </header>
  );
}
