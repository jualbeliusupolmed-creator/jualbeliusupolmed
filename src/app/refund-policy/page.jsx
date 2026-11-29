import Link from "next/link";
import { MARKETPLACE_WA } from "@/lib/constants";

export const metadata = {
  title: "Kebijakan Pengembalian Dana (Refund Policy)",
  description: "Kebijakan pengembalian dana dan pembatalan transaksi di Kampus Kita.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  const waDisplay = `+62 ${MARKETPLACE_WA.slice(2, 5)}-${MARKETPLACE_WA.slice(5, 9)}-${MARKETPLACE_WA.slice(9)}`;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-28 lg:pb-14">
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-ink)] sm:text-4xl">Refund Policy</h1>
          <p className="mt-2 text-sm text-[var(--text-subtle)]">Terakhir Diperbarui: 25 Juni 2026</p>
        </div>

        <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] border-[var(--border-hairline)] shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)] mt-8 p-6 sm:p-8 space-y-6 text-sm text-[var(--text-subtle)] leading-relaxed">
          <p>
            Kebijakan Pengembalian Dana (Refund Policy) ini mengatur prosedur pembatalan dan pengembalian dana untuk seluruh layanan berbayar (seperti biaya penayangan barang, fitur Sundul (Bump), Sundul Otomatis (Auto-Bump), dan promosi unggulan (featured)) di platform <strong>Kampus Kita</strong>.
          </p>

          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2">1. Kebijakan Pembatalan</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Transaksi pembayaran layanan penayangan dan promosi yang telah berhasil diproses oleh sistem (pembayaran telah dikonfirmasi dan layanan telah aktif) <strong>tidak dapat dibatalkan secara sepihak</strong> oleh pengguna.</li>
              <li>Jika pengguna memilih untuk menghapus barang jualan sebelum masa aktifnya berakhir, dana tidak akan dikembalikan.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2">2. Syarat Pengembalian Dana (Refund)</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Dana yang telah dibayarkan bersifat <strong>final dan tidak dapat dikembalikan</strong> dalam kondisi normal.</li>
              <li>Pengembalian dana <strong>hanya dapat diberikan</strong> apabila terjadi kesalahan teknis dari sistem kami, misalnya: Anda telah melakukan pembayaran via QRIS yang berhasil terverifikasi oleh sistem, namun layanan (seperti fitur sundul atau penayangan barang) gagal diaktifkan dalam waktu 1x24 jam.</li>
              <li>Pengembalian dana tidak berlaku jika barang jualan Anda diturunkan (take-down) oleh administrator karena melanggar Syarat dan Ketentuan platform (misalnya menjual barang ilegal, penipuan, atau spam).</li>
            </ul>
          </div>

          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2">3. Prosedur Klaim Pengembalian Dana</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Klaim pengembalian dana harus diajukan maksimal <strong>3x24 jam</strong> sejak transaksi dilakukan.</li>
              <li>Pengajuan klaim harus disertai dengan: <br />- Bukti pembayaran sah (struk/screenshot QRIS atau transfer bank)<br />- Nomor WhatsApp yang terdaftar pada transaksi<br />- Penjelasan detail mengenai kendala teknis yang dialami.</li>
              <li>Silakan ajukan klaim dengan menghubungi Admin kami melalui WhatsApp ke nomor <strong>{waDisplay}</strong> atau email ke <strong>admin@kampuskita.my.id</strong>.</li>
              <li>Proses investigasi dan pengembalian dana akan memakan waktu hingga <strong>7-14 hari kerja</strong>, dan dana akan dikembalikan melalui metode transfer bank.</li>
            </ul>
          </div>

          <div className="border-t pt-5">
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2">Persetujuan</h2>
            <p>
              Dengan menggunakan layanan berbayar di Kampus Kita, Anda secara otomatis dianggap telah membaca, memahami, dan menyetujui seluruh ketentuan yang tercantum dalam Refund Policy ini.
            </p>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link href="/" className="btn bg-gray-200 text-gray-700 hover:bg-gray-300">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
