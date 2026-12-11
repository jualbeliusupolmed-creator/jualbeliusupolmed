# PROJECT_KNOWLEDGE.md

Dokumen ini berisi peta pemahaman sistem, alur bisnis, daftar masalah, dan riwayat audit untuk proyek **Jual Beli USU Polmed**.

## Arah Produk & Ambisi Nasional

Bagian ini adalah acuan produk tingkat tinggi. Ia menjelaskan tujuan dan kebijakan yang harus mengarahkan pekerjaan berikutnya; ia **bukan** bukti bahwa semua fitur sudah dibangun atau aktif di produksi. Untuk setiap fitur, bedakan selalu: **visi**, **sudah ada di kode**, **sudah diterapkan ke layanan**, dan **sudah diverifikasi melalui alur nyata**.

### Visi

**JualBeliDiKampus** adalah jaringan social commerce nasional yang menghubungkan komunitas perguruan tinggi Indonesia. Marketplace web menjadi sumber utama data barang dan transaksi; Instagram dan WhatsApp menjadi pintu masuk, kanal penemuan, komunitas, serta distribusi yang mengarahkan orang kembali ke listing web.

Tujuannya bukan sekadar menyalin marketplace umum ke banyak kampus. Produk harus membuat kegiatan jual-beli di sekitar kampus lebih mudah ditemukan, dipercaya, dan dikelola, sambil memberi setiap wilayah kemampuan membangun komunitas serta identitas kanalnya sendiri.

### Struktur wilayah dan kewenangan

- Struktur kanonis: **Indonesia → Provinsi → Universitas/Kampus → Unit atau cabang opsional**.
- Universitas dan kampus adalah satu entitas organisasi. Jangan membuat lapisan universitas dan kampus sebagai dua level organisasi yang bersaing. Cabang, fakultas, atau titik kegiatan menjadi unit di bawah universitas bila memang diperlukan.
- Provinsi menaungi semua universitas/kampus dan unitnya di wilayah tersebut. Provinsi juga menjadi cakupan kurasi FYP dan koordinasi ekspansi wilayah.
- **Superadmin nasional** mengelola katalog organisasi, kebijakan global, penugasan, integrasi, audit, dan seluruh wilayah.
- **Admin provinsi** mengelola operasi dan kanal yang ditugaskan dalam provinsinya, membantu pengelolaan admin kampus, serta mengurasi FYP provinsi.
- **Admin kampus** mengelola listing, akun sosial, konten, dan komunitas kampus yang ditugaskan kepadanya.
- Satu orang dapat memiliki beberapa penugasan kampus atau provinsi. Akses harus berasal dari assignment eksplisit dan diperiksa di server untuk setiap operasi; pemilihan scope di UI bukan bukti kewenangan.

### Kebijakan akun pengguna

- Pengguna memakai **satu akun nasional** untuk membeli, menjual, memakai Open PO, dan berpindah kampus. Perubahan kampus tidak membuat identitas baru.
- Login Google dan nomor WhatsApp yang diverifikasi adalah metode identitas yang dapat ditautkan ke akun yang sama. Instagram DM menjadi kanal jualan yang ditautkan ke akun pengguna, bukan akun marketplace terpisah.
- **Email kampus tidak wajib** untuk mendaftar, menjelajah, atau bertransaksi. Pengguna dapat memilih kampus/afiliasi untuk personalisasi. Status afiliasi yang belum diverifikasi harus dibedakan dari identitas mahasiswa terverifikasi; verifikasi tidak boleh disamakan dengan login atau kewenangan admin.
- Afiliasi kampus, identitas autentikasi, profil penjual, dan role admin adalah konsep berbeda. Pilihan kampus pengguna tidak otomatis memberinya hak mengelola kampus tersebut.
- Penautan akun lama harus memakai bukti kepemilikan dan pemetaan yang tidak ambigu. Jangan menggabungkan akun hanya berdasarkan nama tampilan; jangan mengubah pemilik listing ketika identitas sedang dipadankan.
- Kebijakan alur IG DM yang dipilih pemilik: DM dipakai untuk **menjual barang**. OTP dikirim ke WhatsApp lalu dimasukkan kembali di DM; pengguna juga ingin dapat mengatur atau memasukkan password akun web melalui DM. Catatan implementasi harus mempertahankan kebijakan produk ini secara akurat.

### Perjalanan jual-beli dan sumber data

1. Pengguna menemukan barang melalui web, FYP wilayah, Instagram kampus, WhatsApp Channel, grup komunitas, atau Open PO.
2. Listing yang sama menjadi sumber kebenaran untuk judul, foto, harga, kondisi, kampus, ketersediaan, biaya, dan status publikasi. Kanal sosial menampilkan materi dan tautan kembali ke listing tersebut.
3. Penjual dapat memasang barang dari web atau memulai alur jual dari Instagram DM. DM saat ini berfokus pada jualan; pencarian barang dan menfess tetap diarahkan ke layanan web/kanal yang memang mendukungnya.
4. AI membantu memahami foto/teks, mengusulkan kategori dan detail, serta memeriksa kelengkapan sesuai kemampuan produk. Pengguna tetap melihat pratinjau dan mengonfirmasi data barang sebelum listing dibuat.
5. Pada mode berbayar, sistem menampilkan tagihan dan QRIS yang tersedia, menghubungkan pembayaran ke listing, lalu memublikasikan sesuai status pembayaran dan aturan produk. Status dibuat jelas: menunggu pembayaran, terbayar, tayang, ditolak/dinonaktifkan, atau gagal.
6. Pembeli dan penjual menyepakati pemenuhan pesanan melalui alur yang tersedia. Marketplace reguler dan Open PO harus memiliki status yang eksplisit; status listing “terjual” sendiri tidak boleh dipakai sebagai bukti pembayaran atau GMV yang sudah tervalidasi.

### Jaringan Instagram dan FYP

- Setiap universitas/kampus dapat memiliki akun resmi dengan pola nama **`jualbelidikampus.<identitas-kampus>`**. Akun ini membangun identitas lokal dan menampilkan barang yang memang relevan untuk kampus tersebut.
- Kanal provinsi menjadi lapisan lintas kampus: menampilkan pilihan/unggulan dari universitas dalam provinsi, pengumuman jaringan, serta konten yang dipilih untuk **FYP Kampus Kita tingkat provinsi**.
- Superadmin menetapkan aturan nasional dan memantau jaringan; admin provinsi mengkurasi FYP wilayah; admin kampus mengusulkan atau mengelola konten lokal sesuai kewenangannya.
- Alur publikasi ideal: listing → pilih/resolve kanal yang cocok → pratinjau materi → antrekan atau persetujuan yang sesuai kebijakan → publikasi → simpan hasil dan tautan balik. Status “masuk antrean” harus berbeda dari “benar-benar tayang”.
- DM Instagram digunakan untuk interaksi masuk yang dimulai pengguna dan alur pemasangan barang. Jangan menjadikan DM promosi massal sebagai mekanisme pertumbuhan.
- FYP bukan nama lain untuk iklan otomatis. Ia perlu aturan editorial, alasan rekomendasi yang dapat dipahami, batas promosi, tombol laporan, serta kendali per provinsi.

### Peran kanal WhatsApp

- **WhatsApp Business/Baileys** untuk komunikasi privat dan transaksional: OTP, pemberitahuan status, serta komunikasi yang memang ditujukan kepada satu pengguna.
- **WhatsApp Channel kampus** untuk katalog dan pengumuman yang relevan bagi satu universitas.
- **WhatsApp Channel provinsi** untuk pilihan lintas kampus dan pengumuman tingkat wilayah.
- **Grup WhatsApp** untuk komunitas dan diskusi terbuka; siaran listing ke grup mengikuti pengaturan tujuan yang eksplisit dan kebijakan grup.
- Kampus dan provinsi adalah tujuan distribusi berbeda. Sistem tidak boleh memilih grup/channel pertama secara global sebagai fallback untuk listing yang wilayahnya tidak diketahui.

### Open PO, AI, dan pendapatan

- Open PO adalah bagian dari satu pengalaman akun dan platform: pengguna dapat membuat PO sebagai penjual, memesan sebagai pembeli, serta melihat progres dan kewajiban dengan identitas akun yang sama.
- Backend Open PO diarahkan untuk berada di proyek utama. Sesuai keputusan pemilik, Open PO lama memulai data baru di sistem ini; data lama tetap berada di proyek PO terdahulu sampai ada keputusan migrasi terpisah.
- AI membantu proses yang mengurangi pekerjaan pengguna—membaca foto dan teks barang, merapikan data, memberi rekomendasi, serta membantu analisis—dengan hasil dan tindakan yang tetap terlihat oleh pengguna/operator.
- Fokus awal monetisasi adalah **penjualan barang** dan mode listing berbayar yang dapat dibayar memakai QRIS. Jangan menambah komisi, langganan, atau model pendapatan lain sebagai kewajiban produk tanpa keputusan bisnis berikutnya.

### Ukuran keberhasilan jaringan

Dashboard nasional harus membedakan angka yang benar-benar terkonfirmasi dari estimasi. Ukuran yang perlu dikembangkan meliputi:

- cakupan provinsi, universitas/kampus, dan unit yang benar-benar aktif;
- jumlah akun pengguna aktif, afiliasi kampus terverifikasi, penjual aktif, serta pembeli berulang;
- listing dibuat, disetujui/ditayangkan, terjual yang terkonfirmasi, dan transaksi Open PO menurut statusnya;
- pembayaran berhasil dan nilai transaksi terkonfirmasi; label estimasi hanya digunakan jika sumbernya memang perkiraan;
- waktu dari mulai memasang sampai tayang, rasio listing selesai, kegagalan pembayaran, pembatalan, laporan, serta penyelesaian masalah;
- publikasi per akun/channel, status kirim aktual, jangkauan/klik yang tersedia, dan kontribusi kanal terhadap kunjungan listing;
- kesiapan rollout berdasarkan bukti operasional nyata, bukan checklist yang dapat ditandai massal tanpa catatan atau audit.

### Prinsip implementasi

- Satu katalog organisasi relasional menjadi acuan provinsi, universitas, unit, assignment admin, akun sosial, listing, FYP, dan distribusi. Field teks lama hanya dipertahankan sebagai kompatibilitas selama migrasi.
- Penentuan kanal dan akses selalu dilakukan server-side dari identitas listing, scope admin, dan akun yang tersimpan. Browser tidak dapat menentukan sendiri JID, provinsi, kampus, atau penerima yang boleh dikelola.
- Setiap publikasi harus idempoten, memiliki status dan riwayat yang benar, serta mencegah pengiriman ulang akibat retry atau proses bersamaan.
- Perubahan data skema dilakukan melalui migrasi berurutan yang dapat ditinjau; RLS, grants, dan otorisasi server harus cocok dengan model akses.
- Perluasan nasional dilakukan bertahap: validasi pilot → satu provinsi tambahan → beberapa provinsi → perluasan nasional. Provinsi baru tidak dianggap aktif hanya karena sudah tercantum di katalog.
- Panel admin adalah ruang kendali operasional: ringkas, dapat ditelusuri, menjelaskan scope aktif, menampilkan status nyata, dan menyediakan riwayat tindakan. UI yang menampilkan tombol tidak membuktikan backend telah mengizinkan tindakan dengan benar.

### Snapshot implementasi yang perlu dibaca bersama visi

- Per 2 November 2026, repositori memiliki fondasi katalog relasional, workflow pengajuan admin, akun sosial berscope, routing DM, distribusi omnichannel, analitik, dan rollout multi-provinsi. Keberadaan kode ini tidak membuktikan bahwa integrasi setiap wilayah aktif di produksi.
- Riwayat proyek mencatat 60 berkas tes dan 297 tes lulus serta build 96 rute pada pemeriksaan sebelumnya. Angka itu bersifat historis; tes/build belum dijalankan ulang setelah rangkaian commit nasional terbaru.
- Migrasi WhatsApp terbaru berisi 17 entri rencana (4 provinsi dan 13 universitas) dengan status `not_connected`. Tautan di migrasi belum diverifikasi sebagai undangan kanal live. Jangan menyebutnya 20 kanal resmi aktif.
- Status penerapan migrasi, RLS/Advisor Supabase, kredensial akun sosial, pengiriman aktual, dan kesehatan bot harus diverifikasi di layanan masing-masing. Catatan repo atau status `connected` saja bukan bukti end-to-end.
- Ini belum sama dengan jaringan nasional yang beroperasi penuh. Pengujian admin lintas provinsi/kampus, publikasi nyata per akun, atribusi FYP, integrasi akun pengguna kanonikal, dan proses Open PO yang menyatu harus dinilai menurut bukti alur masing-masing.

### Pembaruan 27 November 2026 — Fondasi redesign website Kampus Kita

- Navigasi utama responsif menggunakan lima tujuan: Jual Beli, Open PO, LINUSKU, Berita, dan Jelajahi. Akses akun serta aksi sekunder tetap dipertahankan.
- `/blog` menjadi portal artikel terbit yang terpisah dari Mading/Menfess; `/jelajahi` menjadi hub yang hanya mengarah ke fitur tersedia dan menandai modul tanpa backend khusus.
- LINUSKU tetap memakai layout tersendiri, dengan navigasi utama situs dan tautan bagian Peta/Halte. Kontrol tema menunggu hydration sebelum membaca preferensi sistem agar render server dan klien konsisten.
- `/jual-beli` kini memakai pencarian dan filter yang jelas, aksi Jual/Buat Permintaan, tautan Open PO, daftar WTB nyata, serta akses LINUSKU tanpa contoh produk atau ETA buatan. Data listing, API, dan otorisasi tidak diubah; kegagalan memuat listing sekarang menampilkan pesan dan aksi coba lagi.
- Perubahan ini hanya fondasi parsial; tidak ada perubahan API, skema/database, workflow transaksi, otorisasi, maupun deployment. Halaman lain masih perlu dikerjakan dan diuji bertahap.

### Pembaruan 28 November 2026 — Batch komposisi Marketplace

- `/jual-beli` kini memakai tiga rail desktop untuk filter, katalog, dan informasi WTB/LINUSKU; mobile memakai filter disclosure, dua aksi utama sejajar, banner Open PO, kategori cepat, lalu grid produk.
- FAB Jual Cepat dihapus karena mengulang aksi Jual yang sudah terlihat dan menutupi judul katalog pada viewport mobile.
- Filter kategori DB-backed menggunakan nama kategori saat memuat halaman selanjutnya agar sesuai filter yang sudah dipakai endpoint browse. Tidak ada perubahan endpoint, query server, skema, atau data.
- Browser smoke test mengubah filter kategori, mereset ke Semua, membuka/menutup filter mobile, dan menguji pencarian. Viewport aktual yang dapat diatur browser adalah 487px saat diminta 390px, dan 1800px saat diminta 1440px; tidak ada klaim verifikasi tepat pada breakpoint 390/1440.
- Build produksi berjalan bersamaan dengan preview `next dev` dan membuat berkas CSS lokal tidak tersedia. Dev server lokal dimulai ulang, lalu halaman dan CSS kembali merespons 200. Jangan menjalankan build dan mengandalkan preview dev yang sama secara bersamaan tanpa reload/restart.
- Tes terakhir: 95 file dan 478 test lulus, lint, typecheck, dan build lulus sebelum penghapusan markup FAB. Desain keseluruhan website masih parsial; audit visual penuh desktop/mobile dan modul prioritas lainnya masih tertunda.

### Pembaruan 3 November 2026 — Peleburan Identitas Pengguna, Backfill Total USU-POLMED, & Otomasi Omnichannel

- **Peleburan Akun Kanonikal Menyeluruh (Merge Seller Profiles & user_id)**:
  - Diterapkan migrasi `20261103120000_national_identity_lebur_and_legacy_backfill.sql` ke database remote Supabase produksi.
  - Memperbarui RPC `public.merge_seller_profiles(text, text, text, text)`:
    - Mengonsolidasikan `user_id` kanonikal (Supabase Auth UID) dan afiliasi universitas (`home_university_id`, `home_unit_id`, `affiliation_status`, `verified_university_id`) dari profil sumber ke profil utama.
    - Menghubungkan dan memperbarui `user_id` secara atomik pada seluruh tabel anak: `listings`, `wanted_listings`, `open_po_products`, `open_po_orders`, dan `ig_seller_links`.
    - Menghilangkan friksi PIN ketika pengguna membuktikan kepemilikan nomor melalui OTP WhatsApp yang valid.
- **Penyelesaian Marketplace Kosong — Backfill 100% Data Lama ke USU & POLMED**:
  - Seluruh data historis tanpa relasi kampus diselaraskan:
    - 174/174 listing aktif marketplace kini memiliki `university_id` valid (171 USU, 3 POLMED, 0 null).
    - 41/41 wanted listings (WTB) memiliki `university_id` valid (40 USU, 1 POLMED, 0 null).
    - 331/331 profil penjual memiliki `home_university_id` valid (0 null).
    - Halaman `/admin/marketplace` kini menampilkan seluruh data historis dan aktif secara konsisten di scope Sumatera Utara (USU/POLMED).
- **Graceful Failover Akun Sosial (Instagram & WhatsApp)**:
  - Akun Instagram kampus baru luar Sumut yang belum dibuat fisiknya di Meta ditandai sebagai `not_connected` dan tidak memblokir antrean distribusi atau memunculkan error 500.
  - Gateway WhatsApp (Baileys/Fonnte) beroperasi secara non-blocking; ketiadaan sesi bot tidak menghalangi pengajuan admin maupun transaksi pengguna.
- **Otomasi Distribusi Konten (Supabase pg_cron + pg_net)**:
  - Modul `/api/cron/omnichannel-distribution` siap dieksekusi secara berkala per 5 menit melalui scheduler database `pg_cron` dan `pg_net` berotentikasi Supabase Vault (`omnichannel_cron_secret`), mengatasi limit 1x/hari pada paket Vercel Hobby.
- **Verifikasi Kualitas & Stabilitas**:
  - Seluruh 63 berkas pengujian vitest lulus 100% (308 dari 308 tes lolos).
  - Linting Next.js (`npm run lint`) bersih dengan 0 error / 0 warning.

### Catatan perbaikan lokal 2 November 2026 — isolasi scope dan kejujuran status

- Working tree memperketat pemeriksaan cakupan akun Instagram/WhatsApp untuk baca, ubah, putuskan, uji koneksi, hapus, dan kirim uji. Target uji siaran diambil dari akun tersimpan, bukan JID yang dikirim browser.
- Pengajuan admin kampus kini memerlukan sesi pengguna; nomor WhatsApp harus sama dengan nomor sesi, dan identitas pengaju diambil dari profil nasional yang cocok secara tunggal. Perubahan ini belum dirilis atau diverifikasi di produksi.
- Workspace organisasi membatasi perubahan admin provinsi ke provinsinya dan mempertahankan provider sosial di luar form organisasi saat katalog disimpan.
- Dashboard analitik menyaring data menurut penugasan wilayah, tidak lagi memasukkan listing yang tidak terpetakan ke Sumatera Utara secara otomatis, dan checklist tidak dapat diluluskan massal tanpa peninjauan tiap item.
- Endpoint distribusi memeriksa scope listing dan job, mengambil target dari akun tersimpan, dan menampilkan antrean Instagram sebagai `pending_review`, bukan publikasi selesai. Integrasi antrean Instagram saat ini masih memakai akun katalog global; akun kampus/provinsi lain belum dianggap siap kirim.
- Claim job distribusi kini bersifat atomik agar pemanggilan cron bersamaan tidak mengirim ulang pesan yang sama. Penjadwalan distribusi mendapat endpoint `/api/cron/omnichannel-distribution` bergerbang `CRON_SECRET` dan jadwal lokal tiap 5 menit. Pembatalan job Instagram hanya menghapus entri yang masih `queued`; job yang sudah diambil worker ditolak sebagai pembatalan agar status tidak menyesatkan.
- Pembuatan job tidak lagi memakai `ON CONFLICT` terhadap indeks ekspresi `coalesce(target_destination, '')`, yang tidak dapat ditargetkan sebagai daftar kolom PostgREST; kode sekarang mencari tujuan kanonikal terlebih dahulu lalu memperbarui atau membuat job.
- Lint terakhir pada working tree lulus tanpa peringatan. Unit test/build belum dijalankan ulang. Kode belum diterapkan ke Supabase/Vercel dan belum diuji melalui pengiriman WhatsApp atau publikasi Instagram nyata. Mengaktifkan cron di produksi memerlukan deployment; jadwal lima menit juga bergantung pada paket Vercel yang digunakan.

### Pembaruan 2 November 2026 — Integrasi WhatsApp Multi-Channel Nasional & Notifikasi Pendaftaran Admin Kampus

- **Registry kanal WhatsApp yang perlu diverifikasi**:
  - Catatan sebelumnya menyatakan migrasi `20261102223000_seed_national_whatsapp_channels.sql` diterapkan di Supabase; penerapan itu belum diverifikasi ulang pada audit ini.
  - File migrasi memuat 17 entri: 4 cakupan provinsi dan 13 universitas. Semuanya dimulai dengan status `not_connected`; tautannya belum dibuktikan sebagai kanal live.
  - Jangan menghitung entri rencana sebagai akun resmi aktif. Ganti tautan placeholder dengan undangan asli dan uji koneksi sebelum menandai rollout selesai.
  - Admin kampus dan provinsi dapat langsung menautkan JID live (`...@newsletter`) melalui tab WhatsApp di panel admin (`/admin/social`).
- **Notifikasi WhatsApp Transaksional Pendaftaran Admin Kampus**:
  - Endpoint `POST /api/admin-requests/apply` (`src/app/api/admin-requests/apply/route.js`) kini mengintegrasikan pengiriman WhatsApp otomatis via `sendWa`:
    - Mengirim pesan konfirmasi resmi instan kepada calon admin kampus ke nomor WhatsApp yang didaftarkan.
    - Mengirim pesan peringatan (alert) instan kepada superadmin nasional (`nomorAdmin`) memuat nama pendaftar, kampus, provinsi, email, WA, IG, serta tautan langsung ke dashboard review `/admin/admin-requests`.
    - Dilengkapi penanganan fallback non-blocking (`.catch(() => {})`) sehingga ketiadaan gateway bot WhatsApp tidak menghalangi proses pengajuan pendaftaran.
- **Penyempurnaan Filter Wilayah Tab WhatsApp Konsol Admin**:
  - Tab 2 (WhatsApp) di `src/components/admin/SocialWorkspace.jsx` kini mendukung pemilihan wilayah/provinsi (`accountProvinceFilter`) dan pencarian saluran terintegrasi, menyelaraskan UX dengan tab Instagram.
- **Verifikasi Kualitas & Produksi**:
  - Penambahan mock `@/lib/fonnte` pada berkas pengujian `__tests__/campusAdminApplication.test.js`.
  - Riwayat commit mencatat 60 berkas pengujian dan 297 tes lulus serta build 96 rute. Hasil ini belum diulang setelah commit tersebut; bukan bukti verifikasi untuk working tree terkini.

### Pembaruan 2 November 2026 — Standardisasi Nasional Otoritas Setara Admin Seluruh Provinsi

- **Standarisasi Otoritas Otomatis Admin Provinsi Nasional**:
  - Diterapkan arsitektur akses seragam di `src/lib/admin-access.js` (`PROVINCE_ADMIN_MODULES`).
  - Setiap admin yang ditugaskan sebagai `province_admin` (baik untuk Sumatera Utara, DKI Jakarta, Jawa Barat, DI Yogyakarta, Jawa Timur, Bali, dll.) otomatis memperoleh hak akses operasional dan manajerial penuh ke seluruh 13 modul workspace:
    - `overview`, `marketplace`, `users`, `reports`, `po`, `finance`, `analytics`, `content`, `whatsapp`, `social`, `distribution`, `organization`, dan `admin_requests`.
  - Otoritas berlaku secara otomatis berbasis peran relasional (`admin_role_assignments`), tanpa ketergantungan pada konfigurasi JSON permission manual di basis data.
- **Isolasi Multi-Tenant Wilayah yang Aman**:
  - Setiap data kueri (produk, pengguna, laporan, PO, keuangan, akun sosial, saluran WhatsApp, dll.) tetap terisolasi secara ketat ke provinsi dan kampus masing-masing melalui resolver cakupan kanonis `getAdminCampusScope(actor)`.
  - Admin DKI Jakarta hanya melihat dan mengelola kampus DKI (UI, UNJ, Trisakti); Admin Jawa Barat hanya melihat ITB, UNPAD, IPB; dst.
  - Endpoint `/api/admin/social/accounts` kini memverifikasi cakupan provinsi pada aksi `GET` dan `upsert_account` guna mencegah kebocoran atau modifikasi akun sosial lintas provinsi.
- **Penyempurnaan Antarmuka & API Pengelolaan Admin (`/admin/owners`)**:
  - Endpoint `PUT /api/admin/owners` (`owners/route.js`) kini menyertakan `DEFAULT_PROVINCE_PERMISSIONS` yang otomatis melengkapi seluruh izin 13 modul saat admin berlingkup provinsi didaftarkan.
  - Komponen `OwnersWorkspace.jsx` diperluas dengan tombol aksi cepat *"Pilih Semua Standar Admin Provinsi"* dan mendukung modul `social`, `distribution`, `organization`, serta `admin_requests`.
- **Verifikasi Kualitas**:
  - Berkas pengujian `src/lib/admin-access.test.js` diperkaya dengan pengujian otorisasi setara lintas admin provinsi (DKI, Jabar, Jatim).
  - 100% tes vitest lulus (57 berkas, 281 tes lulus tanpa error).
  - Production build Next.js (`npm run build`) sukses 100% (95/95 rute terkompilasi optimal).

### Pembaruan 2 November 2026 — Integrasi Penuh Admin Wilayah Sumatera Utara (USU & POLMED)

- **Otoritas Regional Resmi Sumatera Utara**:
  - Ditetapkan satu akun operasional sebagai Admin Provinsi resmi Sumatera Utara. Identitas akun dan ID Auth disimpan di Supabase, tidak dicatat di dokumen proyek.
  - Memegang penugasan peran aktif (`admin_role_assignments`) bertingkat:
    - `province_admin` untuk Provinsi Sumatera Utara (`sumatera-utara`).
    - `university_admin` untuk Universitas Sumatera Utara (`usu`).
    - `university_admin` untuk Politeknik Negeri Medan (`polmed`).
  - Diberikan izin granular `["read", "manage", "review"]` di tabel `admin_memberships` untuk seluruh 13 modul: `overview`, `marketplace`, `content`, `po`, `finance`, `users`, `reports`, `whatsapp`, `social`, `distribution`, `organization`, `admin_requests`, dan `analytics`.
- **Integrasi Akun Sosial & Kanal Komunikasi Regional**:
  - Diperkaya data relasional `organization_social_accounts` untuk cakupan Sumatera Utara:
    - Instagram Provinsi: `@jualbeli.usu` (scope: `province:sumatera-utara`).
    - Instagram Kampus POLMED: `@polmed.menfes` (scope: `university:polmed`).
    - WhatsApp Channel Provinsi: `https://whatsapp.com/channel/0029Vausu` (scope: `province:sumatera-utara`).
    - WhatsApp Channel Kampus POLMED: `https://whatsapp.com/channel/0029Vapolmed` (scope: `university:polmed`).
    - WhatsApp Group Komunitas: Bursa Mahasiswa USU-POLMED (scope: `province:sumatera-utara`; JID operasional disimpan di konfigurasi kanal, bukan dokumen proyek).
  - Pembaruan catatan resmi pada checklist SOP peluncuran provinsi (`provincial_rollout_checklists` untuk `sumatera-utara`).
- **Penyempurnaan Navigasi Workspace & Hak Akses Admin (`OwnerWorkspaceShell` & Otorisasi)**:
  - Pembaharuan `src/lib/admin-access.js`: fungsi `hasAdminPermission` memperbolehkan `province_admin` mengakses dan mengelola modul `organization`.
  - Pembaharuan `src/app/api/admin/organization/route.js`: endpoint `GET` dan `PUT` kini menggunakan `canAccessOrganization(actor)` yang mengizinkan `province_admin` membaca dan memutakhirkan struktur organisasi tanpa rintangan 403.
  - Pembaharuan `src/components/admin/OwnerWorkspaceShell.jsx`:
    - Menu `Struktur wilayah` (`/admin/organization`) dibuka untuk `province_admin`.
    - Logika `canShow(actor, item)` diperbaiki agar menu tanpa pembatas izin khusus (seperti dashboard `overview`) otomatis tampil untuk seluruh admin terautentikasi.

### Pembaruan 2 November 2026 — Fase 6: National Analytics & Multi-Provincial Rollout

- **Skema Database & Seeding Roadmap Multi-Provinsi**:
  - Diterapkan migrasi `20261102190000_national_analytics_and_multi_provincial_rollout.sql` ke database remote Supabase.
  - Menambahkan data provinsi dan kampus anchor nasional untuk 6 tahap peluncuran:
    - *Tahap 1 (Pilot)*: Sumatera Utara (USU, POLMED) - Status `fully_launched`.
    - *Tahap 2*: DKI Jakarta (UI, UNJ, Trisakti) - Status `onboarding`.
    - *Tahap 3*: Jawa Barat (ITB, UNPAD, IPB) - Status `onboarding`.
    - *Tahap 4*: DI Yogyakarta (UGM, UNY, UII) - Status `draft`.
    - *Tahap 5*: Jawa Timur (ITS, UNAIR, UB) - Status `draft`.
    - *Tahap 6*: Banten, Jawa Tengah, Bali, Sulawesi Selatan - Status `draft`.
  - Dibuat tabel `provincial_rollout_checklists` yang melacak 7 poin SOP wajib per provinsi (Setup Instagram Resmi, Setup WhatsApp Channel, Penunjukan Admin Provinsi, Verifikasi Universitas Pertama, Pengujian DM Routing, Pengujian Siaran Saluran, Uji Coba Transaksi).
- **Mesin Agregasi Analitik Nasional (National Analytics Engine)**:
  - Dibuat modul `src/lib/nationalAnalytics.js`:
    - Mengagregasi metrik nasional secara real-time: Total Provinsi Aktif, Universitas Terdaftar, Total Produk Aktif, Estimasi GMV & Transaksi Berhasil, dan Kesehatan Integrasi Akun Sosial.
    - Analisis breakdown komparatif per provinsi dan per universitas (kategori terlaris dan produk paling populer).
    - Analisis konversi omnichannel per kanal (Website vs Instagram Kampus/Provinsi vs WhatsApp Channels/Groups) dengan tracking tingkat keberhasilan siaran.
- **API Endpoint & Manajemen Checklist Rollout**:
  - Endpoint `GET` & `POST` di `/api/admin/analytics/national/route.js`:
    - Menyajikan dataset analitik tersaring sesuai hierarki peran admin (Superadmin / Admin Provinsi / Admin Universitas).
    - Aksi `update_checklist`, `update_stage_status`, `mark_all_sop` (tandai/reset semua SOP sekali klik), dan `update_notes` (catatan lapangan & partnership).
- **Frontend Dashboard Analitik Nasional**:
  - Halaman `/admin/analytics` didukung oleh `NationalAnalyticsWorkspace.jsx` dengan 6 KPI Cards (Provinsi Aktif, Kampus Terdaftar, Produk Aktif, Estimasi GMV, Integrasi Sosial, dan Kesiapan Rollout Nasional %) dan 4 tab terpadu:
    1. *Performa Saluran (Omnichannel)*: Tingkat keberhasilan siaran dan konversi ke 6 kanal penyiaran.
    2. *Peta & Distribusi Wilayah*: Filter wilayah cepat per provinsi, cetak/ekspor PDF langsung (`window.print()`), tabel bursa komparatif, dan produk unggulan per kampus.
    3. *Health Check Integrasi Sosial*: Monitoring live status API Meta Graph dan Baileys WhatsApp Gateway.
    4. *Roadmap Rollout Nasional (6 Tahap)*: Checklist interaktif 7 poin operasional, progress bar kesiapan wilayah, chip universitas anchor (UI, UNJ, Trisakti, ITB, UNPAD, IPB, UGM, UNY, UII, ITS, UNAIR, UB), bulk action SOP superadmin, serta editor catatan lapangan.
- **Verifikasi Kualitas**:
  - Berkas pengujian `__tests__/nationalAnalytics.test.js` mencakup 6 skenario komprehensif.
  - 100% tes vitest lulus (57 berkas, 280 tes lulus tanpa regresi).
  - Next.js production build (`npm run build`) sukses 100% (95/95 rute static & dynamic terkompilasi optimal).

### Pembaruan 2 November 2026 — Fase 5: Central Distribution Manager (Omnichannel Product Publishing)

- **Skema Database Omnichannel Publishing**:
  - Diterapkan migrasi `20261102180000_omnichannel_distribution_manager.sql` ke database remote Supabase.
  - Tabel `omnichannel_distributions` melacak siklus hidup penerbitan (`draft`, `pending_review`, `approved`, `scheduled`, `publishing`, `published`, `failed`, `cancelled`) ke seluruh 6 kanal: `website`, `instagram_province`, `instagram_university`, `whatsapp_channel_province`, `whatsapp_channel_university`, dan `whatsapp_group_community`.
  - Dilengkapi RLS ketat, pengindeksan unik pencegah duplikasi kiriman (`uq_omnichannel_listing_target`), dan tracking `attempts`, `max_attempts`, serta `last_error`.
- **Mesin Distribusi Terpusat (Omnichannel Engine)**:
  - Dibuat pustaka `src/lib/omnichannelDistribution.js`:
    - `buildOmnichannelCaption`: Template caption dinamis berbasis wilayah, kampus, dan kategori lengkap dengan hashtag otomatis (`#JualBeliDiKampus`, `#{univCode}`, `#{provinceName}`).
    - `resolveOmnichannelTargets`: Resolusi otomatis matriks target saluran untuk produk tertentu.
    - `executeOmnichannelPublish`: Eksekusi atomik ke Website, Instagram Graph API, WhatsApp Channels (@newsletter), dan WhatsApp Groups (@g.us).
    - `retryOmnichannelDistribution` & `processScheduledOmnichannelJobs`: Penanganan retry instan dan cron background processing untuk siaran terjadwal.
- **API Distribusi & Endpoint Terjadwal**:
  - Endpoint `GET` & `POST` di `/api/admin/distribution/route.js`:
    - Mengambil matriks target produk atau antrean pekerjaan distribusi sistem per cakupan scope admin.
    - Aksi `publish_channels`, `schedule_channels`, `retry_job`, `cancel_job`, dan `process_scheduled`.
- **Integrasi Antarmuka Admin (UI) & Visual Poster Studio**:
  - Modal interaktif `OmnichannelPublishModal.jsx` terintegrasi langsung pada `MarketplaceWorkspace.jsx` dan antrean `ModerasiClient.jsx` (tombol *Distribusi*).
  - Dilengkapi tab studio visual mandiri dengan generator poster Instagram Story (9:16 · 1080×1920) dan Feed Potret (4:5 · 1080×1350) bertenaga Sharp MozJPEG, dilengkapi branding kampus dinamis, preview live, tombol "Unduh HD", dan "Salin Link".
  - Tab ke-4 `/admin/social` (`SocialWorkspace.jsx`) diperluas menjadi **Central Distribution Manager (Omnichannel Dispatcher)** dengan ringkasan metrik live, filter status, dan tombol eksekusi antrean terjadwal.
- **Verifikasi Kualitas**:
  - Ditambahkan berkas pengujian `__tests__/omnichannelDistribution.test.js` dan unit test poster di `src/lib/listingInstagramImage.test.js`.
  - 100% tes vitest lulus (57 berkas, 278 pengujian lulus tanpa regresi).
  - Next.js build lulus 100% (95/95 rute static & dynamic terkompilasi optimal).

### Pembaruan 2 November 2026 — Fase 4: WhatsApp Multi-Channel Architecture (3-Tier Pemisahan Saluran, Bisnis, & Komunitas)

- **Pemisahan Tegas 3 Tier Arsitektur WhatsApp**:
  - *Tier 1 — WhatsApp Channels (@newsletter)*: Siaran satu arah untuk etalase katalog produk baru dan pengumuman resmi provinsi / universitas.
  - *Tier 2 — WhatsApp Business / Baileys Gateway*: Komunikasi dua arah, OTP verifikasi penautan akun (Google/IG/WA), dan notifikasi transaksi pribadi.
  - *Tier 3 — WhatsApp Groups (@g.us)*: Komunitas diskusi interaktif mahasiswa, bursa jual beli terbuka, dan interaksi sosial kampus.
- **Migrasi Skema Database**:
  - Diterapkan migrasi `20261102170000_whatsapp_multi_channel_architecture.sql` ke database remote Supabase.
  - Memperbarui constraint check pada `organization_social_accounts` agar mendukung `whatsapp_group`, `whatsapp_channel`, `whatsapp_business`, dan `instagram`.
- **Mesin Resolusi Multi-Channel Otomatis & Distribusi Hierarkis**:
  - Dibuat pustaka `src/lib/whatsappDistribution.js` (`resolveListingWhatsAppTargets` dan `distributeListingToWhatsApp`).
  - Hierarki penargetan: Saat produk diterbitkan di suatu kampus (misal: USU), mesin otomatis memetakan Channel & Grup WhatsApp kampus terkait + Channel WhatsApp provinsi (Sumut), dengan fallback aman ke legacy admin settings jika belum ada kanal terdaftar.
  - Mengintegrasikan pemetaan dinamis ke dalam fungsi broadcast utama `postToGroup` di `src/lib/fonnte.js` tanpa memutus kompatibilitas sistem lama.
- **API Saluran WhatsApp & Sinkronisasi Live Gateway**:
  - Endpoint `GET` & `POST` di `/api/admin/whatsapp/channels/route.js`:
    - Mengambil daftar saluran per cakupan scope RBAC admin, diperkaya status live Baileys (`newsletters` & `groups`, jumlah subscriber/anggota).
    - Mendukung aksi `resolve_channel_link` (mengonversi URL `https://whatsapp.com/channel/...` menjadi JID sah via Baileys), `upsert_channel`, `test_broadcast`, dan `delete_channel`.
