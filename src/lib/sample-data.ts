import type { Activity, CategoryRow, Subcategory, Theme } from "./types";

/** Data awal mode demo (tanpa Supabase). Disalin ke localStorage saat pertama dibuka. */

export const PALETTE = ["#FF8A3D", "#2EC4B6", "#FFD166", "#FF5D8F", "#52B788", "#8338EC", "#4CC9F0", "#8D5524"];

export const SAMPLE_CATEGORIES: CategoryRow[] = [
  { slug: "menggambar", name: "Menggambar", icon: "Brush", engine: "drawing", color: "#2EC4B6", sort_order: 10, is_active: true },
  { slug: "mewarnai", name: "Mewarnai", icon: "Palette", engine: "coloring", color: "#FF5D8F", sort_order: 20, is_active: true },
  { slug: "menulis", name: "Menulis", icon: "PenLine", engine: "writing", color: "#8338EC", sort_order: 30, is_active: true },
  { slug: "memori", name: "Game Memori", icon: "Layers", engine: "memory", color: "#FF8A3D", sort_order: 40, is_active: true },
  { slug: "puzzle", name: "Puzzle", icon: "Puzzle", engine: "puzzle", color: "#52B788", sort_order: 50, is_active: true },
];

const sub = (id: string, category: string, name: string, emoji: string, sort_order: number): Subcategory => ({ id, category, name, emoji, sort_order, is_active: true });

export const SAMPLE_SUBCATEGORIES: Subcategory[] = [
  sub("sub-zoo", "mewarnai", "Kebun Binatang", "🦁", 10),
  sub("sub-laut", "mewarnai", "Hewan Laut", "🐠", 20),
  sub("sub-kendaraan", "mewarnai", "Kendaraan", "🚗", 30),
  sub("sub-huruf", "menulis", "Huruf", "🔤", 10),
  sub("sub-angka", "menulis", "Angka", "🔢", 20),
  sub("sub-kata", "menulis", "Kata", "📝", 30),
];

export const SAMPLE_THEMES: Theme[] = [
  { slug: "pekan-01-dinosaurus", title: "Petualangan Dinosaurus", tagline: "Jelajahi zaman purba", emoji: "🦖", color: "#52B788", publish_at: "2026-11-28T06:00:00+07:00" },
  { slug: "pekan-02-bawah-laut", title: "Dunia Bawah Laut", tagline: "Menyelam bersama ikan", emoji: "🐠", color: "#2EC4B6", publish_at: "2026-12-05T06:00:00+07:00" },
  { slug: "pekan-03-luar-angkasa", title: "Luar Angkasa", tagline: "Meluncur ke bintang", emoji: "🚀", color: "#8338EC", publish_at: "2026-12-12T06:00:00+07:00" },
];

const SUB_OF: Record<string, string> = {
  "dino-color": "sub-zoo",
  "sea-color": "sub-laut",
  "space-color": "sub-kendaraan",
  "write-abc": "sub-huruf",
  "write-123": "sub-angka",
  "write-words": "sub-kata",
};

const A = (a: Omit<Activity, "printable_pdf_url" | "subcategory_id"> & { printable_pdf_url?: string | null }): Activity => ({
  printable_pdf_url: null,
  subcategory_id: SUB_OF[a.id] ?? null,
  ...a,
});

