/**
 * Satu-satunya daftar menu admin.
 *
 * Sebelum ini ada dua: satu di AdminSidebar (dipakai halaman baru) dan satu
 * lagi di dalam AdminPanel (dipakai halaman lama). Isinya sudah lama berbeda —
 * label tidak sama, urutan tidak sama, "Toko" dan "Distributor" cuma ada di
 * salah satunya, dan "Blacklist" masih dipajang padahal alamatnya sudah
 * dihapus dari ADMIN_TABS sehingga selalu berakhir 404.
 *
 * Semua yang butuh menu sekarang membaca berkas ini. Menambah halaman admin
 * berarti menambah satu baris di sini, bukan dua daftar yang harus diingat.
 */

export const ICONS = {
  overview:       "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z",
  moderasi:       "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
  listings:       "M4 6h16M4 12h16M4 18h16",
  transaksi:      "M3 10h18M7 15h2m4 0h4M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z",
  tawaran:        "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 14H7l4-8 4 6-2-2-2 4z",
  dicari:         "M21 21l-4.3-4.3M11 18a7 7 0 100-14 7 7 0 000 14z",
  kontak_pembeli: "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2 12c0-5 5-9 10-9s10 4 10 9-5 9-10 9-10-4-10-9z",
  rating:         "M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z",
  kategori:       "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  penjual:        "M17 20h5V4H2v16h5m10 0v2m-10-2v2M8 9h8",
  toko:           "M3 9l1-5h16l1 5M3 9h18M3 9v11a1 1 0 001 1h16a1 1 0 001-1V9M9 21v-6h6v6",
  profil_request: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7zM9 12h6M12 9v6",
  distributor:    "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9zM9 22V12h6v10",
  reports:        "M12 9v4m0 4h.01M10.3 3.3l-8 14A2 2 0 004 20h16a2 2 0 001.7-3l-8-14a2 2 0 00-3.4 0z",
  blogs:          "M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10l6 6v10a2 2 0 01-2 2zM14 4v6h6M9 13h6M9 17h6",
  mading:         "M4 4h16v16H4zM8 8h8M8 12h8M8 16h5",
  grouppost:      "M17 3a2 2 0 012 2v6a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h12z",
  obrolan:        "M21 15a4 4 0 01-4 4H8l-5 3V7a4 4 0 014-4h10a4 4 0 014 4v8zM8 10h8M8 14h5",
  keuangan:       "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  tren:           "M21 21l-4.3-4.3M11 18a7 7 0 100-14 7 7 0 000 14zM21 3l-5 5m0-5l5 5",
  audit:          "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  analytics:      "M21 21l-4.3-4.3M11 18a7 7 0 100-14 7 7 0 000 14zM21 3l-5 5m0-5l5 5",
  wabot:          "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z",
  open_po:        "M7 3h10v4H7zM5 7h14v14H5zM8 11h8M8 15h6",
  teman:          "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z",
  broadcast:      "M3 3h18v4H3zM3 17h18v4H3zM7 8h10v8H7z",
  broadcast_grup: "M3 3h18v4H3zM3 17h18v4H3zM7 8h10v8H7z",
  antrean:        "M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z",
  notifikasi:     "M15 17h5l-1.41-1.41A1 1 0 0118 15V10a6 6 0 00-5-5.92V4a1 1 0 00-2 0v.08A6 6 0 006 10v5a1 1 0 01-.59.89L4 17h5m6 0a3 3 0 01-6 0",
  ai:             "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  referral:       "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zm10 0l2 2-2 2m4-2H15",
  pengaturan:     "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-2.18-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-2.18 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 002.18.33h.08A1.65 1.65 0 009 3.09V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 2.18v.08a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z",
  settings:       "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-2.18-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-2.18 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 002.18.33h.08A1.65 1.65 0 009 3.09V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 2.18v.08a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z",
  search:         "M21 21l-4.3-4.3M11 18a7 7 0 100-14 7 7 0 000 14z",
  menu:            "M4 6h16M4 12h16M4 18h16",
  organization:   "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
  admin_requests: "M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z",
  instagram:      "M7.75 2h8.5A5.75 5.75 0 0122 7.75v8.5A5.75 5.75 0 0116.25 22h-8.5A5.75 5.75 0 012 16.25v-8.5A5.75 5.75 0 017.75 2zm8.5 1.5h-8.5A4.25 4.25 0 003.5 7.75v8.5A4.25 4.25 0 007.75 20.5h8.5a4.25 4.25 0 004.25-4.25v-8.5A4.25 4.25 0 0016.25 3.5zm-4.25 4a4.5 4.5 0 110 9 4.5 4.5 0 010-9zm0 1.5a3 3 0 100 6 3 3 0 000-6zm4.65-3.3a1.15 1.15 0 110 2.3 1.15 1.15 0 010-2.3z",
  social:         "M7.75 2h8.5A5.75 5.75 0 0122 7.75v8.5A5.75 5.75 0 0116.25 22h-8.5A5.75 5.75 0 012 16.25v-8.5A5.75 5.75 0 017.75 2zm8.5 1.5h-8.5A4.25 4.25 0 003.5 7.75v8.5A4.25 4.25 0 007.75 20.5h8.5a4.25 4.25 0 004.25-4.25v-8.5A4.25 4.25 0 0016.25 3.5zm-4.25 4a4.5 4.5 0 110 9 4.5 4.5 0 010-9zm0 1.5a3 3 0 100 6 3 3 0 000-6zm4.65-3.3a1.15 1.15 0 110 2.3 1.15 1.15 0 010-2.3z",
  logout:         "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
};

