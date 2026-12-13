/** Harga & paket — ubah di sini. Pembayaran belum terhubung ke payment gateway. */
export const PLANS = [
  {
    id: "free",
    name: "Gratis",
    price: "Rp0",
    period: "selamanya",
    features: [
      "Konten gratis & tema pekan ini",
      "Kanvas gambar bebas",
      "Gerbang orang tua & batas waktu layar",
      "Laporan bermain 7 hari",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    price: "Rp49.000",
    period: "per bulan",
    features: [
      "Semua konten bertanda Premium",
      "Arsip semua tema pekan sebelumnya",
      "Laporan 30 hari & keterampilan yang dilatih",
      "Akun baru: coba gratis 7 hari",
    ],
  },
] as const;

/** Lama uji coba Premium untuk akun baru (harus sama dengan migrasi 0010) */
export const TRIAL_DAYS = 7;
