import Image from "next/image";
import { Reveal } from "./motion-kit";

/**
 * Tangkapan layar asli aplikasi (diambil dari mode demo dengan data contoh).
 * Perbarui file di /public/screens bila tampilan aplikasi berubah.
 */
const SCREENS = [
  { src: "/screens/beranda.jpg", title: "Beranda anak", note: "Tombol besar, tanpa perlu membaca", tilt: -4 },
  { src: "/screens/mewarnai.jpg", title: "Studio mewarnai", note: "Ember cat, krayon, stiker, dan cetak", tilt: 2 },
  { src: "/screens/cerita.jpg", title: "Cerita dibacakan", note: "Kata disorot saat dibaca", tilt: -2 },
  { src: "/screens/laporan.jpg", title: "Panel orang tua", note: "Laporan & batas waktu layar", tilt: 4 },
];

export function AppScreens() {
  return (
    <section className="overflow-x-clip py-10 sm:py-16">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal>
          <p className="font-display text-lg font-semibold text-tangerine">Lihat langsung</p>
          <h2 className="mt-1 max-w-2xl font-display text-3xl font-semibold sm:text-4xl">Seperti ini tampilannya di HP</h2>
          <p className="mt-3 max-w-2xl text-muted">Tangkapan layar asli aplikasi, bukan ilustrasi. Data di dalamnya contoh.</p>
        </Reveal>
      </div>

      <ul className="mx-auto mt-8 grid max-w-6xl grid-cols-2 gap-x-4 gap-y-8 px-6 pb-4 sm:mt-10 sm:gap-6 md:grid-cols-4">
        {SCREENS.map((s, k) => (
          <Reveal as="li" key={s.src} delay={k * 0.1} className="min-w-0">
            <figure className="group">
              <div
                className="rounded-[24px] border-[3px] border-navy bg-navy p-1 shadow-[0_6px_0_#d6dfeb] sm:rounded-[34px] sm:p-1.5 sm:shadow-[0_8px_0_#d6dfeb] transition duration-300 group-hover:rotate-0 group-hover:-translate-y-1"
                style={{ rotate: `${s.tilt}deg` }}
              >
                <div className="relative overflow-hidden rounded-[19px] bg-white sm:rounded-[27px]">
                  <Image
                    src={s.src}
                    alt={`Tangkapan layar: ${s.title}`}
                    width={780}
                    height={1688}
                    sizes="(min-width: 1024px) 260px, (min-width: 768px) 24vw, 46vw"
                    className="aspect-[390/760] w-full object-cover object-top"
                  />
                </div>
              </div>
              <figcaption className="mt-4 text-center sm:mt-5">
                <p className="font-display text-base font-semibold sm:text-lg">{s.title}</p>
                <p className="text-xs text-muted sm:text-sm">{s.note}</p>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
