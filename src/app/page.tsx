import { Brush, Check, PenLine, Palette, ShieldCheck, Sparkles, Timer } from "lucide-react";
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
      <header className="sticky top-0 z-30 border-b border-line bg-cloud/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="flex items-center gap-2">
            <a href="#fitur" className="hidden rounded-lg px-3 py-2 text-sm font-bold hover:bg-mist sm:block">Fitur</a>
            <a href="#harga" className="hidden rounded-lg px-3 py-2 text-sm font-bold hover:bg-mist sm:block">Harga</a>
            <HeaderCta />
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-turquoise">
              <Sparkles size={14} /> Untuk anak 3–9 tahun
            </span>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-tight md:text-5xl">
              Ruang kreatif digital yang <span className="text-tangerine">aman</span> dan <span className="text-turquoise">menyenangkan</span>.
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
            <div className="grid grid-cols-3 gap-3">
              {["/content/dino.svg", "/content/sea-scene.svg", "/content/write-abc.svg", "/content/dino-scene.svg", "/content/rocket.svg", "/content/frame-card.svg"].map((src, i) => (
                <div key={src} className={`aspect-square overflow-hidden rounded-2xl border border-line bg-white p-2 shadow-sm ${i % 2 ? "translate-y-6" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-contain" />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="fitur" className="border-y border-line bg-white py-16">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="font-display text-3xl font-semibold">Semua yang anak butuhkan untuk berkreasi</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="rounded-2xl border border-line p-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl text-white" style={{ background: f.color }}>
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
                <div key={p.id} className={`rounded-2xl border p-6 ${featured ? "border-tangerine bg-white shadow-lg" : "border-line bg-white"}`}>
                  <h3 className="font-display text-xl font-semibold">{p.name}</h3>
                  <p className="mt-2">
                    <span className="font-display text-3xl font-semibold">{p.price}</span> <span className="text-sm text-muted">{p.period}</span>
                  </p>
                  <ul className="mt-5 space-y-2 text-sm">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2">
                        <Check size={18} className="shrink-0 text-mint" /> {f}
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

      <footer className="border-t border-line py-6 text-center text-sm text-muted">© 2026 Dunia Main & Kreasi · Tanpa iklan · Ramah anak</footer>
    </div>
  );
}
