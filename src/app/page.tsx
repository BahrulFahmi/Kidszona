import { BarChart3, Check, Printer, ShieldCheck, Sparkles, Timer } from "lucide-react";
import Link from "next/link";
import { DeletedNotice } from "@/components/deleted-notice";
import { HeaderCta } from "@/components/header-cta";
import { HelpButton } from "@/components/help-button";
import { ButtonLink, Logo } from "@/components/ui";
import { FAQ } from "@/lib/faq";
import { PLANS } from "@/lib/plans";

const ACTIVITIES = [
  { emoji: "🎨", title: "Mewarnai", text: "Gambar bertema dengan krayon, spidol, kuas, ember cat, dan contoh warna.", color: "#2EC4B6" },
  { emoji: "🖍️", title: "Menggambar", text: "Kanvas bebas dengan stiker, zoom, dan karya yang tersimpan otomatis.", color: "#FF5D8F" },
  { emoji: "✏️", title: "Menulis", text: "Menebalkan huruf, angka, dan kata dengan panduan arah.", color: "#8338EC" },
  { emoji: "📚", title: "Cerita Anak", text: "Buku cerita bergambar yang dibacakan, halaman demi halaman.", color: "#FF8A3D" },
  { emoji: "🐾", title: "Mengenal", text: "Kartu hewan, buah, sayur, dan kendaraan, lengkap dengan suara dan kuis tebak.", color: "#4CC9F0" },
  { emoji: "🧩", title: "Puzzle", text: "Susun gambar 4, 9, atau 16 potong sesuai kemampuan anak.", color: "#52B788" },
  { emoji: "🃏", title: "Game Memori", text: "Cari pasangan kartu untuk melatih daya ingat dan fokus.", color: "#FFB703" },
];

const PARENTS = [
  { icon: ShieldCheck, title: "Aman & tanpa iklan", text: "Tanpa iklan dan obrolan. Tidak meminta data pribadi anak.", color: "#52B788" },
  { icon: Timer, title: "Waktu layar sehat", text: "Batas sesi 15–30 menit dengan layar istirahat.", color: "#1D3557" },
  { icon: BarChart3, title: "Laporan aktivitas", text: "Lihat waktu bermain dan aktivitas favorit anak per minggu.", color: "#FF8A3D" },
  { icon: Printer, title: "Cetak & unduh", text: "Simpan karya anak sebagai gambar atau PDF berwarna.", color: "#8338EC" },
];

const STEPS = [
  { n: 1, title: "Daftar sebagai orang tua", text: "Buat akun gratis dengan email dalam 1 menit." },
  { n: 2, title: "Atur sesuai anak", text: "Pilih rentang usia dan batas waktu layar." },
  { n: 3, title: "Anak bermain & berkreasi", text: "Konten baru setiap pekan, karya tersimpan otomatis." },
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
            <a href="#faq" className="hidden rounded-lg px-3 py-2 text-sm font-bold hover:bg-mist md:block">FAQ</a>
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
              Kidszona: mewarnai, menggambar, menulis, cerita, mengenal, puzzle, dan game memori dalam satu tempat. Konten baru setiap pekan dan kontrol penuh untuk orang tua.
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
            <h2 className="font-display text-3xl font-semibold">7 jenis aktivitas dalam satu tempat</h2>
            <p className="mt-2 max-w-2xl text-muted">Dirancang dengan tombol besar dan suara, supaya anak yang belum lancar membaca pun bisa bermain sendiri.</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ACTIVITIES.map((f) => (
                <div key={f.title} className="chunk rounded-3xl p-5">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl text-3xl" style={{ background: `color-mix(in srgb, ${f.color} 18%, white)` }} aria-hidden>
                    {f.emoji}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="orang-tua" className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="font-display text-3xl font-semibold">Tenang untuk orang tua</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PARENTS.map((f) => (
              <div key={f.title} className="card-lift surface rounded-3xl p-6">
                <span className="grid h-12 w-12 place-items-center rounded-2xl text-white" style={{ background: `linear-gradient(150deg, color-mix(in srgb, ${f.color} 70%, white), ${f.color})` }}>
                  <f.icon size={20} />
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white/50 py-16">
          <div className="mx-auto max-w-5xl px-5">
            <h2 className="text-center font-display text-3xl font-semibold">Mulai dalam 3 langkah</h2>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {STEPS.map((st) => (
                <li key={st.n} className="chunk rounded-3xl p-6 text-center">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-tangerine font-display text-xl font-semibold text-white">{st.n}</span>
                  <h3 className="mt-3 font-display text-lg font-semibold">{st.title}</h3>
                  <p className="mt-1 text-sm text-muted">{st.text}</p>
                </li>
              ))}
            </ol>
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
          <p className="mt-5 text-center text-sm text-muted">Pembayaran online segera hadir. Untuk saat ini, Premium diaktifkan oleh admin setelah konfirmasi pembayaran; gunakan tombol Bantuan untuk menghubungi kami.</p>
        </section>
        <section id="faq" className="mx-auto max-w-3xl px-5 pb-20">
          <h2 className="text-center font-display text-3xl font-semibold">Pertanyaan umum</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="group chunk-soft rounded-2xl bg-white px-5 py-4">
                <summary className="cursor-pointer list-none font-display text-lg font-semibold marker:hidden">
                  <span className="mr-2 inline-block text-tangerine transition group-open:rotate-90">›</span>
                  {f.q}
                </summary>
                <p className="mt-2 pl-5 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-10 text-center">
            <ButtonLink href="/masuk?mode=daftar" size="lg">
              Daftar gratis sekarang
            </ButtonLink>
          </div>
        </section>
      </main>
      <HelpButton floating />

      <footer className="border-t border-line/70 bg-white/50 py-6 text-center text-sm text-muted">
        © 2026 Kidszona · Tanpa iklan · Ramah anak ·{" "}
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
