# BACKEND-DESIGN-REQUIREMENTS.md

Pemetaan kontrak data, endpoint API, skema database Supabase, autentikasi, dan logika bisnis untuk seluruh halaman hasil redesign **Google Stitch** di **Kampus Kita** (`/Users/ayhoo/Projects/WEBSITE/kampuskita.my.id`).

---

## 1. Prinsip Kontrak Backend & Keamanan

1. **Zero Schema Mutation Tanpa Migrasi Terkaji**: Seluruh tabel produksi Supabase (`listings`, `seller_profiles`, `mading_posts`, `blogs`, `open_po_batches`, `open_po_orders`, `wanted_posts`, `chat_rooms`, `chat_messages`, `stops`, `buses`, `bus_positions`, `crowd_reports`, `linusku_settings_v2`, `driver_access_requests`) dipertahankan sesuai kontrak yang berlaku.
2. **No Fake Success / No Dummy Data**:
   - Fitur yang memiliki tabel & endpoint aktif wajib membaca dan menulis ke backend nyata.
   - Fitur baru pada desain Stitch yang belum memiliki tabel/kontrak backend produksi (seperti pengiriman tiket Helpdesk dan laporan Lost & Found) wajib menampilkan status jujur tanpa toast sukses palsu.
3. **Cloudflare / Edge Web Crypto Compatibility**:
   - `src/lib/cryptoCompat.js` menggunakan Web Crypto API (`crypto.subtle`) async untuk SHA-256, HMAC-SHA256, dan AES-256-GCM sehingga token `admin-user-token` dan `seller-google-link` berjalan identik di Node.js maupun Cloudflare Workers.

---

## 2. Pemetaan Modul Stitch ke Endpoint Backend & Tabel Database

### A. Marketplace & Transaksi (`/`, `/jual-beli`, `/produk/[slug]`, `/jual`, `/edit/[id]`, `/keranjang`, `/favorit`, `/dicari`, `/toko/[slug]`, `/penjual/[wa]`, `/chat`)

| Halaman / Fitur Stitch | Route Frontend | Endpoint API / Server Query | Tabel Supabase / Storage | Catatan Kontrak Data |
|---|---|---|---|---|
| Beranda SuperApp & Katalog Marketplace | `/`, `/jual-beli` | Server query `listings` + `GET /api/listings`, `GET /api/wanted`, `GET /api/open-po` | `listings`, `seller_profiles`, `wanted_posts`, `open_po_batches` | Mendukung filter kampus, kategori, kondisi, harga, pencarian, serta scoping provinsi pengguna. |
| Detail Produk & Titik COD | `/produk/[slug]` | Server query `listings` + `seller_profiles` + `seller_ratings`; `POST /api/minat`, `POST /api/offers`, `POST /api/report` | `listings`, `seller_profiles`, `seller_ratings`, `listing_interests`, `reports` | Mendukung Mode 1 (WhatsApp langsung) dan Mode 2 (In-App Chat `/api/chat/marketplace/start`). |
| Pasang & Edit Barang | `/jual`, `/edit/[id]` | `POST /api/listings`, `PATCH /api/listings/[id]`, `POST /api/upload` | `listings`, Storage bucket `listings` | Kompresi gambar WebP di klien, autentikasi sesi penjual (`useSesi` / `OTPModal`), dan alur pembayaran QRIS jika berbayar. |
| Keranjang & Pesanan PO | `/keranjang` | `localStorage` (`cart_items`) + `POST /api/listings/batch` + `GET /api/open-po/orders` | `listings`, `open_po_orders` | Menampilkan barang tersimpan dan progres pesanan Open PO berdasarkan nomor WA pengguna. |
| Favorit | `/favorit` | `localStorage` (`kk_favorites`) + `POST /api/listings/batch` | `listings` | Menyinkronkan ID favorit lokal dengan status dan harga terbaru dari database. |
| Barang Dicari (WTB) | `/dicari` | `GET /api/wanted`, `POST /api/wanted`, `POST /api/payments/unlock-wanted` | `wanted_posts`, `payments` | Filter kampus & kategori, pasang kebutuhan baru, dan buka kontak pencari. |
| Profil Toko & Penjual | `/toko/[slug]`, `/penjual/[wa]` | Server query `seller_profiles`, `listings`, `seller_ratings`, `open_po_batches` | `seller_profiles`, `listings`, `seller_ratings`, `open_po_batches` | Redirect 301 otomatis ke canonical slug penjual; menampilkan lencana verifikasi KTM/WA/Toko Resmi. |
| Obrolan Transaksi & Teman Kampus | `/chat` | `GET /api/chat/marketplace/inbox`, `GET/POST /api/chat/marketplace/messages`, `GET/POST /api/teman/*` | `chat_rooms`, `chat_messages`, `teman_profiles` | Mendukung obrolan transaksi marketplace, obrolan anonim, dan fitur swipe Teman Kampus. |

