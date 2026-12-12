import Link from "next/link";
import { Check, X } from "lucide-react";
import { DeletedNotice } from "@/components/deleted-notice";
import { HelpButton } from "@/components/help-button";
import { ActivityShowcase } from "@/components/landing/activity-showcase";
import { AppScreens } from "@/components/landing/app-screens";
import { HeroDemo } from "@/components/landing/hero-demo";
import { LandingHeader } from "@/components/landing/landing-header";
import {
  CountUp,
  LandingMotion,
  Marquee,
  Reveal,
  RotatingWord,
} from "@/components/landing/motion-kit";
import { ParentDemo } from "@/components/landing/parent-demo";
import { Testimonials } from "@/components/landing/testimonials";
import { Logo } from "@/components/ui";
import { FAQ } from "@/lib/faq";
import { PLANS } from "@/lib/plans";

const WORDS = [
  { text: "mewarnai", color: "#2EC4B6" },
  { text: "bercerita", color: "#FF8A3D" },
  { text: "menulis", color: "#8338EC" },
  { text: "mengenal dunia", color: "#3A86FF" },
  { text: "berkreasi", color: "#FF5D8F" },
];

const CHIPS = [
  "🎨 Mewarnai",
  "🖍️ Menggambar",
  "✏️ Menulis huruf",
  "📚 Cerita dibacakan",
  "🐾 Mengenal hewan",
  "🍎 Buah & sayur",
  "🚌 Kendaraan",
  "🧩 Puzzle",
  "🃏 Game memori",
  "🖨️ Cetak karya",
  "⭐ Kumpulkan bintang",
  "🗓️ Tema baru tiap pekan",
];

const NOT_HERE = [
  "Iklan dalam bentuk apa pun",
  "Obrolan dengan orang asing",
  "Pembelian di dalam permainan anak",
  "Permintaan nama, foto, atau suara anak",
  "Tautan keluar yang bisa diklik anak",
];
const ALWAYS = [
  "Akun dibuat dan dikelola orang tua",
  "Karya anak tersimpan di perangkat Anda",
  "Batas waktu layar dan layar istirahat",
  "Pengaturan dikunci gerbang orang tua",
  "Hapus akun & data kapan saja",
];

const STEPS = [
  {
    emoji: "👨‍👩‍👧",
    title: "Daftar sebagai orang tua",
    text: "Buat akun gratis dengan email, kurang dari 1 menit.",
  },
  {
    emoji: "⚙️",
    title: "Atur sesuai anak",
    text: "Pilih rentang usia konten dan batas waktu layar.",
  },
  {
    emoji: "🎉",
    title: "Anak bermain & berkreasi",
    text: "Konten baru setiap pekan, karya tersimpan otomatis.",
  },
];

const btnBig =
  "btn3d inline-flex h-14 items-center justify-center gap-2 rounded-2xl px-7 text-lg";

