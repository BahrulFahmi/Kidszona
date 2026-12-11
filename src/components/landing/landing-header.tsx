"use client";

import { useEffect, useState } from "react";
import { HeaderCta } from "../header-cta";
import { Logo } from "../ui";

/** Header transparan yang menjadi solid saat halaman digulir */
export function LandingHeader() {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={`sticky top-0 z-30 transition-all duration-300 ${
        solid ? "border-b border-white/70 bg-white/80 shadow-[0_6px_20px_-16px_rgba(29,53,87,.45)] backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav className="flex items-center gap-1">
          {[
            ["#aktivitas", "Aktivitas"],
            ["#orang-tua", "Orang tua"],
            ["#harga", "Harga"],
            ["#faq", "FAQ"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="hidden rounded-lg px-3 py-2 text-sm font-bold hover:bg-white/70 md:block">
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