export const SAMPLE_ACTIVITIES: Activity[] = [
  A({ id: "draw-blank", title: "Kanvas Bebas", category: "menggambar", theme_slug: null, age_group: "all", thumbnail_url: "/content/blank.svg", config: {}, is_premium: false, always_free: true, publish_at: "2026-11-01T00:00:00+07:00" }),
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

/* Cerita Anak & Mengenal */
export const EXTRA_CATEGORIES: CategoryRow[] = [
  { slug: "cerita", name: "Cerita Anak", icon: "BookHeart", engine: "story", color: "#FF5D8F", sort_order: 5, is_active: true },
  { slug: "mengenal", name: "Mengenal", icon: "PawPrint", engine: "flashcard", color: "#4CC9F0", sort_order: 6, is_active: true },
];
export const EXTRA_SUBCATEGORIES: Subcategory[] = [
  sub("sub-dongeng", "cerita", "Dongeng Hewan", "🐰", 10),
  sub("sub-kebiasaan", "cerita", "Kebiasaan Baik", "🪥", 20),
  sub("sub-hewan", "mengenal", "Hewan", "🐾", 10),
  sub("sub-buah", "mengenal", "Buah", "🍎", 20),
  sub("sub-sayur", "mengenal", "Sayur", "🥕", 30),
  sub("sub-kendaraan-kenal", "mengenal", "Kendaraan", "🚌", 40),
];
export const EXTRA_ACTIVITIES: Activity[] = [
  { id: "story-kelinci", title: "Kelinci yang Suka Berbagi", category: "cerita", subcategory_id: "sub-dongeng", theme_slug: null, age_group: "all", thumbnail_url: "🐰", printable_pdf_url: null, config: {"pages": [{"image": "🐰🥕", "text": "Di tepi hutan, tinggal seekor kelinci kecil bernama Kiki."}, {"image": "🥕🥕🥕", "text": "Suatu pagi, Kiki menemukan banyak sekali wortel di kebun."}, {"image": "🐿️😢", "text": "Di jalan pulang, Kiki melihat Tupai sedang sedih. Perutnya lapar."}, {"image": "🐰🤝🐿️", "text": "Kiki tersenyum dan memberi Tupai dua buah wortel."}, {"image": "🦔🐢🐦", "text": "Landak, Kura-kura, dan Burung juga datang. Kiki berbagi dengan semuanya."}, {"image": "🎉🥕😊", "text": "Mereka makan bersama sambil tertawa. Kiki merasa sangat bahagia."}], "moral": "Berbagi membuat hati senang."}, is_premium: false, publish_at: "2026-12-01T00:00:00+07:00" },
  { id: "story-dino-pagi", title: "Pagi Ceria Dino", category: "cerita", subcategory_id: "sub-kebiasaan", theme_slug: null, age_group: "3-5", thumbnail_url: "🦖", printable_pdf_url: null, config: {"pages": [{"image": "🦖😴⏰", "text": "Kring kring! Jam berbunyi. Dino bangun dari tempat tidur."}, {"image": "🛏️✨", "text": "Dino merapikan selimut dan bantalnya sendiri."}, {"image": "🪥😁", "text": "Lalu Dino menggosok gigi. Sikat atas, sikat bawah, bersih!"}, {"image": "🛁🫧", "text": "Byur! Dino mandi dengan sabun wangi."}, {"image": "🍳🥛", "text": "Dino sarapan telur dan susu supaya kuat."}, {"image": "🎒👋", "text": "Dino memakai tas dan berpamitan. Siap berangkat sekolah!"}], "moral": "Kebiasaan baik dimulai dari pagi hari."}, is_premium: false, publish_at: "2026-12-01T00:00:00+07:00" },
  { id: "story-bulan", title: "Bulan Ingin Bermain", category: "cerita", subcategory_id: "sub-dongeng", theme_slug: null, age_group: "all", thumbnail_url: "🌙", printable_pdf_url: null, config: {"pages": [{"image": "🌙⭐", "text": "Setiap malam, Bulan bersinar sendirian di langit."}, {"image": "🌙❓", "text": "Bulan bertanya, siapa yang mau bermain denganku?"}, {"image": "⭐⭐⭐", "text": "Bintang-bintang kecil berkelip dan berkata, kami mau!"}, {"image": "🌙🦉", "text": "Burung hantu ikut terbang dan bernyanyi huu huu."}, {"image": "🌙😴🏠", "text": "Malam itu langit ramai dan ceria. Semua anak tidur nyenyak."}], "moral": "Teman membuat malam jadi hangat."}, is_premium: false, publish_at: "2026-12-01T00:00:00+07:00" },
  { id: "kenal-ternak", title: "Hewan di Peternakan", category: "mengenal", subcategory_id: "sub-hewan", theme_slug: null, age_group: "all", thumbnail_url: "🐄", printable_pdf_url: null, config: {"items": [{"emoji": "🐄", "name": "Sapi", "sound": "Mooo!", "fact": "Sapi memberi kita susu."}, {"emoji": "🐔", "name": "Ayam", "sound": "Petok petok!", "fact": "Ayam bertelur setiap hari."}, {"emoji": "🐐", "name": "Kambing", "sound": "Mbeeek!", "fact": "Kambing suka makan rumput."}, {"emoji": "🦆", "name": "Bebek", "sound": "Kwek kwek!", "fact": "Bebek pandai berenang."}, {"emoji": "🐴", "name": "Kuda", "sound": "Hiiih!", "fact": "Kuda bisa berlari sangat cepat."}, {"emoji": "🐑", "name": "Domba", "sound": "Mbeee!", "fact": "Bulu domba dibuat menjadi benang wol."}]}, is_premium: false, publish_at: "2026-12-01T00:00:00+07:00" },
  { id: "kenal-hutan", title: "Hewan Hutan", category: "mengenal", subcategory_id: "sub-hewan", theme_slug: null, age_group: "all", thumbnail_url: "🦁", printable_pdf_url: null, config: {"items": [{"emoji": "🦁", "name": "Singa", "sound": "Aummm!", "fact": "Singa disebut raja hutan."}, {"emoji": "🐘", "name": "Gajah", "sound": "Prrooot!", "fact": "Gajah punya belalai yang panjang."}, {"emoji": "🦒", "name": "Jerapah", "fact": "Jerapah punya leher paling panjang."}, {"emoji": "🐒", "name": "Monyet", "sound": "Uuk aak!", "fact": "Monyet suka memanjat pohon dan makan pisang."}, {"emoji": "🐯", "name": "Harimau", "sound": "Grrr!", "fact": "Harimau punya belang hitam."}, {"emoji": "🦓", "name": "Zebra", "fact": "Zebra berwarna hitam dan putih."}]}, is_premium: false, publish_at: "2026-12-01T00:00:00+07:00" },
  { id: "kenal-buah", title: "Buah-buahan", category: "mengenal", subcategory_id: "sub-buah", theme_slug: null, age_group: "all", thumbnail_url: "🍎", printable_pdf_url: null, config: {"items": [{"emoji": "🍎", "name": "Apel", "fact": "Apel rasanya manis dan renyah."}, {"emoji": "🍌", "name": "Pisang", "fact": "Pisang berwarna kuning saat matang."}, {"emoji": "🍊", "name": "Jeruk", "fact": "Jeruk banyak mengandung vitamin C."}, {"emoji": "🍉", "name": "Semangka", "fact": "Semangka segar dan banyak airnya."}, {"emoji": "🍇", "name": "Anggur", "fact": "Anggur tumbuh bergerombol."}, {"emoji": "🍓", "name": "Stroberi", "fact": "Stroberi berwarna merah dengan biji kecil di kulitnya."}, {"emoji": "🥭", "name": "Mangga", "fact": "Mangga harum dan manis."}, {"emoji": "🍍", "name": "Nanas", "fact": "Nanas punya mahkota daun di atasnya."}]}, is_premium: false, publish_at: "2026-12-01T00:00:00+07:00" },
  { id: "kenal-sayur", title: "Sayuran Sehat", category: "mengenal", subcategory_id: "sub-sayur", theme_slug: null, age_group: "all", thumbnail_url: "🥕", printable_pdf_url: null, config: {"items": [{"emoji": "🥕", "name": "Wortel", "fact": "Wortel baik untuk mata."}, {"emoji": "🥦", "name": "Brokoli", "fact": "Brokoli seperti pohon kecil."}, {"emoji": "🌽", "name": "Jagung", "fact": "Biji jagung berwarna kuning."}, {"emoji": "🍅", "name": "Tomat", "fact": "Tomat berwarna merah dan berair."}, {"emoji": "🍆", "name": "Terong", "fact": "Terong berwarna ungu."}, {"emoji": "🥬", "name": "Sawi", "fact": "Sawi adalah sayuran hijau."}]}, is_premium: false, publish_at: "2026-12-01T00:00:00+07:00" },
  { id: "kenal-kendaraan", title: "Kendaraan di Sekitar Kita", category: "mengenal", subcategory_id: "sub-kendaraan-kenal", theme_slug: null, age_group: "all", thumbnail_url: "🚌", printable_pdf_url: null, config: {"items": [{"emoji": "🚗", "name": "Mobil", "sound": "Tin tin!", "fact": "Mobil punya empat roda."}, {"emoji": "🚌", "name": "Bus", "sound": "Tin tin!", "fact": "Bus bisa membawa banyak orang."}, {"emoji": "🚆", "name": "Kereta", "sound": "Tut tut!", "fact": "Kereta berjalan di atas rel."}, {"emoji": "✈️", "name": "Pesawat", "sound": "Ngeeeng!", "fact": "Pesawat terbang tinggi di langit."}, {"emoji": "🚢", "name": "Kapal", "sound": "Tuuut!", "fact": "Kapal berlayar di laut."}, {"emoji": "🚲", "name": "Sepeda", "sound": "Kring kring!", "fact": "Sepeda dikayuh dengan kaki."}, {"emoji": "🚑", "name": "Ambulans", "sound": "Nguing nguing!", "fact": "Ambulans membawa orang sakit ke rumah sakit."}]}, is_premium: false, publish_at: "2026-12-01T00:00:00+07:00" },
];
