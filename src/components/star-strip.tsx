"use client";

import { BADGES, badgeProgress, goalProgress, useStars } from "@/lib/stars";
import { Bar } from "./star-goal";

/** Beranda anak: lencana berikutnya + target hadiah dari orang tua, dengan bilah kemajuan */
export function StarStrip() {
  const s = useStars();
  const b = badgeProgress(s.stars);
  const goal = goalProgress(s);

  return (
    <section className={`grid gap-3 ${goal ? "md:grid-cols-2" : ""}`} aria-label="Bintang dan lencana">
      <div className="chunk flex items-center gap-3 rounded-[24px] p-3.5 sm:gap-4 sm:p-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#FFF1C7] text-4xl" aria-hidden>
          {b.current?.emoji ?? "⭐"}
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="font-display text-lg font-semibold leading-tight sm:text-xl">
            {b.current ? `Lencanamu: ${b.current.name}` : "Kumpulkan bintang, buka lencana!"}
          </p>
          {b.next ? (
            <>
              <Bar pct={b.pct} />
              <p className="text-[13px] font-extrabold text-navy/70">
                {b.toNext} bintang lagi menuju <span aria-hidden>{b.next.emoji}</span> {b.next.name}
              </p>
            </>
          ) : (
            <p className="text-[13px] font-extrabold text-navy/70">Semua lencana sudah kamu dapat. Hebat!</p>
          )}
          <p className="flex gap-1 text-lg leading-none" aria-label={`${b.got.length} dari ${BADGES.length} lencana`}>
            {BADGES.map((x) => (
              <span key={x.at} className={s.stars >= x.at ? "" : "grayscale opacity-30"} aria-hidden>
                {x.emoji}
              </span>
            ))}
          </p>
        </div>
      </div>

      {goal && (
        <div className="chunk flex items-center gap-3 rounded-[24px] bg-[#E6F7F5] p-3.5 sm:gap-4 sm:p-4">
          <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white text-4xl ${goal.done ? "animate-bounce" : ""}`} aria-hidden>
            🎁
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="truncate font-display text-lg font-semibold leading-tight sm:text-xl">{goal.reward}</p>
            <Bar pct={goal.have / goal.target} className="bg-[#2EC4B6]" />
            <p className="text-[13px] font-extrabold text-navy/70">
              {goal.done ? "Hore, tercapai! Bilang ke Ayah/Ibu, ya!" : `⭐ ${goal.have} / ${goal.target} · hadiah dari Ayah/Ibu`}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
