/** Harga & paket — ubah di sini. Pembayaran belum terhubung ke payment gateway. */
export const PLANS = [
  {
    id: "free",
    name: "Gratis",
    price: "Rp0",
    period: "selamanya",
    note: null,
    features: [
      "1 konten gratis per kategori setiap pekan",
      "Kanvas gambar bebas",
      "Gerbang orang tua & batas waktu layar",
    ],
  },
  {
    id: "monthly",
    name: "Premium Bulanan",
    price: "Rp29.000",
    period: "per bulan",
    note: null,
    features: [
      "Semua konten, termasuk arsip tema",
      "Laporan bermain 7 & 30 hari",
      "Keterampilan yang paling dilatih",
      "Akun baru: coba gratis 7 hari",
    ],
  },
  {
    id: "yearly",
    name: "Premium Tahunan",
    price: "Rp169.000",
    period: "per tahun",
    note: "≈Rp14.000/bulan · hemat 50% lebih",
    features: [
      "Semua fitur Premium Bulanan",
      "Hemat 50% lebih dibanding bulanan",
      "Harga terkunci selama perpanjangan tahunan",
      "Lencana & bingkai karya eksklusif untuk anak",
      "Rapor perkembangan bulanan (PDF)",
    ],
  },
] as const;

export type PlanId = (typeof PLANS)[number]["id"];

/** Lama uji coba Premium untuk akun baru (harus sama dengan migrasi 0010) */
export const TRIAL_DAYS = 7;