export const GROUPS = [
  {
    label: "Workspace",
    items: [{ key: "overview", label: "Ringkasan" }],
  },
  {
    label: "Operasional",
    items: [
      { key: "moderasi", label: "Moderasi & laporan" },
      { key: "listings", label: "Marketplace" },
      { key: "dicari", label: "Kebutuhan dicari" },
      { key: "toko", label: "Toko & penjual" },
      { key: "transaksi", label: "Pesanan & pembayaran" },
      { key: "open_po", label: "Open PO", href: "/admin/po" },
    ],
  },
  {
    label: "Wilayah & pengguna",
    items: [
      { key: "organization", label: "Struktur wilayah", href: "/admin/organization" },
      { key: "admin_requests", label: "Permintaan admin kampus", href: "/admin/admin-requests" },
      { key: "penjual", label: "Pengguna" },
      { key: "profil_request", label: "Perubahan profil" },
      { key: "kategori", label: "Kategori" },
    ],
  },
  {
    label: "Sosial & Komunikasi",
    items: [
      { key: "social", label: "Instagram & Sosmed", href: "/admin/social" },
      { key: "wabot", label: "Status Bot & Koneksi" },
      { key: "broadcast", label: "Broadcast & Siaran" },
      { key: "antrean", label: "Antrean Pesan" },
    ],
  },
  {
    label: "Keuangan & insight",
    items: [
      { key: "keuangan", label: "Keuangan" },
      { key: "tren", label: "Analitik Nasional & Rollout", href: "/admin/analytics" },
      { key: "audit", label: "Audit aktivitas" },
    ],
  },
  {
    label: "Sistem",
    items: [
      { key: "banner", label: "Banner & Direct Link", href: "/admin/banner" },
      { key: "pengaturan", label: "Pengaturan sistem", href: "/admin/settings" },
      { key: "ai", label: "AI & memori" },
    ],
  },
];

/*
 * Tiga menu di atas ditandai `demoOff`. Alasannya bukan rahasia data,
 * melainkan halaman: /admin/teman, /admin/obrolan, dan /admin/mading adalah
 * halaman eksplisit yang tidak punya kembaran di /admin-demo, sementara
 * /admin-demo/[tab] cuma menerima tab yang terdaftar di ADMIN_TABS. Sebelum
 * ditandai, ketiganya tetap dipajang di sidebar demo dan mengantar
 * pengunjung ke halaman kosong — di panel yang justru dibuka supaya orang
 * bisa mempelajari sistemnya.
 *
 * Menambah halaman demo untuk salah satunya = hapus `demoOff` dari barisnya.
 */

/** Grup menu untuk basis yang sedang dibuka. Demo membuang yang tak punya halaman. */
export function grupUntuk(demo) {
  if (!demo) return GROUPS;
  return GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !i.demoOff) })).filter(
    (g) => g.items.length > 0,
  );
}

/** Versi datar dari grupUntuk(), untuk pencarian di topbar. */
export function navUntuk(demo) {
  return grupUntuk(demo).flatMap((g) => g.items);
}

/** Daftar datar untuk nav mobile dan pencarian judul halaman. */
export const NAV = GROUPS.flatMap((g) => g.items);

/** Judul halaman = label menunya, supaya keduanya tidak pernah berbeda. */
export function labelTab(key) {
  return NAV.find((n) => n.key === key)?.label || "Admin";
}
