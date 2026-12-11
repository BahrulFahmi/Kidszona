import Link from "next/link";
import { LEGAL } from "@/lib/legal";

/** Kerangka halaman dokumen hukum: mudah dibaca, bisa dicetak */
export function LegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:py-12">
      <Link href="/" className="text-sm font-bold text-tangerine hover:underline">
        ← {LEGAL.app}
      </Link>
      <article className="chunk mt-4 rounded-[28px] p-6 sm:p-10">
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">{title}</h1>
        <p className="mt-1 text-sm text-muted">Berlaku sejak {LEGAL.effective}</p>
        <p className="mt-5 text-[15px] leading-relaxed">{intro}</p>
        <div className="legal mt-6 space-y-6 text-[15px] leading-relaxed">{children}</div>
        <nav className="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-5 text-sm font-bold">
          <Link href="/privasi" className="text-tangerine hover:underline">
            Kebijakan Privasi
          </Link>
          <Link href="/syarat" className="text-tangerine hover:underline">
            Syarat Layanan
          </Link>
        </nav>
      </article>
    </main>
  );
}

export function Sec({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 font-display text-xl font-semibold">
        {n}. {title}
      </h2>
      <div className="space-y-2 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">{children}</div>
    </section>
  );
}

export function Contact() {
  return LEGAL.contactEmail ? (
    <p>
      Pertanyaan, permintaan, atau keluhan terkait data pribadi dapat dikirim ke{" "}
      <a href={`mailto:${LEGAL.contactEmail}`} className="font-bold text-tangerine hover:underline">
        {LEGAL.contactEmail}
      </a>
      . Kami berupaya menanggapi paling lambat 3 x 24 jam hari kerja.
    </p>
  ) : LEGAL.whatsapp ? (
    <p>
      Pertanyaan, permintaan, atau keluhan terkait data pribadi dapat disampaikan melalui WhatsApp{" "}
      <a href={`https://wa.me/${LEGAL.whatsapp}`} target="_blank" rel="noopener noreferrer" className="font-bold text-tangerine hover:underline">
        +{LEGAL.whatsapp}
      </a>
      . Kami berupaya menanggapi paling lambat 3 x 24 jam hari kerja.
    </p>
  ) : (
    <p>Pertanyaan, permintaan, atau keluhan terkait data pribadi dapat disampaikan kepada pengelola layanan melalui kontak resmi yang tercantum di aplikasi.</p>
  );
}