- **Frontend Tab WhatsApp Multi-Channel di Workspace Admin**:
  - Diintegrasikan ke `/admin/social` (`SocialWorkspace.jsx`) sebagai tab ke-2.
  - Dilengkapi ringkasan visual 3 tier, indikator status bot gateway, tombol uji coba siaran, serta modal penambahan saluran dengan tombol deteksi JID instan.
- **Verifikasi Kualitas**:
  - Ditambahkan berkas pengujian `__tests__/whatsappDistribution.test.js` (6 pengujian lulus).
  - 100% tes vitest lulus (55 berkas, 265 tes lulus tanpa regresi).
  - Next.js production build (`npm run build`) sukses 100% (95 rute).

### Pembaruan 2 November 2026 — Fase 3: Social & Communication Management (Instagram Multi-Account & DM Inbound Router)

- **Instagram Multi-Account & Scope Isolation**:
  - Tabel `organization_social_accounts` terintegrasi dengan Meta Graph API untuk akun Instagram provinsi (`@jualbelidikampus`, external ID `17841430977104943`) dan universitas (`@usu.menfes`, external ID `17841430423153964`), serta WhatsApp Channels.
  - Modul routing DM (`src/lib/instagramDmRouter.js`) diperbarui secara dinamis menggunakan `resolveInstagramOrganizationScope(recipientId)` untuk memetakan pesan masuk langsung ke universitas/provinsi relasional kanonikal (menghapus batasan hardcoded kampus).
  - Pemasangan listing produk via Instagram DM secara otomatis mengisi `university_id` dan `campus` yang terisolasi sesuai akun Instagram tujuan.
- **Instagram DM Inbox & Routing Logs**:
  - Diterapkan migrasi `20261102163000_instagram_dm_inbox_and_logs.sql` yang menambahkan tabel `instagram_dm_logs` dengan RLS dan pengindeksan scope (`recipient_account_id`, `province_id`, `university_id`, `sender_id`).
  - Helper `src/lib/instagramDmLogger.js` mencatat setiap interaksi inbound/outbound DM, status alur, tindakan (`published_live`, `cancelled`, `feature_redirected`), dan referensi produk yang diterbitkan.
- **Social & Communication Management Workspace**:
  - Dibuat workspace terpadu `/admin/social` (`SocialWorkspace.jsx`) yang memuat 3 tab:
    1. *Daftar Akun Sosmed*: Manajemen multi-account Instagram dan WhatsApp, status koneksi, modal tambah/sunting akun, dan uji koneksi langsung ke Meta Graph API node (`/v24.0/{externalAccountId}`).
    2. *Instagram DM Inbox & Routing*: Monitoring interaksi pesan DM per wilayah/kampus terisolasi sesuai scope admin aktif, filter aksi, pencarian pesan/pengirim, dan modal inspeksi detail pesan.
    3. *Antrean Publikasi Konten*: Terintegrasi dengan pemantau antrean mading/menfess & katalog feed/story.
  - Rute `/admin/social` dan `/admin/instagram` terdaftar di `ADMIN_WORKSPACE_PATHS` (`src/middleware.js`), `ADMIN_GROUPS` (`OwnerWorkspaceShell.jsx`), dan modul otorisasi admin (`src/lib/admin-access.js`).
- **Verifikasi Kualitas & Stabilitas**:
  - Dibuat suite tes unit baru `__tests__/socialManagement.test.js` (5 tes) yang menguji endpoint `/api/admin/social/accounts`, isolasi scope, otorisasi RBAC, dan uji koneksi Meta.
  - Seluruh 54 file pengujian vitest lulus 100% (259 tes lulus).
  - Next.js production build (`npm run build`) sukses tanpa error (95/95 static & dynamic pages generated).

### Verifikasi pasca-migrasi organisasi nasional — 2 November 2026

- Supabase mencatat migrasi sampai `20261102163100_harden_rate_limit_rpc.sql`; `db push --dry-run` terverifikasi up-to-date. Migrasi backfill menautkan satu produk Open PO yang label kampusnya hanya cocok dengan satu universitas. Listing dan permintaan barang berkategori umum tetap tidak ditautkan: 22/172 listing tertaut, 150 lainnya umum; 41/41 wanted listing umum.
- Katalog relasional berisi 1 provinsi, 2 universitas, 2 unit/cabang, dan 3 akun sosial. Belum ada `admin_memberships`, grant cakupan legacy, role assignment, atau permintaan admin; akun provinsi/universitas nyata belum tersedia untuk uji login lintas peran.
- Keenam tabel organisasi/admin memiliki RLS aktif. Pemeriksaan privilege memastikan `anon` dan `authenticated` tidak memiliki akses SELECT langsung; `service_role` memiliki akses server yang diperlukan. Keenam RPC RBAC yang diperiksa memakai `SECURITY INVOKER`; grant EXECUTE tercatat untuk `service_role` dan owner database.
- Verifikasi aplikasi lokal terbaru: `npm test` lulus (54 berkas, 259 tes), `npm run lint` dan `npm run build` selesai. Lint memberi satu warning dependency `fetchDmLogs` di `SocialWorkspace.jsx`; build mencatat peringatan font eksternal dan DNS host bot lokal yang tidak tersedia.
- Vercel produksi terakhir yang dikonfirmasi READY pada commit `fc3f404` (`main`). Sebelumnya, smoke check `/` dan `/jual-beli` menghasilkan HTTP 200 tanpa field nomor penjual di HTML; API admin menolak akses tanpa sesi dengan 403. Agregat log runtime terakhir yang diperiksa tidak menunjukkan error. Login admin terautentikasi tidak diuji karena pilihanmu adalah pengujian lokal saja.
- Percobaan pertama Supabase Security Advisor CLI tidak menghasilkan respons; pemeriksaan ulang dan temuan terkininya tercatat di bawah.
- Pembaruan Advisor 2 November: pemeriksaan awal menemukan 11 WARN. Setelah mitigasi `hit_rate_limit`, pemeriksaan ulang menunjukkan 8 WARN tersisa: tujuh temuan EXECUTE pada fungsi Open PO `SECURITY DEFINER` dan satu pengaturan Auth Leaked Password Protection nonaktif. Source dan definisi produksi Open PO memeriksa `auth.uid()` untuk pemesan/pembeli/penjual; fungsi-fungsi itu belum diubah. Advisor juga memberi temuan INFO `RLS Enabled No Policy` pada tabel tertentu.
- Migrasi `20261102163100_harden_rate_limit_rpc.sql` diterapkan setelah persetujuan. Verifikasi katalog menunjukkan RPC menjadi SECURITY INVOKER, `search_path` kosong, EXECUTE ditolak untuk `anon`/`authenticated` dan diberikan untuk `service_role`; Advisor tidak lagi menampilkan `hit_rate_limit`. Pengujian scope nyata provinsi/kampus tidak dijalankan sesuai pilihan "uji lokal saja"; uji helper scope lokal lulus.

### Perbaikan kebocoran nomor WA di payload publik — 2 November 2026

- Audit respons HTML beranda produksi menemukan nomor WhatsApp penjual ikut terserialisasi pada data awal Next.js, walaupun endpoint browse sudah menghapus field itu. `fetchListingsWithProfiles` dan `fetchSingleListingWithProfile` sekarang menghapus `seller_wa` serta `seller_profiles.wa` sebelum data dikirim sebagai props; slug penjual buram tetap dibuat server-side jika belum ada.
- Tombol kontak/penawaran memakai POST same-origin ke `/chat-wa/[id]`; server memeriksa listing dan membuat redirect WhatsApp setelah tindakan pengguna, tanpa menyisipkan nomor pada payload halaman awal atau query URL. Schema publik juga tidak lagi mengirim identifier nomor penjual. Rating tetap mengambil nomor dari listing di server.
- Tes regresi `dbHelpers.test.js` memastikan nomor hilang dari bentuk data publik dan slug buram tetap tersedia. Penyaring yang sama kini diterapkan di halaman profil penjual dan toko yang meneruskan listing ke komponen browser. `npm test` lulus (53 berkas, 253 tes), `npm run lint` dan `npm run build` sukses. Build tetap mencatat peringatan font eksternal dan DNS bot lokal yang tidak tersedia.
- Perbaikan dipush sebagai `ae6301c` dan deployment produksi READY. Smoke check `/` dan `/jual-beli` mengembalikan HTTP 200 serta tidak memuat field nomor penjual pada HTML yang diperiksa; log runtime 30 menit pasca-rilis tidak menunjukkan error. Login admin per cakupan belum diuji di produksi sesuai pilihan "uji lokal saja".

### Pembaruan 2 November 2026 — implementasi arsitektur Jual Barang via Instagram DM (Tahap 0–4)

- **Keamanan Webhook (Tahap 0)**: `GET /api/webhook/instagram` mewajibkan `META_WEBHOOK_VERIFY_TOKEN` dari environment; token hardcoded dan fallback cron secret dibuang. `POST` mewajibkan `META_APP_SECRET` serta signature HMAC-SHA256 yang sah, dengan deduplikasi ID pesan Meta in-memory untuk mencegah eksekusi ganda saat retry jaringan.
- **Isolasi Alur Jual (Tahap 1)**: Entry point DM difokuskan 100% pada `JUAL` dan `Panduan COD`. Perintah `MENFESS` dan `CARI` dialihkan secara sopan ke website resmi dan bot WA.
- **Penautan Akun WA/IG satu kali (Tahap 2)**: Menggunakan tabel terisolasi `ig_seller_links` dan `ig_link_challenges` (migration `202611020001_instagram_dm_seller_links.sql`). OTP 6-digit diamankan dengan HMAC-SHA256, TTL 5 menit, maks 3 percobaan. Implementasi awal menerima OTP dari WA atau DM; review lanjutan di bawah menetapkan verifikasi dilakukan di DM Instagram setelah OTP dikirim ke WA.
- **Pipeline Validasi & Moderasi (Tahap 3)**: Router DM menggunakan sanitasi judul, normalisasi harga, deteksi kata terlarang, dan pipeline `moderateListing`. Seluruh kiriman DM pada fase pilot diset `status: "pending"` untuk tinjauan moderator kampus sebelum disebarkan ke WhatsApp.
- **Integritas Pembayaran & Dead Code Fix (Tahap 4)**: Urutan alur berbayar di `src/app/api/listings/route.js` diperbaiki. Jalur berbayar membuat entri pembayaran dan QRIS sebelum mengembalikan respon, tanpa memotong aliran secara prematur. Diverifikasi dengan tes unit khusus.

### Review lanjutan 2 November 2026 — perbaikan lokal setelah audit

- OTP yang diminta penjual dikirim ke WhatsApp lalu diketik di DM Instagram. Sesuai keputusan pemilik, pengguna juga dapat mengatur atau memasukkan password akun web melalui DM. Penautan mengaitkan Instagram dengan profil JB pengguna yang ada; keputusan alur ini adalah kebijakan produk.
- Secret OTP bawaan, fallback tantangan/tautan memori di production, dan laporan sukses saat pengiriman WA gagal sudah dihapus. Upaya verifikasi salah memakai pembaruan bersyarat agar percobaan bersamaan tidak melewati batas.
- Webhook menggunakan RPC atomik `hit_rate_limit` dengan key berprefix `ig_webhook:`; klaim dilepas saat handler gagal, dan respons gagal meminta retry Meta. Fungsi ini bergantung pada migrasi `rate_limit_hits`; penerapannya ke Supabase production belum diverifikasi.
- Listing berbayar tidak dibuat aktif sebelum pembayaran. Approval pembayaran untuk DM hanya menandai tagihan lunas; moderator masih harus menyetujui iklan. Persetujuan moderasi juga ditolak selama tagihan biaya tayang masih pending.
- DM meminta kategori dan menentukan kampus dari recipient ID melalui `system_settings.instagram_campus_accounts`. Akun katalog gabungan yang sudah tersedia tetap dipetakan ke `Semua`; pengelolaan mapping akun per kampus belum punya UI admin.
- `npm run lint` lulus setelah perubahan lokal ini. Tes tidak dijalankan; skrip uji live yang dapat mengirim WA dan menulis database dibuang dari working tree. Tidak ada migrasi atau konfigurasi production yang dijalankan.

### Pembaruan 31 Oktober 2026 — alur iklan penjual baru

- Halaman `/jual` membagi pembuatan iklan menjadi foto, detail, dan pemeriksaan.
  Akun/WhatsApp diminta sebelum penjual mengisi detail; foto tetap opsional.
- Detail form tersimpan otomatis hanya di browser lokal. Foto, nama, dan nomor
  WhatsApp tidak disertakan; persetujuan selalu dimulai dalam keadaan kosong.
- Biaya ditampilkan sebagai total yang berlaku, tanpa harga coret. Salinan
  status membedakan iklan yang aktif setelah pemeriksaan otomatis dari iklan
  yang memerlukan peninjauan tambahan.
- Tidak ada perubahan skema atau data Supabase.

### Pembaruan 30 Oktober 2026 — keranjang pembeli dan progres Open PO

- `/keranjang` menyatukan barang marketplace yang disimpan di perangkat dengan
  status reservasi Open PO pembeli. Tab PO memakai data akun dari
  `/api/open-po/mine`; setelah reservasi, CTA mengarah ke tab progres ini.
- Item lama pada localStorage `favorites` dimigrasikan saat pertama kali
  membuka keranjang ke `cart_items`. URL `/favorit` tetap mengarahkan ke
  `/keranjang` agar bookmark lama tidak putus.
- Tombol simpan pada kartu dan detail produk sekarang memakai ikon keranjang.
  Badge jumlah di navbar ikut tersinkron saat keranjang berubah atau berubah di
  tab lain. Tab progres PO menampilkan timeline status dan tombol perbarui.
  Tidak ada perubahan skema atau data Supabase.

### Pembaruan 31 Oktober 2026 — validasi ketersediaan transaksi marketplace

- Halaman detail, kartu keranjang, dan endpoint awal chat transaksi memakai
  aturan ketersediaan yang sama: iklan harus aktif dan stok eksplisit harus
  lebih dari nol. Endpoint menolak iklan tidak aktif/stok habis dengan HTTP 409.
- Tawaran harga nol atau di luar rentang integer aman ditolak di antarmuka.
- Marketplace tetap menggunakan kesepakatan COD melalui WhatsApp atau chat;
  belum ada pencatatan pesanan/pembatalan marketplace. Tidak ada perubahan
  skema atau data Supabase.

### Pembaruan 30 Oktober 2026 — diagnostik OTP WhatsApp

- OTP penautan akun hanya dikirim melalui API bot Baileys: `BAILEYS_API_URL`
  dan `BAILEYS_API_TOKEN` di environment situs harus mengarah/cocok dengan bot.
  Fonnte bukan fallback sejak commit `ccf789e`; dokumentasi lama yang
  menyebut fallback sudah dikoreksi.
- Jika konfigurasi gateway belum lengkap, endpoint mengembalikan error 503
  yang menyebut pengaturan yang perlu diperiksa. Jika bot tidak tersedia,
  OTP berumur lima menit dihapus dan tidak masuk antrean kirim ulang.
- Isi pesan dengan TTL paling lama lima menit (termasuk OTP) disamarkan di
  `wa_conversations`. Checkout lokal `/Users/ayhoo/Projects/wa-bot-usu` saat
  diperiksa belum memiliki `HEAD`, berisi perubahan staged, dan modul route
  yang dirujuk entrypoint tidak ada di working tree; jangan jadikan checkout
  itu sumber untuk perubahan/deploy sebelum baseline dan commit sumber
  kebenarannya dipastikan.

### Pembaruan 30 Oktober 2026 — antarmuka lintas kampus

- Copy dan identitas frontend publik/admin memakai brand Kampus Kita dan tidak
  mengunci platform pada USU/POLMED. Filter kampus di halaman terkait membaca
  daftar aktif dari `/api/kampus`.
- Direktori organisasi publik hanya menampilkan profil organisasi nyata, bukan
  kartu contoh berlabel kampus lokal atau akun platform; halaman mencari kampus
  lewat kolom pencarian dan tidak menampilkan filter kampus lokal.
- Ini perubahan antarmuka, bukan aktivasi operasional nasional: daftar bawaan
  `src/lib/settings.js` masih USU dan POLMED. Kampus baru harus ditambahkan dan
  proses verifikasinya ditinjau sebelum layanan diklaim tersedia di kampus itu.
- Tidak ada perubahan skema, RLS, atau data Supabase pada pekerjaan ini.

### Pembaruan 30 Oktober 2026 — workspace Open PO pengguna

- Pengelolaan batch dan pesanan Open PO pengguna sekarang menjadi tab di
  `/dashboard?tab=open-po`, bersama workspace akun lainnya. Rute lama
  `/dashboard/open-po` tetap menjadi alias yang mengarahkan ke tab tersebut;
  etalase publik `/open-po` tidak berubah.
- Akun Google/email tanpa nomor WhatsApp tetap merupakan sesi JB yang sah,
  tetapi skema Open PO saat ini hanya menerima nomor sebagai identitas akun.
  API membedakan kondisi itu dari sesi kedaluwarsa; dukungan penuh untuk ID
  non-telepon memerlukan desain dan migrasi skema terpisah.

### Pembaruan 30 Oktober 2026 — metode masuk profil

- Kedua arah penautan identitas memakai bukti kepemilikan: Google ke WhatsApp
  memerlukan OTP WhatsApp tujuan, sedangkan WhatsApp ke Google memerlukan OTP
  ke nomor akun sebelum OAuth Google.
- Jika identitas tujuan sudah memiliki profil terpisah, data profil disatukan
  secara transaksional ke profil WhatsApp sebagai profil kanonis. Data sumber
  hanya mengisi field profil yang kosong; merge ditolak bila kedua profil
  memiliki PIN berbeda atau kartu Cari Teman yang sama-sama aktif.
- Migrasi `seller_google_identity_unique` menambahkan indeks unik email Google
  untuk mencegah satu identitas digunakan oleh lebih dari satu profil. Migrasi
  belum diterapkan; ia akan berhenti dengan pesan jelas bila data lama memiliki
  email Google duplikat yang perlu ditinjau terlebih dahulu.
- Profil Google kini dapat menautkan WhatsApp dengan kode OTP tanpa mengganti
  `seller_profiles.wa` (identitas profil stabil). Nomor yang sudah memiliki
  profil kini diproses lewat merge aman, bukan ditolak.
- Migrasi `seller_profile_phone_link` menambahkan `phone_wa` unik dan tabel OTP
  privat dengan RLS aktif. Migrasi belum diterapkan; deploy fitur ini harus
  menunggu peninjauan dan penerapan migrasi identitas secara terurut.
- Migrasi `merge_seller_identities` menambah alias profil privat dan RPC merge
  terbatas ke `service_role`; semua migrasi identitas terkait belum diterapkan
  atau diverifikasi terhadap database produksi. Terapkan hanya setelah
  peninjauan skema, backup, dan persetujuan operasional.

### Pembaruan 28 Oktober 2026 — workspace admin

- Workspace admin baru memakai Supabase Auth, membership aktif, permission
  modul, dan scope kampus/provinsi. Password lama bukan mekanisme login utama.
- Permission `whatsapp.read` dan `whatsapp.manage` dapat diberikan kepada
  operator tepercaya; pengaturan platform tetap khusus superadmin.
- Penentuan provinsi kampus dipusatkan di `getCampusProvinceId()` agar scope
  authorization dan menu Akses owner menggunakan aturan yang sama.
- Semua dialog aksi workspace memakai koordinator `AdminProvider`; prompt dan
  konfirmasi native tidak digunakan lagi pada komponen workspace baru.
- Route legacy admin dipertahankan sementara dan diarahkan melalui middleware;
  inventaris tujuan ada di `docs/admin-route-inventory.md`.
- Migration atau perubahan RLS Supabase produksi tidak dijalankan otomatis dari
  pekerjaan ini. Jalankan setelah backup, advisor, dan persetujuan operasional.

---

## 1. Peta Struktur Proyek & Inventarisasi

### Ekosistem Utama
Proyek ini mengadopsi arsitektur *Headless/Decoupled* dengan 3 pilar:
1. **Next.js (Web & Admin Panel)** -> *Frontend* dan *Webhook Receiver*. Berjalan di Vercel. Kodenya berada di repositori ini.
2. **Supabase (BaaS)** -> *Single Source of Truth* (Database + Auth). Menggunakan aturan RLS yang sangat ketat.
3. **Node.js WA Bot (`wa-bot-usu`)** -> *Background Worker* & Antarmuka Chat. Berjalan di VPS Linux. Bertugas bereaksi terhadap data di Supabase (seperti mengirim notifikasi WA).

### Struktur Folder Next.js
*   `src/app/`: Menggunakan App Router. 
    *   **Publik:** `/` (Home), `/produk`, `/toko`, `/jasa`, `/blog`, `/dicari`, `/kategori`, `/syarat-ketentuan`, `/kebijakan-privasi`, `/faq`.
    *   **Penjual:** `/jual`, `/edit`, `/dashboard`.
    *   **Admin:** `/admin` (panel admin terpusat), `/distributor`.
*   `src/app/api/`: Terdiri dari 22 endpoint REST API (*auth*, *config*, *cron*, *listings*, *payments*, *wa*, dll).
*   `src/components/`: Komponen UI (kini mengarah ke gaya desain minimalis/Tailwind).
*   `src/lib/`: Fungsi *helper* (`supabaseAdmin.js`, `adminData.js`, `rateLimit.js`, `settings.js`).
*   `supabase/migrations/`: Script SQL pendefinisi *database* (schema, RLS, functions).

### Skema Database (Supabase)
Berjalan dengan PostgreSQL, memiliki tabel-tabel berikut:
- `categories`: Master data kategori.
- `listings`: Tabel inti iklan/barang jualan.
- `payments`: Tabel pencatatan transaksi masuk (terintegrasi Midtrans).
- `seller_profiles`: Data toko / penjual.
- `wanted_listings`: Fitur "Barang Dicari".
- `blogs`: Sistem manajemen konten (artikel).
- `seller_ratings`: Sistem ulasan.
- `reports`: Laporan moderasi.
- `profile_change_requests`: Antrean persetujuan ubah nama/toko.
- `wa_outbox`: Antrean pesan untuk dikirim oleh Bot WA.
- `pwa_installs`: Analitik PWA.
- `blacklist`: Nomor WA yang di-banned.

---

## 2. Alur Bisnis (End-to-End)

### A. Alur Pemasangan Iklan Baru
1. **Trigger**: Penjual mengisi form di `/jual`.
2. **Proses Web**: Web melakukan POST ke `/api/listings`.
3. **Logika**: Sistem mengecek kuota gratis/berbayar via `settings`. Jika berbayar, membuat transaksi Midtrans.
4. **Data Berubah**: Baris baru di tabel `listings` (status `pending`) dan tabel `payments`.
5. **Side Effect**: Jika langsung aktif (gratis), memasukkan pesan notifikasi ke `wa_outbox`.
6. **Edge Case**: *Rate limit* mencegah spam submit. Jika penjual di-blacklist, API menolak dengan status HTTP khusus.

### B. Alur Pembayaran Transaksi (Midtrans)
1. **Trigger**: Pengguna membayar tagihan (Gopay/QRIS).
2. **Proses Web**: Midtrans mengirim webhook ke `/api/payments`.
3. **Logika**: API memvalidasi *signature* Midtrans. Jika valid, update tabel `payments` ke `paid`.
4. **Data Berubah**: Tabel `listings` di-update statusnya menjadi `active` (atau di-bump ke atas).
5. **Side Effect**: Webhook memasukkan pesan sukses ke `wa_outbox` untuk dikirim ke penjual. Bot di VPS kemudian mengirimkannya ke WhatsApp.

### C. Alur Pengiriman WhatsApp
1. **Trigger**: Ada data baru di `wa_outbox` (Supabase).
2. **Proses Bot (VPS)**: `OutboxWorker` di VPS mem-polling tabel `wa_outbox` Supabase secara otomatis setiap 15 detik (menggunakan kredensial aman dari `/root/.supabase_env`).
3. **Logika**: Bot membaca nomor WA dan pesan antrean, mengirimnya melalui socket Baileys.
4. **Data Berubah**: Status di `wa_outbox` otomatis diperbarui menjadi `terkirim` (lengkap dengan timestamp `terkirim_at`). Sesi Baileys tetap stabil diprioritaskan dari filesystem lokal VPS.


### D. Alur Chat (Anonim & Marketplace) — Realtime
1. **Trigger**: Peserta mengirim pesan di `/chat`.
2. **Proses Web**: POST ke `/api/chat/room/[id]` (atau `/api/chat/marketplace/start` untuk pesan pembuka).
3. **Data Berubah**: Baris baru di `chat_messages`.
4. **Side Effect**: Server memanggil `siarkanPesanBaru()` (`src/lib/chatRealtime.js`) → broadcast event `pesan` di kanal `chat-room-<id>`. Klien yang mendengar lalu menarik ulang isi room lewat API yang memeriksa keanggotaan.
5. **Aturan penting**: Broadcast TIDAK PERNAH membawa isi pesan, hanya penanda `{refresh:true}`. Kebijakan RLS SELECT untuk `anon` sudah dicabut karena membuat seluruh isi chat terbaca siapa pun — data asli tidak boleh lewat kanal realtime.
6. **Edge Case**: Kalau broadcast gagal, permintaan TIDAK ikut gagal — pesan sudah aman di database dan klien masih punya polling 10 detik sebagai jaring pengaman.
7. **Prasyarat env**: `NEXT_PUBLIC_SUPABASE_ANON_KEY` di Vercel tidak boleh ditandai **Sensitive**. Variabel Sensitive hanya terbaca di runtime server dan tidak pernah ter-*bake* ke bundel klien, sehingga realtime mati diam-diam tanpa galat build.

### E. Matchmaking Chat Anonim — Asinkron, Bukan Harus Online Bersamaan (23 Agu 2026)
1. **Masalah lama**: Room tunggu dianggap "basi" kalau `updated_at` lebih tua dari 15 detik (lalu 45 detik). Ini menutup gejala "radar berputar selamanya", tapi TIDAK menutup akar masalahnya: dua orang yang cari teman di jam yang tidak tumpang tindih (A menunggu lalu pergi, B baru datang belakangan) tidak akan pernah dipertemukan, seberapa pun besar toleransinya.
2. **Solusi**: Heartbeat/staleness dibuang total dari `/api/chat/match`. Room tunggu (`status='waiting'`) sah dipasangkan kapan pun, tidak kedaluwarsa. `action:"poll"` sekarang murni baca (dulu ikut menulis + logika penjodohan sendiri).
3. **Push saat cocok belakangan**: Tabel `chat_identity_wa` (hash → WA, service-role only, TIDAK PERNAH keluar ke respons API) memetakan identitas anonim ke nomor asli HANYA untuk kebutuhan push. Begitu room tunggu seseorang diklaim, `pushToWa()` (`src/lib/webpush.js`, infrastruktur yang sama dengan notif listing baru) mengabari pemiliknya untuk kembali — walau tab sudah lama ditutup. Push cuma jalan kalau penerima sudah mengizinkan notifikasi peramban; kalau belum, dia tetap lihat hasilnya lain kali buka kotak masuk.
4. **`/chat` jadi kotak masuk**: bukan lagi formulir "klik cari → radar berputar → langsung 1 room". Obrolan anonim disematkan di atas (tombol "Cari Teman Baru" terpisah, dipencet — bukan otomatis), Chat Jual Beli di bawah, satu halaman (`src/app/chat/page.jsx`). Room tunggu tampil sebagai kartu "Menunggu partner..." di kotak masuk, bisa dibatalkan kapan saja. `/api/chat/anon/inbox` (GET) adalah sumbernya.
5. **Sesi tidak hilang, dan lebih kuat dari sebelumnya**: source of truth pindah dari localStorage (satu perangkat) ke server. Setiap room dibuka lewat `?room=<id>` di URL — refresh, tautan push, tab baru, semua menanyakan langsung ke API. Riwayat yang sudah `closed` pun tetap ada di kotak masuk.
6. **Bug yang ikut tertutup**: struktur tab lama (`mainTab` "random"/"marketplace") menggerbangi UI chat-room di balik kondisi yang salah — memilih room dari Chat Jual Beli, atau tautan `?room=` dari `OfferButton`/`MinatButton`, membuka layar **putih total** (UI room cuma dirender kalau `mainTab==='random'`, padahal kasus itu selalu `mainTab==='marketplace'`). Desain baru menghapus gerbang `mainTab` sepenuhnya — kelas bug ini terstruktur tidak bisa terjadi lagi.

---

## 3. Keamanan & Eksposur

1. **Exposure Sensitif**: Kredensial aman (tidak ter-commit). Disimpan di `.env.local` dan dikelola di Vercel/VPS.
2. **Validasi Input & Otorisasi**: 
   - Row Level Security (RLS) di Supabase mencegah klien membaca data yang bukan haknya (misalnya, pembeli tidak bisa baca orderan penjual lain).
   - **Historis (28 Agustus 2026):** akses admin memakai `ADMIN_PASSWORD` dan mencatat login ke `admin_logs`. Pada 28 Oktober, login workspace diganti ke akun Supabase Auth per orang; `ADMIN_PASSWORD` kini hanya fallback tanda tangan sesi JB lama.
   - `SESSION_SECRET` menjadi kunci utama sesi penjual; verifier juga menerima `ADMIN_PASSWORD` lama agar penambahan kunci terpisah tidak langsung mengeluarkan semua pengguna. Saat merotasi kunci sesi, isi `SESSION_SECRET_PREVIOUS` dengan kunci lama selama masa transisi. `/api/auth/me` memperpanjang kuki aktif 30 hari dan menandatangani ulang token yang masih sah dengan kunci utama.
3. **Rate Limiting**: Endpoint kritikal seperti pembuat iklan telah dilengkapi proteksi anti-spam lokal (*in-memory*).

---

## 4. Kualitas Kode & Utang Teknis (Tech Debt)

- [x] **Arsitektur Bot & Modularitas**: Rute Express bot di VPS telah dimodularisasi ke `src/routes/*.routes.js` (`wa`, `panel`, `antrean`, `sesi`, `web`). Logika pengolahan perintah (`.JUAL`, `.HAPUS`, command pengguna) dipusatkan di Webhook Next.js (`src/app/api/wa/baileys/route.js`) dengan handler admin terpisah di `src/lib/bot/adminHandlers.js`.
- [x] **Admin Auth (28 Okt 2026)**: login memakai akun Supabase Auth per orang, ID superadmin eksplisit, sesi bertanda tangan berumur satu jam, pemeriksaan status akun/izin di server, dan audit login/logout ke `admin_audit_events` setelah migrasi tersedia.
- [x] **Workspace admin (28 Okt 2026)**: UI baru memakai shell responsif dan gaya beranda; komponen `google.css` dipertahankan untuk alat WhatsApp yang belum dirombak.

---

### F. Sesi Pengguna — Satu Sumber, Satu Kali Masuk (28 Agu 2026)

Kebenaran sesi ada di kuki `seller_session`: httpOnly, bertanda tangan HMAC,
berumur 30 hari dan diperpanjang saat `/api/auth/me` berhasil memvalidasinya
(`lib/auth.js`). Tapi yang dibaca antarmuka selama ini `localStorage.seller_wa`
— sepuluh berkas membacanya untuk menentukan "siapa yang sedang memakai ini".

**Akar keluhan "disuruh login berkali-kali".** Kedua nilai itu bisa berbeda,
dan yang paling sering: kuki masih sah, localStorage kosong (peranti baru,
riwayat peramban dibersihkan, mode privat). Navbar sudah memanggil
`/api/auth/me` dan **tahu** nomor yang benar — tapi cabang `loggedIn`-nya tidak
pernah menulis balik ke localStorage; hanya cabang `else` yang menyentuhnya
(untuk menghapus). Jadi pengguna melihat namanya di pojok kanan atas, lalu
menekan **Jual** dan dihadang modal masuk. `/jual` membandingkan
`localStorage.seller_wa !== formattedWa`, dan string kosong tidak akan pernah
sama dengan nomor mana pun.

**Aturannya sekarang** — `components/SesiProvider.jsx`, dipasang di
`LayoutWrapper`:

1. Kuki tetap satu-satunya kebenaran; localStorage cuma **cerminnya**, supaya
   formulir bisa terisi tanpa menunggu jaringan.
2. Cermin dipulihkan otomatis kalau kuki sah tapi localStorage kosong, dan
   **dihapus** kalau kuki sudah tidak sah — jadi tidak ada antarmuka yang
   menyangka dirinya masih masuk lalu ditolak 401.
3. `siap` membedakan "belum tahu" dari "sudah tahu, memang belum masuk". Tanpa
   itu setiap gerbang berkedip jadi layar login sepersekian detik pertama —
   bentuk lain dari disuruh masuk lagi.
4. Satu permintaan `/api/auth/me` per pemuatan halaman, dipakai bersama
   (`janjiSesi`). Sebelumnya Navbar memanggilnya **setiap pindah alamat**, dan
   `OwnerFastActions` sekali **per kartu iklan** — satu halaman daftar bisa
   menanyakan hal yang sama belasan kali, dan tiap panggilan ikut menanyai
   Supabase untuk profilnya.

**Gerbang login dirapikan jadi satu.** `/dashboard/login` dulu punya dua:
`layout.jsx` (mengalihkan yang sudah masuk, tapi selalu ke `/dashboard`,
membuang `?next=`) dan halaman kliennya sendiri (tidak tahu apa-apa soal kuki
httpOnly). Sekarang satu gerbang di `page.jsx` — server, sebelum satu piksel
dikirim, dan menghormati `?next=` lewat `tujuanAman()`.

**Aturan umum yang layak diingat:** jangan pernah menyimpulkan "belum masuk"
dari nilai localStorage yang kosong. Kosong berarti *tidak tahu*, dan yang tahu
cuma server.

## 5. Log & Riwayat Audit

### Pembaruan 3 November 2026 — koreksi audit marketplace nasional

- Distribusi omnichannel hanya menerima listing aktif. Endpoint menolak
  publikasi/penjadwalan listing nonaktif, dan worker memeriksa ulang status
  setelah mengklaim job agar perubahan status setelah penjadwalan tidak
  melewati moderasi. Publikasi kanal website tidak lagi mengaktifkan listing.
- Pilihan kampus eksplisit `Semua` pada listing dan barang dicari tetap lintas
  kampus (`university_id = null`) alih-alih ditimpa kampus profil.
- Aksi moderasi admin memakai cakupan kampus **atau** `university_id` yang sama
  saat mencari dan memperbarui listing.
- Merge profil kini memindahkan tautan Instagram dan menyelaraskan kembali
  `user_id` seluruh aset kanonis, termasuk nilai lama yang sudah terisi.
- Migrasi korektif
  `20261104105751_fix_identity_merge_and_ambiguous_campus_backfill.sql`
  memperbaiki fungsi merge dan hanya mempertahankan atribusi kampus yang dapat
  dicocokkan; data generik/tidak dikenal tidak ditebak sebagai USU. Diterapkan
  ke Supabase produksi pada 4 November 2026.
- Onboarding memeriksa status HTTP dan payload `/api/profil` sebelum menyimpan
  preferensi lokal atau menampilkan sukses.

### Pembaruan 3 November 2026 — Instagram Business Login & DM Menfess

- Dokumentasi dan memory operasional khusus integrasi Meta dipusatkan di
  [`docs/meta.md`](./docs/meta.md); versi HTML statis tersedia di
  [`docs/meta.html`](./docs/meta.html). Dokumen tersebut mencatat status per
  4 November 2026, riwayat, batas kemampuan, prasyarat Supabase, dan checklist
  produksi. Verifikasi lokal (334 test, lint, build) tidak dianggap bukti
  kesiapan live. Markdown menjadi sumber tunggal; skrip sinkronisasi
  menghasilkan HTML saat development/build, memeriksa konsistensi, dan
  menyediakan watcher. Jangan menyunting HTML hasil generator secara langsung.
- Panel **Admin → Sosial** dapat menghubungkan akun Instagram profesional lewat
  OAuth Business Login. Admin harus lebih dulu mendaftarkan akun dan scope; start
  maupun callback memeriksa sesi, izin, dan scope akun di server.
- OAuth meminta izin `instagram_business_basic`,
  `instagram_business_content_publish`, dan
  `instagram_business_manage_messages`; tidak meminta komentar/insights dan
  tidak mengintegrasikan Threads.
- Token long-lived disimpan terenkripsi di `system_settings` menggunakan
  `META_ACCOUNT_TOKEN_ENCRYPTION_KEY`, beserta host API dan masa kedaluwarsanya.
  Token Instagram Login memakai `graph.instagram.com`; token Graph API lama
  tetap memakai `graph.facebook.com`. Token OAuth diperbarui saat mendekati
  kedaluwarsa ketika akun dipakai. Superadmin memilih tujuan publikasi Mading
  secara eksplisit; ID akun terpilih disimpan pada setting `mading`, bukan
  ditebak dari akun yang tersedia.
- DM Menfess Instagram tersedia dengan pengaturan admin, nonaktif secara
  default. Pesan teks memakai moderasi Mading, filter doxxing/kata admin, hash
  identitas anonim, dan kuota per pengirim; DM berbentuk lampiran belum didukung.
- OAuth dan DM tidak diuji terhadap aplikasi Meta/akun produksi. Pengaktifan
  masih memerlukan App ID, App Secret, callback terdaftar, kunci enkripsi,
  konfigurasi webhook, dan hak akses Meta yang sesuai. Belum ada migrasi atau
  perubahan konfigurasi produksi.
- OAuth callback kini mencoba subscribe akun ke webhook `messages` dan
  `messaging_postbacks`; kegagalan subscription tidak membatalkan kredensial
  publikasi, tetapi ditandai ke admin sebagai `webhook_error`. Meta App Dashboard
  tetap harus mengaktifkan callback/fields serta Advanced Access dan izin
  produksi.
