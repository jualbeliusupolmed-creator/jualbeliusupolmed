# Runbook Operasional

Dokumen ini menjelaskan prosedur aman untuk web, bot WhatsApp, dan database.
Tidak ada nilai rahasia di dokumen ini.

## Prinsip sebelum perubahan produksi

1. Catat Git commit yang sedang berjalan dan target commit yang akan dirilis.
2. Pastikan CI lulus: `npm run lint`, `npm test`, dan `npm run build` untuk web;
   `npm test` di `bot-wa/` untuk bot.
3. Pastikan ada rollback: versi Cloudflare Workers sebelumnya atau commit bot terakhir
   yang tervalidasi.
4. Jangan deploy dari worktree yang memiliki perubahan tak dikenal.
5. Jangan menampilkan isi environment, session WhatsApp, data pelanggan, atau
   token pada terminal/log/screenshot.

## Web utama (OpenNext / Cloudflare Workers)

Diperbarui 11 Desember 2026 berdasarkan workflow repositori, bukan inspeksi live.

### Pre-deploy

1. Catat commit rilis, versi Worker aktif, bindings KV/R2, nama environment,
   dan versi Worker sehat yang akan dipakai untuk rollback. Jangan catat nilai secret.
2. Jalankan `npm run ci` dan `npm --prefix mobile run typecheck`.
3. Verifikasi `SESSION_SECRET` minimal 32 karakter tersedia di target. Kunci
   sebelumnya hanya disimpan selama jendela rotasi yang direncanakan.
   `ADMIN_PASSWORD` hanya fallback migrasi sesi lama, minimal 16 karakter.
4. Cocokkan migrasi terpasang dengan SQL repositori. Verifikasi RLS, grants,
   RPC, dan Security Advisors melalui akses resmi sebelum menyatakan aman.
5. Uji akun pemilik, akun lain, admin kampus dan admin provinsi pada staging.
   Pastikan staging tidak memakai bot atau tujuan distribusi produksi.

### Rilis dan verifikasi

1. Dari commit yang sudah ditinjau, jalankan `npm run deploy` pada target yang
   disetujui. `npm run cloudflare:build` hanya membangun artefak.
2. Jalankan `npm run smoke:production` untuk pemeriksaan HTTP halaman utama,
   marketplace, Open PO, chat, blog, Jelajahi, dan LINUSKU pada kedua host.
   Ini tidak menguji transaksi, autentikasi, isi halaman, atau integrasi bot.
3. Uji login, pemasangan gratis/berbayar, detail, Open PO, chat, dan LINUSKU
   memakai akun uji. Pengiriman WA nyata memerlukan persetujuan terpisah.
4. Pantau agregat HTTP 5xx, error autentikasi, antrean distribusi yang tertahan,
   serta pembayaran paid yang layanan terkaitnya belum aktif. Jangan log payload
   pelanggan, token, nomor telepon, struk, atau isi chat.
5. Catat waktu, commit, versi Worker dan hasil uji tanpa data pribadi.

### Rollback

Di Cloudflare Dashboard pilih Worker → Deployments → versi sehat → Rollback.
Rollback mengembalikan kode Worker; database, KV, R2, dan integrasi eksternal
harus direkonsiliasi terpisah. Pastikan versi lama kompatibel dengan skema
serta aset yang masih diminta browser sebelum mengalihkan trafik.

Rujukan: [Cloudflare rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
dan [OpenNext Cloudflare](https://opennext.js.org/cloudflare/get-started).

### Distribusi tertahan setelah kirim

Jika penyedia telah menerima publikasi tetapi pencatatan database gagal,
pekerjaan tetap `publishing`. Jangan mengubahnya menjadi `failed` atau
mengirim ulang otomatis. Cocokkan waktu dan referensi publikasi melalui akses
operator, lalu perbaiki status lewat prosedur yang diaudit. Hasil pengiriman
ambigu juga memerlukan rekonsiliasi; tidak ada jaminan exactly-once lintas
penyedia hanya dari claim database.

## Web alternatif (Vercel, jika masih digunakan)

Pastikan project dan domain yang relevan benar-benar masih aktif sebelum
menggunakan prosedur historis berikut.


### Pre-deploy

- Tinjau diff dan migration yang menyertai rilis.
- Pastikan environment variable tersedia di target environment dengan nama yang
  benar; jangan menyalin nilainya ke GitHub Actions atau chat.
- Pastikan endpoint cron yang relevan tetap memiliki secret valid.

### Deploy dan verifikasi

1. Deploy melalui integrasi GitHub/Vercel dari commit yang sudah lulus CI.
2. Periksa homepage, halaman listing, login penjual, dan admin menggunakan akun
   uji non-produksi/data aman.
3. Periksa logs Vercel untuk error server, webhook, dan cron.
4. Catat deployment URL, commit, waktu, dan hasil verifikasi di issue/release
   note tanpa data pribadi.

### Rollback

Promosikan deployment Vercel terakhir yang sehat. Jika perubahan memerlukan
migration database, gunakan migration kompatibel mundur atau rollback SQL yang
sudah direview; jangan mengembalikan aplikasi saja bila skema sudah berubah.

## Bot WhatsApp (VPS)

### Pre-deploy

- Tetapkan repository dan commit canonical. Saat ini checkout VPS dapat drift;
  jangan memakai `git reset --hard` atau menimpa worktree tanpa snapshot/review.
- Pastikan `API_TOKEN`, `PANEL_PASSWORD`, bot session, dan data state tetap di
  secret/data directory yang diabaikan Git.
- Jalankan `npm ci` dan `npm test` dari checkout bot target.

### Deploy

1. Ambil commit yang telah direview ke checkout canonical.
2. Jalankan test bot.
3. Restart hanya proses target melalui prosedur PM2 yang terdokumentasi.
4. Verifikasi process online, bind pada localhost, reverse proxy Nginx sehat,
   dan bot dapat reconnect tanpa loop.

### Rollback

Kembalikan ke commit bot sehat yang terakhir, lakukan install yang deterministik,
lalu restart hanya proses bot target. Jangan menghapus `auth_info_baileys` atau
state tanpa keputusan eksplisit: itu dapat memaksa re-link WhatsApp.

## Insiden koneksi WhatsApp

1. Catat kode disconnect, jumlah restart, waktu mulai, dan versi bot—tanpa
   nomor/isi percakapan.
2. Periksa konektivitas VPS, penggunaan CPU/RAM/disk, dan status PM2.
3. Pastikan reconnect menggunakan backoff serta batas retry; jangan membuat loop
   restart agresif.
4. Bila session perlu re-link, set prosedur maintenance dan minta otorisasi
   operator sebelum mengubah session.

## Supabase

- Gunakan OAuth MCP atau dashboard dengan least privilege untuk pemeriksaan.
- Sebelum migration: backup terverifikasi, review SQL, dan rencana rollback.
- Sesudah migration: periksa RLS, policy, function privileges, Security Advisors,
  serta alur listing/pembayaran dengan akun uji.
- Uji restore backup secara berkala; backup yang tidak pernah direstore belum
  terbukti dapat dipakai.

## Rotasi kredensial

Jika secret diduga terekspos, lakukan rotasi di platform penerbit lalu update
hanya secret manager terkait. Urutannya: GitHub, Vercel, Supabase (service role
dan database), bot/webhook, provider pembayaran/AI, lalu password admin dan
cron. Setelah update, verifikasi service dengan health check dan cabut nilai
lama. Catat tanggal serta pemilik rotasi, bukan nilainya.
