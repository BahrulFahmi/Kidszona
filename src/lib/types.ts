export type Engine = "drawing" | "coloring" | "writing" | "memory" | "puzzle";
export type AgeGroup = "3-5" | "6-9" | "all";
export type Role = "parent" | "admin";
export type Plan = "free" | "premium";

export const ENGINE_LABEL: Record<Engine, string> = {
  drawing: "Menggambar (kanvas)",
  coloring: "Mewarnai (gambar garis)",
  writing: "Menulis (menebalkan)",
  memory: "Game memori",
  puzzle: "Puzzle",
};

export interface CategoryRow {
  slug: string;
  name: string;
  /** Nama ikon lucide, mis. "Brush" */
  icon: string;
  engine: Engine;
  color: string;
  sort_order: number;
  is_active: boolean;
}

export interface Theme {
  slug: string;
  title: string;
  tagline: string | null;
  emoji: string;
  color: string;
  publish_at: string;
}

/* Konfigurasi per mesin */
export interface DrawingConfig {
  /** Gambar latar/bingkai opsional (SVG/PNG transparan) */
  template_url?: string;
}
export interface ColoringConfig {
  /** Gambar garis (line-art) transparan, SVG/PNG */
  svg_url: string;
  default_palette?: string[];
}
export interface WritingConfig {
  /** Karakter/kata yang ditebalkan, mis. ["A","B","C"] */
  items: string[];
}
export interface MemoryItem {
  emoji?: string;
  image_url?: string;
  name: string;
}
export interface MemoryConfig {
  items: MemoryItem[];
  levels?: number[];
}
export interface PuzzleConfig {
  image_url: string;
  grid_size: 2 | 3;
  win_audio_url?: string;
}
export type ActivityConfig = DrawingConfig | ColoringConfig | WritingConfig | MemoryConfig | PuzzleConfig;

/** Kartu konten (tanpa config) — tampil di grid */
export interface ActivityCard {
  id: string;
  title: string;
  category: string;
  theme_slug: string | null;
  age_group: AgeGroup;
  thumbnail_url: string;
  is_premium: boolean;
  publish_at: string;
}

export interface Activity extends ActivityCard {
  printable_pdf_url: string | null;
  config: ActivityConfig;
  created_at?: string;
}

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: Role;
  plan: Plan;
  premium_until: string | null;
  created_at?: string;
}

export function isPremiumProfile(p: Profile | null, now = Date.now()): boolean {
  if (!p) return false;
  if (p.role === "admin") return true;
  return p.plan === "premium" && (!p.premium_until || Date.parse(p.premium_until) > now);
}
