import type { Engine } from "./types";

/** Ilustrasi emoji, ajakan, dan warna tombol per jenis aktivitas (tampilan anak) */
export const ENGINE_ART: Record<Engine, { emoji: string; art: string; cta: string; btn: "btn-teal" | "btn-orange" | "btn-sun" | "btn-pink" }> = {
  coloring: { emoji: "🎨", art: "🐘🖌️", cta: "Mulai mewarnai", btn: "btn-teal" },
  drawing: { emoji: "✏️", art: "📝🖍️", cta: "Ayo menggambar", btn: "btn-orange" },
  writing: { emoji: "✍️", art: "🔤✏️", cta: "Ayo menulis", btn: "btn-teal" },
  memory: { emoji: "🃏", art: "🐼🦁", cta: "Main sekarang", btn: "btn-orange" },
  puzzle: { emoji: "🧩", art: "🧩🚀", cta: "Susun puzzle", btn: "btn-teal" },
  story: { emoji: "📖", art: "📖🐰", cta: "Dengar cerita", btn: "btn-pink" },
  flashcard: { emoji: "🦁", art: "🦁🍎", cta: "Ayo kenali", btn: "btn-orange" },
};

export const engineArt = (e: Engine | undefined) => ENGINE_ART[e ?? "drawing"] ?? ENGINE_ART.drawing;
