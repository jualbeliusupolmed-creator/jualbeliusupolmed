# REDESIGN-IMPLEMENTATION-REPORT.md — Kampus Kita Total Stitch Redesign

**Tanggal Pembaruan:** 5 Desember 2026
**Branch Aktif:** `feat/kampuskita-redesign-restoration-20261128`
**Sumber Kebenaran Desain:** `stitch_kampus_kita_mobile_redesign/`

---

## 1. Ringkasan Eksekutif

Redesign web terdahulu tetap menjadi konteks historis. Aplikasi Android native sedang diperluas agar mendekati alur browser, tetapi parity penuh belum tercapai dan belum diuji klik di perangkat. Perubahan yang diverifikasi pada pembaruan ini:
- Bantuan native memuat riwayat tiket dari API yang dibatasi berdasarkan sesi.
- Lost & Found native mendukung perubahan status hanya bagi pemilik laporan yang diverifikasi server.
- Agenda native memuat event Mading, pencarian/filter, pagination, detail, dan RSVP.
- Organisasi native dapat membuat Oprec dasar dan mengelola Oprec/pendaftar lewat API web yang sama; lamaran native mendukung data dasar, pilihan divisi, dan jawaban teks kustom.
- Open PO native kini juga memiliki workspace penjual untuk membuat batch, membaca pesanan masuk/keluar, dan mengubah status batch/pesanan; publikasi meminta konfirmasi sebelum server menjalankan distribusi kanal.
- Form Jual native kini mengirim field wajib sesuai kontrak listing server (nama penjual, WhatsApp akun, stok, dan kondisi terpetakan) serta meminta persetujuan sebelum menampilkan nomor WhatsApp pada iklan.
- Akun native membedakan kegagalan memuat iklan dari daftar kosong dan menyediakan aksi coba lagi.
- Akun native kini juga dapat mengedit detail dasar iklan, mengubah stok, menandai aktif sebagai terjual, dan menghapus iklan hanya pada status yang diizinkan API.
- Profil native dapat mengubah nama/kampus, profil organisasi mandiri, dan preferensi cakupan FYP lewat `/api/profil`, serta mengatur profil toko lewat `/api/toko` dan `/api/toko/cek-slug`. Pendaftaran organisasi resmi native kini memakai endpoint web yang sama dan mendukung logo, kode undangan, email, serta password opsional; perbedaannya, native mensyaratkan sesi WhatsApp dan menggunakan identitas akun, sedangkan web menerima nama/nomor PIC di formulir.
- Chat native kini mencakup inbox marketplace/DM dan Cari Teman anonim, dengan pesan teks/foto, laporan percakapan, matchmaking melalui polling saat aplikasi aktif, pembatalan antrean, dan ajakan tukar kontak saling setuju lewat endpoint sesi server. Push notifikasi native belum terhubung.
- Detail Blog native mengambil ulang artikel published berdasarkan slug, merender Markdown, menyediakan native share sheet, dan memuat artikel terkait dengan state loading/error/empty serta retry.
- Swipe Teman Kampus native menyediakan daftar mutual match dari endpoint terotorisasi dengan nama, foto, kampus/fakultas, tujuan, dan tautan WhatsApp/Instagram; tautan kontak hanya tersedia setelah match.
- Audit lampiran Oprec menemukan kontrak `bucket=oprec` belum didukung `/api/upload`, sementara `uploadMedia` membuat URL publik. Route kini menolak kontrak tersebut dengan status 503 sebelum unggahan ke storage publik; UI menampilkan alasan melalui toast. Lampiran KTM/native menunggu penyimpanan privat dan kontrol akses yang sesuai.
- Validasi terbaru: `npm test` lulus 584 tes/123 file; lint, native typecheck, metadata docs, diff check, ekspor Android Expo, dan build Next.js berhasil. Build Next.js selesai dengan diagnostik `Dynamic server usage` saat static generation untuk rute yang menggunakan fetch no-store. Vitest tidak menguji layar native, dan ekspor bundle tidak menggantikan click-through pada perangkat.
- Carousel promo web dan native memakai konfigurasi publik yang sama, mendukung tautan ke layar native atau browser, serta menyediakan kontrol jeda dan mengikuti preferensi reduced motion.
- Data marker/popup Leaflet LINUSKU dipasang melalui DOM nodes dan `textContent`, bukan interpolasi HTML dinamis.
- Audit Supabase baca-saja menemukan lima migration lokal belum tercatat di production. Tiga tabel LINUS/portofolio sudah ada, tetapi empat tabel Jelajahi termasuk tabel pemilik Lost & Found belum ada; fitur Helpdesk, Lost & Found, dan RSVP Agenda belum end-to-end sampai migration ditinjau dan diterapkan.

