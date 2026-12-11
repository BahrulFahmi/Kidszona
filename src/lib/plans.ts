/** Harga & paket — ubah di sini. Pembayaran belum terhubung ke payment gateway. */
export const PLANS = [
  {
    id: "free",
    name: "Gratis",
    price: "Rp0",
    period: "selamanya",
    features: ["Kanvas gambar bebas", "Konten gratis tiap tema mingguan", "Panel orang tua dasar"],
  },
  {
    id: "premium",
    name: "Premium",
    price: "Rp49.000",
    period: "per bulan",
    features: [
      "Semua konten premium & arsip tema",
      "Template gambar, kata & puzzle lanjutan",
      "Pengatur waktu layar",
      "Tanpa iklan, selamanya",
    ],
  },
] as const;