export default function Landing() {
  return (
    <LandingMotion>
      <div className="flex flex-1 flex-col">
        <LandingHeader />
        <DeletedNotice />

        <main className="flex-1 overflow-x-clip">
          {/* ───────── Hero ───────── */}
          <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-8 md:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pb-24">
            <span
              className="absolute -left-24 top-0 -z-10 h-80 w-80 rounded-full bg-tangerine/20 blur-3xl"
              aria-hidden
            />
            <span
              className="absolute -right-16 bottom-10 -z-10 h-96 w-96 rounded-full bg-turquoise/20 blur-3xl"
              aria-hidden
            />
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border-2 border-navy bg-buttercup px-3.5 py-1 font-display text-sm font-semibold shadow-[0_3px_0_var(--color-navy)]">
                ✨ Untuk anak 3–9 tahun
              </span>
              <h1 className="mt-5 font-display text-[40px] font-semibold leading-[1.1] sm:text-5xl lg:text-[58px]">
                Tempat anak
                <br />
                <RotatingWord words={WORDS} />
                <br />
                dengan aman.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted">
                Kidszona menghadirkan mewarnai, menggambar, menulis, cerita,
                mengenal, puzzle, dan game memori dalam satu tempat. Tanpa
                iklan, dengan kontrol penuh di tangan orang tua.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/masuk?mode=daftar"
                  className={`${btnBig} btn-orange`}
                >
                  Coba gratis sekarang
                </Link>
                <a href="#aktivitas" className={`${btnBig} btn-white`}>
                  Lihat aktivitasnya
                </a>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
                {[
                  "Tanpa iklan",
                  "Tanpa obrolan",
                  "Data anak tidak diminta",
                ].map((t) => (
                  <li key={t} className="inline-flex items-center gap-1.5">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-mint text-white">
                      <Check size={13} strokeWidth={3.5} />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.15}>
              <HeroDemo />
            </Reveal>
          </section>

          {/* ───────── Pita aktivitas ───────── */}
          <section className="border-y-2 border-navy/10 bg-white/60 py-5">
            <Marquee items={CHIPS} />
          </section>

          {/* ───────── Angka ───────── */}
          <section className="mx-auto max-w-6xl px-5 py-14">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { v: <CountUp to={7} />, l: "jenis aktivitas", c: "#2EC4B6" },
                { v: "0", l: "iklan, selamanya", c: "#FF5D8F" },
                {
                  v: <CountUp to={9} prefix="3–" />,
                  l: "tahun, usia anak",
                  c: "#FF8A3D",
                },
                {
                  v: <CountUp to={3} suffix=" dtk" />,
                  l: "gerbang orang tua",
                  c: "#8338EC",
                },
              ].map((s, k) => (
                <Reveal key={s.l} delay={k * 0.08}>
                  <div className="chunk rounded-3xl p-5 text-center">
                    <p
                      className="font-display text-4xl font-semibold sm:text-5xl"
                      style={{ color: s.c }}
                    >
                      {s.v}
                    </p>
                    <p className="mt-1 text-sm font-bold text-muted">{s.l}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* ───────── Aktivitas ───────── */}
          <section
            id="aktivitas"
            className="mx-auto max-w-6xl scroll-mt-20 px-5 py-12"
          >
            <Reveal>
              <p className="font-display text-lg font-semibold text-tangerine">
                Belajar sambil bermain
              </p>
              <h2 className="mt-1 max-w-2xl font-display text-3xl font-semibold sm:text-4xl">
                7 aktivitas, masing-masing melatih keterampilan yang berbeda
              </h2>
              <p className="mt-3 max-w-2xl text-muted">
                Tombol besar, gambar, dan suara membuat anak yang belum lancar
                membaca pun bisa bermain sendiri.
              </p>
            </Reveal>
            <div className="mt-10">
              <ActivityShowcase />
            </div>
          </section>

          {/* ───────── Tangkapan layar asli ───────── */}
          <AppScreens />

          {/* ───────── Aman ───────── */}
          <section className="mx-auto max-w-6xl px-5 py-16">
            <Reveal>
              <h2 className="text-center font-display text-3xl font-semibold sm:text-4xl">
                Aman sejak dirancang
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-center text-muted">
                Kami memilih apa yang tidak dimasukkan sama pentingnya dengan
                apa yang dimasukkan.
              </p>
            </Reveal>
            <div className="mt-10 grid gap-5 md:grid-cols-2">
              <Reveal>
                <div className="chunk h-full rounded-[28px] p-6">
                  <h3 className="font-display text-xl font-semibold">
                    Tidak ada di Kidszona
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {NOT_HERE.map((t, k) => (
                      <Reveal
                        as="li"
                        key={t}
                        delay={0.1 + k * 0.07}
                        y={10}
                        className="flex items-center gap-3"
                      >
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-navy bg-[#FFE3EC] text-berry">
                          <X size={15} strokeWidth={3.5} />
                        </span>
                        <span className="font-bold">{t}</span>
                      </Reveal>
                    ))}
                  </ul>
                </div>
              </Reveal>
              <Reveal delay={0.1}>
                <div className="chunk h-full rounded-[28px] p-6">
                  <h3 className="font-display text-xl font-semibold">
                    Selalu di tangan orang tua
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {ALWAYS.map((t, k) => (
                      <Reveal
                        as="li"
                        key={t}
                        delay={0.15 + k * 0.07}
                        y={10}
                        className="flex items-center gap-3"
                      >
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-navy bg-[#DDF5E7] text-mint">
                          <Check size={15} strokeWidth={3.5} />
                        </span>
                        <span className="font-bold">{t}</span>
                      </Reveal>
                    ))}
                  </ul>
                </div>
              </Reveal>
            </div>
          </section>

          {/* ───────── Orang tua ───────── */}
          <section
            id="orang-tua"
            className="scroll-mt-20 bg-gradient-to-b from-white/0 via-white/70 to-white/0 py-16"
          >
            <div className="mx-auto max-w-6xl px-5">
              <Reveal>
                <p className="font-display text-lg font-semibold text-turquoise">
                  Panel Orang Tua
                </p>
                <h2 className="mt-1 max-w-2xl font-display text-3xl font-semibold sm:text-4xl">
                  Anda tahu apa yang dimainkan, dan berapa lama
                </h2>
              </Reveal>
              <div className="mt-10">
                <ParentDemo />
              </div>
            </div>
          </section>

          {/* ───────── Testimoni (muncul hanya bila ada ulasan nyata) ───────── */}
          <Testimonials />

          {/* ───────── Langkah ───────── */}
          <section className="mx-auto max-w-5xl px-5 py-16">
            <Reveal>
              <h2 className="text-center font-display text-3xl font-semibold sm:text-4xl">
                Mulai dalam 3 langkah
              </h2>
            </Reveal>
            <ol className="relative mt-12 grid gap-8 md:grid-cols-3 md:gap-5">
              <span
                className="absolute left-[16%] right-[16%] top-9 hidden border-t-[3px] border-dashed border-navy/25 md:block"
                aria-hidden
              />
              {STEPS.map((st, k) => (
                <Reveal
                  as="li"
                  key={st.title}
                  delay={k * 0.15}
                  className="relative text-center"
                >
                  <span className="relative mx-auto grid h-[72px] w-[72px] place-items-center rounded-full border-[2.5px] border-navy bg-white text-4xl shadow-[0_4px_0_var(--color-navy)]">
                    {st.emoji}
                    <span className="absolute -right-1 -top-1 grid h-7 w-7 place-items-center rounded-full border-2 border-navy bg-tangerine font-display text-sm font-semibold text-white">
                      {k + 1}
                    </span>
                  </span>
                  <h3 className="mt-4 font-display text-xl font-semibold">
                    {st.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted">{st.text}</p>
                </Reveal>
              ))}
            </ol>
          </section>

          {/* ───────── Harga ───────── */}
          <section
            id="harga"
            className="mx-auto max-w-4xl scroll-mt-20 px-5 py-16"
          >
            <Reveal>
              <h2 className="text-center font-display text-3xl font-semibold sm:text-4xl">
                Pilih paket
              </h2>
              <p className="mt-2 text-center text-muted">
                Mulai gratis, tingkatkan kapan saja.
              </p>
            </Reveal>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {PLANS.map((p, k) => {
                const featured = p.id === "premium";
                return (
                  <Reveal key={p.id} delay={k * 0.12}>
                    <div
                      className={`relative h-full overflow-hidden rounded-[32px] border-[2.5px] border-navy p-7 ${
                        featured
                          ? "bg-navy text-white shadow-[0_8px_0_#0f1f36]"
                          : "bg-white shadow-[0_6px_0_#d6dfeb]"
                      }`}
                    >
                      {featured && (
                        <span
                          className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-tangerine/35 blur-2xl"
                          aria-hidden
                        />
                      )}
                      {featured && (
                        <span className="absolute right-5 top-5 rotate-3 rounded-full border-2 border-navy bg-buttercup px-3 py-0.5 font-display text-sm font-semibold text-navy">
                          Terlengkap ⭐
                        </span>
                      )}
                      <h3 className="relative font-display text-2xl font-semibold">
                        {p.name}
                      </h3>
                      <p className="relative mt-2">
                        <span className="font-display text-4xl font-semibold">
                          {p.price}
                        </span>{" "}
                        <span
                          className={`text-sm ${featured ? "text-white/70" : "text-muted"}`}
                        >
                          {p.period}
                        </span>
                      </p>
                      <ul className="relative mt-6 space-y-2.5">
                        {p.features.map((f) => (
                          <li key={f} className="flex gap-2.5">
                            <Check
                              size={20}
                              className={`shrink-0 ${featured ? "text-buttercup" : "text-mint"}`}
                            />{" "}
                            {f}
                          </li>
                        ))}
                      </ul>
                      <Link
                        href="/masuk?mode=daftar"
                        className={`${btnBig} relative mt-7 w-full ${featured ? "btn-sun" : "btn-white"}`}
                      >
                        {featured ? "Mulai Premium" : "Daftar gratis"}
                      </Link>
                    </div>
                  </Reveal>
                );
              })}
            </div>
            <p className="mt-6 text-center text-sm text-muted">
              Pembayaran online segera hadir. Untuk saat ini, Premium diaktifkan
              admin setelah konfirmasi pembayaran melalui tombol Bantuan.
            </p>
          </section>

          {/* ───────── FAQ ───────── */}
          <section
            id="faq"
            className="mx-auto max-w-3xl scroll-mt-20 px-5 py-12"
          >
            <Reveal>
              <h2 className="text-center font-display text-3xl font-semibold sm:text-4xl">
                Pertanyaan umum
              </h2>
            </Reveal>
            <div className="mt-8 space-y-3">
              {FAQ.map((f, k) => (
                <Reveal key={f.q} delay={k * 0.04} y={14}>
                  <details className="group chunk-soft rounded-2xl px-5 py-4 open:border-navy open:shadow-[0_4px_0_var(--color-navy)]">
                    <summary className="flex cursor-pointer list-none items-center gap-3 font-display text-lg font-semibold marker:hidden">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-tangerine text-white transition group-open:rotate-45">
                        +
                      </span>
                      {f.q}
                    </summary>
                    <p className="mt-3 pl-10 text-muted">{f.a}</p>
                  </details>
                </Reveal>
              ))}
            </div>
          </section>

          {/* ───────── Ajakan akhir ───────── */}
          <section className="mx-auto max-w-6xl px-5 pb-20 pt-8">
            <Reveal>
              <div className="relative overflow-hidden rounded-[40px] border-[3px] border-navy bg-gradient-to-br from-[#FF8A3D] via-[#FF5D8F] to-[#8338EC] px-6 py-14 text-center text-white shadow-[0_10px_0_var(--color-navy)]">
                {["⭐", "🎨", "📚", "🧩", "🦖", "✏️"].map((e, k) => (
                  <span
                    key={e}
                    aria-hidden
                    className={`floaty absolute text-3xl opacity-90 sm:text-5xl ${[0, 3].includes(k) ? "" : "hidden sm:block"}`}
                    style={{
                      left: `${[4, 86, 14, 84, 44, 92][k]}%`,
                      top: `${[5, 18, 70, 86, 8, 46][k]}%`,
                      animationDelay: `${-k * 0.7}s`,
                    }}
                  >
                    {e}
                  </span>
                ))}
                <h2 className="relative font-display text-3xl font-semibold sm:text-5xl">
                  Siap berkreasi hari ini?
                </h2>
                <p className="relative mx-auto mt-3 max-w-xl text-white/90">
                  Daftar gratis dalam satu menit. Tanpa kartu kredit.
                </p>
                <Link
                  href="/masuk?mode=daftar"
                  className={`${btnBig} btn-sun relative mt-8`}
                >
                  Buat akun orang tua
                </Link>
              </div>
            </Reveal>
          </section>
        </main>

        <footer className="border-t-2 border-navy/10 bg-white/60">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-5 pb-24 pt-8 text-sm sm:flex-row sm:pb-8">
            <Logo />
            <p className="text-muted sm:ml-3">
              © 2026 Kidszona · Tanpa iklan · Ramah anak
            </p>
            <nav className="flex gap-4 font-bold sm:ml-auto">
              <Link href="/privasi" className="hover:underline">
                Kebijakan Privasi
              </Link>
              <Link href="/syarat" className="hover:underline">
                Syarat Layanan
              </Link>
            </nav>
          </div>
        </footer>
        <HelpButton floating />
      </div>
    </LandingMotion>
  );
}
