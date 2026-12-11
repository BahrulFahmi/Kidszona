import Link from "next/link";
import { Contact, LegalPage, Sec } from "@/components/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Syarat Layanan" };

export default function Page() {
  return (
    <LegalPage
      title="Syarat Layanan"
      intro={`Dengan membuat akun atau menggunakan ${LEGAL.app}, Anda menyetujui syarat berikut. Mohon dibaca bersama Kebijakan Privasi.`}
    >
      <Sec n={1} title="Siapa yang boleh membuat akun">
        <ul>
          <li>Akun hanya boleh dibuat oleh orang tua atau wali sah yang berusia minimal 18 tahun.</li>
          <li>Anak menggunakan layanan di bawah akun dan pengawasan orang tua/wali.</li>
          <li>Anda bertanggung jawab menjaga kerahasiaan kata sandi dan atas aktivitas pada akun Anda.</li>
        </ul>
      </Sec>

      <Sec n={2} title="Layanan">
        <p>
          {LEGAL.app} menyediakan aktivitas mewarnai, menggambar, menulis, puzzle, permainan memori, cerita, dan kartu pengenalan. Konten baru dapat
          ditambahkan, diubah, atau dihapus dari waktu ke waktu. Kami berupaya agar layanan selalu tersedia, tetapi tidak menjamin bebas gangguan.
        </p>
      </Sec>

      <Sec n={3} title="Paket Gratis dan Premium">
        <ul>
          <li>Paket Gratis memberi akses ke sebagian konten.</li>
          <li>Paket Premium membuka konten tambahan selama masa berlaku yang tertera di akun Anda.</li>
          <li>Harga, cara pembayaran, dan ketentuan pengembalian dana diumumkan di halaman paket sebelum Anda membayar.</li>
        </ul>
      </Sec>

      <Sec n={4} title="Penggunaan yang wajar">
        <p>Anda setuju untuk tidak:</p>
        <ul>
          <li>Menyalin, menjual, atau menyebarkan ulang konten layanan untuk tujuan komersial tanpa izin.</li>
          <li>Mencoba membobol, mengganggu, atau mengakses bagian layanan yang bukan hak Anda.</li>
          <li>Membagikan akun Premium kepada pihak lain di luar keluarga Anda.</li>
        </ul>
      </Sec>

      <Sec n={5} title="Hak cipta">
        <ul>
          <li>Gambar, cerita, suara, dan materi lain di layanan dilindungi hak cipta milik kami atau pemberi lisensi.</li>
          <li>Lembar cetak boleh dicetak untuk penggunaan pribadi dan keluarga, termasuk kegiatan belajar di rumah.</li>
          <li>Karya yang dibuat anak adalah milik anak dan keluarga Anda.</li>
        </ul>
      </Sec>

      <Sec n={6} title="Pengawasan orang tua">
        <p>
          Layanan dirancang aman untuk anak, namun tidak menggantikan pengawasan orang tua. Gunakan fitur batas waktu layar dan dampingi anak sesuai
          usianya.
        </p>
      </Sec>

      <Sec n={7} title="Penghentian akun">
        <ul>
          <li>Anda dapat menghapus akun kapan saja melalui Untuk Orang Tua → Hapus akun & data.</li>
          <li>Kami dapat menangguhkan atau menutup akun yang melanggar syarat ini, dengan pemberitahuan bila memungkinkan.</li>
        </ul>
      </Sec>

      <Sec n={8} title="Batasan tanggung jawab">
        <p>
          Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kerugian tidak langsung akibat penggunaan layanan, termasuk hilangnya karya yang
          tersimpan di perangkat karena data browser dihapus.
        </p>
      </Sec>

      <Sec n={9} title="Perubahan syarat">
        <p>Kami dapat memperbarui syarat ini. Perubahan penting akan diberitahukan sebelum berlaku. Tetap menggunakan layanan berarti menyetujui perubahan tersebut.</p>
      </Sec>

      <Sec n={10} title="Hukum yang berlaku dan kontak">
        <p>Syarat ini tunduk pada hukum Republik Indonesia.</p>
        <Contact />
        <p>
          Lihat juga{" "}
          <Link href="/privasi" className="font-bold text-tangerine hover:underline">
            Kebijakan Privasi
          </Link>
          .
        </p>
      </Sec>
    </LegalPage>
  );
}