Web Kampus Kita menggunakan bahasa visual **Google Stitch**:
- **Palet & Surface**: Mint background `#f4faf5` / `#ecfeee` (dark: `#0f1e15` / `#0a1710`), kartu putih `bg-white dark:bg-[#112218]` dengan `rounded-3xl`, border `#e2f0e6`, primary forest `#003622` / `#134e35`, dan aksen electric lime `#ceeb7a` / `#bef264`.
- **Navigasi 5 Menu**: Floating capsule bottom navigation pada mobile (`BottomNavbar.jsx`) dan pill top navigation pada desktop (`Navbar.jsx`) untuk `Jual Beli`, `Open PO`, `LINUSKU`, `Berita`, dan `Jelajahi`.
- **Integrasi Backend & Peta CARTO**: Fitur web memakai endpoint backend dan database Supabase; kesiapan produksi berbeda per modul dan dirinci pada tabel ini. Peta LINUSKU menggunakan tile **CARTO Voyager** (`https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png`) dan **CARTO Dark All** dengan fallback otomatis ke OpenStreetMap pada event `tileerror` agar peta tidak pernah berwarna abu-abu ketika API key dibatasi/403.

---

## 2. Status Implementasi Seluruh Route & Modul

| Modul | Route | File Utama | Status | Keterangan |
|---|---|---|---|---|
| **Navigasi Global** | Semua halaman non-admin | `src/components/Navbar.jsx`, `src/components/BottomNavbar.jsx`, `src/components/LayoutWrapper.jsx` | ✅ Selesai | 5 menu utama Stitch (mobile floating capsule + desktop header) |
| **Marketplace Beranda** | `/`, `/jual-beli` | `src/app/SuperAppHome.jsx`, `src/app/jual-beli/MarketplaceBrowser.jsx`, `src/components/CategoryFilter.jsx` | ✅ Selesai | 12-kolom desktop & app-like mobile; promo dikelola dari pengaturan yang sama dengan APK; WTB terhubung ke `/api/wanted`; duplikasi key kampus & import `toggleCartItem` diperbaiki |
| **Detail Produk** | `/produk/[slug]` | `src/app/produk/[slug]/page.jsx`, `src/components/ProductDetailInteractive.jsx` | ✅ Selesai | Galeri, tab spesifikasi, pemilih titik COD, kartu penjual terverifikasi, sticky bottom bar mobile, serta tombol aksi Stitch (`OfferButton`, `MinatButton`, `NativeShareButton`, `QRButton`) |
| **Form Jual & Edit** | `/jual`, `/edit/[id]` | `src/app/jual/JualClient.jsx`, `src/app/edit/[id]/page.jsx` | ✅ Selesai | Form Stitch 3-kolom dengan live preview, kompresi WebP, tanpa duplikasi bottom nav |
| **Profil Toko & Penjual** | `/toko/[slug]`, `/penjual/[wa]` | `src/app/toko/[slug]/page.jsx`, `src/components/TokoHero.jsx`, `src/components/TokoKatalog.jsx`, `src/app/penjual/[wa]/page.jsx` | ✅ Selesai | Header toko, statistik, filter katalog di klien, ulasan pembeli, riwayat terjual, dan floating bar WA |
| **Keranjang & Favorit** | `/keranjang`, `/favorit` | `src/app/keranjang/page.jsx`, `src/app/favorit/page.jsx` | ✅ Selesai | Sinkronisasi batch listing (`/api/listings/batch`) dan tab progres pesanan Open PO |
| **Barang Dicari (WTB)** | `/dicari` | `src/app/dicari/DicariClient.jsx` | ✅ Selesai | Feed kebutuhan mahasiswa, filter kampus/kategori, modal pasang WTB, dan buka kontak |
| **Obrolan & Teman** | `/chat`, `/cari-teman`, `/teman`, `/swap` | `src/app/chat/page.jsx` | ✅ Selesai | Mode switcher Obrolan Transaksi & Swipe Teman Kampus, inbox sidebar, chat anonim, dan ruang pesan Stitch |
| **Open Pre-Order** | `/open-po` | `src/app/open-po/OpenPoClient.jsx`, `src/lib/openPoDisplay.js` | ✅ Selesai | Mapping field backend (`photo`, `closes_at`, `reserved`, `quota`), modal detail & pemesanan PO |
| **LINUSKU Penumpang** | `/linusku` | `src/app/linusku/page.tsx`, `src/components/LinusMap.tsx`, `src/components/LinusMap.jsx`, `src/components/LinuskuFrame.jsx`, `src/app/linusku/api/feed/route.ts` | ✅ Fitur tersedia; operasi feed memakai Supabase server-side | Peta Leaflet CARTO Voyager / Dark / Satelit + fallback `tileerror`, rute OSRM, ETA halte real-time, notifikasi keberangkatan, & Global Feed persisten; kegagalan DB tampil eksplisit, bukan fallback data memori |
| **LINUSKU Driver** | `/linusku/driver` | `src/app/linusku/driver/page.tsx`, `src/lib/driverTracking.ts`, `src/app/linusku/api/driver/*` | ✅ Selesai | Alur lengkap login driver, permohonan akses driver, pengiriman GPS berkala dengan antrean offline & WakeLock |
| **LINUSKU Admin** | `/linusku/admin` | `src/app/linusku/admin/page.tsx`, `src/app/linusku/api/admin/*` | ✅ Selesai | Panel operasional penuh: armada, halte, driver, permohonan akses, jam layanan, geofence, audit log, & ekspor/impor data |
| **Berita & Mading** | `/mading`, `/mading/[id]` | `src/app/mading/MadingClient.jsx`, `src/app/mading/[id]/MadingDetailClient.jsx`, `src/app/api/mading/route.js` | ✅ Selesai | Feed berita/menfess/organisasi, pagination `page`/`limit` dengan deduplikasi, dan detail artikel Stitch |
| **Blog Kampus** | `/blog`, `/blog/[slug]` | `src/app/blog/page.jsx`, `src/app/blog/BlogListing.jsx`, `src/app/blog/[slug]/page.jsx`, `src/app/blog/[slug]/BlogArticleContent.jsx` | ✅ Selesai | Hero artikel unggulan, filter tag, pencarian, artikel terkait & populer, share tools |
| **Ruang Penulis** | `/dashboard?tab=blog` | `src/components/BlogPenulisPanel.jsx` | ✅ Selesai | Editor artikel Stitch terhubung ke `/api/blog` |
| **Jelajahi & Sub-rute** | `/jelajahi`, `/jelajahi/agenda`, `/jelajahi/direktori`, `/jelajahi/komunitas`, `/jelajahi/lost-found`, `/jelajahi/bantuan` | `src/app/jelajahi/**` | 🟡 Implementasi ada; production DB terblokir | API membaca/menulis tabel Helpdesk, Lost & Found, dan RSVP yang belum ada di production; diperlukan review dan penerapan migration |
| **Aplikasi Android Native** | Route Expo Router | `mobile/app/**` | 🟡 Dalam pengerjaan | Jual, CRUD dasar iklan, Open PO pembeli/penjual, akun, Bantuan, Lost & Found, Agenda, Mading, direktori dan pendaftaran organisasi resmi, lamaran, Oprec, Chat, Cari Teman anonim, Swipe Teman dengan daftar kecocokan, serta detail Blog memakai API, Markdown, share sheet, dan artikel terkait; lampiran Oprec, perbedaan identitas pendaftaran, fitur lain, dan click-through masih memiliki gap parity |
| **Organisasi & Oprec** | `/organisasi`, `/organisasi/daftar`, `/oprec` | `src/app/organisasi/OrganisasiClient.jsx`, `src/app/organisasi/daftar/page.jsx`, `src/app/oprec/OprecClient.jsx` | ✅ Selesai | Direktori UKM/BEM/HIMA, pendaftaran akun resmi organisasi, dan portal Open Recruitment |
| **Jasa Mahasiswa** | `/jasa`, `/jasa/tawarkan` | `src/app/jasa/JasaBrowser.jsx`, `src/app/jasa/tawarkan/JasaClient.jsx` | ✅ Selesai | Katalog & form penawaran jasa mahasiswa dengan aturan gratis tayang 7 hari pertama |
| **Akun & Dashboard** | `/dashboard`, `/dashboard/login`, `/profil`, `/dashboard/open-po`, `/dashboard/toko` | `src/app/dashboard/page.jsx`, `src/app/dashboard/login/LoginClient.jsx`, `src/app/profil/page.jsx` | ✅ Selesai | Sidebar Stitch, pengelolaan barang, Open PO, WTB, tawaran, profil & toko satu pintu |
| **Admin Workspace** | `/admin/overview`, `/admin/marketplace`, `/admin/moderasi`, `/admin/finance`, `/admin/owners`, dll. | `src/components/admin/OwnerWorkspaceShell.jsx`, `OverviewView.jsx`, `MarketplaceWorkspace.jsx`, `ModerasiClient.jsx`, `FinanceWorkspace.jsx`, `OwnersWorkspace.jsx` | ✅ Selesai | Shell sidebar dark forest `#0a2e1f` serta kartu, pill filter, dan tombol aksi workspace mengikuti token Stitch |
| **Halaman Statis & Legal** | `/faq`, `/cara-bergabung`, `/daftar-harga`, `/panduan-aman`, `/gabung-admin`, `/kebijakan-privasi`, `/syarat-ketentuan`, `/refund-policy`, `/return-policy` | `src/app/faq/page.jsx`, `cara-bergabung/page.jsx`, `daftar-harga/page.jsx`, `panduan-aman/page.jsx`, `gabung-admin/GabungAdminClient.jsx`, dll. | ✅ Selesai | Layout & kartu `rounded-3xl` Stitch; seluruh isi teks hukum dipertahankan utuh |