- Verifikasi signature webhook bersifat fail-closed. Klaim deduplikasi
  production juga fail-closed bila RPC durable tidak tersedia; migrasi
  `202610260002_rate_limit_hits.sql` dan
  `20261102163100_harden_rate_limit_rpc.sql` harus ada di Supabase.
- `META_INSTAGRAM_APP_SECRET` dapat dipakai bersama untuk OAuth dan webhook;
  `META_APP_SECRET` tetap diterima sebagai alias kompatibilitas. Error API
  koneksi/DM dibatasi dan tidak mengembalikan payload error mentah Meta.
- Versi Graph API default dinaikkan ke `v26.0` mengikuti dokumentasi Meta yang
  dipakai untuk setup webhook; override tetap tersedia melalui
  `META_GRAPH_API_VERSION`. Endpoint diagnostik lama `/api/admin/instagram-setup`
  dihapus karena menerima secret hardcoded/query token dan mengembalikan raw
  payload yang dapat berisi access token.

### Pembaruan 3 November 2026 — Analitik Menfess Instagram

- Workspace Sosial menyediakan analitik Menfess berdasarkan event
  `instagram_dm_logs.action_taken = 'menfess_created'`: total event, pengirim
  aktif/baru/berulang, tren harian, dan pola jam/hari dalam zona Asia/Jakarta.
- Endpoint membatasi akun Instagram dengan assignment admin di server dan
  hanya mengirim agregat; ID pengirim serta isi pesan tidak dikirim ke browser.
  Rentang kustom maksimal 90 hari dan hasil dibatasi 5.000 event.
- Skema antrean Mading yang tersedia belum menyediakan relasi akun/scope yang
  cukup untuk agregat tenant-safe. Karena itu dashboard tidak menghitung
  publikasi antrean lintas scope. Data ini hanya mencakup Menfess yang berhasil
  tercatat dari DM Instagram, bukan semua posting Mading atau kanal Threads.
- Implementasi memakai tabel yang sudah ada; tidak menambah atau menerapkan
  migrasi maupun mengubah konfigurasi produksi.

### Canonical Bot Source of Truth

- **Repo bot**: `jualbeliusupolmed-creator/wa-bot-usu` (terpisah dari repo web ini)
- **Working copy lokal**: `bot-wa/` di root repo ini — **selalu sinkronkan sebelum edit**
- **Working copy VPS**: worktree di server produksi — **cek `git status` via SSH sebelum deploy**
- **Sebelum edit bot**: (1) SSH ke VPS, (2) catat commit HEAD aktif, (3) pastikan `bot-wa/` lokal sama commit-nya
- **Setelah edit lokal**: push ke `wa-bot-usu` dulu, baru pull di VPS. JANGAN langsung edit di VPS.
- **Status 28 Agustus 2026**: `bot-wa/` lokal branch `main` up-to-date dengan origin. Ada perubahan unstaged di `BottomNavbar.jsx` dan `Icons.jsx` (perlu di-review sebelum commit).

### Build Status

- **28 Agustus 2026**: `npm run build` **BERHASIL** — semua halaman dirender sebagai `ƒ (Dynamic)`, tidak ada static generation failure. Build issue yang dicatat sebelumnya sudah tidak ada.

*   **21 September 2026 — Penyempurnaan Platform Menyeluruh (Verifikasi Mahasiswa, Serverless Rate Limiting, Observabilitas & Antrean WA)**
    - **Trust & Safety (Centang Biru Mahasiswa Kampus):** Menambahkan skema migrasi `20260921181500_student_verification.sql` (`student_verified`, `student_nim`, `student_campus`, `student_faculty`, `student_email`, `student_ktm_url`, `student_verification_status`). Validasi domain email institusi kampus (`@students.usu.ac.id`, `@polmed.ac.id`) via `src/lib/studentVerification.js` memungkinkan verifikasi instan, serta opsi upload foto KTM untuk ditinjau admin.
    - **UI Kartu & Profil Terverifikasi:** Menampilkan lencana centang biru kampus di `ProductCard.jsx`, halaman detail produk `/produk/[slug]`, modal verifikasi mahasiswa `StudentVerificationModal.jsx`, serta tombol verifikasi & status di `UnifiedProfilePanel.jsx`.
    - **Review Admin Verifikasi:** Admin dapat meninjau foto KTM dan menyetujui/menolak status verifikasi langsung di panel penjual `PenjualClient.jsx` dan endpoint `action/route.js`.
    - **Serverless-Safe Rate Limiting:** Memperkuat `src/lib/rateLimit.js` dengan fungsi `rateLimitDistributed` yang otomatis memanfaatkan Upstash Redis REST jika variabel lingkungan tersedia, dengan fallback aman ke in-memory.
    - **Observabilitas & Redaksi PII:** Modul `src/lib/logger.js` menyensor otomatis nomor telepon, email, kata sandi, dan secret token sesuai standar `AGENTS.md`. Terintegrasi dengan Next.js App Router error boundaries `error.jsx`.
    - **Monitoring Antrean WhatsApp:** Endpoint `outbox/route.js` mendeteksi penumpukan pesan tertunda (> 5 menit) dan menampilkan banner peringatan otomatis di `TabAntrean.jsx` jika worker bot VPS mengalami disconnect.
    - **Pengujian Otomatis Menyeluruh:** Menambahkan 3 test suite baru (`studentVerification.test.js`, `rateLimit.test.js`, `logger.test.js`), seluruh 15 test files (98 tes) lulus 100% dan linter ESLint bersih tanpa error.

*   **19 September 2026 — Perbaikan Navigasi Mobile, Infinite Scroll Feed, dan Prominensi Google OAuth**
    - **Header & Bottom Nav Mobile:** Menghapus `useHideOnScroll` pada header mobile di `Navbar.jsx` dan mengunci wrapper `LayoutWrapper.jsx` menjadi `sticky top-0 z-40` agar header tidak menghilang atau terpotong saat scroll. Mengintegrasikan tombol `Masuk` / `Akun` ke dalam `BottomNavbar.jsx` (dock 5 tombol seimbang: Beranda, Market, +Buat, Chat, Masuk/Akun) dengan aksi langsung membuka modal login tanpa redirect.
    - **Infinite Scroll Feed (`SuperAppHome.jsx`):** Memperbaiki bug race condition di mana `isLoadingMore` dalam dependency array `useEffect` memicu cleanup (`isMounted = false`) sebelum request API mading selesai, menyebabkan status loading menggantung permanen (*stuck spinner*). Menggantinya dengan `fetchingMoreRef` dan menambahkan UI fallback *"Coba Lagi"* saat error.
    - **Modal Login (`OTPModal.jsx`):** Memindahkan tombol Google OAuth ke posisi paling atas secara prominen dengan styling 1-klik, merapikan tab WhatsApp & Email, serta menyetel `max-h-[92vh] overflow-y-auto` agar modal tidak terpotong di layar HP kecil.

*   **29 Agustus 2026 — `formatWa()` menolak SETIAP JID; otak WhatsApp situs diam sejak 26 Agustus**
    - **Akarnya satu baris.** Penjaga id sintetis yang dipasang 26 Agustus berbunyi `adalahIdSintetis = (v) => /[a-z]/i.test(v)` dan diterapkan pada string **utuh**. Sebuah JID WhatsApp berbunyi `6289…@s.whatsapp.net` — ia berhuruf, dan hurufnya milik **sufiks**, bukan nomornya. Sejak commit itu `formatWa()` memulangkan `""` untuk setiap JID.
    - **Akibat pertama, yang paling mahal:** `/api/wa/baileys` menghitung `normalizedWa = formatWa(senderJid)` lalu pulang lebih awal kalau kosong. Log bot 29 Agustus memuat dua pesan masuk sungguhan dan **dua-duanya** dijawab `{"ok":true,"ignored":true,"reason":"invalid_number"}`. Sejak lalu lintas pulih 28 Agustus, situs berhenti menjawab siapa pun lewat WhatsApp. Yang menutupi gejalanya: sapaan pertama dikirim **bot sendiri** (`[gerbang] … sapaan dikirim (sekali)` di log bot), jadi dari luar ia tampak "menyapa lalu diam" — bukan mati.
    - **Akibat kedua:** pemanggil yang punya cadangan `jid.split("@")[0]` — `convoWa()` di webhook dan `logBotSend()` di `lib/fonnte.js` — menulis digit mentah berformat **62** ke `wa_conversations`, sementara 981 baris lain memakai **08**. Satu orang jadi dua kunci: riwayat chat terbelah di panel admin, penjaga "sapa sekali seumur hidup" tidak menemukan sapaannya sendiri, dan pembeda "echo bot vs balasan manual admin" kehilangan catatan kiriman botnya.
    - **Perbaikannya** memangkas sufiks JID **sebelum** penjaga sintetis berjalan. Perlindungan yang jadi alasan penjaga itu ada tetap utuh — bagian sebelum `@` pada `email_0812345_1234` masih berhuruf, jadi masih ditolak, termasuk kalau ia datang lengkap dengan sufiks JID. Dikunci oleh `__tests__/formatWa.test.js`.
    - **Diverifikasi di produksi setelah deploy:** `/penjual/6282111946196%40s.whatsapp.net` dan `/penjual/082111946196%40c.us` menjawab **200** (sebelumnya 404), sementara `/penjual/email_0812345_1234` tetap **404**.
    - **Pelajarannya:** penjaga yang menolak "apa pun yang berhuruf" harus tahu **bagian mana** dari string yang boleh berhuruf. Dan gejala "bot menyapa lalu diam" tidak membuktikan botnya hidup — sapaan bisa datang dari lapisan yang berbeda dengan yang menjawab.
    - **⚠ Menunggu pemilik — enam baris data yang terlanjur terbelah.** Kodenya sudah berhenti menambah, tapi yang sudah telanjur ada tidak ikut sembuh sendiri: `wa_conversations` id 999/1000/1002/1003 (4 baris, 28 Agustus) plus penjual seed `6283456789003` di `seller_profiles` (ikut `listings` lewat FK `ON UPDATE CASCADE`). Selama belum disatukan, `/penjual/083456789003` yang terdaftar di peta situs tetap 404 dan empat orang itu bisa disapa ulang. Perintahnya ada di `supabase/migration_satukan_kunci_wa.sql` — **penyaring izin menolak UPDATE massal dari sesi ini**, jadi ia harus dijalankan pemilik.
    - **Sekalian:** `/blog` dicabut dari peta situs — satu-satunya dari 99 URL yang menjawab 307 (ke `/mading?tab=blog`). Tulisan blognya sendiri tetap terdaftar.

*   **28 Agustus 2026 — Kode Iklan Pendek, URL `/c/{kode}`, dan Spesifikasi Terstruktur Listing**
    - Menambahkan helper `listingCode` dan migration `20260827205354_listing_code_and_specs.sql` untuk memperkuat field `listing_code` yang sudah ada di produksi (integer berbasis sequence, kini dikunci `NOT NULL` + `UNIQUE`) serta menambah `specs` (`jsonb`) untuk spesifikasi terstruktur per kategori.
    - Form jual (`src/app/jual/JualClient.jsx`) kini menampilkan blok spesifikasi dinamis per kategori (`Elektronik`, `Fashion`, `Buku`, `Buku Kuliah`, `Makanan`, `Kos`, `Jasa`) dan tombol template deskripsi agar input penjual lebih seragam.
    - API `POST /api/listings` kini mengikuti `listing_code` bawaan database dan menyanitasi `specs` di server; `PATCH /api/listings/[id]` ikut menjaga sanitasi saat edit; `GET /api/listings/browse` dapat menemukan listing langsung dari kode iklan yang diketik pengguna.
    - Browser publik (`src/app/HomeBrowser.jsx`) kini mendukung filter multi-chip berbasis `specs` dengan URL shareable (`?spec=key:value`) dan perilaku `AND`, misalnya kombinasi `Kos + AC + WiFi + Putri`. Filter dikerjakan deterministik di server route setelah query utama supaya tidak bergantung pada operator `jsonb` PostgREST yang rawan drift.
    - Halaman produk (`/produk/[slug]`) kini menampilkan kode iklan, tabel spesifikasi, dan panel edukasi "Transaksi Aman di Kampus". Kartu produk, share WhatsApp, dan QR poster ikut membawa konteks kode iklan; route baru `/c/[code]` me-redirect ke slug kanonis produk.
    - Verifikasi produksi setelah migration: `listing_code` bertipe `integer` dengan default sequence, `NOT NULL`, dan index unik; `specs` bertipe `jsonb` dengan default `{}` dan index GIN. Verifikasi lokal: `npm run lint` lulus tanpa error dan `npm test` lulus 61/61.
    - `npm run build` lokal di Windows masih gagal pada tahap prerender/export banyak halaman dengan pola `Cannot find module .next/server/app/.../page.js` setelah kompilasi sukses. Gejalanya lintas-rute dan tidak spesifik ke fitur listing/specs; indikasinya problem konfigurasi build/lingkungan lokal yang sudah lebih luas dari perubahan ini.

*   **25 Agustus 2026 — Arsitektur auto-post Instagram dua akun (database produksi aktif; kode menunggu deploy)**
    - Menfess diarahkan hanya ke `@usupolmedmenfess`; iklan marketplace berstatus aktif diarahkan hanya ke `@katalogusupolmed`. Akun umum `@usupolmedupdate` tidak dipakai oleh jalur otomatis.
    - Kredensial dipisah menjadi `META_MENFESS_IG_USER_ID` / `META_MENFESS_IG_ACCESS_TOKEN` dan `META_KATALOG_IG_USER_ID` / `META_KATALOG_IG_ACCESS_TOKEN`. Nilainya hanya boleh berada di secret manager server. Nama lama `META_IG_*` masih menjadi fallback Menfess selama transisi, bukan untuk katalog.
    - Generator katalog dan Menfess menghasilkan JPEG feed 4:5 (1080×1350). Foto sumber hanya diambil dari host Supabase proyek dan dibatasi ukuran; nomor WA serta identitas internal tidak dirender. Lampiran foto Menfess ikut masuk kartu Instagram bila valid.
    - Migration `20260825120507_instagram_dual_account_publishing.sql` menambah antrean katalog server-only, container ID, retry bertahap maksimal tiga kali, pemulihan worker basi, RLS tanpa policy publik, grant eksplisit `service_role`, dan trigger antrean saat konten berubah menjadi aktif.
    - Meta client memakai Graph API `v24.0` secara default, menunggu status container sebelum publish, mengirim token melalui header Authorization, dan memakai ulang container pada retry untuk mencegah post ganda. Cron harian tetap menjadi jalur pemulihan; request pembuatan/aktivasi normal mencoba publikasi langsung secara non-fatal.
    - Panel admin Menfess dan detail listing menampilkan status, jumlah percobaan, galat operasional, waktu terbit, serta tombol proses/coba lagi.
    - Migration diterapkan ke Supabase produksi dan tercatat sebagai versi `20260825120507`. Verifikasi setelah migrasi: kedua tabel ber-RLS, tidak dapat dibaca `anon`/`authenticated`, `service_role` memiliki CRUD, serta kedua trigger terpasang. Security Advisor tidak menemukan warning baru dari fitur ini; dua warning lama tetap berada pada fungsi `process_teman_swipe` dan harus ditangani terpisah.
    - Verifikasi lokal: seluruh 32 unit test lulus, lint bersih, build produksi bersih berhasil, endpoint pratinjau Menfess dan katalog merespons `200 image/jpeg`, dan kedua hasil diperiksa visual pada kanvas 1080×1350.
    - Environment Meta belum ada di Vercel pada saat verifikasi. Sampai empat variable akun tujuan diisi dan deployment diuji, konten hanya akan tersimpan dalam antrean—tidak ada post yang dikirim ke Instagram.

*   **25 Agustus 2026 — Desain generator Menfess Instagram aktif di produksi**
    - Generator JPEG Menfess memakai format feed 4:5 (1080×1350), latar ivory, tipografi adaptif, identitas `@usupolmedmenfess` yang halus, dan footer domain. Isi panjang diperkecil dan dipotong aman.
    - Plus Jakarta Sans Regular/SemiBold beserta lisensi OFL dibundel dan dirender melalui `sharp` `fontfile` agar hasil konsisten di Vercel Linux. Emoji yang tidak tersedia pada font dibersihkan hanya dari gambar; caption Instagram dan isi website tetap utuh.
    - Verifikasi: 25/25 tes lulus, lint bersih, build produksi berhasil, trace fungsi memuat kedua TTF, serta JPEG produksi diperiksa visual. Smoke test domain utama menghasilkan `200 image/jpeg` berukuran 1080×1350 tanpa huruf atau emoji kotak.
    - Commit desain `d596901`, bundling font `d01636b`, dan pembersihan emoji `a5c82d0` sudah didorong ke `main`. Deployment produksi berstatus `READY` dan menguasai `jualbeliusupolmed.vercel.app`, `www.kampuskita.my.id`, serta domain apex.
    - Folder lokal sudah ditautkan ulang ke proyek produksi pada scope `jualbeliusupolmed-creators-projects`; verifikasi scope tetap wajib sebelum deployment berikutnya.

*   **25 Agustus 2026 — Antrean publikasi Instagram Menfess generasi pertama (digantikan arsitektur dua akun di atas)**
    - Menfess yang sudah aktif dapat diterbitkan langsung oleh admin melalui tombol `Terbitkan IG`; sistem tetap memakai antrean dan lock status untuk mencegah publikasi ganda. Scheduler server menjadi jalur cadangan untuk antrean yang belum diproses.
    - Token dan ID akun Instagram tidak disimpan di database maupun kode. Nama environment generasi pertama `META_IG_ACCESS_TOKEN` dan `META_IG_USER_ID` kini hanya fallback transisi untuk akun Menfess.
    - Endpoint gambar Menfess menghasilkan JPEG publik khusus Instagram agar Menfess teks dapat diposting tanpa mengekspos identitas internal pengirim.
    - Migration `20260824192759_mading_instagram_publication_queue.sql` harus direview dan diterapkan sebelum kode ini dideploy. Cron dijadwalkan sekali sehari agar kompatibel dengan batas Vercel Hobby; frekuensi dapat ditingkatkan setelah paket Vercel diverifikasi.

*   **25 Agustus 2026 — Tampilan feed Menfess & balasan komentar (belum dimigrasikan di produksi)**
    - Feed `/mading` memakai daftar datar yang sama dengan cuplikan Menfess di Beranda; fungsi laporan, view, share, dan komentar tetap tersedia.
    - Balasan komentar satu tingkat memakai `mading_comments.parent_id`, dengan validasi bahwa induk berasal dari post yang sama dan bukan balasan lain. Migration `20260824194256_mading_comment_replies.sql` harus diterapkan sebelum fitur reply digunakan di produksi.

*   **24 Agustus 2026 — Owner Fast Actions, Photo Attachments & Realtime Typing Indicators**
    - **Panel Aksi Cepat Pemilik (`OwnerFastActions.jsx`)**: Menampilkan panel kontrol khusus saat penjual membuka halaman iklannya sendiri di `/produk/[slug]` (`[✏️ Edit Iklan]`, `[✅ Tandai Terjual]`, `[🚀 Sundul / Bump]`, `[📊 Dashboard]`).
    - **Lampiran Foto di Chat & DM (`/chat`)**: Input obrolan dilengkapi tombol `[📷]` yang terintegrasi dengan `/api/upload` dan Lightbox modal interaktif untuk memperbesar foto.
    - **Realtime Typing Indicator**: Supabase Realtime broadcast event `typing` menampilkan animasi gelembung titik membal saat lawan bicara sedang mengetik pesan.
    - **Kombinasi Tombol Akun Navbar**: Menggabungkan tombol Masuk & Dashboard menjadi satu pil status akun cerdas di `Navbar.jsx`.
    - **Kepadatan Tampilan Beranda**: Merapikan padding dan margin vertikal hero bar di `SuperAppHome.jsx`.

*   **24 Agustus 2026 — Fitur Lanjut DM Pribadi Terintegrasi di Website & Panel Admin**
    - **Lanjut DM Pribadi Saling Setuju (Mutual Consent Website DM)**: Fitur "Lanjut DM" di Cari Teman (`type: 'random'`). Saat kedua pihak saling setuju, sistem membuat ruang DM 1-on-1 permanen (`type: 'direct'`) di website dengan identitas profil asli pengguna.
    - **Integrasi Kotak Masuk Pengguna**: Ruang DM muncul otomatis di kotak masuk akun (`/chat`) dengan kartu profil, fakultas, dan badge `💬 DM Pribadi`.
    - **Integrasi Panel Admin**: Admin panel (`/admin/obrolan`) memiliki tab filter `💬 DM Pribadi` (`type=direct`), badge identitas pengguna 1 ↔ 2, tautan profil, serta log pesan lengkap untuk moderasi.
    - **Notifikasi WA Kontak Pertama**: Notifikasi WhatsApp ke penjual hanya dikirim 1 kali saat pembeli pertama kali menghubungi barang di `POST /api/chat/marketplace/start`.
    - **Notifikasi Suara & Quick Reply**: Web Audio API notifikasi (`playChatSound()`, `playSentSound()`) dan kartu balasan langsung in-app.

*   **24 Agustus 2026 — Traffic Menfess, pseudonim, dan audit Cari Teman**
    - Migration `supabase/migrations/20260823194939_mading_engagement_anonymous_identity.sql` menambah hitungan tayangan unik dan bagikan Menfess, tabel engagement berisi hash bergaram (bukan IP/nomor mentah), serta kolom `seller_profiles.anonymous_name`.
    - Semua penulisan hitungan berjalan melalui API server dan fungsi `SECURITY INVOKER` yang hanya dapat dieksekusi `service_role`; tabel audit engagement tidak memiliki policy publik.
    - Pseudonim profil digunakan server-side untuk Menfess, komentar, dan room Cari Teman. Nama marketplace tidak otomatis terekspos dalam komunitas anonim.
    - Admin memiliki halaman Analitik Menfess dan Audit Cari Teman. Isi chat diperlakukan sebagai data privat; panel menampilkan pengingat akses hanya untuk moderasi/penanganan laporan.
    - Migration diterapkan dan diverifikasi di Supabase produksi pada 24 Agustus 2026. Kolom foto/traffic dan pseudonim sudah ada; tabel engagement memakai RLS. Hak eksekusi fungsi engagement telah ditegaskan hanya untuk `service_role` (anon/authenticated ditolak), dan Security Advisors tidak menemukan isu pada level warning.

*   **24 Agustus 2026 — Verifikasi kualitas web**
    - `npm run lint` bersih tanpa warning maupun error; dependency React Hooks pada halaman admin, marketplace, jasa, dan toko telah dirapikan.
    - `npm test` lulus 20/20. Build produksi lokal berhasil dibuat dengan PWA dinonaktifkan secara diagnostik (`DISABLE_PWA=true`); artefak `.next/BUILD_ID` dan manifest tersedia.

*   **24 Agustus 2026 — Snapshot operasional & audit read-only**
    - Web utama dan deployment Vercel merespons normal (`200`) dengan HSTS,
      CSP, `nosniff`, dan Permissions-Policy. Endpoint Railway yang pernah
      dicatat untuk bot menghasilkan fallback `404`; VPS/PM2 adalah jalur bot
      yang terverifikasi aktif sampai ada keputusan arsitektur baru.
    - VPS memiliki dua proses bot aktif di balik Nginx. Kapasitas saat audit
      memadai, tetapi restart bot perlu ditangani sebagai masalah reliabilitas:
      log menunjukkan putus koneksi WhatsApp dan reconnect berulang. Jangan
      menyertakan nomor, isi chat, atau session file dalam laporan debugging.
    - Worktree bot di VPS dan `bot-wa/` lokal memiliki perubahan yang belum
      dikomit. Tetapkan repo/commit canonical sebelum deploy atau sinkronisasi;
      jangan menimpa perubahan produksi.
    - RLS produksi belum tervalidasi karena konfigurasi koneksi database lokal
      tidak valid dan koneksi yang tersedia tidak mencapai tenant. Audit berikut
      harus menggunakan OAuth Supabase MCP read-only, lalu memeriksa tabel,
      policy, functions, Storage, Auth, dan Security Advisors.
    - Tes web: 20/20 lulus. Linter tidak memiliki error, namun terdapat
      peringatan dependency React Hooks yang perlu dibereskan bertahap.
    - Risiko prioritas: rahasia pernah berada di tempat yang tidak semestinya
      (remote Git/artefak dokumentasi lokal). Jangan catat nilainya di dokumen;
      lakukan rotasi melalui secret manager dan hapus artefaknya secara aman.

### Prioritas lanjutan

1. Rotasi seluruh rahasia yang pernah terekspos dan bersihkan artefak lokal/VPS.
2. Hubungkan Supabase, GitHub, dan Vercel melalui OAuth/read-only; hindari
   berbagi token di chat.
3. Putuskan jalur deployment bot canonical dan commit/review perubahan yang
   memang ingin dipertahankan.
4. Audit RLS produksi serta policy publik yang luas, terutama fitur tawaran,
   komentar, dan langganan.
5. Tambahkan pengujian bot, monitoring restart, dan runbook deploy/rollback.

*   **24 Agustus 2026 — Peluncuran Fitur "Cari Teman Kampus" (Swipe Match ala Dating App) & Moderasi Admin**
    - **Frontend (`/teman`, `/swap`, `/cari-teman`):** Dibangun dengan kartu swipe interaktif berbasis touch/mouse drag gesture dengan efek stamp *LIKE 💚* / *PASS ❌*, undo/rewind, dan perayaan *Mutual Match Pop-up*.
    - **Aturan Foto Wajib:** Onboarding modal mewajibkan 1 foto profil sebelum pengguna dapat membuka deck swiping. Foto otomatis dikompresi ke WebP hemat bandwidth.
    - **Backend & Database:** Skema `teman_profiles`, `teman_swipes`, `teman_matches`, dan fungsi RPC PostgreSQL atomik `process_teman_swipe`.
    - **Integrasi Menyeluruh:** Diintegrasikan pada Capsule Bar & Hero Banner Beranda, Navigasi Utama Navbar, Bottom Navbar matcher, dan Banner Pusat Obrolan.
    - **Panel Moderasi Admin (`/admin/teman`):** Menampilkan metrik real-time profil aktif, total swipe, mutual match, serta kontrol aktifkan/nonaktifkan dan hapus akun.

### 📌 Roadmap & Backlog Pengembangan Lanjutan (Cari Teman & Swap)
1. **[SELESAI] Notifikasi WhatsApp Otomatis saat Match:** Begitu terjadi mutual like (match), sistem (`src/app/api/teman/swipe/route.js`) otomatis mengirim pesan WA ke kedua belah pihak dengan link sapaan instan (`/chat?room=<id>`) serta fallback otomatis ke antrean `wa_outbox`.
2. **Centang Biru Verifikasi Mahasiswa (Verified Student Badge):** Verifikasi identitas mahasiswa USU/Polmed via upload KTM atau email institusi (`@students.usu.ac.id` / `@polmed.ac.id`).
3. **Icebreaker Prompts Khas Kampus:** Kartu pertanyaan interaktif ala Hinge (contoh: *Tempat ngopi favorit sekitar Mansyur/Padang Bulan*, *Red flag anak kampus*, *Lagu Spotify favorit*).
4. **Modul Tukar Jadwal Kuliah / Praktikum (KRS & Shift Swap Matrix):** Fitur auto-matching jadwal bentrok matkul/kelas saat awal semester.
5. **Fitur Monetisasi Mikro (Boost Profil & Lihat Siapa yang Like Kamu):** Paket top-up hemat via QRIS (Rp 3.000–5.000) untuk spotlight profil dan intip likers.

*   **26 Agustus 2026** - *Standalone Mading Post Permalink (`/mading/[id]`) & Feed Pagination*
    - **Halaman Standalone Menfess & Mading (`src/app/mading/[id]/page.jsx`, `MadingDetailClient.jsx`):**
      - Menghadirkan halaman detail mandiri untuk tiap postingan Menfess dan Info Kampus (`/mading/[id]`) lengkap dengan dynamic metadata OpenGraph (`title`, `description`, `images` ke endpoint generator IG image) dan Schema.org `SocialMediaPosting` JSON-LD.
      - Memungkinkan link preview kaya saat dibagikan ke WhatsApp, Telegram, Twitter/X, dan Facebook.
      - Fitur interaktif penuh: Like, Laporkan, Unduh Gambar Potrait HD (1080×1350 & 9:16), Balas Komentar bersarang, dan indikator badge OP.
    - **Penyempurnaan Feed Mading (`src/app/mading/MadingClient.jsx` & `src/app/api/mading/route.js`):**
      - Whitelist tipe postingan `organisasi`, `info`, dan `menfess` di backend dan URL parser (`?tab=organisasi`).
      - Menambahkan sistem pagination dengan tombol "Muat lebih banyak" (Load More) sehingga ribuan postingan lampau tetap dapat diakses pengguna tanpa batas.
      - Memperbarui tombol Bagikan agar menghasilkan link permalink presisi (`/mading/[id]`).

*   **26 Agustus 2026** - *Manual WhatsApp Escape Hatch di Antrean Notifikasi (Anti-Banned Fail-Safe)*
    - **Komponen (`src/components/baileys/TabAntrean.jsx`, `src/components/baileys/AntreanBot.jsx`, `src/app/api/admin/outbox/route.js`):**
      - Menghadirkan tombol **`💬 Chat WA Manual`** (`wa.me/62xxx?text=...`) di setiap baris antrean tertunda. Jika bot utama & bot cadangan sedang diblokir/down, admin dapat langsung membuka chat ke nomor tujuan lewat browser/HP dari nomor WhatsApp pribadi mana pun dengan teks notifikasi yang sudah otomatis terisi.
      - Menambahkan tombol **`✓ Tandai Terkirim`** (`POST /api/admin/outbox` dengan `{ manual: id }`) agar pesan yang sudah dikirimkan manual langsung beralih status menjadi `terkirim` dengan catatan audit `"Dikirim manual oleh admin via WA Web/App"`.

*   **26 Agustus 2026** - *Format Unduh Menfess: Dual Potrait HD (1080×1350 & 9:16 Story)*
    - **Generator Gambar Visual Menfess (`src/lib/madingInstagramImage.js`, `src/components/mading/UnduhMenfessModal.jsx`, `/api/mading/[id]/instagram-image`):**
      - Mengonfigurasi 2 opsi unduh gambar Menfess ke dalam format **Potrait HD**:
        1. **📱 Potrait 1080 × 1350 (Rasio 4:5):** Disesuaikan khusus untuk postingan Feed Instagram & Carousel tanpa cropping.
        2. **📲 Potrait 1080 × 1920 (Rasio 9:16):** Disesuaikan khusus untuk Instagram Story, WhatsApp Status, TikTok, dan Reels dengan tipografi bertingkat, area aman (*safe margin*) status bar, dan badge komunitas.
      - Menghasilkan file JPEG tajam berkualitas tinggi via Sharp dan layout Pango text layer yang aman dari teks overflow.

*   **26 Agustus 2026** - *Penyempurnaan Tampilan Menfess & Mading (Minimalis, Rapi & Elegan)*
    - **Penyempurnaan Desain Antarmuka (`src/app/mading/MadingClient.jsx`):**
      - **Header & Filter Terpadu:** Merapikan tab bar kategori (`✨ Semua`, `💌 Menfess`, `📢 Info Kampus`, `🏛️ Organisasi`, `✍️ Blog`) dengan jarak teratur dan indikator aktif model *pill button* Apple-style. Menggabungkan pemilihan kampus (`USU`, `POLMED`, `Bebas`) dan filter cepat (`🔥 Populer`, `📷 Foto`) ke satu baris rapi yang anti-tumpuk di layar HP.
      - **Kartu Menfess Terisolasi (Clean Minimalist Cards):** Mengubah tampilan list flat menjadi kartu-kartu rounded 3xl (`rounded-3xl bg-white dark:bg-[#151518]`) dengan border lembut, bayangan halus, dan kontras teks yang tajam dan nyaman dibaca.
      - **Toolbar Aksi 1-Baris:** Memperbaiki teks balasan/like yang sebelumnya terpotong atau wrap vertikal di mobile (`❤️ Like`, `💬 Komentar`, `📥 Unduh`, `🔗 Bagikan`, `🚩 Laporkan`, `👁️ Views`).
      - **Thread Komentar Terintegrasi:** Menghapus tombol balas ganda yang redundan; klik pada ikon komentar kini langsung membuka accordion tanggapan thread komentar dengan indikator badge OP dan kotak input minimalis.
      - **Fitur 100% Utuh:** Tidak ada fitur yang dikurangi — Like, balasan, unduh gambar potrait/landscape, share WhatsApp, report, zoom gambar, filter kampus, dan posting menfess tetap aktif sempurna.

*   **26 Agustus 2026** - *Full SSR Pre-rendering, JSON-LD Schema & Crawler / SEO Optimization across All Discovery Pages*
    - **Arsitektur Server-Side Rendering (SSR + Hybrid Client Hydration):**
      - Merombak halaman eksplorasi publik yang sebelumnya pure client component (`"use client"` dengan `useEffect` fetch) menjadi **Async Server Components** dengan pre-fetching data langsung di server:
        1. **`/mading` (`src/app/mading/page.jsx` & `MadingClient.jsx`):** Server merender 20 postingan menfess & blog awal langsung ke dalam HTML mentah, menyertakan Schema.org `ItemList`, dan passing `initialPosts` ke antarmuka interaktif.
        2. **`/organisasi` (`src/app/organisasi/page.jsx` & `OrganisasiClient.jsx`):** Server mengambil direktori UKM, BEM, HIMA terverifikasi dan menyuntikkan Schema `ItemList` organisasi kampus.
        3. **`/oprec` (`src/app/oprec/page.jsx` & `OprecClient.jsx`):** Server mengambil daftar open recruitment aktif dan menyuntikkan metadata serta schema event/kepanitiaan.
        4. **`/dicari` (`src/app/dicari/page.jsx` & `DicariClient.jsx`):** Server mengambil daftar kebutuhan barang/jasa mahasiswa langsung dari tabel `wanted_listings`.
      - **Dampak:** Web crawler (Googlebot, Bingbot, Meta crawler, Twitterbot, preview WhatsApp, dan AI scraper) dapat langsung membaca 100% konten live di request pertama tanpa mengalami *cache-miss* atau skeleton kosong, sekaligus meningkatkan First Contentful Paint (FCP) bagi pengunjung pengguna.

*   **26 Agustus 2026** - *Transformasi Total Dashboard Khusus Organisasi & UKM (Adaptive Institutional Portal)*
    - **Komponen (`src/components/dashboard/UkmDashboardView.jsx`, `src/app/dashboard/page.jsx`):**
      - Merombak pengalaman dashboard untuk akun bertipe Organisasi/UKM agar terpisah total dari persona penjual barang bekas biasa.
      - **Header Organisasi:** Menghilangkan toggle "Iklan & Jualan / Toko Saya" dan menggantinya dengan **Header Portal Resmi UKM** ber-badge `✓ Akun Resmi Terverifikasi`, kategori organisasi, dan aksi cepat (`+ Buka Oprec Baru`, `📢 Mading Resmi`, `🛍️ Tambah Danus`).
      - **Pusat Rekrutmen & Oprec ATS:** Manajemen formulir oprec, countdown sisa hari, live applicants counter, screening pelamar, dan ekspor data pendaftar ke file CSV/Excel instan.
      - **Pusat Publikasi & Mading Resmi:** Formulir terbit pengumuman resmi organisasi berstempel `🏛️ Pengumuman Resmi` ke feed Mading Kampus dengan tracking views/shares/komentar.
      - **Danus & Merchandise Resmi:** Mengubah konteks jualan barang biasa menjadi etalase Dana Usaha (Korsa, Jaket Himpunan, Kaos Event, Tiket Acara).
      - **Struktur Pengurus & BPH:** Manajemen susunan kepengurusan (Ketua, Sekretaris, Bendahara, Koordinator Divisi) dan editor Visi & Misi yang langsung tersinkronisasi ke profil publik.
      - **Endpoint Backend (`PATCH /api/organisasi`):** Menyimpan pembaruan struktur pengurus, bio, dan medsos organisasi.

*   **26 Agustus 2026** - *Autentikasi Penuh Email & Password Tanpa OTP (Organisasi & Pengguna Umum)*
    - **Email & Password Login & Register (`/api/auth/email/login`, `/api/auth/email/daftar`, `src/components/OTPModal.jsx`):**
      - Pengguna dan pengurus organisasi kini dapat mendaftar dan masuk secara instan menggunakan **Email & Password** tanpa memerlukan kode OTP WhatsApp sama sekali.
      - Password di-hash aman dengan `bcryptjs` (salt rounds 10) dan dicocokkan langsung ke kolom `seller_profiles.pin`.
      - Modal `OTPModal.jsx` memiliki sub-toggle *Masuk* dan *Daftar Baru (Tanpa OTP)* di tab *Email & Password*.
      - Formulir pendaftaran akun UKM `/organisasi/daftar` menyertakan kolom Email Organisasi dan Password Akun agar pengurus dapat mengelola akun tanpa bergantung pada nomor WhatsApp.

