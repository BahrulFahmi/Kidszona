import type { Activity, CategoryRow, Theme } from "./types";

/** Data awal mode demo (tanpa Supabase). Disalin ke localStorage saat pertama dibuka. */

export const PALETTE = ["#FF8A3D", "#2EC4B6", "#FFD166", "#FF5D8F", "#52B788", "#8338EC", "#4CC9F0", "#8D5524"];

export const SAMPLE_CATEGORIES: CategoryRow[] = [
  { slug: "menggambar", name: "Menggambar", icon: "Brush", engine: "drawing", color: "#2EC4B6", sort_order: 10, is_active: true },
  { slug: "mewarnai", name: "Mewarnai", icon: "Palette", engine: "coloring", color: "#FF5D8F", sort_order: 20, is_active: true },
  { slug: "menulis", name: "Menulis", icon: "PenLine", engine: "writing", color: "#8338EC", sort_order: 30, is_active: true },
  { slug: "memori", name: "Game Memori", icon: "Layers", engine: "memory", color: "#FF8A3D", sort_order: 40, is_active: true },
  { slug: "puzzle", name: "Puzzle", icon: "Puzzle", engine: "puzzle", color: "#52B788", sort_order: 50, is_active: true },
];

export const SAMPLE_THEMES: Theme[] = [
  { slug: "pekan-01-dinosaurus", title: "Petualangan Dinosaurus", tagline: "Jelajahi zaman purba", emoji: "🦖", color: "#52B788", publish_at: "2026-11-28T06:00:00+07:00" },
  { slug: "pekan-02-bawah-laut", title: "Dunia Bawah Laut", tagline: "Menyelam bersama ikan", emoji: "🐠", color: "#2EC4B6", publish_at: "2026-12-05T06:00:00+07:00" },
  { slug: "pekan-03-luar-angkasa", title: "Luar Angkasa", tagline: "Meluncur ke bintang", emoji: "🚀", color: "#8338EC", publish_at: "2026-12-12T06:00:00+07:00" },
];

const A = (a: Omit<Activity, "printable_pdf_url"> & { printable_pdf_url?: string | null }): Activity => ({
  printable_pdf_url: null,
  ...a,
});

export const SAMPLE_ACTIVITIES: Activity[] = [
  A({ id: "draw-blank", title: "Kanvas Bebas", category: "menggambar", theme_slug: null, age_group: "all", thumbnail_url: "/content/blank.svg", config: {}, is_premium: false, publish_at: "2026-11-01T00:00:00+07:00" }),
  A({ id: "draw-card", title: "Kartu Ucapan", category: "menggambar", theme_slug: null, age_group: "all", thumbnail_url: "/content/frame-card.svg", config: { template_url: "/content/frame-card.svg" }, is_premium: true, publish_at: "2026-11-01T00:00:00+07:00" }),

  A({ id: "dino-color", title: "T-Rex Ceria", category: "mewarnai", theme_slug: "pekan-01-dinosaurus", age_group: "3-5", thumbnail_url: "/content/dino.svg", config: { svg_url: "/content/dino.svg", default_palette: PALETTE }, is_premium: false, publish_at: "2026-11-28T06:00:00+07:00" }),
  A({ id: "sea-color", title: "Ikan Badut", category: "mewarnai", theme_slug: "pekan-02-bawah-laut", age_group: "3-5", thumbnail_url: "/content/fish.svg", config: { svg_url: "/content/fish.svg", default_palette: PALETTE }, is_premium: false, publish_at: "2026-12-05T06:00:00+07:00" }),
  A({ id: "space-color", title: "Roket Antariksa", category: "mewarnai", theme_slug: "pekan-03-luar-angkasa", age_group: "3-5", thumbnail_url: "/content/rocket.svg", config: { svg_url: "/content/rocket.svg", default_palette: PALETTE }, is_premium: false, publish_at: "2026-12-12T06:00:00+07:00" }),

  A({ id: "write-abc", title: "Huruf A–E", category: "menulis", theme_slug: null, age_group: "3-5", thumbnail_url: "/content/write-abc.svg", config: { items: ["A", "B", "C", "D", "E"] }, is_premium: false, publish_at: "2026-11-01T00:00:00+07:00" }),
  A({ id: "write-123", title: "Angka 1–5", category: "menulis", theme_slug: null, age_group: "3-5", thumbnail_url: "/content/write-123.svg", config: { items: ["1", "2", "3", "4", "5"] }, is_premium: false, publish_at: "2026-11-01T00:00:00+07:00" }),
  A({ id: "write-words", title: "Kata Pertamaku", category: "menulis", theme_slug: null, age_group: "6-9", thumbnail_url: "/content/write-abc.svg", config: { items: ["IBU", "AYAH", "BOLA", "IKAN"] }, is_premium: true, publish_at: "2026-11-01T00:00:00+07:00" }),

  A({ id: "dino-memory", title: "Memori Hewan Purba", category: "memori", theme_slug: "pekan-01-dinosaurus", age_group: "all", thumbnail_url: "🦕", config: { levels: [4, 8, 12], items: [{ emoji: "🦖", name: "T-Rex" }, { emoji: "🦕", name: "Brontosaurus" }, { emoji: "🥚", name: "Telur" }, { emoji: "🌋", name: "Gunung berapi" }, { emoji: "🌿", name: "Daun" }, { emoji: "🦴", name: "Tulang" }] }, is_premium: false, publish_at: "2026-11-28T06:00:00+07:00" }),
  A({ id: "sea-memory", title: "Memori Laut", category: "memori", theme_slug: "pekan-02-bawah-laut", age_group: "all", thumbnail_url: "🐙", config: { levels: [4, 8, 12], items: [{ emoji: "🐠", name: "Ikan" }, { emoji: "🐙", name: "Gurita" }, { emoji: "🦀", name: "Kepiting" }, { emoji: "🐢", name: "Penyu" }, { emoji: "🐳", name: "Paus" }, { emoji: "🐚", name: "Kerang" }] }, is_premium: false, publish_at: "2026-12-05T06:00:00+07:00" }),

  A({ id: "dino-puzzle", title: "Lembah Dino", category: "puzzle", theme_slug: "pekan-01-dinosaurus", age_group: "3-5", thumbnail_url: "/content/dino-scene.svg", config: { image_url: "/content/dino-scene.svg", grid_size: 2 }, is_premium: false, publish_at: "2026-11-28T06:00:00+07:00" }),
  A({ id: "sea-puzzle", title: "Terumbu Karang", category: "puzzle", theme_slug: "pekan-02-bawah-laut", age_group: "6-9", thumbnail_url: "/content/sea-scene.svg", config: { image_url: "/content/sea-scene.svg", grid_size: 3 }, is_premium: true, publish_at: "2026-12-05T06:00:00+07:00" }),
];
