import { Brush, Check, PenLine, Palette, ShieldCheck, Sparkles, Timer } from "lucide-react";
import Link from "next/link";
import { DeletedNotice } from "@/components/deleted-notice";
import { HeaderCta } from "@/components/header-cta";
import { ButtonLink, Logo } from "@/components/ui";
import { PLANS } from "@/lib/plans";

const FEATURES = [
  { icon: Brush, title: "Menggambar", text: "Kanvas dengan pensil, krayon, spidol, kuas cat air, dan stiker.", color: "#2EC4B6" },
  { icon: Palette, title: "Mewarnai", text: "Gambar garis bertema dengan alat mewarnai sungguhan dan ember cat.", color: "#FF5D8F" },
  { icon: PenLine, title: "Menulis", text: "Latihan menebalkan huruf, angka, dan kata dengan umpan balik.", color: "#8338EC" },
  { icon: Sparkles, title: "Tema Mingguan", text: "Paket aktivitas baru terbit otomatis setiap Sabtu pagi.", color: "#FF8A3D" },
  { icon: ShieldCheck, title: "Aman & Tanpa Iklan", text: "Gerbang orang tua melindungi pengaturan dan langganan.", color: "#52B788" },
  { icon: Timer, title: "Waktu Layar Sehat", text: "Atur batas sesi 15–30 menit dengan pengingat istirahat.", color: "#1D3557" },
];

export default function Landing() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b border-white/70 bg-white/70 shadow-[0_6px_20px_-16px_rgba(29,53,87,.45)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="flex items-center gap-2">
            <a href="#fitur" className="hidden rounded-lg px-3 py-2 text-sm font-bold hover:bg-mist sm:block">Fitur</a>
            <a href="#harga" className="hidden rounded-lg px-3 py-2 text-sm font-bold hover:bg-mist sm:block">Harga</a>
            <HeaderCta />
          </nav>
        </div>
      </header>

      <DeletedNotice />
      <main className="flex-1 overflow-x-clip">
        <section className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
          <span className="absolute -left-20 top-10 -z-10 h-72 w-72 rounded-full bg-tangerine/20 blur-3xl" aria-hidden />
          <span className="absolute -right-10 bottom-0 -z-10 h-80 w-80 rounded-full bg-turquoise/20 blur-3xl" aria-hidden />
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-turquoise shadow-sm ring-1 ring-black/5">
              <Sparkles size={14} /> Untuk anak 3–9 tahun
            </span>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-tight md:text-5xl">
              Ruang kreatif digital yang <span className="bg-gradient-to-r from-tangerine to-berry bg-clip-text text-transparent">aman</span> dan <span className="bg-gradient-to-r from-turquoise to-[#3A86FF] bg-clip-text text-transparent">menyenangkan</span>.
            </h1>
            <p className="mt-4 max-w-lg text-lg text-muted">
              Menggambar, mewarnai, menulis, dan game edukatif dalam satu tempat — dengan konten baru setiap pekan dan kontrol penuh untuk orang tua.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/masuk?mode=daftar" size="lg">Coba gratis</ButtonLink>
              <ButtonLink href="#harga" variant="secondary" size="lg">Lihat paket</ButtonLink>
            </div>
          </div>
          <div className="relative">
            <div className="grid grid-cols-3 gap-4">
              {["/content/dino.svg", "/content/sea-scene.svg", "/content/write-abc.svg", "/content/dino-scene.svg", "/content/rocket.svg", "/content/frame-card.svg"].map((src, i) => (
                <div key={src} className={`floaty aspect-square overflow-hidden rounded-3xl bg-white p-3 shadow-[0_2px_4px_rgba(29,53,87,.06),0_22px_40px_-20px_rgba(29,53,87,.45)] ring-1 ring-black/5 ${i % 2 ? "mt-8" : ""}`} style={{ animationDelay: `${-i * 0.8}s`, ["--rot" as string]: `${i % 2 ? 3 : -3}deg` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-contain" />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="fitur" className="bg-gradient-to-b from-white/60 to-white/0 py-16">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="font-display text-3xl font-semibold">Semua yang anak butuhkan untuk berkreasi</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="card-lift surface rounded-3xl p-6">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl text-white" style={{ background: `linear-gradient(150deg, color-mix(in srgb, ${f.color} 70%, white), ${f.color})`, boxShadow: `0 10px 20px -10px ${f.color}, inset 0 1px 0 rgba(255,255,255,.35)` }}>
                    <f.icon size={20} />
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="harga" className="mx-auto max-w-4xl px-5 py-16">
          <h2 className="text-center font-display text-3xl font-semibold">Pilih paket</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {PLANS.map((p) => {
              const featured = p.id === "premium";
              return (
                <div key={p.id} className={`relative overflow-hidden rounded-3xl p-7 ${featured ? "bg-gradient-to-b from-[#22416A] to-navy text-white shadow-[0_30px_60px_-30px_rgba(29,53,87,.9)]" : "surface"}`}>
                  {featured && <span className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-tangerine/30 blur-2xl" aria-hidden />}
                  {featured && <span className="absolute right-5 top-5 rounded-full bg-buttercup px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-navy">Terpopuler</span>}
                  <h3 className="relative font-display text-xl font-semibold">{p.name}</h3>
                  <p className="mt-2">
                    <span className="font-display text-3xl font-semibold">{p.price}</span> <span className={`text-sm ${featured ? "text-white/70" : "text-muted"}`}>{p.period}</span>
                  </p>
                  <ul className="mt-5 space-y-2 text-sm">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2">
                        <Check size={18} className={`shrink-0 ${featured ? "text-buttercup" : "text-mint"}`} /> {f}
                      </li>
                    ))}
                  </ul>
                  <ButtonLink href="/masuk?mode=daftar" variant={featured ? "primary" : "secondary"} className="mt-6 w-full">
                    {featured ? "Mulai Premium" : "Daftar gratis"}
                  </ButtonLink>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-line/70 bg-white/50 py-6 text-center text-sm text-muted">
        © 2026 Dunia Main & Kreasi · Tanpa iklan · Ramah anak ·{" "}
        <Link href="/privasi" className="font-bold hover:text-navy hover:underline">
          Kebijakan Privasi
        </Link>{" "}
        ·{" "}
        <Link href="/syarat" className="font-bold hover:text-navy hover:underline">
          Syarat Layanan
        </Link>
      </footer>
    </div>
  );
}
