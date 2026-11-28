# STITCH-VISUAL-FIDELITY-AUDIT.md

**Tanggal:** 28 November 2026
**Branch:** `feat/kampuskita-redesign-restoration-20261128`
**Referensi:** `stitch_kampus_kita_mobile_redesign/*/code.html` dan `screen.png`
**Screenshot QA:** 19 route × 4 viewport (390×844, 375×812, 1440×900, 1280×800) = 76 file.
Lokasi: `~/.gemini/antigravity/brain/0344f0ca-8341-4826-aaeb-65cc96182992/scratch/stitch-qa-screenshots/` (di luar repo; tidak di-commit).

## Cara membaca status

- **MATCH (terverifikasi)**: struktur dan komponen dibandingkan dengan mockup dan dilihat langsung di screenshot.
- **MATCH (kode)**: struktur Stitch diterapkan di kode, tetapi belum saya lihat di screenshot (atau screenshot tertutup login/data kosong). Perlu cek manual.
- **PARTIAL / OLD DESIGN / MISSING**: belum sesuai.

## Matriks route

| Route | Mockup Stitch | Sebelum | Setelah | Bukti |
|---|---|---|---|---|
| `/` | `jual_beli`, `jual_beli_beranda` | PARTIAL | MATCH (terverifikasi) | Sidebar kategori, sapaan, banner Open PO hijau, widget kanan (1440 dan 390) |
| `/jual-beli`, `/jual`, `/dicari` | `jual_beli*`, `jual_barang_*` | PARTIAL | MATCH (kode) | Diambil, belum ditinjau satu per satu |
| `/open-po` | `open_po_1/2` | PARTIAL | MATCH (terverifikasi mobile) | Filter, kartu kosong, promo "Buka Preorder" lime. Desktop belum ditinjau |
| `/linusku` | `linusku`, `linusku_maps_layanan` | OLD DESIGN | MATCH (terverifikasi desktop dan mobile) | 3 kolom, menu lime, tab Peta/Rute/Halte. Peta CARTO masih "Memuat posisi" saat tangkap, lihat catatan |
| `/linusku/driver`, `/linusku/admin` | turunan `linusku` | PARTIAL | MATCH (kode) | Alur lengkap dipertahankan |
| `/mading`, `/blog` | `berita_*`, `portal_berita_*` | PARTIAL | MATCH (terverifikasi `/blog` desktop) | Hero hijau, kartu unggulan, widget "Terbaru" |
| `/jelajahi`, `/jelajahi/komunitas` | `jelajahi_*`, `komunitas_ukm` | PARTIAL | MATCH (kode) | Belum ditinjau |
| `/organisasi` | `komunitas_ukm` | OLD DESIGN | MATCH (terverifikasi header dan filter) | Kartu masih skeleton saat tangkap, grid kartu belum terlihat |
| `/oprec` | turunan `komunitas_ukm` | PARTIAL | MATCH (kode) | Belum ditinjau |
| `/jasa` | turunan marketplace | PARTIAL | MATCH (kode) | Belum ditinjau |
| `/jasa/tawarkan` | `jual_barang_desktop` | OLD DESIGN | MATCH (terverifikasi desktop) | 3 kolom: foto, detail, ringkasan tayang + kartu gratis 7 hari |
| `/admin-demo/overview` | `dashboard_admin_*` | OLD DESIGN | MATCH (terverifikasi desktop) | Sidebar hijau tua, banner sambutan, 4 KPI, Aksi Cepat 3×2, aktivitas |
| `/admin-demo/moderasi` | turunan `dashboard_admin_*` | PARTIAL | MATCH (kode) | Belum ditinjau |
| `/admin` | `dashboard_admin_*` | OLD DESIGN | MATCH (kode) | Screenshot hanya menampilkan halaman login (butuh sesi admin). Shell dan Overview baru belum terlihat langsung |
| `/toko/[slug]`, `/penjual/[wa]` | turunan marketplace | PARTIAL | MATCH (kode) | Kode ditinjau, tidak ada kelas lama; tidak di-screenshot (butuh slug nyata) |
| Halaman statis dan legal | NO DIRECT MOCKUP | PARTIAL | NO DIRECT MOCKUP (kartu Stitch) | Tidak di-screenshot |

## Temuan QA dan perbaikan

1. **Tombol tema ganda di `/linusku`**: tombol global `ThemeToggleFloating` menimpa kartu "Bantu temankan Linus" bersama tombol tema LINUSKU. Diperbaiki: tombol global disembunyikan di `/linusku` (`src/components/ThemeToggleFloating.jsx`).
2. **Halaman tampil tanpa CSS saat dev**: bukan bug desain. Nama file CSS berubah saat dev server dikompilasi ulang, sehingga tab lama memuat link CSS usang (404). Hard refresh (Cmd+Shift+R) memperbaikinya.
3. **`/admin-demo/listings` mengembalikan 404**: direktori ada tetapi tanpa halaman. Belum diperbaiki; di luar lingkup tampilan.

## Belum terverifikasi / batasan

- Peta CARTO belum terlihat memuat tile pada tangkapan headless (state "Memuat posisi" dan overlay "Bus Linus Sedang Istirahat" karena di luar jam operasional). Perbaikan tile URL sudah diuji ke CDN (HTTP 200) tetapi tampilan petanya perlu dicek manual di browser pada jam layanan atau lewat "Lihat Peta (Simulasi)".
- `/admin` asli dan halaman dengan data dinamis (toko, penjual, produk) memerlukan sesi login atau slug nyata untuk dibandingkan secara visual.
- Perbandingan dilakukan terhadap struktur mockup (`code.html`), bukan pixel-diff otomatis.
- Pekerjaan belum di-commit, di-push, atau di-deploy.

## Verifikasi kode

- `npm run lint`: lulus.
- `npx tsc --noEmit`: lulus.
- `npm test -- --run`: 102/102 file, 496/496 test lulus.
- `git diff --check`: bersih.
- `npm run build`: lihat laporan akhir di percakapan.
