# Penyempurnaan lanjutan — 12 Desember 2026

## Kebijakan dan hasil kode

Sesuai instruksi pemilik, struk yang lolos pemeriksaan AI langsung disetujui
otomatis dan layanan diaktifkan, tanpa menunggu admin. Ini menggantikan
kebijakan sementara pada snapshot 11 Desember.

- Web/Android menerima respons sukses setelah transaksi aktivasi selesai.
- Webhook WhatsApp memakai fungsi settlement yang sama.
- Pemeriksaan sesi/pemilik, nominal server, jenis file, nama penerima sesuai
  konfigurasi, hash, serta referensi struk tetap dipertahankan.
- RPC mengambil lock tagihan dan lock hash/referensi struk. Hash yang sama
  atau referensi yang sudah dibayar tidak dapat melunasi tagihan lain.
- Aktivasi listing, upgrade, paket Pro, biaya terjual, WTB, atau unlock kontak
  tersimpan bersama paid/hash/audit. Kegagalan salah satunya rollback seluruhnya.
- Permintaan ulang yang sudah lunas tidak memperpanjang manfaat atau mengirim
  ulang notifikasi. Pengiriman eksternal berada di luar transaksi database.
- Metadata menyatakan sumber `ai_receipt`; bukan callback bank.
- Dialog QRIS memiliki fokus keyboard, penguncian scroll, dan status aksesibel.

## Prasyarat rilis

Migrasi [atomic AI receipt settlement](../supabase/migrations/20261212010000_atomic_ai_receipt_settlement.sql)
belum diterapkan ke Supabase. Kode baru membutuhkan RPC ini dan mengembalikan
503 jika belum tersedia; tidak ada fallback persetujuan non-atomik.

Urutan rilis:

1. Hubungkan proyek Supabase yang benar melalui OAuth/MCP atau CLI disetujui.
2. Inspeksi read-only: versi skema, tabel/kolom terkait, RLS/grants, fungsi dan
   Security Advisors. Jangan menampilkan isi pembayaran/struk/profil.
3. Setelah persetujuan migrasi, terapkan SQL ke staging, uji dengan data sintetis,
   lalu ajukan penerapan produksi. Jangan menjalankan seed pengujian di produksi.
4. Pastikan anon/authenticated tidak dapat menjalankan RPC. Service-role tetap
   hanya di server. Migrasi ini tidak memperluas akses langsung tabel publik.
5. Rilis kode web/API dari commit yang ditinjau. Uji alur aplikasi dengan akun
   uji; pesan WA nyata masih memerlukan persetujuan sesuai AGENTS.md.
6. Pantau agregat settlement gagal, paid dengan status aktivasi, dan antrean
   notifikasi. Jangan mengulang pembayaran hanya untuk mengulang notifikasi.

## Pengujian database

`npm run test:db:receipts` menjalankan PostgreSQL terisolasi melalui PGlite,
menerapkan fungsi migrasi yang sama, dan memakai fixture sintetis. Suite mencakup
aktivasi semua tipe, idempotensi, duplikasi hash/referensi lintas tagihan,
rollback target/audit gagal, nominal kurang, tagihan kedaluwarsa, listing
dimoderasi, serta izin anon/authenticated/service-role.

PGlite memakai satu koneksi. Pengujian ini membuktikan perilaku transaksi dan
constraint pada fixture, bukan perlombaan beberapa koneksi produksi. Uji
konkurensi multi-koneksi dan kecocokan skema target tetap diperlukan di staging.

## UI dan batas bukti

Enam halaman lokal (`/jual-beli`, `/open-po`, `/chat`, `/blog`, `/jelajahi`,
`/linusku`) merespons HTTP 200 dengan elemen main dan tanpa penanda application
error. Konfigurasi produksi dikosongkan untuk pemeriksaan ini.

Host browser tidak tersedia; tidak ada verifikasi visual, viewport spesifik,
atau perangkat nyata. RLS/Advisor live, sumber bot VPS kanonis, serta pengiriman
nyata juga belum diverifikasi. Salinan `bot-wa/` tidak diubah.

## Rollback

Kembalikan versi aplikasi ke versi sehat yang kompatibel. Fungsi dan indeks
baru bersifat tambahan dan dapat dibiarkan sementara saat rollback aplikasi.
Jangan menghapus RPC sebelum semua caller berhenti memakainya. Pembayaran dan
manfaat yang sudah diberikan tidak dibatalkan oleh rollback aplikasi.

Periksa kebijakan versi rollback: snapshot sementara 11 Desember menunggu
admin, sedangkan kebijakan pemilik saat ini adalah kelulusan AI otomatis.

## Hasil verifikasi lokal

- `npm test`: 144 berkas / 686 tes lulus.
- `npm run test:db:receipts`: 20 tes PostgreSQL lokal lulus.
- `npm run lint`, `npm run typecheck`, dan typecheck mobile: lulus.
- `npm run check:meta-docs` dan `git diff --check`: lulus.
- HTTP smoke lokal enam halaman: lulus; bukan pengujian transaksi happy-path.
- `npm run cloudflare:build`: lulus pada kode akhir, tanpa deployment.

Migrasi produksi, audit skema/RLS live, uji beberapa koneksi database, pengiriman
WA nyata dan verifikasi visual perangkat tetap belum dilakukan. Supabase tersedia
sebagai integrasi resmi tetapi belum terpasang/terhubung pada saat pemeriksaan.

## Akses superadmin tanpa pembatasan wilayah

Sesuai arahan pemilik berikutnya, scope superadmin server selalu nasional,
meskipun cookie lama menunjuk kampus/provinsi. Semua izin modul diberikan
kepada superadmin aktif, termasuk data tanpa cakupan organisasi yang terpetakan.
Scope regional admin lain tetap mengikuti assignment yang diverifikasi.

LINUSKU memakai sesi superadmin platform untuk panel/API dan unduhan, tanpa
login LINUSKU terpisah atau ketergantungan pada allowlist lokal. Header panel
menyatakan sumber identitas superadmin platform. Sesi biasa, akun non-admin,
dan bearer palsu tidak memperoleh hak global.

Pengujian terbaru: 147 berkas / 703 tes aplikasi lulus; lint dan typecheck lulus.
Batch akses ini tidak mengubah skema/RLS atau memberikan akses database publik.
Perubahan masih lokal dan belum dirilis ke produksi.

Build Cloudflare untuk perubahan akses superadmin juga lulus; belum ada deployment.
