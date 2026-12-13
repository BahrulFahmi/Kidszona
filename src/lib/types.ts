export type Engine = "drawing" | "coloring" | "writing" | "memory" | "puzzle" | "story" | "flashcard";
export type AgeGroup = "3-5" | "6-9" | "all";
export type Role = "parent" | "admin";
export type Plan = "free" | "premium";

export const ENGINE_LABEL: Record<Engine, string> = {
  drawing: "Menggambar (kanvas)",
  coloring: "Mewarnai (gambar garis)",
  writing: "Menulis (menebalkan)",
  memory: "Game memori",
  puzzle: "Puzzle",
  story: "Cerita bergambar (dibacakan)",
  flashcard: "Mengenal (kartu + tebak)",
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
  /** Foto opsional 1:1, menggantikan ikon di kartu menu */
  image_url?: string | null;
}

/** Sub kategori di dalam kategori menu, mis. Mewarnai → Kebun Binatang */
export interface Subcategory {
  id: string;
  category: string;
  name: string;
  emoji: string;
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
  /** Foto opsional 1:1 untuk banner beranda */
  image_url?: string | null;
}

/* Konfigurasi per mesin */
export interface DrawingConfig {
  /** Gambar latar/bingkai opsional (SVG/PNG transparan) */
  template_url?: string;
}
export interface ColoringConfig {
  /** Gambar garis: SVG/PNG/JPG atau PDF (latar putih otomatis dibuat transparan) */
  svg_url: string;
  default_palette?: string[];
  /** Gambar contoh yang sudah berwarna (PDF halaman pertama / gambar) */
  reference_url?: string;
}
export interface WritingConfig {
  /** Karakter/kata yang ditebalkan, mis. ["A","B","C"] */
  items: string[];
}
export interface MemoryItem {
  emoji?: string;
  image_url?: string;
  name: string;
  /** Suara saat kartu dibuka (menggantikan suara bacaan) */
  audio_url?: string;
}
export interface MemoryConfig {
  items: MemoryItem[];
  levels?: number[];
}
export interface PuzzleConfig {
  /** Gambar atau PDF (halaman pertama); dipotong otomatis */
  image_url: string;
  grid_size: 2 | 3 | 4;
  win_audio_url?: string;
}
export interface StoryPage {
  /** Ilustrasi: URL gambar atau emoji (boleh beberapa emoji, mis. "🐰🥕") */
  image: string;
  text: string;
  /** Rekaman suara halaman ini (menggantikan suara bacaan otomatis) */
  audio_url?: string;
  /** Warna latar halaman */
  bg?: string;
}
export interface StoryConfig {
  pages: StoryPage[];
  /** Cerita dari PDF: setiap halaman PDF menjadi satu slide */
  pdf_url?: string;
  /** Cerita PDF yang sudah dipecah menjadi gambar per halaman (lebih hemat dari pdf_url) */
  slides?: string[];
  /** Cerita PDF: audio per halaman (indeks = halaman PDF) */
  page_audio?: string[];
  /** Pesan moral di halaman akhir */
  moral?: string;
}
export interface FlashItem {
  emoji?: string;
  image_url?: string;
  name: string;
  /** Suara asli, mis. rekaman suara kucing (menggantikan suara bacaan) */
  audio_url?: string;
  /** Fakta singkat, mis. "Kucing suka tidur siang." */
  fact?: string;
  /** Bunyi/ciri yang dibacakan, mis. "Meong meong!" */
  sound?: string;
}
export interface FlashcardConfig {
  items: FlashItem[];
}
export type ActivityConfig = DrawingConfig | ColoringConfig | WritingConfig | MemoryConfig | PuzzleConfig | StoryConfig | FlashcardConfig;

/** Kartu konten (tanpa config) — tampil di grid */
export interface ActivityCard {
  id: string;
  title: string;
  category: string;
  subcategory_id: string | null;
  theme_slug: string | null;
  age_group: AgeGroup;
  thumbnail_url: string;
  is_premium: boolean;
  publish_at: string;
  /** Konten tema pekan lalu (arsip tema) — khusus Premium */
  archived?: boolean;
  /** Gambar contoh berwarna (mewarnai): sampul kartu sebelum dikerjakan */
  reference_url?: string | null;
  /** Selalu terbuka untuk akun Gratis (mis. Kanvas Bebas) */
  always_free?: boolean;
  /** Konten gratis pilihan admin untuk pekan ini (1 per kategori) */
  free_week?: boolean;
}

/** Akun Gratis hanya bisa membuka konten gratis pekan ini (1 per kategori) dan konten "selalu gratis" */
export function isLockedCard(card: Pick<ActivityCard, "always_free" | "free_week">, premium: boolean): boolean {
  return !premium && !card.always_free && !card.free_week;
}

/** Senin (WIB) dari pekan yang memuat tanggal ini, format YYYY-MM-DD (sama dengan current_week_start()) */
export function weekStart(d = new Date()): string {
  const wib = new Date(d.getTime() + 7 * 36e5);
  const day = (wib.getUTCDay() + 6) % 7;
  wib.setUTCDate(wib.getUTCDate() - day);
  return wib.toISOString().slice(0, 10);
}

export interface FreePick {
  week_start: string;
  category: string;
  activity_id: string;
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
  /** Siklus Premium: bulanan atau tahunan (tahunan dapat bonus) */
  billing?: Billing;
  created_at?: string;
}

export type Billing = "monthly" | "yearly";

/** Premium tahunan aktif: lencana, bingkai karya, dan rapor bulanan */
export function isYearlyProfile(p: Profile | null, now = Date.now()): boolean {
  return !!p && p.role !== "admin" && p.billing === "yearly" && isPremiumProfile(p, now);
}

export function isPremiumProfile(p: Profile | null, now = Date.now()): boolean {
  if (!p) return false;
  if (p.role === "admin") return true;
  return p.plan === "premium" && (!p.premium_until || Date.parse(p.premium_until) > now);
}

/** Bintang anak per akun (tabel star_progress) */
export interface StarProgress {
  /** Bintang terbaik per kegiatan, kunci = id kegiatan */
  earned: Record<string, number>;
  /** Kegiatan yang sudah dimainkan (belum tentu selesai): id → waktu mulai (ms) */
  started: Record<string, number>;
  stars: number;
  completed: number;
  /** Target hadiah dari orang tua: butuh goal_target bintang sejak goal_base */
  goal_target: number | null;
  goal_reward: string | null;
  goal_base: number;
}