---

## 3. Perubahan Backend & Perbaikan Teknis Utama

1. **Perbaikan Peta CARTO LINUSKU (`LinusMap.tsx` & `LinusMap.jsx`)**:
   - Pengujian langsung ke CDN CARTO menunjukkan bahwa penambahan query `?key=<CARTO_API_KEY>` pada endpoint raster `basemaps.cartocdn.com` ditolak oleh Varnish CARTO dengan `HTTP 403 Forbidden`, yang menyebabkan peta tampil abu-abu.
   - `LinusMap.tsx` dan `LinusMap.jsx` kini menggunakan endpoint CDN publik CARTO Voyager (`https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png`), CARTO Dark All (`dark_all`), dan label satelit (`voyager_only_labels`) yang merespons `HTTP 200 OK`, ditambah handler `tileerror` yang otomatis berpindah ke OpenStreetMap jika tile utama gagal dimuat.
2. **Pemulihan Penuh Alur LINUSKU Driver & Admin**:
   - `/linusku/driver` (`1.540` baris) dan `/linusku/admin` (`4.406` baris) beserta seluruh route `/linusku/api/*` dan `/api/linusku/*` aktif penuh (bukan kartu placeholder).
3. **Web Crypto Async (`src/lib/cryptoCompat.js`)**:
   - Seluruh operasi SHA-256, HMAC-SHA256, dan AES-256-GCM untuk `admin-user-token` dan `seller-google-link` menggunakan Web Crypto API standar sehingga kompatibel penuh dengan Node.js dan Cloudflare Workers.
