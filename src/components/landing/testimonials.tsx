import { Quote } from "lucide-react";
import { TESTIMONIALS } from "@/lib/testimonials";
import { Reveal } from "./motion-kit";

const TONES = ["#FFF6DD", "#E4F7F4", "#FFE8EF", "#F3EBFF"];

/** Tidak dirender sama sekali sampai ada ulasan nyata di src/lib/testimonials.ts. */
export function Testimonials() {
  if (TESTIMONIALS.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 py-16">
      <Reveal>
        <h2 className="text-center font-display text-3xl font-semibold sm:text-4xl">Kata orang tua</h2>
      </Reveal>
      <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {TESTIMONIALS.map((t, k) => (
          <Reveal as="li" key={`${t.name}-${k}`} delay={k * 0.08}>
            <figure className="chunk h-full rounded-[24px] p-6" style={{ background: TONES[k % TONES.length] }}>
              <Quote size={28} className="text-tangerine" aria-hidden />
              <blockquote className="mt-3 text-[17px] leading-relaxed">{t.quote}</blockquote>
              <figcaption className="mt-4 text-sm">
                <span className="font-bold">{t.name}</span>
                <span className="text-muted">
                  {" "}
                  · {t.role}
                  {t.city && `, ${t.city}`}
                </span>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