---

### B. Open Pre-Order (`/open-po`, `/dashboard/open-po`)

| Halaman / Fitur Stitch | Route Frontend | Endpoint API / Server Query | Tabel Supabase | Catatan Kontrak Data |
|---|---|---|---|---|
| Katalog & Detail Open PO | `/open-po` | `GET /api/open-po`, `POST /api/open-po/order` | `open_po_batches`, `open_po_orders` | Menggunakan field backend `photo`, `closes_at`, `quota`, dan `reserved` melalui helper `src/lib/openPoDisplay.js`. |
| Kelola Batch & Pesanan PO | `/dashboard?tab=open-po` | `GET/POST/PATCH /api/open-po/*` | `open_po_batches`, `open_po_orders` | Pembuatan batch PO, verifikasi pesanan masuk, dan pembaruan status produksi/pengambilan. |

---

### C. LINUSKU (`/linusku`, `/linusku/driver`, `/linusku/admin`)

| Halaman / Fitur Stitch | Route Frontend | Endpoint API | Tabel Supabase | Catatan Kontrak Data |
|---|---|---|---|---|
| Peta Penumpang & Estimasi Halte (CARTO) | `/linusku` | `GET /linusku/api/positions`, `GET /linusku/api/stops`, `GET /linusku/api/route`, `GET /linusku/api/settings`, `POST /linusku/api/crowd` (serta alias `/api/linusku/*`) | `bus_positions`, `stops`, `buses`, `crowd_reports`, `linusku_settings_v2` | Peta Leaflet dengan tile CARTO Voyager (`https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png`), CARTO Dark All, & mode Satelit + fallback otomatis ke OSM pada `tileerror`. |
| Mode Tracker Driver | `/linusku/driver` | `GET/POST /linusku/api/driver/*`, `GET /linusku/api/fleet`, `GET /linusku/api/settings` | `bus_positions`, `buses`, `driver_access_requests` | Autentikasi Supabase Auth driver, pengajuan akses driver, antrean pengiriman GPS offline-resilient (`DriverTrackingManager`), dan WakeLock. |
| Panel Operasional Admin LINUSKU | `/linusku/admin` | `GET/POST/PATCH/DELETE /linusku/api/admin/*` (`buses`, `stops`, `settings`, `users`, `driver-requests`, `reports`, `audit`, `history`, `bulk`, `data`) | `buses`, `stops`, `bus_positions`, `crowd_reports`, `linusku_settings_v2`, `driver_access_requests`, `admin_audit_logs` | Pemeriksaan allowlist & role admin (`src/lib/adminAuth.ts`), CRUD armada & halte, persetujuan driver, pengaturan jam operasional & geofence, serta ekspor/impor data. |

---

### D. Berita, Mading, Blog, & Ruang Penulis (`/mading`, `/mading/[id]`, `/blog`, `/blog/[slug]`, `/dashboard?tab=blog`)

