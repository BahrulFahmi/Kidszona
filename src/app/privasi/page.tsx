import Link from "next/link";
import { Contact, LegalPage, Sec } from "@/components/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Kebijakan Privasi" };

export default function Page() {
  return (
    <LegalPage
      title="Kebijakan Privasi"
      intro={`${LEGAL.app} adalah ruang bermain dan berkreasi untuk anak usia 3–9 tahun. Akun dibuat dan dikelola oleh orang tua atau wali; anak bermain di bawah akun tersebut. Kebijakan ini menjelaskan data apa yang kami kumpulkan, untuk apa, di mana disimpan, dan hak Anda atas data tersebut, sejalan dengan Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).`}
    >
      <Sec n={1} title="Prinsip kami untuk anak">
        <ul>
          <li>Kami tidak meminta nama, foto, suara, sekolah, atau data pribadi anak.</li>
          <li>Tidak ada iklan, tidak ada pelacakan iklan, dan tidak ada fitur obrolan atau berbagi ke orang lain.</li>
          <li>Karya anak (gambar, mewarnai, tulisan) disimpan di perangkat Anda sendiri, bukan di server kami.</li>
          <li>Pengaturan orang tua dilindungi gerbang orang tua (soal perkalian) agar tidak diubah anak.</li>
        </ul>
      </Sec>

      <Sec n={2} title="Data yang kami kumpulkan">
        <p>
          <strong>Data akun orang tua</strong> (disimpan di server):
        </p>
        <ul>
          <li>Nama dan alamat email orang tua/wali.</li>
          <li>Kata sandi, disimpan dalam bentuk tersandi (hash) oleh penyedia autentikasi; kami tidak dapat melihatnya.</li>
          <li>Jenis paket (Gratis/Premium), masa berlaku Premium, peran akun, tanggal pendaftaran.</li>
          <li>Catatan persetujuan: waktu dan versi Kebijakan Privasi & Syarat Layanan yang Anda setujui saat mendaftar.</li>
        </ul>
        <p>
          <strong>Data di perangkat Anda</strong> (tidak dikirim ke server kami):
        </p>
        <ul>
          <li>Karya dan draf anak (penyimpanan IndexedDB browser).</li>
          <li>Pengaturan: suara, filter usia, batas waktu layar, jumlah bintang dan aktivitas selesai (localStorage browser).</li>
          <li>Riwayat bermain untuk laporan orang tua: aktivitas yang dibuka, lama bermain, dan status selesai, disimpan 60 hari (localStorage browser).</li>
        </ul>
        <p>
          <strong>Data teknis</strong>: alamat IP, jenis browser, dan waktu akses dicatat sementara oleh penyedia hosting dan database untuk keamanan serta
          pemecahan masalah.
        </p>
      </Sec>

      <Sec n={3} title="Untuk apa data digunakan">
        <ul>
          <li>Membuat dan mengamankan akun, termasuk verifikasi email dan pemulihan kata sandi.</li>
          <li>Menentukan konten yang dapat diakses sesuai paket.</li>
          <li>Menghubungi Anda mengenai akun atau perubahan layanan yang penting.</li>
          <li>Menjaga keamanan layanan dan mencegah penyalahgunaan.</li>
        </ul>
        <p>Kami tidak menjual data, tidak membagikannya untuk iklan, dan tidak membuat profil perilaku anak.</p>
      </Sec>

      <Sec n={4} title="Dasar pemrosesan">
        <p>
          Data diproses atas dasar persetujuan Anda sebagai orang tua/wali yang diberikan saat mendaftar, serta untuk memenuhi perjanjian layanan (Syarat
          Layanan). Persetujuan dapat ditarik kapan saja dengan menghapus akun.
        </p>
      </Sec>

      <Sec n={5} title="Pihak yang memproses data">
        <ul>
          <li>
            <strong>Supabase</strong>: database, autentikasi, dan penyimpanan file konten.
          </li>
          <li>
            <strong>Vercel</strong>: hosting dan pengiriman halaman web.
          </li>
          <li>
            <strong>Fitur suara browser</strong>: teks cerita dibacakan oleh mesin suara bawaan perangkat. Pada sebagian browser (mis. Chrome), teks yang
            dibacakan dapat diproses oleh layanan suara penyedia browser. Teks ini adalah isi cerita, bukan data pribadi.
          </li>
        </ul>
        <p>Penyedia tersebut dapat menyimpan data di luar Indonesia. Kami hanya memakai penyedia yang menerapkan perlindungan keamanan yang memadai.</p>
      </Sec>

      <Sec n={6} title="Penyimpanan dan penghapusan">
        <ul>
          <li>Data akun disimpan selama akun aktif.</li>
          <li>
            Anda dapat menghapus akun sendiri kapan saja melalui <strong>Untuk Orang Tua → Hapus akun & data</strong>. Data akun di server dihapus permanen
            seketika, dan karya serta pengaturan di perangkat yang dipakai ikut dibersihkan.
          </li>
          <li>Karya di perangkat lain tetap ada sampai dihapus dari perangkat tersebut, misalnya dengan menghapus data situs di browser.</li>
          <li>Catatan teknis pada penyedia hosting terhapus otomatis sesuai masa simpan penyedia.</li>
        </ul>
      </Sec>

      <Sec n={7} title="Hak Anda">
        <p>Sesuai UU PDP, Anda berhak untuk:</p>
        <ul>
          <li>Mendapatkan informasi tentang pemrosesan data (kebijakan ini).</li>
          <li>Mengakses dan memperbarui data akun.</li>
          <li>Menghapus data dan menarik persetujuan, dengan menghapus akun.</li>
          <li>Mengajukan keberatan atau keluhan atas pemrosesan data.</li>
        </ul>
      </Sec>

      <Sec n={8} title="Keamanan">
        <p>
          Koneksi dienkripsi (HTTPS). Akses data di database dibatasi per akun: setiap orang tua hanya dapat membaca data akunnya sendiri, dan hanya admin
          yang dapat mengelola konten. Bila terjadi kegagalan pelindungan data, kami akan memberi tahu Anda sesuai ketentuan yang berlaku.
        </p>
      </Sec>

      <Sec n={9} title="Perubahan kebijakan">
        <p>Bila kebijakan ini berubah secara penting, kami akan memberi tahu melalui aplikasi atau email sebelum perubahan berlaku.</p>
      </Sec>

      <Sec n={10} title="Kontak">
        <Contact />
        <p>
          Lihat juga{" "}
          <Link href="/syarat" className="font-bold text-tangerine hover:underline">
            Syarat Layanan
          </Link>
          .
        </p>
      </Sec>
    </LegalPage>
  );
}