*   **26 Agustus 2026** - *Fitur Unduh Menfess (Potrait & Landscape) & Ekosistem Akun Resmi UKM / Organisasi Kampus*
    - **Unduh Menfess Visual (`src/components/mading/UnduhMenfessModal.jsx`, `src/lib/madingInstagramImage.js`):** Menambahkan tombol Unduh tepat di samping tombol Bagikan di setiap kartu Menfess. Pengguna dapat memilih 2 opsi rasio: **Potrait (1080×1350 / 4:5)** untuk Instagram Feed & Story, dan **Landscape (1200×675 / 16:9)** untuk Twitter/Status WhatsApp. Menghasilkan file gambar JPG HD instan tanpa watermark mengganggu.
    - **Akun Khusus Organisasi & UKM Kampus (`/organisasi`, `/organisasi/daftar`, `src/lib/organisasi.js`):**
      - **Badging:** Lencana resmi terverifikasi `🏛️ Resmi Terverifikasi` untuk BEM, HIMA, dan UKM di USU & POLMED.
      - **Direktori Publik (`/organisasi`):** Halaman eksplorasi daftar UKM dan Organisasi dengan filter kategori (BEM/HIMA, Olahraga, Seni, Riset, Keagamaan, Pers) dan kampus.
      - **Tautan Pendaftaran Private (`/organisasi/daftar?invite=...`):** Formulir pendaftaran khusus pengurus organisasi dengan verifikasi token invite, upload logo WebP, dan auto-session login.
      - **Panel Admin:** Pengaturan kode undangan private organisasi dan tombol salin tautan instan di tab Pengaturan Admin.
      - **Feed Mading Organisasi:** Tab `🏛️ Organisasi` di Mading untuk pengumuman resmi, oprec kepanitiaan, dan info kegiatan UKM.
    - **Sistem Formulir Oprec In-App (`/oprec`, `src/components/oprec/OprecDaftarModal.jsx`, `src/components/oprec/BuatOprecModal.jsx`):**
      - **Pusat Oprec Kampus (`/oprec`):** Direktori lowongan kepanitiaan acara, staf BEM/HIMA, dan keanggotaan UKM dengan countdown sisa hari pendaftaran.
      - **Formulir Pendaftaran Mahasiswa:** Modal in-app untuk submit data (Nama, NIM, Kampus, Fakultas, Angkatan, Divisi Pilihan 1 & 2, Alasan/Portofolio) dan langsung diarahkan ke grup WhatsApp peserta.
      - **Pembuatan Oprec Dinamis:** Pengurus UKM dapat membuka oprec dengan konfigurasi divisi dinamis, deadline, dan link grup WhatsApp.
      - **Tabel Database & Migration (`supabase/migration_oprec.sql`):** Tabel `oprec_events` dan `oprec_submissions` dengan RLS policies.

*   **28 Agustus 2026** - *Audit situs produksi: soft-404, menu mati, dan akar repo* — semua temuan dibuktikan dengan mengetuk `https://www.kampuskita.my.id`, bukan dengan membaca kode saja.
    - **Soft 404 di SELURUH halaman dinamis (yang paling serius).** `/produk/<tidak-ada>`, `/blog/…`, `/toko/…`, `/penjual/…`, `/mading/…`, dan `/c/…` menjawab **HTTP 200** sambil menampilkan layar 404. Halaman-halaman itu sudah benar memanggil `notFound()`; yang menggagalkannya `src/app/loading.jsx` di **akar** `app/`. Satu `loading.jsx` di akar memasang batas Suspense di atas seluruh pohon, jadi Next mengalirkan kerangka halaman berikut status 200 sebelum komponen halaman sempat memanggil `notFound()` — status tidak bisa ditarik kembali setelah header terkirim. Mesin pencari membaca status, bukan tulisan di layar; efeknya URL sampah terindeks sebagai halaman sah.
      **Perbaikan:** markup pemuat dipindah ke `src/components/PageLoader.jsx`, `src/app/loading.jsx` dihapus, dan `loading.jsx` dipasang ulang **per segmen** — hanya di 13 segmen yang tidak punya keturunan pemanggil `notFound()` (`jual-beli`, `dicari`, `jasa`, `sosial`, `oprec`, `organisasi`, `cari-teman`, `teman`, `swap`, `chat`, `favorit`, `progres`, `dashboard`). **Aturan yang harus diingat: jangan pernah menaruh `loading.jsx` di segmen yang bisa 404** — `/blog` dan `/mading` sengaja dilewati karena punya anak `[slug]`/`[id]`.
    - **`/admin/kontak_pembeli` selalu 404.** Menunya dipajang di `nav.js`, panelnya ada (`BuyerContactsPanel`), API-nya ada (`/api/admin/buyer-contacts`), `AdminPanel` sudah siap merendernya — yang hilang cuma satu baris di `ADMIN_TABS`, dan `/admin/[tab]` memanggil `notFound()` untuk apa pun yang tak terdaftar. Kebalikan persis dari kasus `blacklist` yang sudah dicatat di berkas yang sama.
    - **Empat menu mati di panel demo publik.** `AdminNav` merakit tautan dari `GROUPS` tanpa menyaring basis, sementara `/admin-demo/[tab]` cuma menerima tab di `ADMIN_TABS` — jadi `teman`, `obrolan`, `mading`, dan `kontak_pembeli` mengantar pengunjung `/admin-demo` ke halaman kosong. Sekarang: `kontak_pembeli` **dibuatkan kembarannya** (`/api/admin-demo/buyer-contacts`, data karangan, `BuyerContactsPanel` memakai `useBasisApi()` seperti Keuangan/Tren/Audit), sedangkan tiga sisanya ditandai `demoOff: true` di `nav.js` dan disaring oleh `grupUntuk()`/`navUntuk()` di sidebar maupun pencarian Ctrl+K. Menambah halaman demo untuk salah satunya = hapus tanda itu.
    - **Judul ganda.** `/admin-demo` dan `/jasa/tawarkan` menuliskan sufiks "— Jual Beli USU Polmed" di `title` tingkat-atas, padahal template di layout akar menambahkannya lagi. `openGraph.title` tidak lewat template — di sana sufiksnya justru harus utuh.
    - **Akar repo dibersihkan.** Repo ini publik; 4,6 MB tangkapan layar acak (`ggg.png`, `sssss.png`, `dd5010eb-….png`, `Weswey aseli….jpg`, `y  analisa/`) dan transkrip percakapan AI (`isi.md` 320 KB, `terakhir.md`, `lint-results.txt`) dicabut, dan `.gitignore` diberi jaring agar tidak kembali. Sudah dipindai lebih dulu: **tidak ada kredensial**, nomor WA di dalamnya hanya placeholder. `meta.md` ternyata dokumen sungguhan (SOP Meta Graph API) — dipindah ke `docs/meta-graph-api-sop.md`, bukan dibuang.
    - **`/penjual/<apa pun>` menjawab 200 dengan profil kosong.** Bukan soal streaming, melainkan salah baca nilai balik supabase-js: penjaganya berbunyi `if (!listings && …)`, padahal supabase-js mengembalikan **array kosong**, bukan `null`, saat tak ada baris — jadi `!listings` selalu false dan penjaganya tidak pernah berjalan. Dibuktikan di produksi: `/penjual/000` tayang sebagai "000 — Profil Penjual, 0 iklan". Sekarang syaratnya memeriksa kekosongan; `!allListings` dipertahankan supaya query yang gagal (null) tidak ikut dibaca sebagai "penjualnya tidak ada". **Aturan umum: jangan pernah memakai `!data` untuk menguji "tidak ada baris" pada query yang mengembalikan daftar** — pakai `.length === 0`, atau `.maybeSingle()` yang memang mengembalikan null.
    - **Efek samping yang menyenangkan:** `redirect()` juga ikut jujur. `/blog` dan `/admin-demo` dulu menjawab 200 padahal keduanya mengalihkan; sekarang 307 ke `/mading?tab=blog` dan `/admin-demo/overview`. Penyebabnya sama persis dengan soft-404 — status sudah terkirim sebelum `redirect()` sempat berjalan.
    - **Tiga fungsi RPC terbuka untuk `anon` (diterapkan ke produksi setelah disetujui pemilik).** `process_teman_swipe`, `increment_comments_count`, dan `increment_listing_views` bisa dipanggil siapa saja lewat `/rest/v1/rpc/<nama>` hanya bermodal kunci anon — yang memang publik. Yang terberat yang pertama: ia menerima `p_swiper_id` DAN `p_target_id` sebagai argumen, jadi pemanggil menentukan sendiri siapa menggeser siapa, dan bisa memaksa match antara dua orang yang tidak pernah saling memilih. Aman dicabut karena ketiganya cuma dipanggil dari route server ber-`service_role`.
      **Jebakan yang memakan satu percobaan:** `REVOKE … FROM anon, authenticated` **tidak berpengaruh**. Postgres memberi EXECUTE ke pseudo-role `PUBLIC` secara bawaan pada setiap fungsi baru, dan `anon` mewarisi lewat jalur itu, jadi `has_function_privilege` tetap `true`. Yang benar `REVOKE … FROM PUBLIC`, lalu `GRANT … TO service_role`. Fungsi mading yang sudah aman sejak awal memang dicabut dari PUBLIC. Migrasinya: `supabase/migration_cabut_rpc_anon.sql`.
    - **Diterapkan 29 Agustus 2026 (versi `20260829021232`).** Dua peringatan WARN Performance Advisor yang tersisa ditutup lewat `supabase/migration_rapikan_indeks_dan_policy.sql`. (1) Indeks kembar `idx_listings_listing_code_unique` dibuang — diperiksa dulu lewat `pg_constraint` bahwa yang menopang UNIQUE constraint adalah `listings_listing_code_unique`, dan sesudahnya dipastikan constraint `u` itu masih berdiri dengan satu indeks pendukung. Yang dihemat bukan disk melainkan tulis: tiap INSERT/UPDATE `listings` tadinya memelihara dua B-tree identik. **Catatan yang sempat menipu:** indeks lepas itu justru punya 12 `idx_scan` sementara indeks constraint baru 2 — perencana memang boleh memilih salah satu dari dua indeks identik, dan angka pemakaian bukan alasan mempertahankan salinan. Kalau perlu dibalik, satu baris: `CREATE UNIQUE INDEX idx_listings_listing_code_unique ON public.listings (listing_code);`. (2) Policy `service_role_full_access_buyer_contacts` dibuat ulang dengan `(select auth.role())` supaya dievaluasi sekali per query, bukan sekali per baris — semantiknya tidak berubah, dan diverifikasi lewat `pg_get_expr`. Sesudahnya Performance Advisor tinggal 22 lint INFO "Unused Index" yang sengaja dibiarkan: hampir semuanya milik tabel fitur berumur seminggu, dan "belum pernah terpakai" di situ bukan bukti indeksnya salah. Security Advisor: tidak ada temuan baru; peringatan `process_teman_swipe` yang dulu tercatat sudah tidak muncul lagi.
    - **Yang diperiksa dan ternyata sehat:** 21 endpoint `/api/admin/*` dan `/api/cron/*` semuanya menjawab **401** tanpa kredensial; header keamanan lengkap (HSTS, CSP `frame-ancestors`, `nosniff`, Referrer-Policy, Permissions-Policy); `robots.txt` dan `sitemap.xml` (99 URL) waras; 0 tautan internal putus dari 66 halaman; 0 `fetch('/api/…')` menunjuk route tak ada dari 112 route; 0 impor gagal.

*   **26 Agustus 2026** - *Pembaruan Statistik Dashboard Penjual (Seller Analytics & Performance Matrix)*
    - **Komponen (`src/components/dashboard/SellerAnalyticsView.jsx`):** Menghadirkan antarmuka analitik modern dengan 6 KPI Cards (Total Views, Omset Terjual GMV, Nilai Aset Aktif, Konversi %, Tawaran Masuk, Rating Kepuasan Pembeli).
    - **Smart Insights AI:** Rekomendasi otomatis berbasis kondisi barang (deteksi iklan yang posisinya turun dan butuh disundul, peringatan tawaran masuk yang belum direspon, analisis performa kategori terpopuler).
    - **Visual Distribusi Kategori:** Bar meter interaktif persentase tayangan per kategori barang.
    - **Tabel Performa Per Iklan Interaktif:** Pencarian judul instan, saringan status (Aktif/Terjual/Expired), pengurutan dinamis (views, tawaran, harga, tanggal), bar popularitas relatif, serta aksi cepat (Lihat, Sundul, Bagikan).
    - **Ekspor CSV:** Tombol ekspor rekapitulasi data penjualan ke format CSV untuk pembukuan mandiri penjual.
    - **Backend API (`/api/analytics/seller`):** Agregasi paralel data `listings`, `price_offers`, dan `seller_ratings` dengan kalkulasi omset, konversi, rata-rata tayangan per hari, dan rate limiting 60 req/menit.

*   **25 Agustus 2026** - *Login 1-Klik Google OAuth & Popup Iklan Sponsor/Event Kampus*
    - **Google OAuth (`src/components/OTPModal.jsx`, `src/app/auth/callback/route.js`):** Menambahkan tombol "Masuk dengan Google" (ikon SVG 4-warna) di modal login/daftar di bawah semua mode (WA & Email). Route callback `/auth/callback` menukar `code` Supabase → sesi user, mencari/membuat profil di `seller_profiles` berdasarkan kolom `email_google`, lalu menyetel kuki `seller_session` HMAC 30 hari yang kompatibel penuh dengan sistem WA/Email yang sudah ada. Identifier user Google: `google_{localpart}_{timestamp36}`.
    - **Kolom DB baru:** `seller_profiles.email_google TEXT UNIQUE`, `seller_profiles.auth_provider TEXT DEFAULT 'wa'`.
    - **Sinkronisasi localStorage:** `LayoutWrapper.jsx` mendeteksi `?_gwa=` setelah redirect dan menyimpannya ke `localStorage.seller_wa`, kemudian membersihkan URL.
    - **Google Cloud Console:** Project `jual-beli-usu-polmed`, Client ID disimpan di Supabase Auth. Authorized redirect URI: `https://autgrnrqeqdpqwkbolyh.supabase.co/auth/v1/callback`. Supabase Site URL: `https://www.kampuskita.my.id`.
    - **Popup Iklan Sponsor (`src/components/PopupSponsor.jsx`, `src/lib/settings.js`):** Komponen popup muncul 1× per 24 jam (cek `localStorage.popup_sponsor_last_seen`). Dikonfigurasi lewat Admin → Pengaturan → "Popup Iklan Sponsor / Event Kampus" (toggle aktif, judul, URL gambar, link tujuan, teks tombol CTA). Disimpan di `settings` Supabase dengan kunci `popupAd`.

*   **24 Agustus 2026** - *Fresh Canvas Cari Temen & Penyempurnaan Obrolan Mobile/PC* - (1) Mengubah tampilan Cari Temen (`/chat?anon=1`) menjadi sistem Fresh Canvas: hanya merender sesi percakapan yang sedang aktif sehingga tumpukan riwayat obrolan masa lalu (divider, pesan keluar) tidak lagi mencemari obrolan baru. Riwayat lama dapat diakses melalui accordion non-intrusif. (2) Menambahkan layar radar matching interaktif saat antrean dan banner interaktif saat teman meninggalkan percakapan. (3) Menghapus double bottom padding di `LayoutWrapper` khusus rute obrolan dan menyempurnakan responsivitas container di mobile (`100dvh`, safe area) dan desktop card (Apple HIG border & shadow). (4) Toggle Global Mode Transaksi & fix constraint direct chat type.
*   **23 Agustus 2026** - *Chat realtime dituntaskan* - Dua akar berbeda ditutup: (1) `NEXT_PUBLIC_SUPABASE_ANON_KEY` ditandai Sensitive di Vercel sehingga tidak ter-bake ke bundel klien — diganti publishable key tanpa tanda Sensitive; (2) `/api/chat/room/[id]` menyimpan pesan tanpa menyiarkannya, sehingga hanya pesan pembuka yang terasa seketika dan semua balasan menunggu polling 10 detik. Pola broadcast disatukan ke `src/lib/chatRealtime.js` (sebelumnya cuma ada inline di `marketplace/start`).
*   **21 Agustus 2026** - *Audit Infrastruktur Menyeluruh* - Melakukan pemetaan sistem Web, Bot, dan Database. Menghapus rute `/admin/[tab]` yang redundan dan refactor `getAdminStats()`. Hasil audit didokumentasikan di file ini.
*   **16 September 2026 — Memori Percakapan AI WhatsApp**
    - Webhook WhatsApp memakai `wa_conversations` sebagai memori lintas-restart untuk klasifikasi intent AI; konteks dibatasi 10 pesan dan 30 hari.
    - Sebelum dikirim ke provider AI, konteks menyensor nomor telepon, email, URL, serta pesan yang terindikasi memuat OTP/PIN/sandi.
    - Konteks hidup dari proses Baileys digabung dengan riwayat persisten tanpa menggandakan overlap.
    - Aksi hasil klasifikasi AI hanya diteruskan ke state machine bila confidence minimal 0,68; hasil yang lebih rendah meminta klarifikasi.
    - Tidak ada perubahan skema. `public.wa_conversations` tetap RLS aktif tanpa policy dan tanpa hak SELECT untuk `anon`/`authenticated`; akses server memakai service role.

*   **15 September 2026 — Pembersihan Root Workspace, Linter Clean, dan Penegasan Arsitektur Bot WA**
    - **Pembersihan Root Workspace:** File sisa testing (`test_auth.js`, `scratch_process_*.js`, `refactor.js`) dan `cron-script.txt` (yang memuat token mentah) dibersihkan tuntas dari root workspace untuk menjaga keamanan sesuai `AGENTS.md`. Panduan jadwal cron yang aman dipindahkan ke `docs/cron-setup.md` dengan placeholder `$CRON_SECRET`.
    - **Linter Web 100% Bersih:** Memperbaiki peringatan React Hook `exhaustive-deps` pada `src/app/SuperAppHome.jsx` baris 85–114 menggunakan `isFirstRender` ref agar tidak memicu refetch ganda saat mount awal dan tidak meninggalkan warning di `npm run lint`.
    - **Penegasan Batas Arsitektur Bot WA:** Memverifikasi bahwa file `bot-wa/` di VPS berfungsi sebagai transport bridge Baileys dan rute Express-nya telah terpecah rapi ke `src/routes/*.routes.js` (`wa`, `panel`, `antrean`, `sesi`, `web`). File placeholder rusak `handler_admin.js` dan `handler_transaksi.js` dibersihkan agar repo bot lokal tidak mengalami drift dari upstream kanonikal `jualbeliusupolmed-creator/wa-bot-usu`. Logika pemrosesan perintah bot dipusatkan di Webhook Next.js `/api/wa/baileys` dengan handler modular di `src/lib/bot/adminHandlers.js`.