4. **Pembersihan Duplikasi Bottom Navbar**:
   - Menghapus injeksi `<BlogBottomNav />` ganda pada `src/app/jual/JualClient.jsx` dan memperbaiki `src/components/BlogBottomNav.jsx` agar mendelegasikan ke `BottomNavbar.jsx` global yang sudah dirender oleh `LayoutWrapper.jsx`.
5. **Penanganan Konten Marker Leaflet**:
   - `src/app/linusku/CartoLinusMap.tsx` memakai helper DOM pada `src/lib/linusku/mapDom.js` untuk marker dan popup bus/halte; nilai dinamis dimasukkan sebagai text nodes. Tes regresi memastikan string markup tidak membuat elemen HTML.
6. **Alur Jelajahi pada Android Native**:
   - Implementasi API/native membatasi riwayat Bantuan berdasarkan sesi, memverifikasi pemilik Lost & Found, dan menyimpan RSVP Agenda tanpa mengekspos identitas pendaftar. Namun pemeriksaan katalog production menunjukkan `campus_helpdesk_tickets`, `campus_lost_found_reports`, `campus_lost_found_report_owners`, dan `campus_agenda_registrations` belum ada; fitur ini belum end-to-end di production.
7. **Lamaran Oprec Native**:
   - Form native mengirim data pelamar, pilihan divisi, dan jawaban kustom teks ke `/api/oprec/[id]/submit`. Contoh dan Oprec yang ditutup tidak dapat dikirim; pertanyaan lampiran masih dialihkan ke website.
   - Pengurus yang login dapat membuat Oprec dengan banner opsional dan mengelola Oprec miliknya di native: membaca pendaftar, meninjau/mengubah status, menutup/membuka kembali, dan menghapus. Pertanyaan lampiran tetap dilanjutkan di website.
