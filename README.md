# Dunia Main & Kreasi

Web playground berlangganan untuk anak 3–9 tahun. Next.js 16 (App Router), Tailwind CSS 4, Supabase (Auth, Postgres, Storage).

## Jalankan

```bash
npm install
npm run dev        # http://localhost:3000
```

`npm install` juga menyalin worker pdf.js ke `public/pdf.worker.min.mjs` (dipakai untuk merender konten PDF).

Tanpa `.env.local` aplikasi berjalan dalam **mode demo**: data & login disimulasikan di localStorage browser, dengan tombol "Masuk sebagai orang tua / admin" di halaman login.

## Struktur halaman

| Rute | Isi |
| --- | --- |
| `/` | Landing page: fitur & paket harga (`src/lib/plans.ts`) |
| `/masuk` | Login/daftar email + Google |
| `/dunia` | Area anak: sidebar dengan dropdown kategori (Menggambar, Mewarnai, Menulis, …), grid konten persegi |
| `/dunia/kategori?k=…&t=…` | Konten per kategori, filter tema & cari |
| `/dunia/main?id=…` | Pemutar aktivitas (sidebar menciut otomatis; keluar selalu dikonfirmasi) |
| `/dunia/karyaku` | Karya menggambar/mewarnai yang tersimpan (lanjutkan atau hapus) |
| `/dunia/orang-tua` | Panel orang tua (gerbang tahan 3 detik / perkalian): usia, waktu layar, mode tenang, akun, langganan |
| `/admin` | Panel admin: ringkasan, konten, kategori menu, tema mingguan, pengguna |

## Mesin aktivitas (`engine` kategori)

- **drawing**: kanvas dengan pensil, spidol, krayon, kuas cat air, ember, penghapus, stiker; template/bingkai opsional.
- **coloring**: alat yang sama di bawah lapisan gambar garis (gambar atau PDF; latar putih dibuat transparan). Ember cat berhenti di garis.
- Kanvas bisa diperbesar sampai 600% (tombol, roda mouse, cubit dua jari) dan digeser (alat Geser / tahan Spasi).
- Karya tersimpan otomatis sebagai draf di IndexedDB perangkat (menu Karyaku).
- **puzzle**: gambar atau PDF dipotong otomatis menjadi 4/9/16 potong mengikuti rasio gambar.
- **writing**: menebalkan huruf/angka/kata dengan penilaian ketelitian.
- **memory**, **puzzle**.

Admin dapat menambah kategori baru dan memilih salah satu mesin di atas; kategori itu langsung muncul di sidebar.

## Hubungkan Supabase

1. Buat proyek Supabase, lalu jalankan `supabase/migrations/0001_init.sql` di SQL Editor. Opsional: jalankan juga `supabase/seed.sql`.
2. Salin `.env.example` ke `.env.local`, isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. **Login Google**: Authentication → Providers → Google, isi Client ID/Secret dari Google Cloud Console. Di Google Cloud, redirect URI = `https://<project>.supabase.co/auth/v1/callback`.
4. Authentication → URL Configuration: Site URL = domain Anda, tambahkan `http://localhost:3000/auth/callback` dan `https://<domain>/auth/callback` ke Redirect URLs.
5. Daftar, lalu jadikan akun Anda admin:
   ```sql
   update profiles set role = 'admin' where email = 'anda@contoh.com';
   ```

### Keamanan

- `proxy.ts` mewajibkan login untuk `/dunia` dan `/admin`.
- RLS menegakkan aturan di database:
  - Konten terjadwal tidak terbaca sebelum `publish_at`.
  - `config` konten premium hanya bisa dibaca pelanggan premium.
  - Hanya admin yang bisa menulis konten, kategori, tema, dan berkas di storage.
  - Pengguna tidak bisa mengubah `role`/`plan` miliknya sendiri (dijaga trigger).

## Belum termasuk

- Pembayaran online (payment gateway). Saat ini Premium diaktifkan admin di menu Pengguna.
- Profil anak terpisah dan sinkronisasi pengaturan/bintang/karya antar perangkat (masih per perangkat).