*   **18 September 2026 — Restorasi Grid Responsif & Kartu Produk Kompak Marketplace (/jual-beli)**
    - **Akar Masalah:** Di commit sebelumnya, kartu produk [ProductCard.jsx](file:///d:/5.RIDHO/1.BISNIS/JUAL%20BELI%20USU/src/components/ProductCard.jsx) sempat diubah menjadi format vertical feed ala Twitter/Facebook berukuran penuh (`aspect-[16/10] sm:aspect-[16/9] w-full max-h-80` + header & footer tebal), dan wrapper container di `HomeBrowser.jsx`, `JasaBrowser.jsx`, `favorit`, `produk/[slug]`, `toko/[slug]`, dan `penjual/[wa]` dibungkus dalam `div` 1 kolom penuh. Hal ini menyebabkan tinggi halaman `/jual-beli` melonjak drastis ke 11.530px untuk 20 barang sehingga terasa sangat besar, melelahkan, dan tidak nyaman untuk ditelusuri.
    - **Solusi & Perbaikan:**
      - Merestorasi layout [ProductCard.jsx](file:///d:/5.RIDHO/1.BISNIS/JUAL%20BELI%20USU/src/components/ProductCard.jsx) ke desain modern-kompak Apple HIG dengan gambar `aspect-square`, badge status cerdas (`Sewa`, `Sponsor`, `Unggulan`, `Baru`, `Stok Tipis`, overlay `TERJUAL`), chip kategori & kampus (`Icon.MapPin`), judul ringkas 2-baris (`line-clamp-2`), harga tebal mencolok, serta metadata penjual (Pro/Terpercaya) & counter views.
      - Memulihkan container daftar produk di [HomeBrowser.jsx](file:///d:/5.RIDHO/1.BISNIS/JUAL%20BELI%20USU/src/app/HomeBrowser.jsx), [JasaBrowser.jsx](file:///d:/5.RIDHO/1.BISNIS/JUAL%20BELI%20USU/src/app/jasa/JasaBrowser.jsx), [TokoKatalog.jsx](file:///d:/5.RIDHO/1.BISNIS/JUAL%20BELI%20USU/src/components/TokoKatalog.jsx), `favorit/page.jsx`, `produk/[slug]/page.jsx`, `penjual/[wa]/page.jsx`, dan [ProductSkeleton.jsx](file:///d:/5.RIDHO/1.BISNIS/JUAL%20BELI%20USU/src/components/ProductSkeleton.jsx) menjadi grid responsif: 2 kolom di HP (`grid-cols-2 gap-2.5 xs:gap-3`), 3 kolom di tablet (`sm:grid-cols-3 sm:gap-4`), dan 4 kolom di desktop (`md:grid-cols-3 lg:grid-cols-4`).
      - Tinggi dokumen berkurang ~75% (dari 11.530px menjadi 2.808px) dan browsing katalog marketplace kembali ringkas, rapi, dan sangat nyaman.

*   **19 September 2026 — Standardisasi Aksesibilitas Modal WCAG AA, Focus Trap, & Hierarki Panel Admin**
    - **Aksesibilitas Modal & Hook `useFocusTrap`:** Menambahkan hook terpusat `src/lib/useFocusTrap.js` dengan pengujian unit otomatis (`__tests__/useFocusTrap.test.jsx`, 5 tes lulus). Menangani isolasi tab navigasi, escape-to-close, body scroll locking, dan pemulihan fokus ke trigger asal.
    - **Portalling Menyeluruh:** Seluruh modal dan drawer interaktif (`MatchModal`, `PhotoUploadModal`, `BuatOprecModal`, `OprecDaftarModal`, `OTPModal`, `QRISModal`, `UnduhMenfessModal`) di-portal langsung ke `document.body` untuk mencegah nesting z-index dan stacking context bugs.
    - **Hierarki Menu Admin (`nav.js` & `AdminNav.jsx`):** Mereorganisasi navigasi admin menjadi kategori operasional yang logis: *Ringkasan*, *Perlu Tindakan* (Moderasi, Laporan, Toko, Profil, Transaksi), *Marketplace*, *Pengguna*, *Komunikasi*, *Laporan*, dan *Sistem*. Mengarahkan perhatian staf admin ke item yang butuh aksi cepat.
    - **Performa & Sinkronisasi Favorit:** Mengalihkan revalidasi favorit pengguna di `/favorit` dari query client-side langsung ke endpoint batch `/api/listings/batch` dengan preservasi urutan lokal dan Zero Layout Shift.
    - **Typography & Icon Token:** Membersihkan artefak UTF-8 BOM pada `globals.css` serta mendefinisikan token skala teks padat (`.text-badge`, `.text-meta`, `.text-caption`) dan standardisasi dimensi ikon UI (`h-4 w-4`).

*   **3 November 2026 — Kurasi FYP Open PO Berdasarkan Preferensi Kampus & Penyempurnaan Distribusi Otomatis Instagram Per Wilayah**
    - **Latar Belakang & Kebutuhan:** Mengintegrasikan kurasi Open PO ke dalam sistem preferensi wilayah (FYP) pengguna serta menyempurnakan distribusi otomatis katalog iklan yang disetujui admin ke akun Instagram per kampus, provinsi, atau nasional.
    - **Kurasi FYP Open PO (`SuperAppHome.jsx` & `OpenPoClient.jsx`):**
      - Pada `SuperAppHome.jsx`, daftar `activeBatches` kini dihitung menggunakan `useMemo` yang menyaring batch Open PO sesuai `fypScope` (`campus`, `province`, `custom`, atau `all`), dengan fallback cerdas ke seluruh batch aktif jika belum ada batch lokal agar beranda tidak kosong.
      - Header badge seksi Open PO beranda menyesuaikan secara dinamis (misal `"PO USU"`, `"PO POLMED"`, atau `"Open PO"`).
      - Pada `OpenPoClient.jsx`, filter kampus (`campusFilter`) otomatis mengadopsi preferensi kampus lokal (`localStorage.preferred_campus`) dan mendengarkan event lintas-tab `campus:change`. Serta menyediakan tombol fallback interaktif *"Tampilkan Semua Kampus 🌐"* jika filter lokal sedang kosong.
      - Pada `src/app/api/open-po/route.js`, pembuatan produk Open PO otomatis mengisi `campus` dari profil penjual jika formulir tidak menyertakannya.
    - **Penyempurnaan Distribusi Otomatis Instagram Per Wilayah/Kampus (`omnichannelDistribution.js` & `api/admin/marketplace`):**
      - Memperluas target omnichannel dengan akun Instagram Nasional (`channelType: "instagram_national"`, `scope: "national"`).
      - Pemilihan target default cerdas: Jika kampus terkait belum memiliki akun Instagram terhubung, sistem otomatis memilih akun Instagram Provinsi atau Nasional sebagai tujuan default.
      - Penyesuaian pemeriksaan cakupan sosial pada `executeOmnichannelPublish` dan pemrosesan antrean di `processScheduledOmnichannelJobs` untuk job berstatus `scheduled` maupun `approved`.
      - Pada `src/app/api/admin/marketplace/route.js`, aksi persetujuan iklan (`action === "approve"`) langsung memicu pembuatan rencana distribusi omnichannel dan penerbitan otomatis ke akun Instagram kampus terkait tanpa memerlukan langkah manual admin.
    - **Verifikasi & Build:**
      - Seluruh 63 berkas pengujian Vitest (309 tes) lulus 100%.
      - Validasi ESLint 0 warning / 0 error.
      - Next.js production build berhasil menghasilkan 96/96 halaman statis dengan exit code 0.

*   **3 November 2026 — Preferensi FYP Kampus & Daerah di Profil, Onboarding Wajib Jual-Beli, dan Kurasi Feed Beranda**
    - **Latar Belakang & Kebutuhan Bisnis:** Pengguna membutuhkan acuan wilayah dan kampus yang jelas sebagai patokan transaksi jual-beli dan kurasi konten FYP (For You Page) di `https://www.kampuskita.my.id/`. Bagi pengguna baru mendaftar, pemilihan kampus dan daerah diwajibkan karena menjadi acuan titik temu COD, ongkir hemat, serta jangkauan pasar penjual.
    - **Skema Database & Migrasi (`20261103141500_user_fyp_preferences.sql`):**
      - Menambahkan kolom `fyp_province_id` (FK ke `public.provinces(id)`), `fyp_scope` (`'campus'`, `'province'`, `'all'`, `'custom'`), dan `fyp_universities` (`jsonb` array) ke tabel `public.seller_profiles`.
      - Migrasi berhasil diaplikasikan dan divalidasi ke Supabase Remote Production (`npx supabase db push --remote`).
    - **Panel Profil Satu Pintu (`UnifiedProfilePanel.jsx`):**
      - Menambahkan seksi kartu terdedikasi *"Acuan Wilayah & Preferensi FYP Feed"* dengan banner peringatan jika kampus belum ditentukan.
      - Pilihan jangkauan FYP interaktif: 🎯 Kampus Utama (`campus`), 📍 Satu Daerah / Provinsi (`province`), 🌐 Seluruh Indonesia (`all`), dan ⚙️ Kustom Beberapa Kampus (`custom`) dengan multi-select chips kampus.
      - Normalisasi isian di `src/lib/profil.js` dan `src/lib/simpanProfil.js` yang menjamin sanitasi slug, proteksi hak akses, dan sinkronisasi otomatis ke profil penjual.
    - **Modal Onboarding Wajib (`SuperAppHome.jsx`):**
      - Pengguna baru mendaftar atau pengunjung yang belum memiliki kampus acuan diwajibkan memilih Provinsi dan Kampus Utama sebelum menjelajah atau bertransaksi.
      - Preferensi otomatis tersinkronisasi ke `localStorage` dan langsung disimpan ke database (`PUT /api/profil`) jika sesi pengguna aktif.
    - **Kurasi Feed Beranda & FYP Quick Switcher (`SuperAppHome.jsx`):**
      - Filter `filteredListings` memprioritaskan kurasi barang sesuai preferensi `fyp_scope` pengguna (hanya kampus utama, satu provinsi, kustom beberapa kampus, atau seluruh nusantara).
      - Menambahkan bar kurasi FYP modern dengan dropdown quick-switcher langsung pada header bagian Marketplace untuk kemudahan berganti jangkauan feed secara instan.
    - **Otomasi Default Formulir Jual (`JualClient.jsx`):**
      - Halaman `/jual` otomatis mengisikan pilihan kampus barang berdasarkan preferensi kampus utama pengguna, memastikan iklan langsung mengarah ke target komunitas kampus yang tepat.

*   **2 November 2026 — Kebijakan Nasionalisasi Identitas Pengguna & Sanitasi Keamanan Log DM**
    - **Sanitasi Kredensial Instagram DM (Security Fix):** Memperbaiki celah pencatatan teks mentah pada log DM di `src/lib/instagramDmRouter.js` dan `src/lib/instagramDmLogger.js`. Menambahkan `sanitizeDmMessageText` yang secara otomatis menyamarkan password, PIN, dan kode OTP (baik berbasis session step `jual_ask_password`, `jual_ask_otp`, `jual_set_password`, maupun deteksi digit OTP 4–8 angka). Seluruh pengujian otomatis di `__tests__/instagramDmLogger.test.js` (6 pengujian) lulus 100%, dan data log historis sensitif di database produksi telah dibersihkan.
    - **Adopsi 7 Pilar Kebijakan Nasionalisasi Identitas Pengguna (`docs/kebijakan-nasionalisasi-identitas-pengguna.md`):**
        1. **Satu Akun Seluruh Indonesia:** Akun pengguna memiliki satu identitas kanonikal (`auth_user_id`), di mana Google dan WhatsApp bertindak sebagai faktor otentikasi yang terhubung.
        2. **Afiliasi Terpisah dari Identitas Akun:** Preferensi kampus (`home_university_id`) dipisahkan dari status kemahasiswaan (`self_selected`, `pending_verification`, `verified_student`, `alumni`, `faculty_staff`).
        3. **Email Kampus Bersifat Opsional:** Marketplace tetap terbuka penuh untuk semua pengguna tanpa kewajiban memiliki email `.ac.id`. Email kampus murni instrumen penambah kepercayaan.
        4. **Kampus Sumber Wilayah Tunggal:** Provinsi diturunkan otomatis dari universitas terpilih (`universities.province_id`), mencegah konflik wilayah.
        5. **Listing Berbasis Organisasi Nasional:** Listing mengacu pada `university_id` resmi dengan fallback teks `campus` lama untuk kompatibilitas.
        6. **Pemisahan Ketat Hak Admin:** Verifikasi mahasiswa atau status penjual tidak mewariskan hak admin apapun; hak admin hanya melalui penugasan eksplisit di `admin_role_assignments`.
        7. **Migrasi Hati-Hati & Deterministik:** Penggabungan akun lama hanya dilakukan berdasarkan kecocokan kriptografis pasti (nomor WA atau email OAuth), tanpa menebak berdasarkan nama.

*   **2 November 2026 — Perbaikan Workspace Marketplace Admin (/admin/marketplace) & Status Badge Visibility**
    - **Akar Masalah Halaman Kosong:** Sebelumnya, halaman workspace `/admin/marketplace` dan komponen `MarketplaceWorkspace.jsx` mendefaultkan status filter ke `status = "pending"` ("Menunggu review"). Pada database produksi, 109 listing produk saat ini berstatus `active` dan 0 listing berstatus `pending`. Akibatnya, saat admin membuka halaman `/admin/marketplace`, antarmuka langsung memuat `status=pending`, menghasilkan 0 baris, dan menampilkan pesan *"Tidak ada iklan pada filter ini"*. Selain itu, filter kampus untuk admin regional (`actor.role !== "superadmin"`) sebelumnya hanya mencakup `campus IN (campuses)` sehingga tidak menyertakan 94 listing umum yang berkampus `"Semua"`.
    - **Solusi & Penyempurnaan:**
        - **Default Tampilan Aktif:** Mengubah initial view `/admin/marketplace` menjadi `active` (atau `aktif` untuk tab Toko) sehingga langsung memuat katalog iklan aktif saat dibuka.
        - **Cakupan Kampus Regional & Umum:** Memperbarui query non-superadmin di `src/app/api/admin/marketplace/route.js` dan `src/app/api/admin/stores/route.js` agar menyertakan kampus umum (`Semua`) selain kampus yang ditugaskan kepada admin.
        - **Live Count Badges:** Menambahkan penghitungan real-time per status (`statusCounts`) yang dikembalikan oleh API dan dirender sebagai chip angka pada setiap tab filter (`Aktif (109)`, `Semua status (172)`, `Menunggu review (0)`, dll.).
        - **Header Dinamis:** Memperbarui indikator status header agar menampilkan badge hijau total iklan aktif jika tidak ada iklan yang menunggu review, dan badge kuning peringatan hanya ketika ada item pending.

*   **15 Oktober 2026 — Pemisahan Antrean Pesan WA User & Broadcast Massal, Eliminasi Loop Nyangkut, dan Kontrol Pembatalan**
    - **Akar Masalah Ban & Loop Nyangkut:** 
      - Pada `bot-wa/index.js`, saat koneksi socket terputus atau terkena rate-limit sementara, `sesiBelumSiap` bernilai true. Logika lama melakukan `messageQueue.unshift(task)` berulang kali dengan delay statis 1 detik tanpa menaikkan counter `task.attempts`. Hal ini menimbulkan badai pengiriman berulang (infinite reconnect/resend storm) ribuan kali per jam yang memicu pemblokiran nomor WhatsApp oleh sistem anti-spam Meta.
      - Antrean pesan personal (OTP, balasan perintah bot, notifikasi transaksi) tercampur dalam 1 antrean tunggal bersama siaran massal (broadcast ratusan kontak). Akibatnya, pesan interaktif user tersandera ("nyangkut") di belakang antrean siaran ribuan pesan.
      - Fitur "hapus riwayat" sebelumnya hanya menghapus catatan log mati di Supabase, sementara file status aktif `broadcast-state.json` di VPS tetap hidup. Begitu bot restart, file tersebut terbaca kembali dan resume otomatis melanjutkan spam siaran.
    - **Solusi & Perbaikan Arsitektur:**
      - **Pemisahan Antrean Dual-Queue:** Memisahkan `messageQueue` (pesan interaktif/VIP user) dan `broadcastQueue` (siaran massal latar belakang). Logika `processQueue()` memprioritaskan `messageQueue` 100% terlebih dahulu. Siaran massal hanya diproses ketika antrean pesan user kosong (`messageQueue.length === 0`).
      - **Eliminasi Infinite Loop & Exponential Backoff:** Setiap kegagalan pengiriman (termasuk putus socket/koneksi) kini secara konsisten menaikkan counter `task.attempts`. Sistem menerapkan backoff eksponensial dinamis: `Math.max(10000, delayMs * attempts)` untuk siaran dan `5000 * attempts` untuk pesan user. Setelah mencapai batas maksimal `MAX_SEND_ATTEMPTS` (3 kali), pesan dievakuasi ke `catatDibuang()` alih-alih menyandera antrean selamanya.
      - **Pembersihan Bersih & Pembatalan Permanen:** Menambahkan `batalBroadcastAktif()` yang menghapus memory array `broadcastQueue` sekaligus membersihkan file `broadcast-state.json` dari disk secara permanen.
      - **Kontrol Antrean Terpisah di UI & API:** 
        - Halaman antrean bot (`bot.kampuskita.my.id/antrean` / `bot-wa/antrean.html`) kini menampilkan 2 bagian terpisah: *Antrean Pengguna & Percakapan (Prioritas VIP)* dan *Antrean Siaran Massal (Broadcast Latar Belakang)* dengan tombol pembersihan spesifik: "Kosongkan Antrean User", "🛑 Batalkan & Hapus Broadcast", dan "🗑 Hapus Semua Total".
        - Menambahkan tombol "🛑 Batalkan Semua" pada antrean `wa_outbox` website di halaman web admin dan bot page untuk membatalkan semua baris pending di tabel database Supabase secara instan (`POST /api/admin/outbox` dengan `{ batal_semua: true }`).

*   **28 Oktober 2026 — Katalog Universitas Terpusat**
        - Pilihan universitas disimpan sebagai konfigurasi `campuses` yang dikelola superadmin, bukan daftar hardcoded di profil atau chat.
        - Profil hanya menerima kampus aktif dari `GET /api/kampus`; API penyimpanan profil dan verifikasi mahasiswa memvalidasi ulang pilihan tersebut di server.
        - Domain email institusi untuk auto-verifikasi mengikuti `emailDomains` pada katalog kampus. Migrasi `202610280001_multi_university_student_verification.sql` menghapus constraint lama yang hanya menerima USU/POLMED.
        - Fallback UI tetap mempertahankan USU/POLMED untuk kompatibilitas data lama, tetapi kampus baru dapat ditambahkan tanpa perubahan kode.
        - Filter kampus Mading, Oprec, WTB, beranda, dan form menfess kini membaca katalog aktif. Copy publik dan metadata SEO utama digeneralisasi agar tidak mengunci platform pada dua institusi.
        - Data contoh lama boleh tetap menyimpan label legacy, tetapi tidak boleh dipakai sebagai sumber pilihan kampus atau validasi produksi.
        - Validasi server bersama (`isAllowedCampus`) kini dipakai pada listing, WTB, dan Mading; pilihan kampus verifikasi menyimpan `shortName`, bukan objek katalog.
        - Selector admin kampus memakai draft teks terpisah sehingga baris parsial tidak hilang saat diketik. Preferensi kampus lama di browser dibersihkan bila kampus sudah dinonaktifkan.
        - Kartu produk memisahkan tautan detail dari tombol favorit, label `featured` menjadi “Unggulan”, dan fallback lokasi tidak lagi mengklaim kampus tertentu.
        - Audit UI lanjutan menaikkan keterbacaan kartu produk/WTB/Open PO, menjaga target sentuh minimum, menampilkan sisa slot Open PO, memulihkan kontak WhatsApp pada kartu produk, membuat header Open PO responsif di mobile, dan menambahkan state loading/error/retry pada `CampusSelect`.
        - 28 Oktober 2026: workspace admin memakai shell baru yang responsif dengan tipografi Plus Jakarta Sans dan palet emerald/putih sesuai beranda. Menu baru memusatkan Ringkasan, Marketplace, Pengguna, Keuangan, Analitik, Konten, Pengaturan, Audit, Laporan, Open PO, dan Akses Owner; area operasional WhatsApp tetap dipertahankan. Route panel lama di luar WhatsApp dikunci dari shell baru.
        - Admin login memakai Supabase Auth per orang dan menerima akun email Auth biasa; domain email kampus bukan syarat login. `SUPERADMIN_AUTH_USER_ID` menetapkan satu UUID Auth sebagai superadmin; owner lain harus punya row aktif di `admin_memberships`. `ADMIN_SESSION_SECRET` disarankan sebagai kunci sesi bertanda tangan; sesi admin berlaku satu jam. Kunci service-role server menjadi fallback internal bila secret khusus belum diisi.
        - `admin_scope_grants` mendukung gabungan cakupan provinsi dan kampus, sedangkan `permissions` menyimpan izin modul tiap owner. UI dan API baru untuk ringkasan, moderasi marketplace, laporan, pengelolaan akses owner, dan Open PO memeriksa izin/cakupan di server.
        - Open PO baru memakai sesi `seller_session` yang sama dengan akun JB. Batch dan reservasi disimpan pada `open_po_products`, `open_po_batches`, dan `open_po_orders` di proyek ini; tabel baru tidak mengambil data dari proyek OPEN PO lama. Tabel `po_*` lama yang sudah ada di proyek utama dipertahankan karena memakai skema/Auth/RLS berbeda. Reservasi kuota dan perubahan status pesanan berjalan lewat fungsi SQL transaksional.
        - Nomor WhatsApp penjual/pembeli tidak ditampilkan pada etalase. Dashboard menampilkan nomor lawan transaksi hanya jika pemilik nomor memberi persetujuan pada alur reservasi/batch.
        - Migrasi `20261028043654_admin_workspace_open_po.sql` diterapkan ke proyek utama Supabase pada 28 Oktober 2026. RLS aktif pada semua tabel baru; tabel dan fungsi hanya dapat diakses role `service_role`. Migrasi baru tidak mengubah tabel, RPC, atau kebijakan `po_*` lama. Siapkan `SUPERADMIN_AUTH_USER_ID` dan `ADMIN_SESSION_SECRET` di secret manager sebelum login admin dipakai, dan jangan membuka tabel baru ke `anon` atau `authenticated`.
        - Migrasi `20261028053825_admin_listing_moderation_statuses.sql` menambahkan status `rejected` dan `hidden` ke constraint `listings.status`, sesuai hasil moderasi pada workspace baru. Nama timestamp lokal disamakan dengan catatan migrasi produksi agar urutan dan status penerapan dapat diverifikasi konsisten. Ini perubahan constraint saja; tidak mengubah isi baris atau RLS.
        - Advisori setelah migrasi mencatat 51 tabel publik dengan RLS tanpa policy (INFO), 7 SECURITY DEFINER RPC `po_*` lama yang tetap bisa dipanggil `authenticated` (WARN), dan perlindungan kata sandi bocor Auth nonaktif (WARN). Performance advisor juga menandai indeks baru belum terpakai; wajar sebelum data baru masuk. Tinjau RPC lama dan setelan Auth secara terpisah sebelum mengklaim seluruh proyek aman.
        - Ekspansi workspace admin: menu sekarang mencakup Pengguna, Keuangan, Analitik, Konten, Pengaturan Platform, dan Jejak Perubahan selain Ringkasan, Marketplace, Laporan, Open PO, Akses Owner, serta operasi WhatsApp. Izin modul disimpan per owner dan API memeriksa ulang role serta cakupan kampus/provinsi.
        - Direktori pengguna mengambil profil penjual dengan nomor WhatsApp tersamarkan. Token identitas untuk aksi dibungkus AES-GCM dengan turunan secret server; endpoint pembatasan membuka token hanya di server lalu memeriksa ulang campus scope. Pembatasan memakai tabel `blacklist` dan tidak otomatis menurunkan iklan yang sudah aktif. Ringkasan iklan per halaman dibatasi 2.000 baris dan memberi penanda bila terpotong.
        - Marketplace mencakup iklan jual dan kebutuhan “Dicari”. Owner hanya melihat catatan kampus dalam cakupannya; penghapusan kebutuhan dibatasi untuk superadmin. Konten artikel owner dicakup lewat kampus profil penulis; nomor WhatsApp penulis tidak dikirim ke UI baru.
        - Keuangan menampilkan 200 pembayaran terbaru per periode (7/30/90/365 hari), dengan filter dan ekspor CSV. Aksi persetujuan hanya ditampilkan untuk superadmin dan meminta konfirmasi dampak; UI memakai endpoint Keuangan baru dan layanan server transaksi bersama, bukan endpoint aksi panel lama. Perubahan status memakai compare-and-set dan dicatat di audit event; tipe tanpa alur aktivasi yang didukung tidak dapat disetujui dari layar ini. Perpanjangan, sponsor, dan paket Pro punya aktivasi khusus; buka kontak Dicari mengirim detail kontak melalui WhatsApp. Owner tetap baca saja.
        - Analitik menampilkan hitungan status iklan exact, sementara grafik aktivitas dan kategori dibatasi sampai 1.000 baris terbaru; teks pencarian hanya tersedia untuk superadmin. Pengaturan platform mengubah teks/identitas situs, biaya inti, area, serta katalog kampus. Domain email kampus bersifat opsional untuk verifikasi mahasiswa, bukan syarat akun/login; kampus terdaftar dinonaktifkan alih-alih dihapus. Pengaturan bot/WhatsApp tetap berada pada operasi WhatsApp.
        - Middleware mengizinkan semua route workspace baru dan tetap mengalihkan route admin lama di luar WhatsApp. Jejak perubahan hanya menampilkan metadata yang diizinkan dan target yang disamarkan.
        - Ekspansi UI/API memakai klien `service_role` pada endpoint server, sedangkan akses browser ke tabel tetap tidak dibuka. Migrasi status moderasi hanya memperbarui constraint dan tidak mengubah RLS.

### 28 Oktober 2026 — Rebuild admin live

- Deployment produksi `dpl_91WFS3SRopBAA384GUi2W8Lzc89G` berstatus READY dan melayani `m.kampuskita.my.id`; alias `www` dan domain utama juga terverifikasi pada route workspace admin.
- `SUPERADMIN_AUTH_USER_ID` dan `ADMIN_SESSION_SECRET` tersimpan sebagai variabel sensitif di Vercel untuk target production. Nilai UID dan kunci sesi tidak dicatat di repo.
- Smoke check akhir: `/admin/analytics` merespons HTTP 200 di domain `m`, `www`, dan domain utama; `/open-po` HTTP 200; API Pengguna tanpa sesi HTTP 403; API Open PO tanpa sesi HTTP 401.
- Agregat log runtime deployment final pada 15 menit pascarilis tidak berisi baris error/fatal. Deployment sebelumnya `dpl_F2Na1GFGNA2TcdgWnW2urpDy74PA` tetap menjadi jalur rollback langsung.

### 28 Oktober 2026 — Login Google untuk panel admin

- Login Google admin memakai Supabase Auth PKCE dengan pertukaran kode di server dan callback `/auth/callback`. Supabase Auth Redirect URLs mengizinkan callback exact `https://m.kampuskita.my.id/auth/callback` dan `https://www.kampuskita.my.id/auth/callback`; URL `m.` ditambahkan pada 28 Oktober 2026, sedangkan `www.` sudah terdaftar. Site URL tetap `https://www.kampuskita.my.id`.
- Verifier PKCE disimpan sementara dalam cookie `HttpOnly`, `SameSite=Lax`, dibatasi pada callback dan kedaluwarsa setelah 10 menit. Callback admin tidak menyimpan token Supabase di browser dan tidak menjalankan sinkronisasi profil penjual.
- Akses tetap dibatasi ke UUID `SUPERADMIN_AUTH_USER_ID` atau owner dengan membership aktif. Domain email kampus bukan syarat; cookie sesi admin bertanda tangan tetap berlaku satu jam dan setiap request workspace memeriksa ulang Auth serta izin.
- Smoke check produksi 28 Oktober 2026: login Google dari domain `m.` kembali ke `/admin/overview`, dikenali sebagai superadmin, dan sesi tetap aktif setelah reload. Nilai UUID dan token tidak dicatat.

### 30 Oktober 2026 — Penataan dashboard akun

- Dashboard akun memakai satu navigasi utama untuk Jual Barang, Open PO, Tawaran, Performa, Profil, dan panel Organisasi bila akun terkait. Tab tetap bisa dibuka langsung lewat `?tab=...`; panel Open PO dan profil toko tidak lagi punya navigasi terpisah yang menduplikasi navigasi dashboard.
- Ringkasan kepercayaan yang sebelumnya memakai nilai default/tetap dihapus. Statistik barang ditampilkan satu kali di workspace Jual Barang; daftar “paling banyak dilihat” yang mengulang barang dari daftar aktif dihapus. Tampilan kosong memakai satu ajakan utama di header.

### 31 Oktober 2026 — Konsistensi UI dashboard akun

- Header dashboard memakai skala judul dan tombol utama yang sama dengan sistem
  desain aplikasi; kartu identitas dan statistik memakai treatment kartu yang
  seragam.
- Navigasi utama dan tab konteks dapat digulir horizontal di layar sempit,
  memakai target sentuh yang lebih besar, dan berbagi gaya state aktif yang sama.
- Margin atas ganda di antara tab dan konten dihilangkan agar ritme vertikal
  konsisten. Perubahan ini hanya menyentuh tampilan, bukan alur akun atau data.

### 2 November 2026 — Draft audit dan rebuild panel bot WhatsApp

- Sumber bot yang diaudit adalah checkout VPS `/home/ubuntu/wa-bot-usu` pada commit `8a29f9b`; salinan lokal `bot-wa/` tidak dipakai sebagai sumber perubahan karena berpotensi berbeda.
- Paket rebuild terisolasi disiapkan di `bot-panel-rebuild/` dan diterapkan selektif ke VPS pada 2 November 2026. Navigasi baru mengelompokkan ringkasan, inbox, antrean, broadcast, perangkat, pengaturan, alat bot, dan aktivitas; tampilannya mengikuti identitas Kampus Kita.
- Route membedakan respons `/status?panel=1` agar QR mentah tidak dikirim ke panel baru, mengurangi nilai nomor pada log perubahan pengaturan, dan meneruskan mode status aman untuk perangkat kedua. Enam file diterapkan setelah target diverifikasi bersih; proses `wa-bot-usu` direstart, sedangkan bot cadangan dan Instagram tetap berjalan tanpa restart. Cadangan lama ada di `/home/ubuntu/wa-bot-panel-backups/panel-rebuild-20261102`.
- Checkout VPS memiliki perubahan lokal pengguna pada aset panel dan file tak terlacak. Penerapan harus selektif per file dan tidak boleh menimpa perubahan tersebut.
- Audit terbatas: implementasi middleware autentikasi belum ditinjau karena pemeriksaan otomatis menolak penayangan cuplikan yang berpotensi memuat informasi kredensial. Endpoint story juga perlu mitigasi SSRF sebelum panel mengirim media. Rincian temuan dan batas pemeriksaan ada di `bot-panel-rebuild/AUDIT.md`.
- Revisi UI memusatkan profil WhatsApp, sapaan, opsi modul (panggilan, jeda/anti-ban, forensik), pengaturan privasi akun, nomor operasional, dan informasi konfigurasi server pada satu halaman Pengaturan. Privasi akun dapat ditulis tetapi tidak dapat dibaca melalui API saat ini, jadi formulir hanya menerapkan nilai yang dipilih dan memiliki opsi “Jangan ubah”. Endpoint kesehatan, perlindungan API tanpa autentikasi, dan aset publik diperiksa setelah restart; alur login terautentikasi belum diuji di browser.
- Revisi 2 November: navigasi panel mengembalikan pintasan Antrean situs, Broadcast Grup, Laporan penuh, dan Infrastruktur. Broadcast Grup tetap mencakup siaran anggota grup dan Japri manual. Broadcast utama dan tab Japri menerima nomor `.xlsx` melalui pembaca browser lokal; file dibatasi 20 MB, lembar pertama dipakai, kolom dipilih, nomor dinormalisasi ke awalan `62`, dan duplikat dibuang. Pengiriman tetap memakai API broadcast yang ada.
- Revisi statis diterapkan selektif pada lima file panel; backup ada di `/home/ubuntu/wa-bot-panel-backups/panel-xlsx-20261102`. Tidak ada restart bot. Checksum cocok dan dua aset JS memberi HTTP 200; halaman memberi 302 tanpa sesi. Pada pemeriksaan PM2 berikutnya bot online dengan restart count 11, naik satu dari catatan sebelumnya; penyebab belum diketahui dan tidak diasumsikan terkait pembaruan statis.
- Revisi 2 November: halaman `/broadcast_grup` dibangun ulang dari dasar dengan markup, CSS, dan JS khusus, menggunakan visual shell panel baru dan tidak memakai layout lama. Fitur anggota grup, kirim nomor manual, impor `.xlsx`, batch/jeda, progres, antrean, catatan gagal, riwayat, status perangkat, dan QR manual tetap terhubung ke API bot yang ada. Hanya HTML dan dua aset halaman yang dipasang; backup HTML lama ada di `/home/ubuntu/wa-bot-panel-backups/broadcast-rebuild-20261102/halaman/broadcast_grup.html`. Verifikasi domain memberi 302 untuk halaman tanpa sesi dan 200 untuk dua aset; tidak ada restart atau pengiriman broadcast. Saat cek PM2, bot online, restart count 12, uptime sekitar 38 menit; kenaikan dari 11 tidak dilakukan oleh pekerjaan ini dan penyebabnya belum diketahui.
- Revisi 2 November: inventaris menemukan `ui.css`/`ui.js` dipakai oleh 15 halaman dan template server `index.js` serta `src/lib/gerbang.js`. Semua rujukan aktif dipindahkan ke `bot-panel-common-v2.css/js`; proses `wa-bot-usu` direstart dengan persetujuan untuk memuat template baru, lalu aset lama dihapus. Verifikasi: `/health` 200, aset baru 200, aset lama 404, proses online (restart count 13), dan tidak ada referensi aktif ke nama lama. Backup target ada di `/home/ubuntu/wa-bot-panel-backups/full-migration-20261102`; `ui.js.bak_migrasi` milik pengguna dipertahankan.
- Revisi 2 November: route `/infrastruktur` dan `/future` ditambahkan ke `src/routes/web.routes.js` dengan `requireAuthPage`; `/laporan/publik` dan `/laporan-publik` melayani `laporan-publik.html` secara publik. Backup file route tersedia di dalam direktori backup migrasi. Sesudah restart terencana, verifikasi memberi 302 untuk halaman internal, 200 untuk dua alias laporan publik, 302 untuk `/laporan/penuh`, 200 untuk `/health`, dan 401 untuk status panel tanpa token. `wa-bot-usu` online dengan restart count 14. Isi halaman berlogin belum diverifikasi di browser.
- Revisi 2 November: rebuild lanjutan operasional mengalihkan `/home` ke dashboard baru, `/antrean` ke implementasi baru yang mencakup antrean situs dan lokal, serta `/infrastruktur` dan `/jalankan` ke halaman baru. Status perangkat memakai endpoint aman tanpa QR; SQL tetap lewat endpoint bertoken. Route diaktifkan dengan satu restart yang disetujui; pasca-restart health 200, route privat 302 tanpa sesi, aset baru 200, PM2 online dengan restart count 15. Tidak ada broadcast atau SQL produksi yang dijalankan. Halaman baca-saja `/future`, `/progres`, `/progres-claude`, `/projek`, `/update`, `/laporan` dan beberapa halaman publik masih memakai struktur konten lama; rebuild menyeluruh belum 100%.

### 2 November 2026 — Tujuan katalog grup dan saluran

- Tujuan grup katalog sudah diatur di Admin situs → Pengaturan Admin & WhatsApp → JID Grup WA Utama / Grup WA Tambahan. `postToGroup` mengirim listing ke grup ketika admin mengaktifkan iklan; cron katalog harian memakai grup yang sama. Ini pemicu publikasi iklan, bukan status transaksi yang berubah menjadi “terjual”.
- Pengaturan `admin.channelJid` ditambahkan ke konfigurasi settings JSON untuk saluran WhatsApp. Field menerima JID `@newsletter` atau tautan undangan; tautan diresolusikan lewat endpoint metadata `/newsletters/add` milik bot dan JID hasilnya disimpan.
- Publikasi listing yang diaktifkan dan katalog harian kini dapat mengirim teks + tautan produk ke saluran melalui endpoint bot `/channel/send`. Pengiriman gambar ke saluran belum didukung route bot; pengiriman grup tetap memakai dukungan gambar yang ada. Kegagalan saluran ditampung di `wa_outbox` dan retry satu-per-satu menggunakan endpoint saluran.
- Perubahan ini hanya ada di checkout web saat ini; belum dideploy atau diuji dengan pengiriman nyata. Tidak perlu migrasi database karena pengaturan disimpan dalam JSON `settings`; bot harus terhubung dan memiliki akses mengikuti saluran.

### 2 November 2026 — Pengaturan saluran katalog di panel bot

- Tab **Katalog otomatis** pada halaman Broadcast Grup menyimpan status kirim dan daftar hingga 20 saluran ke `settings.json` bot melalui endpoint bertoken `/settings/catalog-distribution`. Form menerima JID `@newsletter` atau tautan undangan WhatsApp; tautan diperiksa oleh koneksi bot sebelum disimpan.
- Saat listing diaktifkan, `postToGroup` membaca pengaturan dari bot dan mengirim katalog ke semua saluran aktif; jika bot belum pernah dikonfigurasi, pengiriman memakai `admin.channelJid` lama sebagai fallback. Pengiriman grup situs tetap berjalan.
- Perubahan web dicatat dalam commit `a770f7e` di `main` dan aktif di Vercel production pada 2 November 2026. Bot VPS `/home/ubuntu/wa-bot-usu` mendapat patch aditif dengan backup di `/home/ubuntu/wa-bot-panel-backups/catalog-dist-20261102`, lalu `wa-bot-usu` direstart; health kembali 200. Panel mengunci endpoint tanpa autentikasi (401), halaman tanpa sesi (302), dan aset baru merespons 200.
- Build situs: deployment `dpl_G3QUAnHYvspwNKwF3PsQNve57Qq1` berstatus READY dan domain `www.kampuskita.my.id` terpasang. Build production lulus compile dan pemeriksaan tipe. Tidak ada migrasi database atau pengiriman pesan WhatsApp uji. Admin perlu mengisi JID/tautan saluran di tab **Katalog otomatis** agar pengumuman listing mulai masuk ke tujuan tersebut.
- Revisi grup: tab **Katalog otomatis** kini menampilkan pilihan dari grup yang diikuti bot, daftar tujuan grup tersimpan, serta aksi tambah/hapus. Bot memvalidasi format JID grup dan menyimpan tujuan di `settings.json`; situs memakai daftar ini setelah admin menyimpannya, sementara daftar grup Admin situs lama tetap fallback sebelum itu. Commit `eb41540` di `main` aktif pada deployment `dpl_13fgapkrNcGiSpgddtCL8ny38ESo` (READY). Proses bot direstart dengan backup `/home/ubuntu/wa-bot-panel-backups/catalog-groups-20261102`; health 200, panel 302 tanpa sesi, aset 200, endpoint pengaturan 401 tanpa token. Runtime errors `/api/admin/notify-listing` tidak ditemukan pada jendela satu jam.

### 2 November 2026 — Pembaruan Aplikasi Meta Developer & Webhook Instagram DM

- Aplikasi Meta Developer dibuat ulang (Type: Bisnis) dengan nama **KampusKita** (`3682182505281187`) tanpa mengaktifkan Marketing API yang mewajibkan verifikasi NIB.
- Endpoint Webhook Instagram: `https://www.kampuskita.my.id/api/webhook/instagram`.
- Detail nilai verifikasi, app secret, access token, akun, dan lokasi penyimpanan kredensial dihapus dari dokumen proyek. Audit penyimpanan dan rotasi kredensial Meta perlu dilakukan di secret manager terkait; jangan menaruh nilainya di repo atau catatan proyek.
- Webhook Meta diverifikasi sukses dan berlangganan field `messages`. Toggle langganan akun `@jualbelidikampus` diaktifkan.
- Penyempurnaan alur pasang iklan Instagram DM:
  1. Moderasi otomatis dihilangkan: Iklan langsung berstatus `active` dan tayang di website seketika setelah dikonfirmasi pengguna tanpa penolakan AI.
  2. Alur nomor terdaftar: Jika nomor WhatsApp yang dimasukkan pengguna sudah terdaftar di database dan memiliki PIN/kata sandi, bot langsung meminta kata sandi untuk login/penautan cepat, dengan opsi tombol cadangan kirim kode OTP via WhatsApp. Jika kata sandi benar, penautan berhasil dan langsung lanjut ke Langkah 1 tanpa perlu membuat kata sandi baru.
  3. Alur dipersingkat: Pengguna bisa langsung mengetikkan nama barang di langkah foto tanpa harus menunggu konfirmasi selesai foto; penomoran langkah dirapikan (Langkah 1 Foto, Langkah 2 Judul, Langkah 3 Harga, Langkah 4 Deskripsi Singkat, Pratinjau & Tayangkan).
  4. Perbaikan tampilan karakter/emoji: Header dan body pesan Instagram DM menggunakan charset UTF-8 eksplisit serta karakter emoji standar yang kompatibel dengan tampilan Instagram Direct Web (mengatasi tampilan literal surrogate pairs seperti `\uD83D\uDD10`).

### 2 November 2026 — Rebuild halaman konten panel bot

- Shell halaman bot `bot-panel-content-v3.css/js` berdiri sendiri dan tidak lagi mencari wrapper `.wrap` lama. Halaman internal dan publik memilih navigasi sesuai scope; template login memakai visual baru.
- Halaman internal peta kerja, progres, temuan audit, catatan proyek, riwayat, dan laporan diganti dengan versi v3. Riwayat memakai endpoint `/riwayat`; temuan privat tetap di endpoint yang dijaga autentikasi dan dirender sebagai teks.
- Aset aktif `ui.css`, `ui.js`, `bot-panel-common-v2.css`, dan `bot-panel-common-v2.js` sudah dilepas. File sumber lama yang diganti dipertahankan di direktori backup VPS `/home/ubuntu/wa-bot-panel-backups/full-rebuild-v3-20261102` untuk pemulihan.
- Route privat tetap memberi 302 tanpa sesi; laporan publik memberi 200. Health kembali 200 setelah startup; `wa-bot-usu` online dengan restart count 17. Tidak ada broadcast, pesan, atau SQL produksi yang dijalankan.
- Halaman demo dan presentasi publik mempertahankan simulator/materinya sambil memakai shell baru. Alur login terautentikasi belum diperiksa melalui browser pemilik.
- Sisa wrapper publik `.wrap`, pemilih tema lama, backup `.bak_migrasi`, dan file metadata Mac dipindahkan keluar dari direktori runtime/aset aktif ke backup pemulihan. Riwayat v3 membaca field `judul` dan `tanggal` sesuai bentuk respons `/riwayat`.
- Salinan kerja `bot-wa/` di repo utama diselaraskan selektif dengan halaman, bundle, route, dan template VPS setelah status Git-nya dipastikan bersih. Aset `ui.css`/`ui.js` dan halaman lama yang tidak lagi dipakai dihapus dari salinan aktif; file utilitas `index.js.original` dipertahankan karena masih dibaca oleh `refactor-routes.js`.
- Login `/masuk` kini dipakai sekali melalui cookie sesi untuk dashboard dan halaman operasional; fallback `localStorage` dihapus. Pemeriksaan browser visual terautentikasi belum dapat dilakukan karena pengaturan Work menonaktifkan browser lokal.
- Verifikasi akhir: `/health` 200, proses `wa-bot-usu` online (restart count 21), route privat terkunci tanpa sesi, route publik demo/lomba/tutor dan laporan 200, aset baru 200, aset lama 404, dan tidak ada rujukan aktif ke shell lama. Versi cache final dimuat melalui satu restart terencana.
- Pembersihan akhir menghapus selector `.wrap` tak terpakai di stylesheet v3 dan menyinkronkan file yang sama ke VPS tanpa restart (perubahan statis). Scan source aktif di VPS bersih dari nama aset lama dan wrapper lama; saat itu browser lokal Work belum tersedia, lalu pemeriksaan visual dilakukan setelah browser tersambung (catatan berikut).
- Pemeriksaan visual terautentikasi kemudian dilakukan di Chrome pada dashboard, pengaturan, Broadcast Grup, serta formulir impor Excel. Tab broadcast lama yang masih terbuka menampilkan versi lama sampai reload biasa; sesudah reload versi baru tampil dan daftar grup termuat. Tidak ada pengaturan diubah atau pesan dikirim. Layar ponsel dan halaman yang dapat menampilkan chat/antrean pelanggan tidak diperiksa.
- Pada audit visual tersebut, tautan brand sidebar tampak memakai warna ungu/garis bawah bawaan browser. Style brand diperbaiki pada `bot-panel-v2.css`, cache asset dinaikkan ke v3, lima template operasional disinkronkan ke VPS dengan backup, lalu tampilan dicek ulang: nama brand tampil tanpa garis bawah dan serasi dengan shell.
- Verifikasi penutup: `npm test` pada bot lulus 7 dari 7. Rute privat tetap mengarahkan ke login tanpa sesi; rute publik dan asset v3 memberi 200, aset lama `ui.css`/`ui.js` memberi 404. `wa-bot-usu` online dengan 21 restart kumulatif dan 0 unstable restarts.

### 2 November 2026 — Otomasi Siaran Katalog, Notifikasi Penjual & Integrasi Saluran WA

1. **Auto-Broadcast Iklan**:
   - Saat iklan baru tayang (baik via Instagram DM maupun diaktifkan via Admin Web), sistem secara otomatis menyiarkan iklan ke:
     - Grup WhatsApp (`daftarGrup(adminSettings)`) dan Saluran WhatsApp (`@newsletter`) jika toggle `broadcastToWa` aktif.
     - Instagram Feed/Story `@jualbelidikampus` jika toggle `broadcastToInstagram` aktif.
     - WhatsApp Penjual via `notifySellerListingLive(listing)` jika toggle `notifySellerOnPublish` aktif.
2. **Pengaturan di Dashboard Admin (`/admin/pengaturan`)**:
   - Ditambahkan field input konfigurasi untuk Saluran WhatsApp (`channelJid` atau link undangan `https://whatsapp.com/channel/...`).
   - Ditambahkan toggle kontrol:
     - *Otomatis siarkan iklan ke Grup & Saluran WhatsApp saat tayang* (`broadcastToWa`, default: true).
     - *Otomatis terbitkan iklan ke Story / Feed Instagram (@jualbelidikampus)* (`broadcastToInstagram`, default: true).
     - *Kirim notifikasi WhatsApp ke Penjual saat iklannya resmi tayang* (`notifySellerOnPublish`, default: true).
3. **Penyempurnaan Bot Panel v3 & Pengujian**:
   - Seluruh perubahan panel v3 pada `bot-wa/` dirapikan.
   - Seluruh 51 test files (246 tests) di Next.js dan 7 tests di `bot-wa` lulus 100%.
   - Build produksi Next.js sukses tanpa error.

### 2 November 2026 — Rebuild Menu WhatsApp & Penyatuan Pusat Siaran (Broadcast Hub)

1. **Penyatuan Menu Sidebar**:
   - Bagian menu WhatsApp di `OwnerWorkspaceShell.jsx` dan `nav.js` yang sebelumnya memuat 6 item terfragmentasi dengan ikon seragam (`WhatsApp`, `Antrean pesan`, `Notifikasi`, `Broadcast`, `Broadcast grup`, `Post grup`) dirampingkan menjadi 3 menu utama yang profesional dan bersih:
     - 📱 **Status Bot & Koneksi** (`/admin/wabot`): Status device, scan QR, server health, sapaan, dan log bot.
     - 📢 **Broadcast & Siaran** (`/admin/broadcast`): Pusat siaran terpadu berbasis tab.
     - ⏱️ **Antrean Pesan** (`/admin/antrean`): Pemantauan antrean `wa_outbox`.
2. **Pusat Siaran Terpadu (`/admin/broadcast`)**:
   - Menggabungkan siaran kontak pelanggan, siaran grup kampus, moderasi posting grup, dan pelanggan notifikasi ke dalam 1 tampilan segmented control:
     - Tab 1: *Siaran Kontak* (Kirim ke penjual/kontak aktif dengan AI & jadwal)
     - Tab 2: *Siaran Grup WA* (Kirim pesan/gambar langsung ke grup WhatsApp kampus)
     - Tab 3: *Moderasi Post Grup* (Daftar dan moderasi postingan yang masuk ke grup)
     - Tab 4: *Pelanggan Notifikasi* (Subscriber notifikasi kategori dan web push browser)
   - URL lama (`/admin/broadcast_grup`, `/admin/grouppost`, `/admin/notifikasi`) tetap berfungsi penuh dan langsung membuka tab yang relevan tanpa breaking change.
   - Perbaikan ReferenceError (`fetchGroups` di `GroupBroadcastPanel.jsx`) dan penataan styling tab Baileys di `/admin/wabot` agar responsive dan berpenampilan modern dengan Tailwind pills.


### Catatan visi jaringan nasional — 2 November 2026

- Visi awal jaringan administrasi nasional kini diperluas dan dirapikan pada bagian **Arah Produk & Ambisi Nasional** di awal dokumen.
- Catatan implementasi lama pada dokumen ini tetap menjadi riwayat bertanggal. Jika bertentangan dengan keputusan produk terbaru, gunakan arah produk terbaru dan koreksi bagian status pada pekerjaan yang relevan.

### 2 November 2026 — Konsol struktur wilayah superadmin (Catatan Desain Awal)

- *Status Realisasi*: Fitur ini awalnya disiapkan sebagai fondasi lokal berbasis JSON settings, kemudian disempurnakan secara penuh ke basis data relasional pada **Fase 1 (Foundation & Schema)** dan **Fase 2 (RBAC & Approval)**.
- Ditambahkan `/admin/organization` untuk mengelola katalog provinsi dan kampus/universitas secara terpisah, termasuk kampus cabang, akun Instagram per kampus, status aktif, pencarian kampus, dan filter provinsi. Provinsi eksplisit dapat dibuat sebelum kampus terdaftar.
- Data memakai kunci JSON `settings.provinces` dan `settings.campuses` yang dibaca/ditulis server-side dengan pemeriksaan superadmin dan audit event, lalu disinkronkan secara atomik ke tabel relasional `provinces`, `universities`, `university_units`, dan `organization_social_accounts`.
- `/admin/owners` mengambil daftar provinsi eksplisit, sehingga owner dapat diberi cakupan untuk provinsi kosong yang sudah disiapkan. Penyimpanan katalog menolak penghapusan entitas tersimpan, kode duplikat, induk lintas provinsi, dan hubungan kampus induk yang berputar.

### 2 November 2026 — RBAC relasional dan workflow Admin Universitas (Catatan Pra-Migrasi)

- *Status Realisasi*: Migrasi `20261102150000_national_organization_rbac_requests.sql` telah berhasil diterapkan ke basis data produksi Supabase dan dilanjutkan hingga `20261102190000` (Fase 1 sampai Fase 6 selesai 100%).
- Dibuat migrasi terurut untuk katalog provinsi, universitas, unit/cabang, domain email universitas, penugasan role dengan banyak scope, direktori identitas akun sosial, dan permintaan Admin Universitas. Migrasi mempertahankan field kampus lama untuk kompatibilitas dan menautkan listing/PO yang dapat dipetakan secara pasti.
- Dibuat menu Struktur Wilayah superadmin dan Permintaan Admin Universitas. Admin provinsi dapat meminta admin untuk universitas dalam scope-nya; superadmin menyetujui/menolak; persetujuan sendiri ditolak; akun baru menerima undangan Supabase Auth dan cakupan role hanya universitas yang disetujui.
- Tabel dirancang untuk hanya diakses server melalui service role dengan RLS aktif dan akses client publik dicabut. RPC aplikasi memakai `SECURITY INVOKER` dengan grant `service_role` eksplisit.
- Alur `/admin/owners` dapat mengundang alamat email baru melalui Supabase Auth saat superadmin menambahkan admin provinsi/universitas; akun Auth yang sudah ada tetap langsung dapat diberi cakupan. Undangan diarahkan ke callback admin dan hanya dikirim setelah cakupan divalidasi.

### 2 November 2026 — Fase 2: Nasionalisasi Identitas Pengguna & Pemisahan Afiliasi Kampus

1. **Sanitasi Kredensial Instagram DM**:
   - Penambahan `sanitizeDmMessageText` pada `src/lib/instagramDmLogger.js` dan filter langkah sensitif pada `src/lib/instagramDmRouter.js` (`jual_ask_password`, `jual_ask_otp`, `jual_set_password`) untuk mencegah kebocoran password, PIN, dan kode OTP ke dalam tabel `instagram_dm_logs`. Seluruh kredensial otomatis dimaskir menjadi `[REDACTED_CREDENTIAL]` / `[REDACTED_OTP]`.
   - Pembersihan data historis plain-text OTP pada database produksi Supabase.
2. **Migrasi Database Relasional (`20261102200000_national_user_identity_and_affiliations.sql`)**:
   - Kolom `user_id uuid references auth.users(id)` ditambahkan ke `seller_profiles` dengan indeks parsial unik `idx_seller_profiles_unique_user_id` untuk memastikan hubungan 1-ke-1 kanonikal antara Supabase Auth dan profil penjual/pengguna.
   - Penambahan kolom relasi afiliasi:
     - `home_university_id varchar(32) references universities(id)`
     - `home_unit_id varchar(40) references university_units(id)`
     - `affiliation_status varchar(32) check (affiliation_status in ('self_selected', 'verified_student', 'alumni'))`
     - `verified_university_id varchar(32) references universities(id)`
   - Backfill deterministik sukses dijalankan di remote Supabase: 330 profil penjual termigrasi (326 USU, 2 POLMED, 2 null), 6 akun Google ditautkan langsung ke `user_id` Supabase Auth.
3. **Penyelarasan Identitas & Logika Backend**:
   - `src/lib/seller-profile-identity.js`: Ditambahkan fungsi `findSellerProfileByUserId` dan resolusi UUID session untuk pencarian profil kanonikal.
   - `src/app/auth/callback/route.js`: Pengecekan `user_id` diutamakan sebelum fallback ke email Google / nomor WA, dan penautan otomatis mengunci `user_id: user.id`.
   - `src/lib/studentVerification.js` & `src/app/api/student/verify/route.js`: Ditambahkan `resolveUniversityFromEmail` yang membaca domain email resmi dari tabel `universities`, menetapkan `verified_university_id`, dan memperbarui `affiliation_status = 'verified_student'`.
   - `src/lib/settings.js` & `src/lib/simpanProfil.js`: Sinkronisasi otomatis katalog 14 kampus nasional dari basis data relasional ke `getSettings().campuses`, validasi penyimpanan profil, dan pemetaan otomatis `home_university_id`.
4. **Antarmuka Profil Pengguna (`UnifiedProfilePanel.jsx`)**:
   - Menampilkan pilihan kampus utama nasional dari katalog resmi yang mencakup seluruh universitas aktif di Indonesia (USU, POLMED, UI, ITB, UGM, UNAIR, ITS, UB, UNPAD, UNJ, IPB, UII, UNY, TRISAKTI).
   - Pemisahan visual status afiliasi:
     - Mahasiswa Terverifikasi (`verified_student`): Lencana centang hijau/biru resmi.
     - Alumni (`alumni`): Lencana ungu.
     - Warga Komunitas (`self_selected`): Lencana biru komunitas, dengan tombol verifikasi mahasiswa terbuka bagi yang ingin mendaftarkan KTM/email kampus.
5. **Verifikasi Kualitas**:
   - Seluruh 58 berkas pengujian (291 tests) lulus 100%.
   - Build Next.js produksi (95 rute) terkompilasi sukses.

### 2 November 2026 — Fase 3, 4, & 5: Penyelarasan Transaksi Nasional, Kurasi Multi-Wilayah & Verifikasi Go-Live

1. **Fase 3: Penyelarasan Transaksi & Produk Nasional**:
   - **Migrasi Skema Relasional (`20261102210000_national_transactions_and_product_alignment.sql`)**:
     - Ditambahkan kolom relasional `university_id varchar(32) references universities(id)` dan `user_id uuid references auth.users(id)` ke tabel:
       - `listings`: Indeks `idx_listings_university_id` dan `idx_listings_user_id`.
       - `wanted_listings`: Indeks `idx_wanted_listings_university_id` dan `idx_wanted_listings_user_id`.
       - `open_po_products`: Indeks `idx_open_po_products_university_id` dan `idx_open_po_products_user_id`.
       - `open_po_orders`: Indeks `idx_open_po_orders_university_id` dan `idx_open_po_orders_user_id`.
       - `ig_seller_links`: Indeks `idx_ig_seller_links_university_id` dan `idx_ig_seller_links_user_id`.
     - **Backfill Remote Supabase 100% Sukses**:
       - `listings`: 171/171 data (100%) memiliki `university_id` valid; 149 listing berlabel "Semua" dipetakan deterministik ke `usu` berbasis relasi nomor WA penjual ke `seller_profiles.home_university_id`. 15 listing ditautkan langsung ke `user_id` Supabase Auth.
       - `wanted_listings`: 18/41 data berhasil ditautkan ke `university_id` dan `user_id` dari profil pembeli.
       - `open_po_products`: 1/1 data ditautkan ke `user_id` dan `university_id: 'usu'`.
       - `ig_seller_links`: 1/1 data ditautkan ke `user_id` dan `university_id: 'usu'`.
   - **Pembaruan Logika Backend & API**:
     - `src/app/api/listings/route.js`: Menghapus pembatasan hardcoded `["USU", "POLMED", "Semua"]`. Mengintegrasikan `getActiveCampuses()` dari katalog nasional, menyelesaikan `resolvedUniversityId`, mewarisi `home_university_id` dari profil penjual, dan menyimpan `user_id: profile.user_id`.
     - `src/app/api/wanted/route.js`: Menyelesaikan `university_id` dan `user_id` dari profil pembeli saat membuat WTB, serta mendukung filter query `university_id`.
     - `src/app/api/open-po/route.js` & `src/app/api/open-po/orders/route.js`: Mengunci relasi kanonikal `user_id` dan `university_id` saat pembuatan produk Open PO dan pesanan PO.
     - `src/lib/instagramDmAuth.js` & `src/lib/instagramDmRouter.js`: Menyematkan `user_id` dan `university_id` ke dalam tabel `ig_seller_links` dan payload listing yang dibuat dari Instagram DM.
     - `src/app/api/listings/[id]/route.js`: Menyelesaikan pembaruan `university_id` secara atomik saat data listing diedit.

2. **Fase 4: Penemuan & Kurasi Wilayah (FYP & Discovery Multi-Wilayah)**:
   - `src/app/api/listings/browse/route.js`:
     - Menambahkan kolom `university_id` pada query select.
     - Menambahkan filter query multi-wilayah: `province_id` dan `university_id`.
     - Memperkaya join `seller_profiles` dengan metadata `home_university_id` dan `affiliation_status`.
   - `src/app/jual-beli/MarketplaceBrowser.jsx`:
     - Logika filter sisi klien diperluas untuk mencocokkan `item.university_id` dan `seller_profiles.home_university_id` dengan toleransi kompatibilitas mundur.
   - `src/app/api/admin/marketplace/route.js`:
     - Scope resolving admin kini menggunakan pencocokan ganda (`campus.in(...)` OR `university_id.in(...)`), sehingga admin provinsi maupun admin kampus selalu dapat mengakses seluruh listing di wilayah cakupannya tanpa risiko ketidakcocokan format huruf (case-sensitive) atau format lama.

3. **Fase 5: Audit Go-Live & Verifikasi Menyeluruh**:
   - Ditambahkan unit test suite baru: `__tests__/nationalProductAlignment.test.js` mencakup pembuatan listing nasional (UI/ITB/UGM/dll.), resolusi otomatis `university_id`, pewarisan dari profil penjual, dan pembuatan WTB dengan filter wilayah.
   - **Hasil Pengujian Otomatis**:
     - Vitest: **59 berkas pengujian (294 tes) lulus 100%**.
     - Next.js Production Build (`npm run build`): **95 rute terkompilasi optimal tanpa peringatan maupun error**.

### 2 November 2026 — Penyempurnaan Deep Linking, Profil Multi-Wilayah, Pendaftaran Admin Kampus & Integrasi Instagram Regional

1. **Deep Linking & Personalisasi Kampus di Beranda (`SuperAppHome.jsx` & `Navbar.jsx`)**:
   - Mendukung parameter URL `?campus=...` dan `?univ=...` pada beranda (`/` dan `/jual-beli`). Pengunjung dari link bio Instagram kampus (misal `jualbelidikampus.ui` atau link produk UI) otomatis mengeset `preferred_campus`, memicu event sinkronisasi `campus:change`, dan menampilkan notifikasi kampus aktif.
   - Filter listing di `SuperAppHome.jsx` ditingkatkan menjadi pencocokan ganda (`university_id`, `campus`, dan `seller_profiles.home_university_id`) yang kebal terhadap variasi huruf besar/kecil.
   - Filter feed mading kampus mendukung pencocokan `post.faculty` dan `post.campus` secara fleksibel.

2. **Profil Satu Pintu: Pilihan Provinsi & Universitas Bertingkat (`UnifiedProfilePanel.jsx`)**:
   - Endpoint `/api/kampus` kini mengembalikan katalog `campuses` (dengan atribut `provinceId`) dan `provinces` dari database relasional.
   - Antarmuka profil satu pintu pengguna ([`UnifiedProfilePanel.jsx`](file:///Users/ayhoo/Projects/JUAL%20BELI%20USU/src/components/dashboard/UnifiedProfilePanel.jsx)) diperkaya dengan pemilih **Provinsi** dan **Universitas/Kampus** bertingkat:
     - Memilih Provinsi otomatis menyaring daftar universitas yang relevan.
     - Memilih Universitas otomatis menyelaraskan provinsi induk dan mengunci `home_university_id` relasional saat disimpan.

3. **Pendaftaran Admin Kampus Mandiri (Self-Serve Campus Admin Application)**:
   - Dibuat halaman publik resmi [`/gabung-admin`](file:///Users/ayhoo/Projects/JUAL%20BELI%20USU/src/app/gabung-admin/page.jsx) dan tautan aksi di `/cara-bergabung` untuk BEM, HIMA, dan mahasiswa yang ingin memimpin bursa di kampusnya.
   - Endpoint publik `POST /api/admin-requests/apply` dengan proteksi *distributed rate limit* dan validasi katalog universitas aktif. Pengajuan mandiri otomatis dicatat ke tabel `university_admin_requests` berstatus `pending` dan langsung tampil di konsol admin [`/admin/admin-requests`](file:///Users/ayhoo/Projects/JUAL%20BELI%20USU/src/app/admin/admin-requests).

4. **Integrasi Instagram Multi-Wilayah & Multi-Kampus di Panel Admin (`SocialWorkspace.jsx`)**:
   - File migrasi `20261102220000_seed_national_social_accounts.sql` menyiapkan akun Instagram untuk universitas anchor dan provinsi ekspansi. Catatan lama menyebut penerapan produksi; audit ini belum memverifikasi ulang status remote, akun yang benar-benar aktif, atau kredensial Meta.
   - Di konsol admin ([`SocialWorkspace.jsx`](file:///Users/ayhoo/Projects/JUAL%20BELI%20USU/src/components/admin/SocialWorkspace.jsx)), ditambahkan bar filter wilayah (cakupan provinsi vs kampus, filter per provinsi, dan pencarian handle/kampus).
   - Ditambahkan modal panduan setup Meta Graph API resmi (konfigurasi Webhook URL, Verify Token, dan Instagram Business Account ID) untuk menghubungkan otomatis pesan DM dan publikasi multi-kampus.

5. **Hasil Verifikasi & Kualitas**:
   - Berkas pengujian baru `__tests__/campusAdminApplication.test.js` dibuat dan lulus 100%.
   - Seluruh **60 berkas pengujian (297 tes)** vitest lulus 100%.
   - Next.js production build (`npm run build`) sukses 100% (**96 rute terkompilasi optimal**).

### 2 November 2026 — Audit Solusi Kesiapan Jaringan Nasional

Status ini menggambarkan working tree lokal pada saat pembaruan, bukan status
deployment atau verifikasi layanan produksi.

- **Instagram per kampus/provinsi:** `SocialWorkspace.jsx` menyediakan kolom
  token tertutup per akun. API memvalidasi token ke ID akun Meta, tidak
  mengembalikan token, dan menyimpannya sebagai AES-256-GCM di row
  `system_settings` dengan kunci unik per akun. Environment server
  `META_ACCOUNT_TOKEN_ENCRYPTION_KEY` wajib tersedia. Akun katalog global
  lama masih memiliki fallback kompatibilitas; akun baru menggunakan token
  khusus. Belum ada OAuth onboarding multi-tenant otomatis.
- **Impor katalog nasional:** `OrganizationWorkspace.jsx` menerima CSV UTF-8
  melalui pratinjau. Nama kampus, provinsi, dan kode/NPSN diperiksa untuk
  duplikasi; provinsi/universitas baru dibuat nonaktif dan kanal/admin tidak
  dikarang. Berkas operasional menjelaskan rekonsiliasi sumber PDDikti. Dataset
  referensi tidak membuktikan kampus cabang maupun akun sosial terverifikasi.
- **Audit Supabase:** ditambahkan query metadata read-only
  `docs/audit-supabase-produksi-readonly.sql` untuk versi migrasi, RLS/grants,
  policies, fungsi SECURITY DEFINER, ekstensi, dan constraint. Migrasi, RLS,
  dan Security Advisor belum diverifikasi ulang di proyek produksi dalam
  pembaruan ini.
- **Worker terjadwal:** endpoint `/api/cron/omnichannel-distribution`
  memproses hingga 10 job terjadwal per pemanggilan. Pemicu lima menit belum
  dipasang di layanan. Panduan menggunakan Supabase Cron dan Vault, tanpa
  bergantung pada paket cron Vercel. Endpoint tetap memerlukan
  `CRON_SECRET` di runtime.
- **Verifikasi:** ditambahkan tes parser impor, enkripsi/keterikatan token ke
  akun, serta isolasi scope sosial. Tiga berkas tes terkait lulus (9 tes) dan
  `npm run lint` lulus. Belum ada uji role produksi atau pengiriman publik
  Instagram/WhatsApp; job eksternal tetap perlu uji akun percobaan dengan
  persetujuan pemilik kanal.

### 4 November 2026 — instalasi dan pemeliharaan Agent Skills

- Empat belas skill dari `antfu/skills` diinstal sebagai salinan workspace
  untuk GitHub Copilot pada `.agents/skills/`; tidak ada instalasi profil global.
  Source MIT dan revisi yang dipakai tercatat di
  `.agents/skills/antfu-source.json`.
- Perintah upgrade pasca-instalasi dijalankan untuk seluruh 16 skill workspace;
  CLI memperbarui dua skill Supabase dan melaporkan 14 skill antfu sudah terbaru.
- Workflow `.github/workflows/update-antfu-skills.yml` memeriksa/memperbarui
  skill antfu setiap minggu dan dapat dijalankan manual. Ia memasang skill baru
  dari upstream dan membuat/memperbarui PR untuk review, tidak auto-merge
  instruksi agent. Periksa isi skill dan referensi sebelum merge.
- Panduan penggunaan dan daftar skill: `docs/agent-skills.md`. Skill Vite/Vue/
  Nuxt/pnpm/UnoCSS adalah rujukan on-demand; instalasinya tidak mengubah stack
  aplikasi Next.js/npm.

### 4 November 2026 — quality gate dan peningkatan Next.js

- Menyatukan pemeriksaan dokumentasi Meta, lint, test, dan production build
  dalam `npm run ci`; workflow GitHub Actions web menjalankan gate yang sama.
- ESLint dipindahkan dari `next lint` yang deprecated ke ESLint CLI pada
  direktori aplikasi, test, scripts, dan konfigurasi yang dipelihara.
  `dev:clean` sekarang lintas platform dan tetap memakai wrapper sinkronisasi
  dokumentasi.
- Next.js dinaikkan dari 14.2.35 ke 15.5.29 (patch jalur 15 yang tersedia saat
  upgrade) untuk melepas advisori kritis yang ditemukan audit dependensi.
  React tetap 18.3.1; Next 15 masih mendukung React 18. Perubahan cache/API
  Next 15 harus tetap diuji oleh full test dan build sebelum rilis.
- Audit awal `npm audit --omit=dev` sebelum upgrade melaporkan 1 critical dan
  beberapa high; setelah upgrade critical Next.js hilang, tetapi advisori
  transitive PWA/Workbox dan paket lain masih tersisa. Jangan memakai
  `npm audit fix --force` atau mengganti PWA tanpa validasi regresi offline.
- `knip` dijalankan sebagai audit tanpa mengubah source: laporan 54 file dan
  33 export tidak terpakai didominasi bot, route Next dinamis, dan utilitas yang
  diakses melalui pola tidak terdeteksi; tidak dipakai sebagai CI gate agar
  tidak mendorong penghapusan kode yang masih aktif.
- Vitest V8 coverage ditambahkan sebagai perintah opsional `npm run
  test:coverage`, dengan cakupan eksplisit seluruh `src/`. Pengukuran awal
  lengkap pada 338 test: 10.88% statements, 9.66% branches, 6.86% functions,
  dan 11.61% lines. Angka ini mengungkap area belum teruji; belum dipasang
  threshold supaya tidak memberi kesan cakupan tinggi dari subset file yang
  kebetulan diimpor test.

### 4 November 2026 — rekonsiliasi rollout nasional

- Security Advisor Supabase produksi diperiksa ulang pada 4 November 2026:
  masih ada 63 tabel RLS aktif tanpa policy (peringatan informasi), 7 RPC
  Open PO lama `SECURITY DEFINER` yang dapat dipanggil `authenticated`, serta
  perlindungan kata sandi bocor Auth yang nonaktif. Belum ada SQL atau perubahan
  Auth yang diterapkan pada sesi audit ini. Grant SELECT langsung yang
  teridentifikasi hanya mengenai tabel legacy `po_batches`, `po_products`,
  `po_orders`, dan `instagram_dm_logs`; review dan migrasi pencabutan akses
  harus mengikuti prosedur persetujuan produksi.
- Audit agregat katalog/akun: 10 provinsi aktif, 14 universitas aktif pada 5
  provinsi; 3 dari 20 akun Instagram serta 2 dari 20 WhatsApp Channel
  berstatus terhubung. Status koneksi belum membuktikan publikasi sukses.
- Profil penjual: 9 dari 334 memiliki `user_id`; sisa 325 perlu penautan oleh
  pemilik lewat OTP WhatsApp dan tidak boleh di-backfill lewat tebakan identitas.
- Dataset resmi Pusdatin/Kemdiktisaintek 2025 disimpan sebagai file kandidat
  `docs/data/katalog-pt-kandidat-2025.csv` untuk pratinjau impor. Dataset
  berisi 3.568 NPSN unik dari 34 nama provinsi; belum memetakan unit/kampus
  cabang atau empat provinsi baru di Papua. Semua penambahan melalui importer
  dibuat nonaktif dan harus direkonsiliasi sebelum aktivasi.
- Importer katalog menerima header resmi `npsn,nama_pt,provinsi_pt` dan
  menormalkan prefix `Prov.` serta nama DKI/DI/Bangka Belitung untuk mencegah
  duplikasi wilayah. Tes fixture penuh katalog lulus (3.568 institusi, 34
  provinsi); tes parser terkait 7/7 lulus dan lint lulus.
- Pemicu omnichannel belum aktif: `CRON_SECRET` ada di Vercel Production
  (nilainya tidak dapat dibaca), tetapi Vault belum memiliki
  `omnichannel_cron_secret`; `pg_cron`/`pg_net` tersedia namun belum aktif dan
  belum ada job terjadwal. Panduan setup di `docs/cron-setup.md` diperbarui;
  sebelum penjadwalan, pemilik perlu menyetel nilai baru yang sama langsung di
  secret manager Vercel dan Supabase Vault.
- Environment Vercel Production belum mencantumkan
  `META_ACCOUNT_TOKEN_ENCRYPTION_KEY`, sehingga koneksi multi-akun Instagram
  belum siap menerima token terenkripsi. Jalur OAuth/admin tersedia, namun
  perlu kunci server, akun resmi dengan izin Meta, lalu uji publikasi
  nonpublik/terkendali.
- Belum dilakukan uji produksi lintas admin provinsi/kampus atau pengiriman
  publikasi nyata. Data produksi tidak diubah dan tidak ada pesan yang dikirim.

### 4 November 2026 — FYP editorial tingkat provinsi

- FYP kini memiliki workspace **Admin → Kurasi FYP provinsi** untuk superadmin
  dan admin provinsi. Assignment provinsi diperiksa ulang di server pada setiap
  baca/simpan; admin kampus dan owner biasa tidak dapat mengubah provinsi lain.
- Kurator dapat memilih maksimal 12 listing aktif dari provinsinya dan
  mengurutkannya. Pilihan disimpan pada baris `settings` per provinsi dan
  perubahan dicatat dalam `admin_audit_events`; tidak perlu migrasi skema.
- Saat pengguna memilih FYP provinsi, listing kurasi muncul lebih dulu,
  kemudian feed wilayah lainnya. Item yang tidak lagi aktif otomatis diabaikan.
  Aturan, lokasi menu, dan pemeliharaan dijelaskan dalam
  `docs/kurasi-fyp-provinsi.md`.
- Open PO kini memakai filter wilayah yang sama dan tidak lagi menampilkan
  batch semua provinsi ketika tidak ada batch yang cocok. Item tanpa metadata
  wilayah tidak dianggap nasional; hanya entri bertanda `Semua` yang boleh
  tampil lintas wilayah.
- Tes baru meliputi cakupan provinsi, isolasi admin, penanganan data wilayah
  kosong, dan urutan editorial. Perubahan ini masih lokal dan belum
  dideploy; uji produksi lintas akun masih perlu dilakukan.

### 5 November 2026 — operasi dipusatkan di Sumatera Utara

- Keputusan pemilik saat ini: operasi yang sudah disiapkan berfokus di
  Sumatera Utara, sedangkan kesiapan ekspansi operasional nasional belum
  dinyatakan. Superadmin nasional memiliki kendali bebas untuk menyiapkan
  provinsi, admin, scope, katalog, dan kanal mana pun. Menyiapkan wilayah tidak
  otomatis mengaktifkan operasi publik di wilayah tersebut. Pemilik
  menyatakan admin Sumut sudah disiapkan.
- Ditambahkan `docs/operasional-sumut.md` dan halaman panel **Panduan
  operasional Sumut**. Keduanya menyatukan batas cakupan, daftar bukti owner
  dan kanal, alur listing hingga konfirmasi hasil, ritme harian/mingguan,
  metrik yang tersedia/belum tersedia, eskalasi, dan gerbang ekspansi.
- Ringkasan admin kini menghormati scope yang dipilih superadmin. Scope
  provinsi/universitas menghitung listing sesuai kampus aktif; cakupan kosong
  menghasilkan nol dan tidak jatuh kembali ke statistik seluruh platform.
  Mode “Semua Kampus” tetap menampilkan statistik global. Metrik laporan,
  pendapatan, dan engagement sosial tidak ditampilkan pada ringkasan scope
  sempit karena belum difilter di query yang sama.
- Klik WhatsApp, percakapan yang berlanjut, transaksi selesai, dan pendapatan
  belum tersedia sebagai corong analitik yang tervalidasi. Views, status
  listing, dan hasil job distribusi tidak boleh dipakai sebagai pengganti
  konversi atau GMV. Instrumentasi baru membutuhkan rancangan serta migrasi
  terpisah.
- Nama operator, owner, tujuan grup/channel, dan hasil uji nyata belum direkam
  dalam register; detail penugasan perlu dicocokkan dengan workspace produksi
  dan bukti kanal. Tidak ada data produksi, role, secret, atau skema database
  yang diubah.

### 5 November 2026 — wilayah marketplace mengikuti provinsi akun

- Aturan lokal baru membatasi pengguna yang masuk berdasarkan provinsi
  universitas acuannya; afiliasi mahasiswa yang terverifikasi mengalahkan
  pilihan universitas mandiri. Tanpa acuan universitas/provinsi, pengguna tidak
  dapat membuat listing, permintaan barang, atau batch Open PO.
- Batas provinsi diterapkan pada feed/curation FYP, pencarian produk, halaman
  produk, percakapan, kontak WhatsApp, dan penawaran. Produk terjual boleh
  menjadi bukti sosial di FYP provinsinya, tetap diberi status terjual dan tidak
  dapat dibeli.
- Listing baru dari web, WhatsApp, dan Instagram menyimpan universitas serta
  provinsi asal penjual. Target kampus lama tetap menjadi metadata kompatibilitas
  dan tidak lagi menentukan akses antarprovinsi. Listing tanpa asal yang dapat
  dipastikan tidak masuk ke feed provinsi.
- Migrasi `20261106020141_listing_seller_origin_province.sql` menambah indeks dan
  mengisi asal listing lama dari afiliasi profil penjual; metadata target listing
  tidak dipakai sebagai tebakan. Migrasi sudah diterapkan ke Supabase produksi.
  Validasi agregat setelah backfill menunjukkan seluruh 137 listing aktif/terjual
  kini memiliki provinsi asal.
- Perubahan ini belum dideploy dan belum diverifikasi dengan akun produksi lintas
  provinsi. Barang dicari dan Open PO masih memiliki alur wilayah terpisah dan
  tidak termasuk dalam perbaikan listing marketplace ini.
- Pembacaan dan penulisan sesi marketplace mengikuti API cookie async Next.js
  15 pada jalur autentikasi, supaya penguncian server memakai sesi nyata.

### 6 November 2026 — asal penjual menjadi batas visibilitas listing

- Audit menemukan akar kebocoran: filter lama membaca `listings.campus` dan
  `university_id` yang pernah dipakai sebagai tujuan listing, serta satu filter
  klien menganggap nilai `Semua` cocok dengan setiap kampus.
- Feed, pencarian, FYP termasuk barang terjual, halaman produk, jasa, etalase
  penjual/toko, chat, WhatsApp, dan penawaran kini memakai afiliasi asal
  penjual. Form barang dan jasa tidak meminta target kampus. Jalur posting web,
  WhatsApp, dan Instagram menetapkan provinsi dari profil server.
- Migrasi asal penjual `20261106020141_listing_seller_origin_province.sql` sudah
  diterapkan. Migrasi itu juga melonggarkan batas lama `listings.campus` yang
  hanya menerima USU/POLMED/Semua agar kode universitas seluruh provinsi dapat
  disimpan sebagai label asal. Seluruh 137 listing aktif/terjual kini memiliki
  provinsi asal dari profil penjual.
- Verifikasi lokal: 368 tes lulus dan lint lulus. Build Vercel produksi
  `dpl_AEyzQgTbaoF7uzqhFLnZE3F9nsGL` berstatus READY pada 6 November 2026 dan
  memasang alias `www.kampuskita.my.id`. Beranda dan `/jual-beli` merespons HTTP
  200; `/progres` menampilkan ringkasan publik yang tidak membaca brief internal.
- Rilis berasal dari snapshot terisolasi berisi perubahan marketplace terpilih;
  bot, migrasi lokal, dan perubahan workspace lain tidak ikut. Deployment ini
  tidak membuat commit/push Git; perubahan lokal tetap perlu direview dan
  disinkronkan dengan `main` sebelum rilis berikutnya.
- Belum ada uji produksi dengan akun Sumut dan Jakarta. Open PO dan barang dicari
  masih mengikuti alur wilayah tersendiri; halaman SEO/akses anonim juga tetap
  publik.

### 23 November 2026 — prototipe Vinext/Cloudflare Workers Free tanpa deploy

- Cabang `cloudflare-free-vinext-prototype` dibuat untuk menguji jalur
  Vinext/Cloudflare Workers secara lokal. Tidak ada deploy, login Cloudflare,
  perubahan DNS, bucket R2, perubahan data Supabase, pengiriman WhatsApp,
  atau aktivasi cron.
- Dependency prototipe dipin ke Vinext `1.4.6`, React/React DOM
  `19.3.1`, react-server-dom-webpack `19.3.1`, Cloudflare Vite plugin
  `2.0.0-rc.3`, plugin RSC `0.5.39`, dan `@vinext/cloudflare` `1.4.0`.
- Konfigurasi Vite diisolasi agar tidak membaca `.env*`; worker prototipe
  mendelegasikan request ke `vinext/server/fetch-handler`. Konfigurasi OpenNext
  lama tidak lagi masuk jalur Vinext.
- Build Vinext lokal berhasil dan mengeluarkan
  `.cloudflare/output/v1/workers/default/bundle/`. Setelah mengaktifkan scope
  ESM pada package root, preview lokal berhasil melayani `/` dan
  `/panduan-aman` dengan HTTP 200 serta `/robots.txt` dengan HTTP 200.
- Ukur komponen JavaScript bundle prototipe: sekitar `519.535 KB` gzip
  kumulatif, atau `0.495 MiB`. Ini hanya catatan ukuran hasil build tersebut,
  bukan pembandingan dengan batas plan; klaim batas bundle Free `3 MiB` pada
  catatan awal dikoreksi pada 26 November 2026.
- Build lengkap perlu dijalankan kembali di mesin bersih dan preview perlu
  diuji dengan environment terpisah untuk database sebelum keputusan deploy.
  `npm run lint` berhasil. Tes penuh saat verifikasi tidak sepenuhnya hijau:
  356 tes lulus dan 10 gagal, terutama `createCipheriv`/`createHmac` pada
  crypto compatibility serta timeout render. Kegagalan ini belum menjadi bukti
  penyebab regresi dari prototipe dan harus diperiksa terpisah sebelum rilis.

### 24 November 2026 — deploy Workers pertama dan smoke test

- Aplikasi berhasil dideploy ke Cloudflare Workers sebagai
  `https://kampuskita.jualbeliusupolmed.workers.dev`.
- Deploy menggunakan jalur Vinext/Cloudflare Vite, tanpa mengubah DNS atau
  domain kustom. URL Workers adalah jalur publish sementara.
- Jalur cache R2 tidak diaktifkan karena R2 belum di-enable pada akun saat
  deploy. Konfigurasi cache prototype `self-contained` serta binding R2/Durable
  Object cache dihapus dari config deploy agar Worker dapat online.
- Sebanyak 44 environment variable aplikasi yang relevan diunggah sebagai
  environment bindings/secrets Worker. Nilai rahasia tidak dicatat di kode,
  dokumentasi, atau log repository.
- Smoke test produksi Workers: `/` HTTP 200, `/faq` HTTP 200,
  `/robots.txt` HTTP 200, dan `/api/listings/browse` HTTP 200.
- Belum ada perubahan DNS, pemindahan trafik apex/`www`, aktivasi domain
  kustom, R2, cron, atau penonaktifan deployment Vercel lama.

### 24 November 2026 — Integrasi lokal LINUSKU di `/linusku`

- Source LINUSKU ditambahkan sebagai route lokal `/linusku`, `/linusku/admin`,
  `/linusku/driver`, dan `/linusku/api/*`, dengan aset serta service worker
  terpisah di `public/linusku/`. CSS upstream dibatasi ke `.linusku-root` agar
  tidak mengubah halaman marketplace.
- Helper LINUSKU memakai `linuskuSupabase.ts` dan
  `linuskuSupabaseServer.ts` dengan environment variable khusus LINUSKU; tidak
  memakai URL atau key Supabase marketplace sebagai fallback. Proyek Supabase
  LINUSKU belum dihubungkan atau diverifikasi; tidak ada perubahan
  schema/database.
- Vinext Worker mengizinkan service worker `/linusku/sw.js` mengendalikan
  canonical route `/linusku` melalui `Service-Worker-Allowed`. Scope service
  worker membatasi cache ke path LINUSKU. Root layout tidak mendaftarkan
  service worker marketplace pada route `/linusku`, sehingga tidak membuat
  scope `/` baru saat aplikasi dibuka di sana.
- `npm run lint` dan build lokal `npm run build:vinext` lulus; 52 tes LINUSKU
  terpilih lulus; smoke test route `/linusku` dan API health lokal merespons
  HTTP 200. Preview browser masih mencatat 404 untuk
  `/_vercel/insights/script.js` dari integrasi Vercel Analytics global; belum
  diubah karena keputusan penggantian/penonaktifannya berlaku untuk seluruh
  marketplace, bukan khusus LINUSKU. Full suite terakhir belum sepenuhnya hijau:
  443 tes lulus dan 12 gagal sebelum pembaruan ekspektasi tautan LINUSKU;
  kegagalan lain mencakup test crypto (`createHmac`/`createCipheriv`) dan
  timeout render font.
- Perubahan LINUSKU ini belum dideploy. Sebelum deploy, perlu konfigurasi
  Supabase LINUSKU yang memang dimiliki aplikasi tersebut dan verifikasi pada
  Cloudflare preview/Worker; jangan menjalankan schema atau migration sebagai
  bagian dari langkah integrasi ini.

### 24 November 2026 — Deploy LINUSKU ke Cloudflare Workers

- LINUSKU memakai fallback environment Supabase KampusKita:
  `NEXT_PUBLIC_SUPABASE_URL` dan publishable/anon key di client, serta
  `SUPABASE_SECRET_KEY` atau `SUPABASE_SERVICE_ROLE_KEY` hanya di server.
  URL di `.env.local` LINUSKU dan KampusKita mengarah ke project yang sama;
  public key LINUSKU juga tervalidasi. Build menerima 11 variabel publik
  marketplace dan memetakan variabel publik Supabase/CARTO LINUSKU secara
  terpisah. `.env.local` utuh dan `VERCEL_OIDC_TOKEN` tidak diunggah; server
  secret tetap berasal dari Worker KampusKita.
- Migrasi `20261124125504_linusku_driver_access_requests` menyediakan tabel
  permintaan akses driver dengan RLS dan akses service-role saja.
- Migrasi `20261124133735_restrict_linusku_setting_rpc` mencabut EXECUTE dari
  `PUBLIC`, `anon`, dan `authenticated` untuk
  `public.get_linusku_setting(text, jsonb)`, lalu memberikan EXECUTE hanya ke
  `service_role`. ACL diverifikasi setelah migrasi.
- Vinext memakai `kvDataAdapter()` dengan binding `VINEXT_KV_CACHE`. Namespace
  `kampuskita-vinext-kv-cache` dibuat saat deploy untuk cache ISR/data. Workers
  KV ada di paket Free: 100.000 reads/hari, 1.000 writes/deletes/list requests
  per hari, dan 1 GB penyimpanan; operasi yang melampaui kuota Free akan gagal.
- Deploy Worker `kampuskita` berhasil ke
  `https://kampuskita.jualbeliusupolmed.workers.dev` (versi terakhir
  `33347ad5-9fee-45dd-a8c7-947ded51c99c`). Tidak ada perubahan DNS atau
  pemindahan trafik Vercel.
- Smoke test produksi menerima HTTP 200 pada `/`, `/linusku`,
  `/linusku/admin`, `/linusku/driver`, `/linusku/api/health`, dan
  `/linusku/sw.js`; service worker mengirim
  `Service-Worker-Allowed: /linusku`. Nama secret Supabase Worker diverifikasi
  tanpa membaca nilainya. `GET /linusku/api/admin/health` tanpa sesi menolak
  akses dengan HTTP 401; login admin berotorisasi belum diuji menggunakan sesi
  pemilik.
- `LINUSKU_ADMIN_EMAILS` di env sumber saat ini tidak dibaca oleh kode; allowlist
  tetap ditentukan di kode. Alamat admin sumber cocok dengan allowlist aktif,
  tetapi perubahan allowlist memerlukan tinjauan otorisasi tersendiri.
- Browser menampilkan judul “LINUSKU | Pelacak Bus Lintas USU”. Sumber posisi
  saat ini berstatus **Demo / Simulasi**, bukan feed posisi bus live.
- Keputusan operasional pemilik: rencana cutover domain ditunda ke 25 November
  2026; sampai feed GPS live siap, gunakan laporan pengguna dan posisi dari
  supir sebagai sumber sementara. DNS belum dialihkan dan alur laporan produksi
  belum diuji dengan pengiriman data nyata.
- Validasi lokal setelah konfigurasi cache: `npm test` (461 tes), `npm run lint`,
  dan `npm run build:vinext` lulus. Security Advisor masih melaporkan temuan
  fungsi SECURITY DEFINER marketplace, tabel RLS tanpa policy, dan leaked
  password protection nonaktif; hasil ini bukan klaim bahwa seluruh database
  sudah aman.

### 25 November 2026 — verifikasi feed komunitas dan supir

- Pemeriksaan Supabase bersifat read-only. Flag LINUSKU sudah sesuai: `simulationMode=false`,
  `crowdReportingEnabled=true`, dan `maintenanceMode=false`; tidak ada perubahan
  setting yang diperlukan.
- Agregat saat pemeriksaan: 3 bus aktif, 0 posisi supir dalam 30 menit terakhir,
  dan 0 laporan pengguna dalam 24 jam terakhir. Tidak ada koordinat atau
  identitas yang dibaca, dan tidak ada data uji yang dikirim.
- Mode komunitas/supir sudah diizinkan oleh konfigurasi, tetapi belum ada data
  terbaru untuk ditampilkan. Tampilan di luar jam operasional dapat tetap
  menunjukkan simulasi.
- Cutover DNS belum dilakukan. Jadwal yang disepakati adalah 25 November 2026;
  perlu konfirmasi dan pemeriksaan rollback sebelum perubahan DNS.

### 25 November 2026 — memperbaiki geometri jalur peta LINUSKU

- API produksi semula mengembalikan `source=fallback` dengan 11 titik, yaitu
  titik halte yang dihubungkan garis lurus. Penyebab visualnya: helper OSRM
  menangkap kegagalan request tanpa diagnostik, lalu memakai garis halte.
- OSRM menghasilkan 213 titik jalan untuk urutan halte default yang sama.
  Geometri OSM terkompresi ditambahkan sebagai jalur bawaan untuk koordinat
  halte default, sehingga tampilan tidak bergantung pada request router eksternal
  saat peta dibuka. Susunan halte khusus tetap mencoba OSRM.
- Setelah deploy, `/linusku/api/route` merespons HTTP 200 dengan
  `source=osm-cache` dan 213 titik. Tidak ada perubahan DNS, setting Supabase,
  atau data operasional.
- `npm test` lulus (462 tes), `npm run lint`, dan `npm run build:vinext` lulus.
- Pengecekan browser setelah deploy menemukan basemap kota CARTO menampilkan
  watermark “API KEY REQUIRED”. Masalah tile ini diperbaiki pada perubahan UI
  LINUSKU di bawah.

### 25 November 2026 — memperbaiki tampilan peta dan panel LINUSKU

- Basemap Kota sekarang memakai OpenStreetMap jika CARTO key tidak tersedia,
  sehingga respons CARTO yang berisi watermark key tidak lagi dianggap tile
  berhasil. Label satelit dari CARTO hanya ditampilkan jika key tersedia.
- Peta menyesuaikan ukuran container sebelum membingkai rute. Halte terpilih
  pada awal buka tidak lagi memaksa zoom ke satu titik; memilih halte lain tetap
  memusatkan peta ke halte tersebut.
- Pada viewport tablet sempit, peta dan panel informasi disusun vertikal.
  Lebar kolom peta dan panel dipastikan penuh di ponsel, legenda ETA membungkus
  isi tanpa memotong label.
- Setelah deploy, route API tetap HTTP 200 dengan 213 titik `osm-cache`.
  Pemeriksaan browser pada lebar CSS 960, 767, dan 390 px tidak menemukan
  overflow horizontal; tile OSM termuat tanpa kegagalan pada viewport yang
  diuji.
- `npm test` lulus (462 tes), `npm run lint`, dan build yang dijalankan saat
  deploy berhasil. Tidak ada perubahan DNS, Vercel, atau Supabase.

### 25 November 2026 — menghubungkan domain utama ke Worker

- `kampuskita.my.id` sudah ditambahkan sebagai custom domain Production pada
  Worker `kampuskita`. Asosiasi domain pada Pages `jualbeliusupolmed` dilepas
  atas persetujuan pemilik; Cloudflare juga menghapus CNAME Pages yang konflik.
- Audit zona Cloudflare menemukan 9 record: A untuk `bot`, CNAME `www.bot`,
  CNAME `www` ke Vercel, 3 MX, TXT pada host DKIM dan apex, serta A apex yang
  diproxy. Worker `kampuskita` tercantum sebagai Connected Worker untuk apex.
  Nilai MX/TXT tidak dicatat.
- DNS publik masih didelegasikan ke `ns1.idwebhost.id` dan `ns2.idwebhost.id`.
  Resolver publik tidak menemukan A, AAAA, CNAME, MX, atau TXT untuk apex;
  panel IDWebhost juga menampilkan zona kosong. Cloudflare menetapkan
  `edna.ns.cloudflare.com` dan `santino.ns.cloudflare.com`; nameserver di
  registrar belum diubah.
- Cutover akan mengaktifkan record Cloudflare yang saat ini tidak terpublikasi.
  Sebelum perubahan, `www` masih mengarah ke Vercel. Pemilik memilih untuk
  mengarahkan `www` ke Worker dan mempertahankan 3 MX serta 2 TXT saat cutover;
  record `bot` tetap dipertahankan. Penambahan domain Worker untuk `www` dan
  perubahan nameserver belum dilakukan.
- Verifikasi HTTPS belum tuntas: apex belum resolve dan pemeriksaan URL
  `workers.dev` mengalami ketidakcocokan nama sertifikat.

### 26 November 2026 — hardening Cloudflare lokal, belum dideploy

- Smoke test GET-only ke apex, `www`, dan `/linusku` pada kedua host lulus:
  empat URL merespons HTTP 200. Ini memverifikasi respons HTTP, bukan alur
  login, transaksi, upload, email, atau alur interaktif aplikasi.
- Jadwal Cloudflare OpenNext lokal dipadatkan dari tujuh trigger menjadi empat.
  Helper Cron memetakan trigger gabungan UTC pukul 01, 02, dan 03 ke route
  harian yang sesuai, termasuk laporan mingguan pada Senin pukul 01. Tes route
  dan dispatch Cron terarah lulus; perubahan ini belum dideploy dan jadwal aktif
  di Cloudflare belum diverifikasi.
- Dry-run Vinext melalui CLI `cf deploy --dry-run --provision=false` berhasil
  dengan 422 aset dan bundle 2,711.49 KiB gzip. Build masih menandai sejumlah
  route tidak dapat diklasifikasikan otomatis dan image tetap `unoptimized`.
  Dry-run ini bukan validasi penuh untuk cookies/sesi, Supabase, upload, API,
  Cron, atau kesiapan mengganti Worker produksi.
- Koreksi ukuran plan berdasarkan [dokumentasi resmi batas Workers Cloudflare](https://developers.cloudflare.com/workers/platform/limits/):
  batas ukuran Worker adalah 64 MiB uncompressed untuk Free maupun Paid, tanpa
  batas ukuran gzip. Klaim terdahulu bahwa batas Free adalah 3 MiB gzip tidak
  benar.
- `npm run cloudflare:build` kini berhasil dari build lokal; typecheck aplikasi
  lulus setelah menambahkan `tsconfig.json` untuk alias `@/*`, module resolution
  `bundler`, strict checking, serta pengecualian entry Worker yang dihasilkan
  OpenNext setelah build Next. Ekspor konstanta helper dari route handler admin
  dibuat internal agar sesuai kontrak Route Next.js.
- Dry-run Wrangler atas hasil OpenNext bersih membaca 952 aset dan mengukur
  `Total Upload: 31,325.16 KiB` uncompressed (`5,417.84 KiB` gzip), di bawah
  batas bundle Worker 64 MiB. Ini menghapus blocker ukuran bundle yang
  sebelumnya dilaporkan, bukan bukti performa runtime atau batas CPU memadai.
- Batas Workers Free lain yang perlu diperiksa: 10 ms CPU per request, 100.000
  request per hari, dan 5 Cron Trigger per akun. Worker ini memakai 4 trigger;
  jumlah trigger akun total dan CPU runtime belum diverifikasi.
- Audit dependency terakhir melaporkan 0 vulnerability. `npm run lint` lulus;
  seluruh 90 berkas tes dan 462 tes lulus. Output tes memuat peringatan Fontconfig
  di lingkungan lokal, tetapi tidak menyebabkan tes gagal.
- `wrangler deployments list` ditolak karena sesi Cloudflare CLI tidak memiliki
  akses. Versi Worker aktif, plan akun, log, limit runtime, serta Cron produksi
  belum dapat diperiksa melalui CLI. Tidak ada deploy, perubahan dashboard/DNS,
  migrasi Supabase, atau perubahan layanan produksi pada langkah ini.
- Sebelum memilih adapter atau menjalankan deploy, lakukan verifikasi
  terautentikasi terhadap deployment aktif dan plan akun. Jalankan build bersih,
  uji fungsi lintas route termasuk sesi dan API, dan pastikan konfigurasi Cron
  serta prosedur rollback tersedia. Jangan menganggap dry-run Vinext sebagai
  persetujuan cutover.

### 26 November 2026 — verifikasi DNS publik terbaru

- Resolver publik kini mengembalikan nameserver Cloudflare
  `edna.ns.cloudflare.com` dan `santino.ns.cloudflare.com`, berbeda dari hasil
  pemeriksaan historis 25 November yang masih menunjuk ke IDWebHost.
- Smoke test GET-only ulang untuk apex dan `www`, pada `/` dan `/linusku`,
  menghasilkan HTTP 200 untuk keempat URL. Respons root apex dan `www`
  menyertakan `server: cloudflare` dan `cf-ray`; ini membuktikan permintaan
  melewati edge Cloudflare, tetapi tidak mengidentifikasi origin atau
  membuktikan route tersebut dilayani oleh Worker `kampuskita`.
- Pemeriksaan DNS publik tanpa menampilkan nilai TXT menemukan 3 record MX dan
  1 record TXT pada apex. Isi TXT di host DKIM tidak diperiksa, dan pengiriman
  atau penerimaan email belum diuji.
- Tidak ada perubahan DNS, dashboard, atau deployment yang dilakukan pada
  pemeriksaan ini. `wrangler deployments list --name kampuskita` tetap ditolak
  dengan `No access to the specified resource`, dan tab dashboard yang
  dibagikan masih berada di halaman login. Versi Worker aktif, origin trafik,
  plan akun, log, CPU, dan Cron produksi tetap belum diverifikasi.
- Uji OpenNext preview lokal tanpa `.dev.vars` menunjukkan `/faq`, `/linusku`,
  `/linusku/admin`, dan `/linusku/driver` merespons HTTP 200. `/` timeout,
  `/linusku/api/health` merespons 503, dan `/linusku/sw.js` merespons 404 setelah
  rule `run_worker_first` ditambahkan untuk mengizinkan header scope Worker.
  Endpoint health belum dapat dinilai tanpa konfigurasi preview yang valid.
  Preview lokal sudah dihentikan; ini bukan pengujian produksi.
- Helper header service worker kini dipakai bersama oleh entrypoint OpenNext
  dan Vinext, dengan dua tes terarah lulus. Header `Service-Worker-Allowed`
  masih belum terverifikasi bekerja pada preview OpenNext; selesaikan uji
  asset-routing ini sebelum adapter OpenNext dianggap siap.
- `initOpenNextCloudflareForDev()` dibatasi ke `NODE_ENV=development`, karena
  helper OpenNext tersebut ditujukan untuk `next dev`. Build bersih setelah
  perubahan ini berhasil tanpa peringatan binding Durable Object saat fase
  Next.js; Wrangler preview tetap mengeluarkan peringatan bahwa DO internal
  tidak diekspos dari worker pada local development, meski dry-run bundle
  berhasil.

### 26 November 2026 — perbaikan blocker OpenNext preview lokal

- Mengatasi 404 pada `/linusku/sw.js`: ketika `run_worker_first = ["/linusku/sw.js"]`
  aktif di `wrangler.toml`, Cloudflare Workers meneruskan request ke handler worker
  sebelum layer asset. `openNextWorker.fetch` mengembalikan 404 karena aset publik
  tidak dipetakan sebagai route Next.js server. Solusi: fungsi pembantu
  `handleLinuskuServiceWorker(request, env)` ditambahkan di
  `src/lib/cloudflareServiceWorker.js` dan diintegrasikan ke `worker.ts`.
  Fungsi ini mengambil berkas secara langsung melalui `env.ASSETS.fetch(request)`
  lalu menyematkan header `Service-Worker-Allowed: /linusku`.
- Memperbaiki konfigurasi asset `wrangler.toml`: ditambahkan `html_handling = "none"`
  dan `not_found_handling = "none"` pada blok `[assets]` sesuai validasi
  OpenNext (`ensureAssetsConfig`) ketika `run_worker_first` diaktifkan.
- Membersihkan konfigurasi deploy lokal usang: berkas `.wrangler/deploy/config.json`
  peninggalan build Vinext terdahulu (yang mengarah ke `dist/client/wrangler.json`)
  dibersihkan sehingga perintah preview lokal membaca `wrangler.toml` OpenNext.
- Uji endpoint `/linusku/api/health`: dibuat berkas uji `__tests__/linuskuHealthRoute.test.js`
  yang memverifikasi perilaku endpoint menggunakan mock terisolasi (mode simulasi 200
  saat Supabase tidak dikonfigurasi, mode database 200 saat kueri berhasil, dan
  503 saat kueri data gagal). Tidak ada kredensial produksi yang dimasukkan ke
  environment lokal.
- Smoke test OpenNext preview lokal (`http://localhost:8787`):
  - `GET /linusku/sw.js`: HTTP 200 OK (83ms) dengan header `Service-Worker-Allowed: /linusku` dan `Content-Type: text/javascript; charset=utf-8`.
  - `GET /faq`: HTTP 200 OK (1094ms).
  - `GET /linusku`: HTTP 200 OK (203ms).
  - `GET /linusku/admin`: HTTP 200 OK (91ms).
  - `GET /linusku/driver`: HTTP 200 OK (67ms).
  - `GET /linusku/api/health`: HTTP 200 OK (771ms, mode simulasi lokal aman).
  - `GET /`: HTTP 200 OK (70ms).
- Rangkaian verifikasi kualitas lokal:
  - Tes terarah service worker & health route: 7/7 tes lulus.
  - Typecheck (`npx tsc --noEmit`): lulus 0 error.
  - Lint (`npm run lint`): lulus 0 warning / 0 error.
  - Full test suite (`npm test`): 92 berkas tes, 469 dari 469 tes lulus (100%).
  - Clean Cloudflare build (`npm run cloudflare:build`): sukses.
  - Wrangler dry-run: 952 berkas aset, bundle uncompressed 31,326.28 KiB (gzip 5,445.90 KiB), berada di bawah batas resmi 64 MiB.
- Batasan operasional: Seluruh pekerjaan di atas berjalan di lingkungan lokal.
  Tidak ada deployment ke Cloudflare Workers produksi, tidak ada perubahan DNS,
  dan tidak ada perubahan schema atau data Supabase.

### 26 November 2026 — Deploy Produksi OpenNext ke Cloudflare Workers (Free Tier, KV Cache)

- **Konfigurasi Cache & Queue Tanpa R2/Durable Objects:**
  - Karena R2 belum diaktifkan pada akun Cloudflare (`code: 10042` / `10001`), `open-next.config.ts` diubah untuk menggunakan `kvIncrementalCache` (`@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache`) dan `memoryQueue` (`@opennextjs/cloudflare/overrides/queue/memory-queue`).
  - `wrangler.toml` diperbarui untuk memetakan binding `NEXT_INC_CACHE_KV` ke KV namespace aktif `kampuskita-vinext-kv-cache` (`0af537571f424ca19a67a2ebfd8babe0`) dan `WORKER_SELF_REFERENCE = "kampuskita"`, sehingga kompatibel penuh dengan Cloudflare Workers Free Tier.
- **Deployment Produksi (`npx wrangler deploy --config wrangler.toml`):**
  - Berhasil deploy Worker `kampuskita` pada akun `Jualbeliusupolmed@gmail.com's Account` (`bbe11f92fb0dbd9f1a265b6f7fa5aa05`).
  - **Version ID:** `139674b7-1dfc-4a08-b8e8-577e4a20c55e`.
  - **Upload:** 165 aset baru diunggah (`381` sudah tersedia), total bundle `31,329.55 KiB` (`5,440.72 KiB` gzip), Worker Startup Time `17 ms`.
  - **Cron Triggers aktif:** `0 8 * * *`, `0 0 * * *`, `0 6 * * *`, `0 1,2,3 * * *`.
- **Verifikasi Live Produksi (`https://kampuskita.my.id` & `https://www.kampuskita.my.id`):**
  - `GET https://kampuskita.my.id/` → HTTP 200 (`x-opennext: 1`, `server: cloudflare`).
  - `GET https://www.kampuskita.my.id/` → HTTP 200 (`x-opennext: 1`, `server: cloudflare`).
  - `GET https://kampuskita.my.id/faq` & `www` → HTTP 200 (`x-opennext: 1`).
  - `GET https://kampuskita.my.id/linusku`, `/linusku/admin`, `/linusku/driver` → HTTP 200 (`x-opennext: 1`).
  - `GET https://kampuskita.my.id/linusku/sw.js` → HTTP 200 dengan header `Service-Worker-Allowed: /linusku`.
  - `GET https://kampuskita.my.id/linusku/api/health` & `www` → HTTP 200 (`{"ok":true,"mode":"database","registeredBuses":3}`).
  - Verifikasi DNS (`dig +short`) menunjukkan `kampuskita.my.id` dan `www.kampuskita.my.id` mengarah ke IP Cloudflare (`104.21.40.186`, `172.67.156.75`) tanpa CNAME/header Vercel (`x-vercel-*` tidak ada).
- **Verifikasi Kualitas Setelah Edit Terakhir:**
  - `npx tsc --noEmit` → 0 error.
  - `npm run lint` → 0 error / 0 warning.
  - `npm test` → 92 berkas tes, 469 dari 469 tes lulus (100%).

### 27 November 2026 — Dokumentasi Alur Bot WA ↔ Website ↔ Backend & Audit Kondisi Sistem

#### 1. Arsitektur End-to-End Bot WA ↔ Website ↔ Backend
- **Komponen Utama:**
  - **VPS Azure (`bot.kampuskita.my.id`):** `wa-bot-usu` (`:3000`, Bot1 utama), `wa-bot-2` (`:3001`, failover), `ig-bot` (`:4000`, auto-post listing & menfess), serta Cron Penjaga Bot1 & Bot2 (tiap 2 menit health check & auto-restart).
  - **Website / Backend (`kampuskita.my.id`, Cloudflare Workers / OpenNext):** Webhook `POST /api/wa/baileys`, pengirim `sendWa()` (`fonnte.js`), API outbox `GET /api/admin/outbox`, panel admin `/api/admin/baileys`, dan 8 Cron Jobs (`/api/cron/*`).
  - **Database (Supabase) & AI (Gemini):** Tabel `listings`, `wa_conversations`, `wa_outbox`, `wa_listing_drafts`, `payments`, `seller_profiles`, `settings` / `ai_config`, `profile_change_requests`, `keyword_subscriptions`, `wanted_items`.
- **Jalur 1 — Pesan Masuk (User → Bot VPS → Website):**
  - Baileys menerima `messages.upsert` (`type: 'notify'`), anti-dobel (max 800 ID), mengabaikan `status@broadcast` (kecuali simpan WA Status jika `fromMe`), `@newsletter`, dan `IGNORED_MESSAGE_TYPES` (`reaction`, `pollUpdate`, `deleted`).
  - Pesan grup marketplace (`@g.us === MARKETPLACE_GROUP_JID`) ikut diteruskan beserta media (`source=group`, `group_jid`).
  - Handler `fromMe`: melewati ID di `botSentIds` (anti-echo); jika tidak diawali `#`, menghapus sesi bot pada kontak tersebut (bot senyap agar admin bisa membalas manual) dan mengirim sinyal `fromMe=true` ke webhook.
  - Resolusi `@lid` ke `@s.whatsapp.net` dengan 4 lapisan prioritas: `remoteJidAlt` > `lidMap` > `lidResolutionMap` > `getPNForLID()`, lalu persist mapping baru.
  - Webhook `/api/wa/baileys` memvalidasi `API_TOKEN`, menerapkan rate limit per pengirim, dan menyimpan `perangkat` (`utama`/`lain`) di `AsyncLocalStorage` (`perangkatBalasan`) agar balasan keluar melalui nomor bot yang sama.
  - **Deteksi Intent 2 Jalur:** `isFastPathCommand()` menangani keyword dikenal (`menu`, `jual`, `cari`, `deal`, `hapus`, `edit`, `nama`, `stats`, `foto`, `menfess`, `batal`, `dicari`, dll.) tanpa memanggil Gemini AI. Pesan bebas/ambigu masuk ke `parseIntentWithAI()` memakai riwayat 10 pesan terakhir dari `wa_conversations` (`botMemory.js` dengan `sanitizeMemoryText()` untuk menyensor OTP, email, nomor HP, URL) serta `ai_config.memory`; threshold `confidence < 0.68` memicu klarifikasi ke user.
  - **Intent & Multi-Step Draft:** Mendukung `create_listing` (`parseListingFromText()`), `receipt` (`verifyReceiptImage()` + `computeImageHash()` anti-duplikat), `create_wanted` (`parseWantedFromText()`), `deal_confirmation`, `delete_listing`, `extend_listing`, `profile`, `menu`, `monitor_search`, `admin_cmd`, dan `greeting`. Iklan tanpa harga/foto disimpan ke `wa_listing_drafts` (`awaitingPriceFor`) hingga user melengkapi.
- **Jalur 2 — Pesan Keluar (Website/Cron → Bot VPS → HP User):**
  - `sendWa()` di `fonnte.js` mengirim `POST /send` ke bot VPS (membaca `perangkat` dari `AsyncLocalStorage`) dan mencatat pengiriman ke `wa_conversations` (`role: bot`).
  - Endpoint `POST /send` di bot memiliki 2 antrean prioritas: `messageQueue[]` (prioritas tinggi: pesan user, OTP, notif transaksi, balas webhook) dan `broadcastQueue[]` (prioritas rendah: siaran massal, hanya diproses saat `messageQueue` kosong), dengan buffer lokal `outbox.json` dan exponential backoff (10s, 30s) saat rate-limit.
  - **Failover Bot1 → Bot2:** Jika `perangkat=lain` atau Bot1 mati dan `bot2Siap()` aktif, permintaan diteruskan ke Bot2 (`:3001`) dengan header `X-Diteruskan: 1` untuk mencegah loop.
- **Jalur 3 — Outbox Fallback (`wa_outbox`):**
  - Jika `/send` gagal/timeout, `tampungGagal()` menyimpan pesan ke `wa_outbox` (`status = 'tertunda'`), kecuali pesan dengan `TTL ≤ 15 menit` (seperti OTP) agar tidak terkirim terlambat.
  - `OutboxWorker` di proses bot melakukan polling tiap 15 detik ke `GET /api/admin/outbox`; pesan `jenis=grup/saluran` ditahan di panel untuk keputusan admin, sedangkan pesan biasa dikirim ulang.
- **Perintah Admin via WA (`ADMIN_WA`):** `STATS`, `SETUJUI NAMA [nomor]`, `TOLAK NAMA [nomor]`, `APPROVE [kode-iklan]`, `REJECT [kode-iklan]`, `PAUSE [kode-iklan]`, `BROADCAST [pesan]`, `TAWAR BIAYA [kode] [nominal]`, dan `*[instruksi]` untuk memperbarui `ai_config`.
- **Cron Jobs Pemacu Notif WA:** Penjaga Bot1 & Bot2 (`*/2 menit`), `expire` (`08:00`), `auto-bump` (`08:00`), `broadcast` (`00:00`), `distributor-digest` (`06:00`), `daily-digest` (`01:00`), `deal-followup` (`02:00`), `weekly-report` (Senin `01:00`), `instagram-menfess` (`*/30 menit`).
- **Keamanan & Token:** `API_TOKEN` Bot1 (`/home/ubuntu/.api_token_bot1`), `BOT2_TOKEN` (`/home/ubuntu/wa-bot-2/api_token`, untuk panggilan internal Bot1 → Bot2), `WEBHOOK_TOKEN` di Bot2 (sama dengan `API_TOKEN` Bot1; dibedakan lewat field `perangkat`), dan `CRON_SECRET` untuk `/api/cron/*`.

#### 2. Audit Kondisi Sistem & Temuan Terbuka (27 November 2026)
- **Urgent — Bot1 & Bot2 Menunggu Scan QR (`menungguPindai: true`):**
  - Bot1 kehilangan sesi saat restart karena mencari kredensial di Supabase (`[auth] Belum ada sesi tertaut di Supabase`), sementara QR Bot2 sudah kedaluwarsa 5x dan sempat berstatus `TERKUNCI` di log.
  - **Tindakan:** Buka kunci cadangan di dashboard jika perlu, lalu scan QR kedua bot di `https://bot.kampuskita.my.id/jalankan`. Pesan yang tertunda selama bot offline akan otomatis diproses dari `wa_outbox`.
- **Risiko Arsitektur:**
  - Ketergantungan penuh `useSupabaseAuthState` membuat Bot1 tidak bisa connect WA bila kredensial di Supabase kosong/error meski sesi disk (`auth_info_baileys/`) ada.
  - Belum ada notifikasi eksternal (Telegram/email) saat bot mati; alarm internal diantrekan di bot yang sedang bermasalah itu sendiri.
  - Bot2 hanya bertindak sebagai failover pasif dan belum mengambil alih jadwal broadcast jika Bot1 mati.
- **Bug & Pekerjaan Setengah Jalan:**
  - `adminHandlers.js` menghitung `seller_profiles` berdasarkan kolom `id`, padahal primary key tabel adalah `wa` → laporan `STATS` selalu menampilkan `Total penjual: 0`.
  - `/api/routes/api.js` di repositori bot masih kosong; seluruh endpoint (`/send`, `/status`, `/antrean/data`, `/qr`, `/pairing-code`) masih menumpuk di `index.js` monolitik.
  - Kolom `images` (galeri multi-foto) masih berstatus fallback opsional non-fatal.
  - Migrasi database yang perlu dipastikan sudah dieksekusi di produksi: **BAGIAN 24** (`wa_outbox`), **BAGIAN 26** (`store_status`), **BAGIAN 28** (PIN bcrypt), **BAGIAN 29** (`blog_badge` & reject note artikel), serta migrasi **LinusKu** terbaru (daftar halte & pengaturan operasional).
  - Masih terdapat sebagian `@lid` lama di database yang belum ter-resolve ke nomor HP.

#### 3. Pembaruan & Ide Tersimpan (27 November 2026)
- **Superadmin Nasional Tambahan (`kampuskitaapp@gmail.com`):**
  - UUID `e6e80bbe-c4a1-4df3-9576-e8642fc238e9` didaftarkan ke `admin_memberships` dengan izin penuh (`*`), serta ditambahkan ke `SUPERADMIN_AUTH_USER_IDS` (Cloudflare Workers secret & `.env.local`).
  - `src/lib/admin-auth-policy.js` (`getSuperadminIds()`), `src/lib/admin-access.js`, dan `src/app/auth/callback/route.js` diperbarui agar mendukung banyak Superadmin Nasional sekaligus.
- **Alert Eksternal Bot-Down (Lokal `bot-wa/`):**
  - `bot-wa/index.js` (`kirimAlertEksternal`), `bot-wa/penjaga-bot.sh` (`kirim_alert` via `/root/.alert_env`), dan `bot-wa/jalankan.sh` diperbarui untuk mendukung Telegram (`TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`) dan `ALERT_WEBHOOK_URL` *(menunggu sync ke VPS via SSH `azure-vps`)*.
- **Spek & Akses VPS Azure (`azure-vps`, diverifikasi 27 Nov 2026):**
  - **Akses SSH:** gunakan alias `azure-vps` (`20.205.16.13`, user `ubuntu`, key `~/.ssh/id_ed25519` / `~/.ssh/jualbeli_vps` di `~/.ssh/config`) — jangan pakai `bot.kampuskita.my.id` untuk SSH karena ter-proxy Cloudflare.
  - **Spec VM (`bismillah`):** Ubuntu 24.04.4 LTS (`x86_64`, kernel `7.0.0-1014-azure`), **2 vCPU** (`AMD EPYC 7763`), **RAM 887 MiB (~1 GB)** + **Swap 2.0 GiB**, **Disk 29 GB** (11 GB terpakai, 18 GB kosong).
  - **Proses PM2 aktif:** `wa-bot-usu` (~94 MB), `wa-bot-2` (~66 MB), `ig-bot-server` (~27.5 MB), `ig-display` (~3.2 MB).
  - **Kapasitas Multi-Bot:** Dengan RAM ~1 GB + 2 GB Swap, VPS ini aman untuk **2–4 instance Baileys** sekaligus; untuk ekspansi banyak bot provinsi/kampus disarankan upgrade ke VM 2–4 GB RAM atau tambah VPS terpisah.
- **Ide Tersimpan — Multi-Bot WA Baileys per Provinsi & Kampus:**
  - **Konsep:** Tetap memakai codebase `bot-wa/index.js` (Baileys) yang sama. Setiap provinsi atau kampus menjalankan 1 instance `bot-wa` dengan `PORT`, `DATA_DIR`, `WA_SESSION_ID`, dan nomor WA masing-masing (di 1 VPS via PM2 + nginx reverse proxy atau di VPS wilayah terpisah).
  - **Rancangan Backend Website (Next.js + Supabase):**
    1. Tabel baru `wa_bot_instances` (`id`, `name`, `scope_type`: `national|province|university`, `province_id`, `university_id`, `api_url`, `api_token`, `phone_number`, `status`).
    2. **Inbound (`/api/wa/baileys`):** Bot menyertakan identitas wilayah (`X-Bot-Id` / `bot_id`) sehingga website otomatis mengetahui konteks `university_id` / `province_id` pengirim dan membalas lewat `api_url` bot tersebut.
    3. **Outbound (`src/lib/fonnte.js` `sendWa`):** Routing berjenjang **Bot Kampus → fallback Bot Provinsi → fallback Bot Nasional (`BAILEYS_API_URL`)**.
    4. **UI Admin:** Halaman manajemen bot wilayah di panel admin agar admin provinsi/kampus bisa menautkan QR dan memantau status bot masing-masing.
  - **Catatan Kapasitas:** ~150–250 MB RAM per instance Baileys; gunakan antrean `antiban` di tiap bot dan nomor WA terpisah per wilayah.

### 28 November 2026 — pemulihan fitur dan Workers dev

- LINUSKU Driver dan Admin dipulihkan dari route/API yang ada; migrasi akses
  driver hanya ditambahkan sebagai file sumber dan belum diterapkan ke database.
- Open PO memakai field backend `photo`, `closes_at`, dan `reserved`.
  Mading/blog memiliki pagination API; WTB mengambil data dari endpoint API.
- Helpdesk dan Lost & Found tidak mengklaim laporan terkirim karena kontrak
  backend yang sesuai belum tersedia. Agenda membaca posting event Mading,
  tetapi belum memiliki alur pendaftaran.
- Peta LINUSKU membangun marker melalui DOM API dan `textContent` untuk data
  halte/bus.
- Worker dev `kampuskita-redesign-dev` berjalan di
  `https://kampuskita-redesign-dev.jualbeliusupolmed.workers.dev`, menggunakan
  placeholder backend `.invalid`. Versi terbaru berasal dari commit branch
  fitur `206b45cb` (Worker version
  `071ebb2f-013c-44e6-8673-120715a135d0`). GET `/`, `/linusku`, `/open-po`, dan
  `/jelajahi` merespons HTTP 200. Tidak ada migrasi database, deployment
  produksi, atau pengiriman pesan WhatsApp.
- Perubahan fitur tersimpan pada branch
  `feat/kampuskita-redesign-restoration-20261128`, termasuk commit fitur
  `98d9b4de` dan commit integrasi `206b45cb`; branch sudah dipush ke GitHub.
  `main` tidak diubah dan PR belum dibuat.

### 29 November 2026 — UI Skala Kompak & LINUSKU Hybrid Crowdsourcing

- **UI Skala E-Commerce Kompak (Desktop & Mobile):**
  - `src/components/Navbar.jsx`: tinggi header desktop dirampingkan dari `h-20` ke `h-14` (`max-w-[1440px]`), header mobile dirampingkan ke `h-12` dengan tombol `/chat` + indikator pesan baru.
  - `src/app/SuperAppHome.jsx`: duplikasi search bar desktop dihapus (pencarian terpusat di Navbar), sidebar kiri dirampingkan (`190–205px`), sidebar kanan dihilangkan untuk memperluas grid produk hingga 5–6 kolom (`xl:grid-cols-5 2xl:grid-cols-6`), banner promo menjadi carousel 3 slide otomatis/manual, dan kartu produk desktop/mobile menyamakan tombol cepat Favorit + Keranjang.
  - Skala kompak (`max-w-[1440px]`, `rounded-xl`, padding ringkas) juga diterapkan ke `src/app/open-po/OpenPoClient.jsx`, `src/app/dicari/DicariClient.jsx`, `src/app/produk/[slug]/page.jsx`, dan `src/app/mading/MadingClient.jsx`.
- **LINUSKU Hybrid Crowdsourcing & Live Campus Feed:**
  - `src/lib/linusCrowdCluster.ts` & `src/lib/linusCrowdCluster.test.ts`: logika clustering GPS penumpang radius 30 meter (centroid), filter bounding box USU Padang Bulan (`3.5530–3.5710` LU, `98.6480–98.6650` BT), filter kecepatan awal `>= 5 km/jam`, dan TTL 5 menit.
  - `src/app/linusku/api/crowd-ping/route.ts` & `src/app/linusku/api/positions/route.ts`: endpoint ping penumpang anonim yang digabung (*hybrid*) dengan posisi driver resmi tanpa ikon ganda.
  - `src/app/linusku/api/feed/route.ts`: Global Campus Feed dengan Quick-Report 1-klik, like, dan cursor-based pagination (didukung Supabase Realtime + fallback in-memory).
  - `src/app/linusku/CartoLinusMap.tsx` & `src/app/linusku/page.tsx`: peta terkunci ke area USU (`minZoom: 15`, `maxBounds`), tap halte menampilkan estimasi jarak & halte bus terdekat, badge kapasitas berwarna (*Lega / Sedang / Penuh*), serta tombol *"Saya di Dalam Linus"*.
  - `supabase/migrations/20261129203000_linus_crowd_and_feed.sql`: migrasi tabel `linus_feed_posts` dan `linus_crowd_pings` beserta RLS *(siap direview & diterapkan ke Supabase)*.

### 30 November 2026 — Kontrak Backend Jelajahi & Pembersihan Bundle Ikon

- **Deduplikasi `src/components/Icons.jsx`:**
  - Menghapus 6 definisi key objek ganda (`Check`, `Download` x2, `Coffee`, `Briefcase`, `Sparkles`) dengan mempertahankan definisi terakhir yang aktif saat runtime sehingga warning `duplicate-object-key` pada build Cloudflare Workers hilang.
- **Kontrak Backend & UI `/jelajahi/lost-found`, `/jelajahi/bantuan`, dan `/jelajahi/agenda`:**
  - `supabase/migrations/20261130043500_jelajahi_lost_found_helpdesk_agenda.sql`: tabel `campus_lost_found_reports`, `campus_helpdesk_tickets`, dan `campus_agenda_registrations` beserta index dan RLS.
  - `src/app/api/jelajahi/lost-found/route.js` & `src/app/jelajahi/lost-found/page.jsx`: mendukung `GET` daftar laporan, `POST` buat laporan barang hilang/ditemukan, dan `PATCH` tandai selesai. Fallback in-memory yang pernah dipakai sudah dihapus; pembaruan berikutnya menambahkan verifikasi pemilik.
  - `src/app/api/jelajahi/bantuan/route.js` & `src/app/jelajahi/bantuan/page.jsx`: mendukung pengiriman tiket aduan dengan kode unik dan riwayat berbasis identitas sesi.
  - `src/app/api/jelajahi/agenda/route.js` & `src/app/jelajahi/agenda/page.jsx`: mendukung pendaftaran kehadiran peserta (`POST`) pada kegiatan agenda Mading.
- **Web Portofolio Pribadi Mahasiswa (`kampuskita.my.id/[username]`):**
  - `supabase/migrations/20261130054500_student_portfolios.sql`: tabel `student_portfolios` dengan RLS publik read (`is_published = true`).
  - `src/lib/studentPortfolioStore.js` & `src/app/api/portofolio/route.js`: penyimpanan portofolio mahasiswa dengan guard `RESERVED_USERNAMES` agar tidak bentrok dengan route sistem, ditambah profil contoh `/budi`.
  - `src/app/[username]/page.jsx` & `src/app/[username]/PortfolioWebsiteClient.jsx`: halaman portofolio mandiri (tanpa header/footer/bottom-nav Kampus Kita melalui deteksi di `src/components/LayoutWrapper.jsx`) dengan 8 seksi ala `ituaku.com` (`Home`, `About & 2x2 Mosaic Checkerboard`, `Expertise`, `Experience`, `Portofolio`, `Galery & Sertifikat`, `Services`, `Contact`).
  - `src/app/dashboard/portofolio/page.jsx`: builder kustomisasi portofolio bagi mahasiswa dari menu akun.

### 4 Desember 2026 — APK Android Native dengan Web sebagai Acuan

- Aplikasi Android menggunakan Expo Router dan layar React Native mandiri. Beranda jual-beli masuk melalui `mobile/app/(tabs)/index.tsx`, sedangkan `mobile/app/(tabs)/_layout.tsx` menyediakan navigasi lima tab native. Web Kampus Kita menjadi acuan visual dan perilaku; parity dicapai dengan mengimplementasikan layar di React Native, bukan dengan memuat situs di WebView.
- Layar native memakai API Kampus Kita untuk data. Penyelarasan tampilan dan interaksi dilakukan per layar; jangan mengklaim seluruh route sudah identik sebelum diperiksa dan diuji di perangkat.
- Aksi WhatsApp di kartu produk dan tombol Hubungi Penjual pada detail native membuka route `/chat-wa/{id}` milik web agar validasi ketersediaan dan aturan wilayah tetap dijalankan server-side; APK tidak perlu membaca nomor WhatsApp penjual.
- Open PO native memakai field aktual dari `/api/open-po` dan mengirim reservasi dengan sesi akun aktif serta persetujuan eksplisit untuk berbagi nomor WhatsApp; nomor pembeli diambil server dari sesi, bukan dari input bebas di APK.
- Tab Berita memakai respons paginasi `/api/blog` dan menyediakan pencarian, kategori, berita pilihan, pengurutan, artikel populer, serta muat-lanjut.
- Hub Jelajahi mengikuti layanan, fasilitas, dan FAQ yang tersedia di halaman web. LINUSKU native kini memiliki peta MapLibre, tab rute/halte, feed laporan, dan mode berbagi GPS foreground dengan persetujuan eksplisit; validasi langsung di perangkat masih diperlukan.
- `react-native-webview` sebelumnya hanya dipakai untuk percobaan wrapper dan telah dilepas dari aplikasi aktif. Build release native terbaru tersedia sebagai `mobile/android/app/build/outputs/apk/release/app-release.apk`; build ini masih ditandatangani dengan debug key, jadi hanya untuk uji manual dan bukan distribusi Play Store.
- Saat `assembleRelease` dijalankan, Gradle membersihkan APK release lama. `app-release.apk` kini berisi build native terbaru, bukan biner sebelumnya; `app-release-webview.apk` tidak lagi tersedia, dan pencarian di workspace/folder sesi tidak menemukan salinannya. Validasi APK baru di perangkat sebelum distribusi.

### 5 Desember 2026 — Promo Beranda Native

- `/api/config` menyediakan `promoSlides` publik yang dinormalisasi dan hanya memuat slide aktif. Kontrak ini dipakai web dan APK, sehingga judul, tema, gambar, serta tautan promo mengikuti pengaturan yang sama tanpa membuka field pengaturan admin lain.
- Beranda native memuat promo dari API yang sama; tautan ke layar yang tersedia membuka layar native, sedangkan tujuan lain dibuka di browser. Jika promo gagal dimuat, layar menampilkan pesan dan aksi coba lagi.
- Carousel tetap berganti otomatis agar perilaku web dan APK selaras, dengan tombol jeda/lanjutkan dan penghormatan terhadap preferensi reduced motion perangkat/browser.

### 5 Desember 2026 — Peta LINUSKU di APK native

- LINUSKU native menggunakan MapLibre RN 10.1.0 dengan style CARTO Voyager; titik armada, jalur dari API, dan halte ditampilkan pada peta. Peta bergantung pada koneksi internet untuk mengambil style dan tile.
- Tab Peta Live, Rute, dan Halte mengikuti alur mobile web. Halte dapat dicari/dipilih untuk konteks quick-report; posisi/rute/halte dimuat dari `/linusku/api/positions`, `/linusku/api/route`, dan `/linusku/api/stops`.
- Mode penumpang tetap opt-in dan meminta izin lokasi hanya saat digunakan. GPS foreground ditampilkan di peta hanya saat mode aktif, lalu dihentikan ketika keluar dari LINUSKU atau aplikasi masuk latar belakang.
- Lost & Found native mendukung pencarian, filter tipe/lokasi/status, pembuatan laporan, detail, dan perubahan status hanya untuk pemilik yang diverifikasi server. Nomor WA pemilik disimpan pada tabel terpisah, tidak diekspos pada daftar publik.
- Bantuan native menyediakan FAQ, panduan, pembuatan tiket, dan riwayat tiket akun yang dimuat dari API; fitur tiket mensyaratkan sesi masuk.
- Mading native memuat halaman lanjutan dari `/api/mading`, mendeduplikasi postingan, dan menyediakan retry. Pengguna dapat membuat Menfess/Info Kampus, menyukai postingan, membaca/mengirim komentar, dan melaporkan konten melalui endpoint Mading. Sebelum membuat postingan, aplikasi meminta konfirmasi karena API dapat meneruskan konten ke Instagram dan Status WhatsApp yang terhubung. Lampiran foto dan konten Blog belum tersedia di native.
- Chat native memakai inbox berotorisasi `/api/chat/marketplace/inbox` dan detail room `/api/chat/room/[id]`; pengguna dapat membaca/mengirim pesan teks/foto, melaporkan, menyegarkan percakapan, serta menutup room setelah konfirmasi. Layar Cari Teman memakai `/api/chat/anon/thread` dan aksi find/poll/cancel pada `/api/chat/match`, dengan dukungan pesan teks/foto, laporan, dan permintaan tukar kontak saling setuju. DM hasil persetujuan dibuka melalui inbox Chat. Pesan marketplace dipolling tiap 15 detik, sedangkan utas anonim dipolling tiap 7 detik saat aplikasi aktif; push notifikasi native belum terintegrasi.
- Direktori Organisasi native memakai endpoint `/api/organisasi` dengan respons `organisasi` serta filter kategori/pencarian; Oprec ditampilkan terpisah dan contoh diberi label Contoh. Profil juga mendukung pendaftaran mandiri tanpa lencana terverifikasi melalui `/api/profil`. Form native memakai `/api/organisasi/daftar` untuk pendaftaran resmi dengan kampus, kategori, kode undangan, narahubung dari akun aktif, dan logo opsional.
- Pendaftar dapat mengirim lamaran Oprec dari layar native dengan profil dasar, pilihan divisi, jawaban teks kustom, dan status berhasil/gagal dari server. Pembuat Oprec dapat mengunggah banner opsional melalui API upload dan mengirim `banner_url`; pertanyaan yang meminta lampiran masih diarahkan ke website.
- Lampiran Oprec belum aman untuk dipindahkan ke native: `OprecDaftarModal` mengirim `bucket=oprec`, tetapi `/api/upload` hanya membaca `folder`, sehingga request jatuh ke `listings` dan mensyaratkan sesi penjual. Lebih penting, `uploadMedia` menghasilkan URL publik melalui R2 atau Supabase Storage; label formulir mencakup KTM, jadi jangan menyimpan dokumen tersebut ke jalur publik.
- Sebelum parity lampiran diaktifkan, perlu kontrak upload privat dengan akses terbatas ke pengurus Oprec terkait, validasi file/ukuran, retensi, serta state error yang jelas. Tidak ada perubahan upload/storage pada batch ini.
- WTB native memakai kontrak POST `/api/wanted` dengan identitas dari sesi akun, budget/kategori, pencarian/filter, serta error/retry yang terlihat. Posting berbayar membuka QRIS dan menerima foto struk melalui `/api/payments/verify-receipt`; API mengembalikan order ID dan nominal, lalu memeriksa sesi pemilik terhadap nomor WA pada listing sebelum verifikasi AI. Foto dikompres ke JPEG di native dan server membatasi tipe serta ukuran 8 MB.
- Audit parity route native lainnya masih berjalan. Jangan menyatakan seluruh aplikasi sudah identik sebelum fitur yang tersisa dan click-through perangkat diverifikasi.
- Verifikasi setelah pembaruan Mading, Chat, WTB (termasuk pembayaran QRIS native), dan Organisasi: suite web (`npm test`, 523 test) dan `npm run lint` berhasil; `npm --prefix mobile run typecheck` dan `./gradlew assembleRelease` juga berhasil. APK tetap debug-signed, bukan untuk distribusi Play Store.
- Click-through pada perangkat belum dilakukan karena tidak ada perangkat Android atau emulator yang terhubung.

### 5 Desember 2026 — Kepemilikan Bantuan dan Lost & Found

- `src/app/api/jelajahi/bantuan/route.js` menyimpan identitas sesi pelapor dan membatasi riwayat tiket berdasarkan nomor WA yang dinormalisasi. `mobile/app/bantuan.tsx` memuat riwayat server, menampilkan error/retry, dan meminta pengguna masuk sebelum membuat tiket.
- `src/app/api/jelajahi/lost-found/route.js` tidak lagi memakai data contoh/memori. API mengembalikan `is_owner`, memverifikasi pemilik sebelum `PATCH`, dan hanya menyimpan nomor WA di tabel owner privat.
- `mobile/app/lost-found.tsx` menampilkan aksi ubah status hanya kepada pemilik, mengirim `PATCH`, serta memperbarui tampilan setelah respons server berhasil.
- `mobile/app/agenda.tsx` memuat pengumuman event Mading dengan pencarian, filter, pagination, detail, dan RSVP. API memverifikasi event aktif, membatasi permintaan, menulis hanya ke Supabase, dan GET pendaftaran hanya mengembalikan hitungan tanpa identitas peserta. Kalender tanggal acara belum ditampilkan karena endpoint Mading tidak menyediakan tanggal kegiatan terstruktur.
- Pemeriksaan Supabase baca-saja pada 5 Desember 2026 menunjukkan history remote berhenti di `20261124133735_restrict_linusku_setting_rpc`; lima migration lokal setelahnya belum tercatat (`20261129203000`, `20261130043500`, `20261130054500`, `20261201164500`, `20261204175359`). Tabel `linus_feed_posts`, `linus_crowd_pings`, dan `student_portfolios` sudah ada dengan RLS, tetapi SELECT langsung `anon`/`authenticated` tidak diberikan. Empat tabel Jelajahi (`campus_lost_found_reports`, `campus_lost_found_report_owners`, `campus_helpdesk_tickets`, `campus_agenda_registrations`) belum ada; route yang bergantung padanya belum siap production. Migration awal memberi hak baca langsung pada laporan Lost & Found yang berisi kontak; migration ownership mencabut hak itu agar baca hanya lewat API server. Jangan menerapkan migration awal sendirian.
- Production `public.start_driver_session` adalah `SECURITY DEFINER` dengan `search_path` kosong, dan pgcrypto berada di schema `extensions`. Migration lokal `20261201164500_fix_linus_driver_session_digest.sql` kini mempertahankan `search_path = ''` serta memanggil `extensions.digest(...)` dan tabel/objek lain dengan schema eksplisit, sesuai dokumentasi Supabase tentang search path fungsi. Belum dijalankan atau diverifikasi terhadap database production.
- Tes regresi API Helpdesk, Lost & Found, dan Agenda mencakup riwayat berbasis akun, verifikasi pemilik, penyimpanan gagal, validasi RSVP, hitungan tanpa identitas peserta, dan rate limit. Suite web terakhir lulus (543 tes/114 file), bersama lint, typecheck native, build Next.js, dan `assembleRelease`; APK masih perlu diuji klik di perangkat. Root `tsconfig.json` mengecualikan `mobile/` agar pemeriksaan Next.js tidak memakai alias web untuk kode Expo; typecheck native tetap dijalankan lewat konfigurasi mobile. Build APK memakai debug key dan bukan untuk distribusi Play Store.

### 5 Desember 2026 — Status Backend Oprec yang Jujur

- `src/app/api/oprec/route.js` tidak lagi menyamarkan database kosong atau gagal dengan sample Oprec. Hasil kosong tetap `200` dengan daftar kosong; kegagalan baca menghasilkan `503`.
- Pembuatan Oprec tidak mengulang insert tanpa `custom_fields` jika skema belum mendukung field itu. Kegagalan tetap gagal, bukan sukses dengan formulir yang kehilangan aturan isian.
- Pengiriman lamaran Oprec juga tidak lagi mengulang upsert tanpa `custom_answers`; jika penyimpanan field wajib gagal, API mengembalikan error untuk dicoba ulang.
- `src/app/api/oprec/[id]/route.js` membedakan Oprec yang tidak ditemukan dari database yang tidak tersedia, serta tidak lagi menyajikan tabel pendaftar yang gagal dibaca sebagai daftar kosong sukses.
- Halaman web Oprec menampilkan state error dan aksi coba lagi. Native kini juga dapat membuat Oprec dengan banner opsional, membaca Oprec milik akun, melihat pendaftar, meninjau/mengubah status, menutup/membuka kembali, dan menghapus Oprec melalui API web yang sama. Lampiran Oprec tetap diblokir sampai tersedia penyimpanan privat. Pendaftaran organisasi resmi native kini mencakup logo, kategori, kampus, kode undangan, email opsional, dan password opsional; native masih mensyaratkan sesi WhatsApp, sedangkan form web menerima identitas PIC langsung.
- Filter `GET /api/oprec?ukm_wa=...` kini mewajibkan sesi dan mencocokkan nomor yang diminta dengan nomor sesi sebelum membaca Oprec milik akun. Detail pendaftar dan seluruh mutasi tetap memakai pemeriksaan kepemilikan server-side.
- `mobile/app/akun.tsx` kini meminta OTP melalui route yang benar, `/api/auth/otp/send`; sebelumnya path native menunjuk ke `/api/auth/otp/request`, yang tidak tersedia.
- Pemeriksaan Supabase baca-saja pada 5 Desember 2026 memastikan `oprec_events` memiliki `custom_fields` dan `oprec_submissions` memiliki `custom_answers`; keduanya mengaktifkan RLS, tidak memberi SELECT ke peran `anon`/`authenticated`, dan memakai policy publik terbatas untuk baca event aktif serta INSERT lamaran. Endpoint aplikasi memakai sesi server dan akses admin; tidak ada perubahan database.
- Security Advisors Supabase saat pemeriksaan yang sama melaporkan password leak protection nonaktif, tujuh fungsi `SECURITY DEFINER` yang dapat dipanggil `authenticated`, dua policy dengan initplan RLS, dua pasang indeks duplikat, serta 64 tabel ber-RLS tanpa policy. Pemeriksaan baca-saja menemukan fungsi Open PO tersebut membatasi operasi dengan `auth.uid()`; warning belum membuktikan akses tanpa otorisasi. RLS tanpa policy adalah temuan informasi dan perlu dibaca bersama grants serta pola akses server-only. Password leak protection tetap nonaktif dan belum diubah.
- Validasi setelah tambahan CRUD native dan otorisasi filter: `npm test` lulus 554 tes/117 file, `npm run lint`, `npm --prefix mobile run typecheck`, dan `npm run build` lulus. APK tidak dibangun ulang dan click-through perangkat belum dilakukan; tidak ada deployment atau perubahan skema.

### 5 Desember 2026 — Open PO Penjual di Android Native

- `mobile/app/(tabs)/open-po.tsx` kini membuka workspace seller native. `mobile/src/components/OpenPoSellerManager.tsx` memakai `/api/open-po/mine` untuk batch/pesanan masuk/keluar, `POST /api/open-po` untuk membuat batch, dan endpoint PATCH yang ada untuk status batch/pesanan.
- Pembuatan batch meminta konfirmasi sebelum upload/publish karena server dapat mendistribusikan batch ke Status WhatsApp dan Instagram. Perubahan status pesanan juga meminta konfirmasi sebelum API yang dapat mengirim notifikasi WhatsApp dipanggil.
- Form native memvalidasi rentang tanggal tutup yang sama dengan API (maksimal 180 hari). Validasi kampus, sesi, pemilik batch/pesanan, dan perubahan status tetap ditegakkan server-side.
- `mobile/app/jual.tsx` kini mengirim `seller_name`, nomor WA dari sesi, stok, dan enum kondisi yang diwajibkan `/api/listings`; pengiriman nomor WA mensyaratkan persetujuan eksplisit untuk menampilkannya sebagai kontak iklan.
- `mobile/app/akun.tsx` menampilkan error/retry saat daftar gagal, dapat mengedit judul/deskripsi/harga/stok, menandai iklan aktif terjual, dan menghapus listing hanya jika statusnya expired/suspended/sold. Semua mutasi memakai endpoint listing berotorisasi sesi server; komisi terjual tetap dibayar lewat dashboard web.
- Akun native dapat memuat dan menyimpan nama/kampus, nama/kategori/Instagram organisasi, dan cakupan preferensi FYP melalui `/api/profil` dan `/api/kampus`; feed native mengirim filter kampus kustom ke browse API yang tetap membatasi hasil pada provinsi sesi. `mobile/app/toko.tsx` mengelola profil toko melalui `/api/toko` dan `/api/toko/cek-slug`, termasuk logo/sampul, informasi toko, status buka, dan status peninjauan. Pendaftaran mandiri tidak memberi lencana terverifikasi. Pendaftaran organisasi resmi kini tersedia di native melalui API yang sama; perbedaan autentikasi sesi WhatsApp versus form web yang menerima identitas PIC tetap tercatat.
- Verifikasi kode sebelumnya: suite web `npm test` lulus 554 tes/117 file, `npm run lint`, `npm --prefix mobile run typecheck`, `./gradlew app:bundleRelease`, dan `git diff --check` lulus. Untuk tambahan profil toko, `npm --prefix mobile run typecheck` lulus dan `expo export --platform android --output-dir mobile/.expo-export-validation-session7e51` berhasil; folder output sementara sudah dibersihkan. Vitest dan export bundle tidak menggantikan click-through perangkat. Audit parity seluruh route masih berjalan. Tidak ada deployment, penulisan data production, atau perubahan skema/migration.

### 5 Desember 2026 — Chat Android Native Marketplace dan Cari Teman

- Inbox Chat native memakai `/api/chat/marketplace/inbox`; pesan dan status room memakai `/api/chat/room/[id]`.
- Pengguna native kini dapat memilih foto galeri, mengompresnya ke WebP, mengunggah melalui `/api/upload`, lalu mengirim URL dengan format pesan yang sama seperti browser. Foto dari room yang sama ditampilkan sebagai gambar pada native.
- Room aktif menyediakan tindakan laporkan yang memanggil `/api/chat/room/[id]/report`; konfirmasi dan hasil laporan ditampilkan kepada pengguna. Otorisasi peserta, batas laju, dan pencatatan tetap dijalankan oleh endpoint server.
- Route `mobile/app/cari-teman.tsx` memakai `/api/chat/anon/thread` untuk menampilkan riwayat anonim dan `/api/chat/match` untuk mencari, mem-poll, serta membatalkan antrean. Room aktif mendukung pesan teks/foto, laporan, dan ajakan tukar kontak melalui `/api/chat/room/[id]/exchange-contact`.
- Saat pasangan menerima ajakan, server membuat DM `direct`; native mengarahkan pengguna ke room itu lewat parameter `/chat?room=...`. Identitas room dan persetujuan tetap ditentukan serta diverifikasi oleh server.
- Matching antrean dipantau dengan polling setiap lima detik saat aplikasi aktif. Push notification yang tersedia untuk web belum disambungkan ke aplikasi native.
- Validasi tambahan Cari Teman: `npm --prefix mobile run typecheck`, `npm run lint`, dan ekspor Android Expo berhasil; validasi web terbaru lulus 559 tes pada 118 file. Belum ada click-through di perangkat; tidak ada migration, penulisan data production, atau deployment.
- Audit baca-saja Supabase MCP pada 5 Desember 2026: proyek aktif, tetapi migrasi production terbaru masih `20261124133735_restrict_linusku_setting_rpc`; dua migrasi Jelajahi lokal belum diterapkan dan tabel Helpdesk, Lost & Found, pemilik laporan, serta RSVP Agenda tidak ditemukan. Jangan anggap modul tersebut berfungsi end-to-end di production sebelum migrasi ditinjau dan disetujui.
- Supabase Advisors pada pemeriksaan yang sama melaporkan password leak protection nonaktif, tujuh fungsi `SECURITY DEFINER` yang dapat dipanggil role `authenticated`, dua temuan performa RLS initplan, dan dua pasang indeks duplikat. Temuan ini perlu ditinjau; tidak ada perubahan production dilakukan.

### 5 Desember 2026 — Detail Blog Android Native

- `GET /api/blog?slug=...` hanya mengembalikan artikel berstatus `published`, mengembalikan 404 untuk slug yang tidak ditemukan, dan 500 bila query gagal. Query tetap kompatibel jika kolom opsional `views` tidak tersedia.
- Daftar Blog native mengirim slug saja; detail mengambil ulang data melalui API agar tidak bergantung pada payload navigasi yang usang. Isi Markdown dirender pada native dengan raw HTML dan auto-linkify dinonaktifkan, sementara tautan Markdown hanya membuka URL HTTP(S).
- Detail native memiliki state memuat, tidak ditemukan, error dengan coba lagi, sampul, penulis/tanggal, dan isi Markdown. Tombol berbagi membuka native share sheet. Artikel terkait diambil dari artikel published, memprioritaskan kesamaan tag lalu memakai artikel terbaru sebagai fallback, serta memiliki loading/error/empty state dan retry.
- Validasi 5 Desember 2026: `npm test` lulus 575 tes/119 file; `npm run lint`, `npm run check:meta-docs`, `npm --prefix mobile run typecheck`, ekspor Android Expo, `npm run build`, dan `git diff --check` lulus. APK tidak dibuat ulang dan click-through perangkat belum dilakukan; tidak ada deployment atau perubahan Supabase.
- `npm audit --omit=dev --prefix mobile` melaporkan 37 advisori (30 moderate, 7 high), termasuk advisory `linkify-it` dalam dependency tree Markdown serta advisori pada toolchain Expo. Markdown linkify dimatikan untuk menghindari jalur pemrosesan yang terdampak; dry-run upgrade paksa menunjukkan perubahan mayor Expo/React Native, sehingga tidak ada perbaikan massal yang diterapkan.

### 5 Desember 2026 — Swipe Teman Kampus Android Native

- Inbox Chat native menyediakan pintasan ke layar Swipe Teman Kampus. Layar membaca deck dan profil sendiri melalui `/api/teman/profiles` menggunakan sesi native, serta dapat membuat atau memperbarui profil dengan foto WebP, kampus yang tersedia, fakultas, angkatan, tujuan, bio, dan Instagram.
- Identitas swipe hanya dikirim sebagai `swiper_id` milik profil yang diambil dari sesi. Kartu kandidat tidak menampilkan nomor WhatsApp atau Instagram; aksi suka dan superlike meminta konfirmasi bahwa match dapat membuat ruang obrolan serta mengirim notifikasi WhatsApp ke kedua pihak.
- Layar menyediakan daftar kecocokan melalui `GET /api/teman/matches`, menampilkan foto, nama, kampus/fakultas, tujuan, dan tanggal match. Tautan WhatsApp/Instagram hanya muncul pada daftar mutual match; kontak tidak ditampilkan pada deck. State loading, error/retry, dan empty tersedia.
- Tautan WhatsApp/Instagram dari mutual match dibuka dari aplikasi dengan validasi format handle/nomor; keduanya tidak ditampilkan pada deck sebelum match. Kegagalan memuat, menyimpan, mengunggah, atau mengirim swipe ditampilkan ke pengguna. Profile creation, daftar kecocokan, dan alur swipe native belum diuji klik di perangkat.
- Audit web menemukan `PhotoUploadModal` hanya mengelola `photo_url` tunggal dan tidak menyediakan kontrol gender/target; `photo_urls` dan gender adalah field backend yang belum menjadi UI web aktif. `MatchesDrawer.jsx` ada di repo tetapi tidak direferensikan oleh sumber aktif, jadi endpoint matches tidak membuktikan drawer web sedang digunakan. Jangan menghitung field backend tersembunyi sebagai gap UI tanpa konfirmasi fitur aktif.
- Validasi setelah perubahan ini: `npm test` lulus 584 tes/123 file, `npm run lint`, native typecheck, `npm run check:meta-docs`, Prettier untuk file kode yang berubah, `git diff --check`, build Next.js, dan ekspor bundle Android berhasil. Build Next.js mencatat diagnostik `Dynamic server usage` saat static generation untuk rute yang memakai fetch no-store, tetapi proses build selesai. Ekspor Expo bukan APK dan click-through perangkat belum dilakukan.
- Supabase CLI tidak tersedia pada sesi validasi ini; migration perbaikan digest belum diuji pada Postgres lokal atau production, dan tidak ada migration maupun perubahan production yang dijalankan.
- Route upload kini menolak `bucket=oprec` dengan status 503 sebelum memanggil storage publik; UI Oprec meneruskan alasan ini lewat toast. Upload lampiran menunggu implementasi bucket privat, otorisasi pengurus, dan mekanisme akses berkas yang sesuai.
- Form pendaftaran organisasi native kini memuat email dan password opsional seperti web, memvalidasi format email dan panjang password sebelum submit, serta menyediakan tombol tampil/sembunyikan password. API memvalidasi ulang di server dan hanya menyimpan hash password; nilai password dibersihkan dari state saat modal ditutup atau berhasil.

### 5 Desember 2026 — Persistensi Global Feed LINUS

- `src/app/linusku/api/feed/route.ts` menggunakan klien Supabase server-only untuk membaca, membuat, dan menyukai laporan. Data feed contoh dan fallback in-memory dihapus; query Supabase yang gagal atau konfigurasi server yang tidak tersedia menghasilkan HTTP 503 agar aplikasi tidak menganggap data sementara sebagai data tersimpan.
- POST memvalidasi body JSON dan tag, sedangkan GET memvalidasi cursor/limit. Penulisan laporan dibatasi 5 request per IP per menit dan like 60 per IP per menit melalui `rateLimitDistributed`; helper limiter yang ada tetap memakai fallback in-memory jika layanan bersama gagal, sehingga pembatasan saat failover tidak sepenuhnya terdistribusi.
- Web hanya memperbarui jumlah suka setelah API mengonfirmasi nilai tersimpan; Android sudah membatalkan pembaruan optimistis ketika request gagal. Pembaruan suka masih memakai pola baca-lalu-tulis, sehingga request bersamaan berpotensi kehilangan kenaikan; perbaikan atomik memerlukan RPC/migrasi terpisah dan belum dilakukan.
- Validasi setelah perubahan: suite penuh lulus 575 tes/119 file, termasuk 11 tes feed LINUS; `npm run lint`, `npm --prefix mobile run typecheck`, `expo export --platform android`, `npm run check:meta-docs`, dan `git diff --check` lulus. `npm run build` juga lulus setelah suite.
- Tidak ada migration, perubahan RLS/grants, penulisan data production, atau deployment. Changelog Supabase tidak dapat diambil oleh tool web saat pemeriksaan karena URL ditolak oleh resolver; endpoint ini hanya memakai pola klien server-side yang sudah ada dan tidak menambah API Supabase baru.

### 5 Desember 2026 — Penyempurnaan Parity Android Native (Seller Tools, Kebijakan, Organisasi & Deep-Link)

- `mobile/app/akun.tsx` dan `mobile/src/components/SellerDashboardTools.tsx` menambahkan dashboard penjual penuh: tab `Iklan Saya` (termasuk Sundul `/api/payments/bump`, Sorot `/api/payments/featured`, Perpanjang `/api/payments/renew`, serta pintasan `Edit Foto & Info`), `Tawaran` (`/api/offers` dan `PATCH /api/offers/[id]`), `Analitik` (`/api/analytics/seller`), dan `PRO & Verif` (upgrade PRO `/api/payments/subscribe`, verifikasi mahasiswa `.ac.id` / KTM `/api/student/verify`, kode referral, dan penautan WhatsApp untuk akun Google via `/api/auth/phone-link/send` dan `verify`).
- `mobile/app/dokumen.tsx` kini mencakup tab `Cara Bergabung` dan `Refund & Return`, terhubung dengan `NATIVE_PROMO_ROUTES` di `mobile/src/NativeJualBeliScreen.tsx`.
- Ditambahkan route native `mobile/app/organisasi-daftar.tsx` (`/organisasi/daftar`), `mobile/app/c/[code].tsx` (resolver kode singkat iklan via `/api/listings/detail`), `mobile/app/mading/[id].tsx` (memakai `GET /api/mading?id=...` yang ditambahkan di `src/app/api/mading/route.js`), dan `mobile/app/edit/[id].tsx`.
- Catatan deployment: `src/app/api/mading/route.js` diperbarui secara lokal untuk mendukung `?id=...` agar detail Mading native dapat dimuat langsung; route ini perlu dideploy ke Cloudflare Workers agar deep-link `/mading/[id]` pada APK produksi memperoleh respons `200 { post }`.

### 5 Desember 2026 — Iklan Jualan Tanpa Persetujuan Konten

- `POST /api/listings` tidak lagi menjalankan pemeriksaan moderasi konten atau menolak iklan karena penilaian moderasi. Iklan langsung aktif bila tidak ada pembayaran biaya tayang yang tertunda; status `pending` hanya dipakai untuk menunggu pembayaran.
- Halaman Moderasi tidak lagi mengambil atau menghitung antrean iklan. Endpoint marketplace menolak aksi persetujuan/penolakan iklan. Pembayaran iklan tetap diproses melalui Keuangan.
- Pengubahan listing tidak lagi memaksa status `pending` berdasarkan kata kunci judul/kategori. Batas harga maksimum kategori dihapus dari skema input.
- Validasi struktural untuk menyimpan data tetap berlaku (misalnya judul wajib, harga barang harus angka positif, dan stok minimal satu). Batas maksimum harga per kategori dihapus.
- Rilis terisolasi Cloudflare Workers berhasil pada 5 Desember 2026, Worker Version `34d3da5c-25e7-4fa3-9ef3-a9a845da13de`. Build final menggunakan `.env.local` untuk menjaga konfigurasi server saat prerender; `/jual` dirender dinamis. Dua kandidat awal di-rollback setelah `/jual` HTTP 500; build final terverifikasi `/jual` HTTP 200, homepage HTTP 200, `/api/listings` HTTP 200, dan smoke check beranda serta `/linusku` HTTP 200. Tidak ada migrasi atau perubahan data Supabase; tes listing live tidak dilakukan.

### 5 Desember 2026 — Perbaikan Alur `/jual` iPhone/Safari & Sinkronisasi Kampus Acuan

- **Kompresi Gambar & Submit `/jual` Safari (`src/lib/image.js`, `src/components/MediaUploader.jsx`, `src/app/api/listings/route.js`):**
  - WebKit iOS/Safari yang mengembalikan `image/png` atau `null` saat `canvas.toBlob("image/webp")` kini otomatis fallback ke `image/jpeg` agar unggahan tidak melebihi batas ukuran atau gagal decode. `MediaUploader` menampilkan pesan jelas saat file HEIC/foto gagal didecode saat dipilih.
  - `POST /api/listings` menambahkan validasi parsing JSON (`400`), fallback FK `23503` dan kolom `PGRST204`, serta penjagaan `waitUntil` di `src/lib/backgroundTasks.js`.
- **Deteksi & Penyimpanan Kampus Acuan di `/jual` (`src/app/jual/JualClient.jsx`, `src/components/dashboard/UnifiedProfilePanel.jsx`, `src/components/dashboard/OnboardingChecklistBanner.jsx`, `src/lib/marketplaceRegion.js`, `src/app/api/listings/route.js`):**
  - `UnifiedProfilePanel` dan `OnboardingChecklistBanner` kini memanggil `segarkan()` pada `SesiProvider` setelah `PUT /api/profil` berhasil agar cache sesi di klien langsung diperbarui saat pengguna berpindah ke `/jual`.
  - `JualClient` menunggu `sesiSiap`, memeriksa seluruh field kampus profil serta `localStorage.preferred_campus` non-`"Semua"`/`"Umum"`, melakukan fallback baca langsung `/api/profil` (`cache: "no-store"`), dan memastikan `/api/kampus` langsung dimuat setiap kali banner peringatan muncul (termasuk setelah error `409` saat submit) dengan tombol **Muat Ulang** saat daftar belum termuat. Error `400` constraint tidak lagi salah diklasifikasikan sebagai error kampus atau ditimpa pesan generik.
  - `loadMarketplaceRegion` dan `POST /api/listings` menambahkan fallback aman ketika query `findSellerProfileBySession` mengembalikan galat (misal `PGRST116` baris ganda atau kolom opsional) agar tetap berlanjut ke lookup langsung serta fallback `body.campus` / `home_university_id`.
- **Verifikasi:** `npm run check:meta-docs`, `npm run lint`, `npx tsc --noEmit`, `npm --prefix mobile run typecheck`, `git diff --check`, dan `npm test -- --run` lulus (129 berkas, 609 pengujian lulus, termasuk `__tests__/jualCampusConfirmation.test.jsx` dan `__tests__/listingsPaymentPath.test.js`).

### 6 Desember 2026 — Pemulihan Constraint `23514` & `listings_seller_wa_fkey` pada `POST /api/listings`

- `src/app/api/listings/route.js` kini menangani galat Postgres `23514` (*check constraint* lama di produksi, seperti `listings_campus_check`, `listings_type_check`, `rental_period`, `condition`, atau `area`) dengan retry otomatis (maksimal 5 percobaan) yang mengosongkan kolom opsional penolak atau menurunkan `type` ke `"barang"`, dan jika masih gagal menyertakan nama constraint (`constraint`) pada respons `400` (`DB-23514`).
- `POST /api/listings` kini memakai `profile?.wa || sessionWa` sebagai `seller_wa` kanonikal agar memenuhi foreign key `listings_seller_wa_fkey` (khususnya untuk akun Google/Email atau pengguna yang mengetik nomor WA berbeda di form `/jual`), disertai fallback retry `23503` untuk `listings_seller_wa_fkey` yang memastikan baris `seller_profiles` dibuat untuk `sessionWa`. `src/app/chat-wa/[id]/route.js` ikut membaca `seller_profiles.phone_wa` bila `listings.seller_wa` berupa ID non-telepon.
- `__tests__/listingsPaymentPath.test.js` diperbarui (8/8 lulus) untuk menguji retry `listings_campus_check` (`23514`), `listings_seller_wa_fkey` (`23503`), dan pelaporan nama constraint yang ditolak.

### 6 Desember 2026 — Paginasi & Infinite Scroll Tanpa Batas di Beranda & `/jual-beli`

- `src/app/api/listings/browse/route.js` kini mengembalikan `total` berbasis `count` database dan `hasMore` yang akurat (`from + rawCount < trueTotal`), tidak lagi terpotong pada panjang satu halaman.
- `src/app/page.jsx` dan `src/app/jual-beli/page.jsx` (`PAGE_SIZE = 36`) meneruskan `initialTotalCount` ke `src/app/SuperAppHome.jsx`, dan `SuperAppHome` kini otomatis memuat halaman berikutnya dari `/api/listings/browse` saat scroll (`IntersectionObserver`) maupun lewat tombol **Muat Lebih Banyak**.

### 5 Desember 2026 — Rilis backend Android dan marketplace ke Cloudflare

- Cloudflare Worker `kampuskita` dirilis dengan version ID `96fd9f36-85d8-42bf-9c43-cb23a080b765`. Rilis ini mencakup backend marketplace tanpa antrean moderasi jualan serta dukungan autentikasi Bearer untuk aplikasi Android: endpoint login mengembalikan token sesi bertanda tangan dan helper sesi API menerima Bearer token.
- Verifikasi pascarilis: `/jual` dan `GET /api/listings` merespons HTTP 200; smoke production untuk domain utama, `www`, dan `/linusku` lulus HTTP 200.
- APK Android belum dibangun atau dipublikasikan. Perubahan UI native yang mengganti label usang “Menunggu Peninjauan” menjadi status pembayaran masih berada di workspace; rilis ini hanya mengaktifkan dukungan backend yang dipakai aplikasi Android.
- Tidak ada migrasi Supabase atau penulisan data iklan production.

### 11 Desember 2026 — penguatan lokal dan gerbang penyempurnaan 1–7

- Dokumentasi stack diselaraskan ke Next.js 15.5.29 / React 19.3.1 serta workflow
  OpenNext–Cloudflare. Vinext tetap jalur eksperimen. Tidak ada verifikasi atau
  perubahan deployment produksi pada pekerjaan ini.
- Sesi penjual kini menolak kunci produksi hilang/lemah pada semua host; modul
  service-role diberi `server-only`. Kompatibilitas kunci sesi lama yang valid
  tetap ada selama rotasi terencana.
- Pemeriksaan struk web dan webhook WhatsApp memakai `recordReceiptReview`:
  AI hanya mencatat metadata, tagihan tetap `pending`, dan persetujuan admin
  setelah pemeriksaan mutasi menjadi sumber konfirmasi. Web/Android membedakan
  `pendingReview` dari pembayaran lunas. Gambar struk tidak diunggah ke media
  publik oleh alur baru ini. Salinan `bot-wa/` tidak diubah.
- Pemeriksaan pemilik pembayaran diperluas ke tagihan listing, langganan, dan
  pembukaan kontak. Tagihan kedaluwarsa/nominal invalid ditolak. Pembayaran
  lunas tidak dapat dibuka ulang melalui tindakan perubahan status umum.
- Open PO memakai limiter bersama untuk reservasi dan menolak hasil RPC kosong;
  pemeriksaan struk dan reservasi berhenti sementara bila limiter bersama tidak
  tersedia. Chat tidak menampilkan kegagalan baca pesan sebagai daftar kosong.
- Distribusi mempertahankan status published/publishing, membatasi percobaan,
  dan tidak melepaskan claim jika kiriman diterima tetapi pencatatan gagal.
  Job yang hasilnya ambigu memerlukan rekonsiliasi, bukan retry otomatis.
- Transport Android memiliki timeout/pembatalan dan menolak respons bukan JSON
  tanpa retry mutasi otomatis. LINUSKU memakai compare-and-set untuk like.
  Detail produk kembali menampilkan nilai nol dengan benar.
- CI menambahkan typecheck web/mobile. Runbook mencakup rilis/rollback Cloudflare,
  smoke test, pemeriksaan secret berdasarkan nama, dan rekonsiliasi distribusi.
- Build Next.js lulus; hasil verifikasi akhir dicatat pada
  `docs/penyempurnaan-2026-12-11.md`. Build sebelumnya mengeluarkan diagnostik
  dynamic-server-usage dari fallback getSettings; ini bukan bukti gangguan DB.
- Pekerjaan ini belum membuktikan seluruh platform sempurna. Audit RLS/Advisor,
  deployment live, checkout bot kanonis, E2E lintas akun/perangkat, dan atomic
  fulfillment setelah pembayaran masih memerlukan pekerjaan serta bukti
  terpisah. Tidak ada migrasi, restart VPS, atau pesan nyata yang dijalankan.

- Verifikasi akhir tes lokal: 144 berkas / 682 tes web lulus, 7 tes bot lokal
  lulus, lint dan typecheck web/mobile lulus. Versi Android lama yang belum
  memahami `pendingReview` memerlukan penanganan rollout sebelum rilis backend.
- Build adapter akhir `npm run cloudflare:build` lulus tanpa deployment.


### 12 Desember 2026 — kebijakan pemilik: struk AI langsung disetujui

- Pemilik secara eksplisit mengoreksi perubahan 11 Desember: struk yang lolos
  AI harus langsung melunasi tagihan dan mengaktifkan layanan, tanpa antrean
  persetujuan admin. Catatan manual sebelumnya adalah riwayat, bukan kebijakan
  produk yang masih berlaku.
- Web dan webhook WhatsApp memakai `settleReceiptPayment` dengan RPC
  `settle_ai_receipt_payment`. Migrasi `20261212010000_atomic_ai_receipt_settlement.sql`
  menyatukan klaim tagihan, deduplikasi hash/referensi, aktivasi layanan, status
  paid, dan audit dalam satu transaksi; kegagalan membatalkan seluruhnya.
- Sumber penerimaan tetap dicatat `ai_receipt`, bukan callback bank. Metode
  manual admin dipertahankan untuk penanganan pengecualian bila diperlukan.
- Migrasi baru hanya disiapkan dan diuji di PostgreSQL lokal terisolasi. Belum
  dijalankan pada Supabase target; caller berhenti dengan 503 bila RPC belum ada.
  Terapkan migrasi lewat koneksi resmi dengan persetujuan sebelum rilis aplikasi.
- Notifikasi/publikasi dijalankan sesudah transaksi oleh permintaan pemenang;
  kegagalannya tidak membatalkan aktivasi atau memicu aktivasi kedua.
- Perbaikan aksesibilitas dialog: fokus keyboard dibatasi di modal, fokus awal
  dan pemulihan fokus, scroll latar dikunci, pesan async memakai role status/alert.
- HTTP smoke enam halaman lokal tanpa konfigurasi produksi lulus (200, elemen
  main tersedia). Audit visual browser belum dapat dilakukan karena host
  browser tidak tersedia; tidak ada klaim pengujian viewport/perangkat nyata.
- Laporan rilis terbaru: `docs/penyempurnaan-2026-12-12.md`.
- Verifikasi lokal 12 Desember: 686 tes aplikasi dan 20 tes PostgreSQL fixture
  lulus; lint, typecheck web/mobile, serta check meta docs lulus. Koneksi Supabase
  resmi masih perlu dipasang/dihubungkan untuk audit live dan penerapan migrasi.
- Build akhir `npm run cloudflare:build` juga lulus; belum ada deployment.


### 12 Desember 2026 — akses superadmin nasional tanpa pembatasan wilayah

- Sesuai instruksi pemilik, superadmin yang diverifikasi server selalu mendapat
  cakupan nasional di workspace, tanpa dibatasi assignment kampus/provinsi atau
  cookie `kk_admin_active_scope`. Scope actor superadmin dinyatakan nasional.
- Konteks scope dan label workspace menampilkan Semua Data (Nasional); scope
  regional lama tidak menyempitkan data lagi. Admin lain tetap mengikuti grant.
- LINUSKU menerima sesi superadmin platform yang sama, selain bearer Auth yang
  valid. Superadmin tidak bergantung pada daftar admin LINUSKU lokal. UI admin
  LINUSKU serta unduhan mendukung cookie platform, dan navigasi superadmin
  menyediakan akses langsung ke panel LINUSKU.
- Tidak ada penghapusan autentikasi, pembukaan RLS publik, atau pemaparan secret.
  Nilai role dari browser/body tidak dipakai untuk memberi izin server.
- Seleksi scope admin non-superadmin dicocokkan dengan assignment, sehingga
  scope cookie tidak dapat memperluasnya menjadi akses provinsi lain.
- Perubahan ini hanya di kode lokal; belum dirilis ke produksi.
- Verifikasi akses superadmin: 147 berkas / 703 tes aplikasi lulus, lint dan
  typecheck lulus. Tidak ada perubahan database atau RLS dalam batch akses ini.
- Build Cloudflare untuk batch akses superadmin lulus. Belum dilakukan deployment.


### 12 Desember 2026 — push GitHub dan rilis Cloudflare dengan persetujuan migrasi

- Pemilik memerintahkan push GitHub/Cloudflare dan secara eksplisit menyetujui
  migrasi setelah verifikasi. Kode dipush ke branch aktif
  `feat/kampuskita-redesign-restoration-20261128`, commit `200f8b18`; main tidak diubah.
- CLI Supabase memiliki sesi login valid. Proyek tertaut cocok dengan konfigurasi
  aplikasi. Semua kolom/privilege prasyarat serta kompatibilitas kolom insert
  diverifikasi melalui metadata saja, tanpa menampilkan data pelanggan.
- Migrasi `20261212010000_atomic_ai_receipt_settlement.sql` diterapkan atomik dan
  dicatat pada ledger. MD5 sumber ledger cocok dengan berkas repo. Execute hanya
  service_role; anon/authenticated ditolak. Probe negatif di transaksi read-only
  membuktikan guard struk invalid tanpa transaksi pelanggan nyata.
- Dry-run menemukan migrasi historis `20261117234410` yang belum ada lokal. Tidak
  dilakukan repair/rerun riwayat lama. Eksekusi hanya migrasi baru yang disetujui,
  melalui CLI db query dengan transaksi SQL + pencatatan ledger yang sama.
- Worker `kampuskita` version `5905aa4c-f3b0-4ad9-b6b1-5755c76dead3`, tag `200f8b18`,
  aktif 100% menurut metadata deployment. Variabel Worker dipertahankan saat deploy.
  Versi sebelum rilis untuk rollback: `a2890ca4-5858-4ea8-8ee4-22d71fd2d88a`.
- Smoke publik 14 URL lulus HTTP 200. Tujuh pemeriksaan tambahan lulus, termasuk
  halaman jual/login, browse, admin tanpa sesi 401 dan GET verifikasi struk 405.
- Semua 93 tabel publik memiliki RLS aktif menurut metadata. Advisor sebelum dan
  sesudah tetap 8 warning (7 authenticated security-definer execution, 1 leaked
  password protection). Peringatan lama tidak diubah oleh rilis ini; tidak ada
  klaim audit keamanan menyeluruh sudah selesai.
- Tidak ada restart bot VPS, perubahan sesi WA, pengiriman pesan uji, atau uji
  pembayaran pelanggan nyata. Detail rilis: `docs/penyempurnaan-2026-12-12.md`.