8. **Promo Beranda Web dan Native**:
   - `/api/config` mengembalikan hanya slide promo aktif yang dinormalisasi. APK menggunakan data, gambar, tema, dan tujuan yang sama dengan homepage web; link ke layar native diarahkan di aplikasi, sedangkan tujuan lain dibuka di browser.
   - Carousel tetap otomatis seperti web, tetapi kedua antarmuka menyediakan jeda/lanjutkan dan menghentikan autoplay saat browser atau perangkat meminta reduced motion.
9. **Kejujuran status backend Oprec**:
   - `/api/oprec` hanya mengembalikan event yang benar-benar tersimpan; database kosong menghasilkan daftar kosong, sedangkan kegagalan database menghasilkan HTTP 503, bukan sample data.
   - Pembuatan Oprec dan pengiriman lamaran tidak lagi membuang `custom_fields`/`custom_answers` lalu mengembalikan sukses jika kolom/skema belum tersedia. Detail dan daftar pendaftar juga mengembalikan 503 jika penyimpanan terkait gagal, bukan 404 atau daftar kosong yang tampak sukses.
   - Web menampilkan error pemuatan Oprec dan tombol coba lagi. Filter Oprec berdasarkan `ukm_wa` mewajibkan sesi yang nomor WA-nya cocok; akses pendaftar dan seluruh mutasi tetap diverifikasi server-side.
10. **Endpoint OTP native**: layar akun native kini memanggil `/api/auth/otp/send`, sesuai route POST yang tersedia; path lama `/api/auth/otp/request` tidak memiliki route dan akan gagal.
11. **Chat native**: inbox marketplace/DM menggunakan `/api/chat/marketplace/inbox` dan `/api/chat/room/[id]`; layar Cari Teman menggunakan `/api/chat/anon/thread` serta aksi find/poll/cancel pada `/api/chat/match`. Kedua alur mendukung pesan teks/foto WebP dan laporan melalui endpoint server. Room anonim juga mendukung permintaan tukar kontak saling setuju melalui `/api/chat/room/[id]/exchange-contact`, kemudian membuka DM yang dibuat server di inbox Chat. Pencarian antrean dipantau dengan polling saat aplikasi aktif; push notifikasi native belum terintegrasi. Tidak ada perubahan skema atau otorisasi server.

---

## 4. Hasil Verifikasi (Lint, Typecheck, Unit Test, & Build)

- **ESLint (`npm run lint`)**: ✅ **Lulus**.
- **Native TypeScript (`npm --prefix mobile run typecheck`)**: ✅ **Lulus**.
- **Vitest (`npm test`)**: ✅ **584 test pada 123 file lulus**.
- **Next.js (`npm run build`)**: ✅ **Lulus**; build menampilkan diagnostik `Dynamic server usage` untuk rute yang menggunakan fetch no-store selama static generation.
- **Android**: Ekspor bundle Expo Android ✅ **Lulus** setelah perubahan Swipe; APK tidak dibangun ulang dan click-through perangkat belum dilakukan.
- **Git (`git diff --check`)**: ✅ **Lulus**.
- **Audit dependency mobile**: `npm audit --omit=dev` melaporkan 37 advisori pada dependency tree (30 moderate, 7 high). Audit dry-run menunjukkan pembaruan paksa akan mengganti Expo/React Native dengan versi mayor lain; tidak ada upgrade massal diterapkan. Markdown-it dikonfigurasi dengan HTML dan linkify nonaktif.

---

## 5. Catatan & Batasan yang Masih Tersisa