| Halaman / Fitur Stitch | Route Frontend | Endpoint API / Server Query | Tabel Supabase | Catatan Kontrak Data |
|---|---|---|---|---|
| Portal Mading & Menfess | `/mading`, `/mading/[id]` | `GET /api/mading?page=&limit=`, `POST /api/mading` | `mading_posts` | Mendukung pagination `page`/`limit`, deduplikasi lintas halaman (`src/lib/madingPagination.js`), filter tab (Berita, Menfess, Organisasi, Artikel), dan komentar. |
| Portal Berita / Blog Kampus | `/blog`, `/blog/[slug]` | Server query `blogs` (`status = 'published'`) + `GET /api/blog?page=&limit=` | `blogs` | Menampilkan berita unggulan, filter kategori/tag, pencarian artikel, artikel terkait, artikel populer, dan estimasi waktu baca. |
| Ruang Penulis | `/dashboard?tab=blog` | `GET/POST/PATCH /api/blog` | `blogs` | Editor artikel mahasiswa/penjual dengan status `draft`, `pending`, dan `published` (dimoderasi admin). |

---

### E. Jelajahi, Komunitas, & Jasa (`/jelajahi/*`, `/organisasi`, `/organisasi/daftar`, `/oprec`, `/jasa`, `/jasa/tawarkan`)

| Halaman / Fitur Stitch | Route Frontend | Endpoint API / Server Query | Status Kontrak Backend |
|---|---|---|---|
| Hub Jelajahi | `/jelajahi` | Statis + navigasi ke submodul & ringkasan layanan kampus | Aktif sepenuhnya. |
| Agenda Kampus | `/jelajahi/agenda` | `GET /api/mading?type=event` | Membaca pengumuman acara nyata dari `mading_posts`; menautkan ke detail Mading tanpa klaim registrasi palsu. |
| Direktori Kampus | `/jelajahi/direktori` | Data direktori fasilitas & fakultas kampus | Aktif (pencarian, filter kategori lokasi, dan detail gedung). |
| Komunitas & Direktori UKM | `/jelajahi/komunitas`, `/organisasi`, `/organisasi/daftar`, `/oprec` | `GET /api/organisasi`, `POST /api/organisasi/daftar`, `GET/POST /api/oprec` | Terhubung penuh ke tabel `seller_profiles` (`account_type = 'ukm'`) dan `oprec_events`. |
| Jasa Mahasiswa | `/jasa`, `/jasa/tawarkan` | Server query `listings` (`type = 'jasa'`) + `POST /api/listings` | Terhubung penuh ke tabel `listings` dengan aturan gratis tayang 7 hari untuk postingan jasa pertama. |
| Lost & Found | `/jelajahi/lost-found` | Belum ada tabel/endpoint khusus | UI Stitch menampilkan status transparan bahwa penyimpanan laporan Lost & Found belum diaktifkan di backend (tanpa data dummy/toast palsu). |
| Pusat Bantuan (Helpdesk) | `/jelajahi/bantuan`, `/faq` | FAQ statis & saluran kontak resmi | UI Stitch menampilkan FAQ interaktif dan menyatakan pengiriman tiket aduan dalam aplikasi belum tersedia (mengarahkan ke kontak resmi). |

---

### F. Dashboard Pengguna & Workspace Admin (`/dashboard/*`, `/admin/*`)

| Halaman / Fitur Stitch | Route Frontend | Endpoint API | Catatan Kontrak Data |
|---|---|---|---|
| Login & Sesi Pengguna | `/dashboard/login`, `/profil` | `POST /api/auth/send-otp`, `POST /api/auth/verify-otp`, `POST /auth/callback`, `GET /api/auth/me` | Autentikasi hibrida WhatsApp OTP + Google OAuth dengan cookie `seller_session` httpOnly. |
| Dashboard Pengguna Satu Pintu | `/dashboard` | `GET/PATCH /api/profil`, `GET /api/listings`, `GET /api/offers`, `GET /api/referral` | Mengelola barang jualan, Open PO, WTB, tawaran masuk, profil & pengajuan toko, langganan PRO, referral, dan ruang penulis. |
| Workspace Admin & Moderasi | `/admin/overview`, `/admin/marketplace`, `/admin/moderasi`, `/admin/finance`, `/admin/owners`, `/admin/users`, `/admin/blogs`, `/admin/pengaturan`, dll. | `/api/admin/*` (`marketplace`, `stores`, `finance`, `owners`, `users`, `profile-requests`, `settings`, `analytics`) | Dilindungi oleh `getAdminActor()` (`superadmin`, `province_admin`, `university_admin`) dengan scoping wilayah dan token user tersamarkan (`sealAdminUserToken`). |
