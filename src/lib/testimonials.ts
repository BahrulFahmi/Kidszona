/**
 * Ulasan orang tua untuk landing.
 *
 * HANYA isi dengan ulasan nyata yang sudah mendapat izin tertulis untuk ditampilkan.
 * Jangan mengarang ulasan, nama, atau angka pengguna. Selama daftar kosong,
 * bagian testimoni tidak ditampilkan sama sekali.
 *
 * Contoh:
 * { quote: "Anak saya betah mewarnai tanpa iklan muncul.", name: "Rina", role: "Ibu dari anak 5 tahun", city: "Bandung" }
 */
export interface Testimonial {
  quote: string;
  /** Nama depan atau inisial, sesuai izin */
  name: string;
  role: string;
  city?: string;
}

export const TESTIMONIALS: Testimonial[] = [];