1. **Migration production tertinggal**: Pemeriksaan baca-saja Supabase pada 5 Desember 2026 menunjukkan history remote terakhir `20261124133735_restrict_linusku_setting_rpc`; lima migration sesudahnya belum tercatat: LINUS feed/crowd, Jelajahi, portofolio mahasiswa, perbaikan digest sesi driver, dan kepemilikan laporan Jelajahi. `linus_feed_posts`, `linus_crowd_pings`, dan `student_portfolios` sudah ada dengan RLS; tidak ada hak SELECT tabel langsung bagi `anon`/`authenticated`, sehingga aksesnya tetap lewat API server. Empat tabel Jelajahi yang dibutuhkan belum ada. Jangan menerapkan migration tanpa persetujuan dan verifikasi urutan.
2. **Agenda**: Feed native memakai tanggal publikasi karena API Mading belum menyediakan tanggal kegiatan terstruktur. Status penerapan migration `campus_agenda_registrations` di production belum diverifikasi.
3. **Parity Android tersisa**: Detail Blog native mengambil artikel published berdasarkan slug, merender Markdown, berbagi melalui native share sheet, dan menampilkan rekomendasi dengan fallback ke artikel terbaru. Swipe Teman Kampus native memakai endpoint profil/swipe yang sama, termasuk onboarding profil, daftar mutual match dengan kontak hanya pasca-match, dan konfirmasi sebelum aksi yang dapat memicu notifikasi WhatsApp. Audit web menemukan editor profil hanya menampilkan satu foto dan tidak mengekspos gender/target; kolom backend tersebut bukan gap UI web yang terbukti. Komponen `MatchesDrawer` ada tetapi tidak direferensikan dari sumber aktif, sehingga parity UI web untuk drawer belum bisa diklaim. Pendaftaran organisasi resmi native sekarang mencakup logo, kode undangan, email, dan password opsional; native tetap mensyaratkan sesi WhatsApp, berbeda dari form web yang menerima identitas PIC langsung. Lampiran Oprec ditolak sementara dengan status 503 karena jalur publik tidak aman untuk berkas seperti KTM; fitur ini menunggu storage privat dan kontrol akses. Click-through belum dilakukan karena tidak ada perangkat atau emulator yang terhubung. Push Cari Teman serta sejumlah route lain masih belum setara dengan browser. Chat marketplace/DM dan Cari Teman anonim kini memakai backend yang sama untuk pesan, foto, laporan, matchmaking, dan pertukaran kontak. APK debug-signed bukan untuk Play Store.
4. **Verifikasi backend produksi**: Pemeriksaan baca-saja pada proyek Supabase aktif memastikan kolom `custom_fields`/`custom_answers` tersedia dan RLS menyala pada tabel Oprec. History production berhenti pada `20261124133735_restrict_linusku_setting_rpc`, sementara lima migration lokal setelahnya belum tercatat; empat tabel Jelajahi belum ada. Security Advisors melaporkan password leak protection nonaktif, tujuh fungsi `SECURITY DEFINER` yang dapat dipanggil `authenticated`, dua temuan performa RLS initplan, dua pasang indeks duplikat, dan 64 tabel ber-RLS tanpa policy (informasi, bukan bukti akses publik). Definisi fungsi Open PO yang diperiksa memiliki predicate kepemilikan berbasis `auth.uid()`, tetapi advisor tetap memerlukan review pemilik sebelum mengubah grants. Tidak ada migration database, perubahan RLS/data, deploy produksi, atau pengiriman WhatsApp yang dilakukan.
5. **Status Open PO native**: Workspace penjual menggunakan API yang ada untuk membuat batch, membaca batch/pesanan, dan mengubah status. Pembuatan meminta konfirmasi sebelum request karena server dapat mendistribusikan konten; backend tetap menjadi sumber otorisasi dan validasi. Ini menutup gap seller Open PO yang ditemukan, bukan bukti parity 100% untuk seluruh aplikasi.
6. **Status Jual native**: Form kini mengirim field yang diwajibkan `/api/listings` dan memetakan kondisi ke enum backend. Nomor WhatsApp akun hanya dikirim setelah pengguna menyetujui bahwa nomor akan ditampilkan sebagai kontak iklan.
7. **Manajemen iklan native**: Akun memakai `PATCH /api/listings/[id]` untuk mengedit judul, deskripsi, harga, stok, dan status terjual; penghapusan memakai `DELETE` dan hanya ditampilkan untuk iklan terjual/kedaluwarsa/ditangguhkan. Tagihan komisi terjual tetap perlu dibayar dari dashboard web.
8. **Profil native**: Form akun mengedit nama/kampus, data organisasi mandiri, dan cakupan preferensi FYP lewat `/api/profil`; feed native mengirim filter kampus kustom ke endpoint browse yang memvalidasi kampus dalam provinsi sesi. Layar `mobile/app/toko.tsx` memakai `/api/toko` untuk identitas, gambar, informasi, status buka, dan status peninjauan toko. Endpoint menentukan akun dari sesi server. Pendaftaran mandiri tidak memberi lencana terverifikasi; alur resmi berbasis invite/logo masih perlu disamakan.
