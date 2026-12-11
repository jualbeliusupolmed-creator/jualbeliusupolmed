# Penyempurnaan Kampus Kita — 11 Desember 2026

> Snapshot historis. Kebijakan pemeriksaan struk dikoreksi pemilik pada
> 12 Desember: lolos AI langsung disetujui otomatis. Lihat
> [pembaruan 12 Desember](penyempurnaan-2026-12-12.md).

## Batas bukti

Pemeriksaan ini dilakukan pada repositori lokal. Tidak ada deploy, migrasi,
perubahan RLS, restart VPS, atau pengiriman pesan nyata dalam pekerjaan ini.
Lulus tes berbasis mock tidak membuktikan integrasi produksi sudah sehat.

## Peta arsitektur

- Web/API: Next.js 15.5.29 dan React 19.3.1; `src/app`, `src/components`, `src/lib`.
- Deployment utama di scripts: OpenNext → Cloudflare Workers; cache KV.
  Vinext adalah jalur eksperimen terpisah. Konfigurasi Vercel masih memiliki
  nilai historis, bukan bukti bahwa domain kini mengarah ke Vercel.
- Database/Auth: Supabase; ada klien browser dan service-role server.
- Upload media umum: R2, fallback Supabase Storage. Struk dan data privat
  tidak boleh diperlakukan sebagai media katalog publik.
- Mobile: Expo/React Native di `mobile/`, memakai API web dengan bearer session.
- Bot: Baileys/Express di repositori kanonis terpisah. `bot-wa/` adalah salinan
  lokal, tidak membuktikan commit maupun kondisi VPS.
- Organisasi nasional: provinsi → universitas → unit opsional, dengan assignment
  admin eksplisit. Pilihan kampus di UI tidak memberi izin admin.

## Cakupan tahap 1–7

| Tahap | Perubahan lokal | Bukti yang masih diperlukan |
| --- | --- | --- |
| 1. Baseline | Dokumentasi stack/deploy diselaraskan; gerbang typecheck web dan mobile ditambahkan | Rekonsiliasi versi deployment dan migrasi target |
| 2. Identitas/akses | Fallback sesi produksi berlaku lintas host; service-role diberi batas server-only; pemilik pembayaran diperiksa | Audit semua API dan RLS/Advisor produksi, uji akun lintas wilayah |
| 3. Marketplace/pembayaran | Hitungan nol dipulihkan; tagihan invalid/expired ditolak; struk AI menunggu rekonsiliasi admin; limiter bersama untuk pemeriksaan struk | Konfirmasi dana otoritatif, atomic fulfillment dan deduplikasi struk lintas transaksi |
| 4. Web/Android | Transport native memiliki timeout, pembatalan, dan error eksplisit tanpa retry mutasi otomatis | Audit visual/accessibility dan perangkat nyata, parity semua layar |
| 5. Modul pendukung | Open PO menolak hasil RPC kosong; chat membedakan gagal baca dari kosong; LINUSKU mendeteksi konflik like bersamaan | E2E PO/kuota/status/pembatalan, unread chat, pengemudi dan kesegaran posisi, moderasi konten |
| 6. Distribusi | Status terbit tidak direset oleh simpan/retry; batas percobaan; job lain tetap berjalan jika satu gagal; pengiriman yang gagal dicatat memerlukan rekonsiliasi | Referensi penerimaan nyata tiap provider, tujuan per wilayah, kesehatan checkout bot kanonis |
| 7. Rilis | CI mencakup typecheck; runbook Cloudflare, rollback, smoke dan rekonsiliasi diperbarui | Staging E2E, build adapter, persetujuan dan observasi rilis live |

## Kriteria penerimaan alur

Gunakan staging yang terisolasi dari tujuan pesan produksi dan data pelanggan.

1. Akun: login Google/WA, OTP kedaluwarsa, logout, rotasi sesi dan penautan akun;
   akun lain tidak dapat membaca atau mengubah sumber daya pemilik.
2. Marketplace: pasang gratis/berbayar, upload gagal lalu pulih, kategori dan
   paginasi, duplikasi kirim, stok habis, nonaktif dan terjual.
