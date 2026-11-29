import Link from "next/link";
import { MARKETPLACE_WA } from "@/lib/constants";

export const metadata = {
  title: "Syarat & Ketentuan",
  description: "Syarat dan ketentuan penggunaan platform serta kebijakan transaksi Kampus Kita.",
  alternates: { canonical: "/syarat-ketentuan" },
};

export default function SyaratKetentuanPage() {
  const waDisplay = `+62 ${MARKETPLACE_WA.slice(2, 5)}-${MARKETPLACE_WA.slice(5, 9)}-${MARKETPLACE_WA.slice(9)}`;

  return (
    <div className="min-h-screen bg-[#f4faf5] dark:bg-[#0f1e15] pb-28 lg:pb-14">
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#101f15] dark:text-[#ecfeee] sm:text-4xl">Syarat &amp; Ketentuan</h1>
          <p className="mt-2 text-sm text-[#59645c] dark:text-[#9db8a2]">Terakhir Diperbarui: 25 Juni 2026</p>
        </div>

        <div className="rounded-3xl border border-[#e2f0e6] dark:border-white/10 bg-white dark:bg-[#112218] shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)] mt-8 p-6 sm:p-8 space-y-6 text-sm text-[#404943] dark:text-[#9db8a2] leading-relaxed">
          <p>
            Selamat datang di <strong>Kampus Kita</strong>. Dengan mengakses, mendaftar, atau menggunakan platform kami, Anda setuju untuk terikat oleh Syarat dan Ketentuan berikut. Mohon baca dengan saksama sebelum menggunakan layanan kami.
          </p>

          {/* 1. Ketentuan Umum */}
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2">1. Ketentuan Umum</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Platform ini merupakan wadah perantara jual-beli barang dan jasa bagi mahasiswa dari kampus-kampus yang terdaftar.</li>
              <li>Pengguna wajib berusia minimal 17 tahun atau memiliki kapasitas hukum yang sah untuk melakukan transaksi jual-beli.</li>
            </ul>
          </div>

          {/* 2. Penjualan Barang, Aturan Barang Terlarang & Kepatuhan AdSense */}
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2">2. Jual Barang &amp; Daftar Barang Terlarang</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Penjual bertanggung jawab penuh atas keakuratan deskripsi, kondisi, foto riil, dan keaslian produk/jasa yang ditawarkan.</li>
              <li>Semua produk/jasa yang dijual wajib mencantumkan harga yang jelas dan transparan dalam mata uang <strong>Rupiah (IDR)</strong>.</li>
              <li>
                <strong>Barang yang Dilarang Keras (Zero Tolerance):</strong> Demi kepatuhan hukum Negara Kesatuan Republik Indonesia dan standar kebijakan Google AdSense, pengguna dilarang keras menawarkan atau menjual:
                <ul className="list-circle pl-5 mt-1 space-y-1 text-rose-700 dark:text-rose-400">
                  <li>Rokok konvensional, rokok elektrik (vape), pod, mod, dan cairan rokok elektrik (e-liquid).</li>
                  <li>Minuman keras, minuman beralkohol, dan zat memabukkan.</li>
                  <li>Obat-obatan terlarang, narkotika, psikotropika, dan obat keras tanpa resep dokter resmi.</li>
                  <li>Senjata tajam, senjata api, amunisi, dan bahan peledak.</li>
                  <li>Produk bermuatan pornografi, jasa asusila, atau konten dewasa sensitif.</li>
                  <li>Barang tiruan/bajakan tanpa izin, barang hasil kejahatan, atau akun peretasan.</li>
                </ul>
              </li>
              <li>Penawaran barang terlarang di atas akan langsung dihapus oleh tim moderator, dan nomor akun dapat diblokir permanen.</li>
            </ul>
          </div>

          {/* 3. Biaya Layanan & Kebijakan Masa Peluncuran */}
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2">3. Biaya Layanan &amp; Transparansi Masa Peluncuran</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Bebas Biaya (Masa Peluncuran):</strong> Selama masa peluncuran, pengguna dapat menjual barang dan membuka kuota Pre-Order tanpa biaya sesuai fitur yang tersedia.</li>
              <li>Penjual menerima 100% hasil penjualan secara langsung dari pembeli (COD tunai atau QRIS penjual pribadi).</li>
              <li><strong>Pemberitahuan Dini:</strong> Jika di masa mendatang diberlakukan opsi fitur berbayar (seperti promosi prioritas atau badge distributor pro), perubahan tarif akan diumumkan secara transparan minimal 30 (tiga puluh) hari sebelumnya kepada seluruh pengguna komunitas.</li>
            </ul>
          </div>

          {/* 4. Perlindungan Data Pribadi (UU PDP No. 27/2022) */}
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2">4. Perlindungan Data Pribadi (UU PDP No. 27/2022)</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Platform memproses data identitas (nama, fakultas, nomor WhatsApp) semata-mata atas dasar persetujuan (*opt-in consent*) pengguna untuk memfasilitasi transaksi jual-beli dan koordinasi pengambilan barang.</li>
              <li>Nomor telepon pada tautan profil publik diproteksi dan disamarkan menggunakan slug nama akun untuk mencegah pengikisan (*scraping*) otomatis oleh pihak ketiga yang tidak bertanggung jawab.</li>
              <li>Pengguna berhak mengajukan penarikan data pribadi atau menghapus barang jualannya kapan saja melalui menu edit atau layanan bantuan admin.</li>
            </ul>
          </div>

          {/* 5. Transaksi COD Aman & Jalur Mediasi Sengketa */}
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2">5. Titik COD Aman &amp; Jalur Mediasi Sengketa</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Untuk keselamatan bersama, lakukan transaksi tatap muka (*Cash on Delivery*) di tempat umum yang ramai dan sepakati titik temu dengan pihak lain sebelum berangkat. Platform tidak menetapkan lokasi COD resmi.</li>
              <li>Selalu periksa fisik dan fungsi barang secara langsung sebelum menyelesaikan pembayaran.</li>
              <li>
                <strong>Jalur Mediasi Resmi:</strong> Jika terjadi ketidaksesuaian barang, dugaan penipuan, atau sengketa transaksi, kedua belah pihak dapat mengajukan mediasi melalui tombol lapor di halaman barang atau menghubungi Tim Mediasi Komunitas di WhatsApp. Laporan akan ditindaklanjuti dalam waktu maksimal 1×24 jam.
              </li>
            </ul>
          </div>

          {/* 6. Informasi Kontak Bisnis (Contact Information) */}
          <div className="border-t pt-5">
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2"> Informasi Kontak &amp; Operasional Bisnis</h2>
            <p className="mb-3">
              Apabila Anda memiliki pertanyaan lebih lanjut mengenai Syarat &amp; Ketentuan ini atau memerlukan bantuan teknis transaksi, Anda dapat menghubungi kami melalui saluran resmi berikut:
            </p>
            <dl className="grid gap-2 sm:grid-cols-2 text-xs sm:text-sm">
              <div>
                <dt className="font-semibold text-gray-900 dark:text-white">Nama Layanan:</dt>
                <dd>Kampus Kita</dd>
              </div>
              <div>
                <dt className="font-semibold text-gray-900 dark:text-white">Kontak WhatsApp:</dt>
                <dd>{waDisplay}</dd>
              </div>
              <div>
                <dt className="font-semibold text-gray-900 dark:text-white">Email Hubungan Pelanggan:</dt>
                <dd>admin@kampuskita.my.id</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
      </div>
      );
}