3. Pembayaran: nominal berasal dari server; pihak lain ditolak; expired ditolak;
   dua permintaan paralel tidak memicu fulfillment ganda; kegagalan penyimpanan
   tidak menampilkan sukses; rekonsiliasi memastikan uang dan layanan cocok.
4. Open PO: dua pemesan memperebutkan kuota terakhir, penjual tidak memesan
   batch sendiri, pembeli tidak mengubah status milik orang lain, batal tidak
   mengembalikan kuota dua kali, retry tidak membuat pesanan ganda.
5. Chat: peserta sah bisa baca/kirim, pihak lain ditolak, room tertutup tidak
   menerima pesan, gangguan DB tidak terlihat sebagai inbox kosong.
6. LINUSKU: posisi lama ditandai, laporan komunitas dibedakan dari driver,
   konflik like tidak menimpa perubahan, laporan malformed/rate-limited ditolak.
7. Distribusi: scope akun cocok listing, jadwal dihormati, proses bersamaan
   hanya satu yang mendapat claim, akun terputus tidak dianggap berhasil,
   published tidak dikirim ulang, hasil ambigu direkonsiliasi.
8. UI: lebar 360/390/768/1440, keyboard, fokus dialog, tema, font besar,
   koneksi putus/lambat, serta APK standalone Android dan Safari iPhone.

## Batas pembayaran yang belum selesai

Struk AI dari web dan webhook WhatsApp sekarang hanya mencatat metadata pemeriksaan pada tagihan `pending`
dan mengembalikan `pendingReview`, tanpa mengaktifkan layanan. Operator memakai
halaman persetujuan untuk mencocokkan nominal/referensi dengan mutasi rekening;
setelah disetujui sumber verifikasi dicatat `manual_admin`. Gambar struk tidak
diunggah ke bucket publik. Ini belum integrasi konfirmasi dana otomatis.

Fulfillment sesudah persetujuan admin masih terdiri dari beberapa operasi DB.
Perlu transaksi SQL/outbox yang ditinjau untuk memulihkan kegagalan parsial tanpa
mengaktifkan manfaat dua kali. Uji rekonsiliasi dan concurrency lintas tagihan
masih menjadi gerbang rilis; pemeriksaan AI sendiri tidak membuktikan dana masuk.

## Rilis dan rollback

Ikuti [RUNBOOK.md](RUNBOOK.md). Simpan commit, versi Worker sehat, versi target,
hasil tes serta keputusan rilis tanpa secret/data pribadi. Perubahan produksi
yang memerlukan persetujuan tetap mengikuti AGENTS.md. Rollback aplikasi tidak
mengembalikan efek samping database maupun pesan yang sudah terkirim.

## Verifikasi lokal

- `npm test`: 144 berkas, 682 tes lulus.
- `npm run lint`: lulus.
- `npm run typecheck`: lulus.
- `npm --prefix mobile run typecheck`: lulus.
- `npm --prefix bot-wa test`: 7 tes lulus; tidak membuktikan parity VPS.
- `npm run build`: lulus.
- `npm run cloudflare:build`: lulus pada perubahan akhir; tidak melakukan deployment.
- `git diff --check` dan pemeriksaan sintaks script smoke: lulus.

Build mengeluarkan diagnostik dynamic-server-usage dari fallback getSettings
saat prerender. Proses build tetap berhasil; diagnostik itu tidak boleh
langsung ditafsirkan sebagai gangguan database produksi.

Sebelum backend baru dirilis, verifikasi kompatibilitas versi Android yang
masih didukung dengan respons `pendingReview`. Versi lama dapat menampilkan
pesan pembayaran berhasil dari `success` saja. Persetujuan rilis perlu mencakup
rencana pembaruan klien dan komunikasi perubahan pemeriksaan pembayaran.
Rollback ke versi sebelum perubahan ini juga mengembalikan perilaku aktivasi
berdasarkan struk AI; tinjau risiko tersebut sebelum memilih versi rollback.
