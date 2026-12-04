// Konfigurasi situs yang bisa diubah dari admin (DB-backed).
// Semua pembacaan fail-safe: jika tabel/DB belum ada, pakai DEFAULT_SETTINGS.
import { getAdminClient } from "@/lib/supabaseAdmin";
// Perhitungan biayanya tinggal di lib/fees.js — berkas murni tanpa impor, jadi
// komponen klien boleh memakainya tanpa menyeret kode server ke bundel peramban.
// Dulu rumus yang sama ditulis dua kali (di sini dan di sana) dengan angka yang
// tidak selalu sama; yang menagih cuma yang di sini, jadi layar dan tagihan bisa
// diam-diam berbeda. Sekarang satu definisi, dipakai dua-duanya.
import { TARIF_BAWAAN, angkaSetelan, adFeeFrom, soldFeeFrom, featuredRateFrom } from "@/lib/fees";
import { DEFAULT_INVITE_CODE } from "@/lib/organisasi";

export { angkaSetelan, adFeeFrom, soldFeeFrom, featuredRateFrom };

export const DEFAULT_SETTINGS = {
  // Katalog organisasi eksplisit: provinsi tetap bisa ada sebelum kampusnya
  // terdaftar. Untuk instalasi lama, API masih menurunkan provinsi dari kampus.
  provinces: [],
  campuses: [
    { id: "usu", name: "Universitas Sumatera Utara", shortName: "USU", provinceId: "sumatera-utara", parentCampusId: "", instagramHandle: "", emailDomains: ["usu.ac.id"], active: true },
    { id: "polmed", name: "Politeknik Negeri Medan", shortName: "POLMED", provinceId: "sumatera-utara", parentCampusId: "", instagramHandle: "", emailDomains: ["polmed.ac.id"], active: true },
  ],
  pricing: {
    freeMode: true,
    adBarang: 0,
    adPoster: 10000,
    bump: 1000,
    featuredPerDay: 5000,
    featuredMaxPerDay: 10000,
    listingDays: 14,
    renewalFee: 0,
    // Paket Penjual Pro. Dulu angkanya cuma hidup di dalam
    // api/payments/subscribe/route.js — sumber harga keempat, tidak terlihat
    // dari panel admin dan tidak terbaca halaman Daftar Harga.
    proMonthly: 49000,
    dicariFreeLimt: 3,
    // tier biaya iklan berdasarkan harga barang; dievaluasi berurutan, `upto` = batas atas (eksklusif)
    adTiers: TARIF_BAWAAN.adTiers,
    tokoGratis: true,
    // tier fee setelah barang terjual; dievaluasi berurutan, `upto` = batas atas (eksklusif)
    soldTiers: TARIF_BAWAAN.soldTiers,
  },
  contact: {
    marketplaceWa: process.env.NEXT_PUBLIC_MARKETPLACE_WA || "62895429126232",
    waGroupLink:
      process.env.NEXT_PUBLIC_WA_GROUP_LINK || "https://chat.whatsapp.com/DQMZK2qSgq2D0WvH7BlBSA",
    supportEmail: "admin@kampuskita.my.id",
    supportPhone: "+62 895-4291-26232",
    supportAddress: "Jl. Dr. T. Mansur No. 9, Medan 20155",
  },
  site: {
    // Kosong = hero beranda memakai judul rancangannya sendiri (tiga baris,
    // dua warna kampus). Diisi lewat panel admin kalau mau judul lain.
    heroTitle: "",
    heroSubtitle: "",
    footerTagline:
      "Marketplace mahasiswa lintas kampus. Jual-beli aman, dibantu admin.",
    logoUrl: "",
    faviconUrl: "",
    promoBannerEnabled: true,
    promoBannerBadge: "Open PO",
    promoBannerTitle: "Ikuti Open PO Terbaru!",
    promoBannerSubtitle: "Pesan bareng teman sejurusan, lebih hemat ongkir, praktis, dan terpercaya.",
    promoBannerCta: "Lihat Open PO",
    promoBannerHref: "/open-po",
    promoBannerImageUrl: "",
    metaTitle: "Kampus Kita: Marketplace Mahasiswa",
    metaDescription:
      "Marketplace jual-beli mahasiswa lintas kampus: laptop bekas, HP, buku, fashion, makanan, kos, dan jasa. Transaksi aman dan praktis, dibantu admin.",
    metaKeywords:
      "marketplace mahasiswa, jual beli kampus, barang bekas mahasiswa, jasa mahasiswa, COD kampus",
  },
  ai_config: {
    model: "gemini-2.0-flash",
    memory: "Pasar target adalah mahasiswa dari kampus-kampus yang terdaftar di katalog platform. Pembayaran bisa pakai QRIS atau bayar tunai (COD). Kategori yang tersedia: Elektronik, Fashion, Kendaraan, Properti, Buku, Makanan, Jasa, Lainnya.",
    personality: "Kamu adalah asisten marketplace yang profesional tapi santai. Gunakan bahasa Indonesia sehari-hari, sopan, sedikit gaul (seperti pakai kata 'Kak' atau 'Agan'). Selalu berikan semangat untuk cepat berjualan.",
  },
  admin: {
    adminWa: process.env.ADMIN_WA || process.env.SUPER_ADMIN_WA || "",
    groupJid: process.env.GROUP_JID || "",
    extraGroups: process.env.BAILEYS_BROADCAST_GROUPS || "",
    channelJid: "",
    qrisUrl: process.env.QRIS_URL || "",
    fonnteFirst: false,
    broadcastToWa: true,
    broadcastToInstagram: true,
    notifySellerOnPublish: true,
  },
  bot: {
    paused_users: [],
    webhookUrl: "",
    contextExpiryMinutes: 30,
    contextMaxHistory: 5,
    otpExpiryMinutes: 10,
    otpMaxAttempts: 3,
  },
  messages: {
    reminderH3: "Halo Kak! Iklan *{{title}}* milik Anda akan berakhir dalam *3 hari lagi*. Segera perpanjang agar iklan tetap aktif! \n\n Balas *PERPANJANG* untuk memperpanjang.",
    reminderH1: " Halo Kak! Iklan *{{title}}* milik Anda akan berakhir *besok*! Segera perpanjang sekarang!\n\n Balas *PERPANJANG*.",
    qrisInstruction: "Silakan scan QRIS di bawah ini untuk membayar. Setelah bayar, kirimkan foto struk ke bot ini ya! ",
    listingActive: " Iklan *{{title}}* telah aktif dan bisa dilihat di marketplace! Semoga cepat laku ya Kak! \n\n {{url}}",
    notifNewListing: " *Iklan Baru!*\n\n*{{title}}*\nHarga: {{price}}\nPenjual: {{seller}}\n\n{{url}}",
  },
  // Turunkan iklan yang tenggatnya lewat, otomatis lewat cron harian.
  //
  // Bawaannya MATI, dan itu bukan kehati-hatian berlebihan. Sampai 26 Agustus
  // 2026 tidak ada iklan yang pernah kedaluwarsa sama sekali — /api/cron/expire
  // mengirim reminder tapi tidak pernah menurunkan apa pun. Menyalakan ini
  // begitu kodenya mendarat berarti 20 iklan hilang dalam satu malam dari layar
  // penjual yang sudah dua bulan melihatnya tayang. Nyalakan setelah tunggakan
  // itu diberesi lewat tombol di panel, bukan sebelumnya.
  autoExpire: false,

  // Kode undangan organisasi. Panel admin sudah lama menulis kunci ini dan
  // membuatkan tautan undangan dari nilainya; sejak 26 Agustus 2026
  // /api/organisasi/daftar benar-benar membacanya.
  ukmInviteCode: DEFAULT_INVITE_CODE,

  shortLinks: [],
  promoSlides: null,

  areas: [
    "Medan Baru",
    "Medan Selayang",
    "Medan Petisah",
    "Medan Polonia",
    "Medan Tuntungan",
    "Medan Johor",
    "Medan Amplas",
    "Medan Denai",
    "Medan Area",
    "Medan Kota",
    "Medan Maimun",
    "Medan Sunggal",
    "Medan Helvetia",
    "Medan Perjuangan",
    "Medan Tembung",
    "Binjai",
    "Deli Serdang",
    "Semua Area",
  ],
  bot_keywords: {
    enabled: true,
    greeting_enabled: false,
    greeting: "Halo! \n\nPerintah bot diawali tanda titik ( *.* ), contoh: *.MENU*\n\n• *.JUAL*: Pasang iklan\n• *.CARI [nama barang]*: Cari barang\n• *.PERPANJANG*: Perpanjang iklan\n• *.UPGRADE*: Upgrade iklan\n• *.SAYA*: Profil & statistik saya\n• *.MENU*: Lihat semua perintah lengkap\n\nSetelah *.JUAL*, kirim *Foto + Deskripsi + Harga* untuk pasang iklan.\n\nMau ngobrol dengan admin (manusia)? Ketik *ADMIN* tanpa titik.\n\n Website: kampuskita.my.id",
    triggers: "jual,wts,wtb,cari,beli,dicari,admin,min,mimin,perpanjang,upgrade,dijual,ready",
    min_price_digits: 4,
  },
  popupAd: {
    enabled: false,
    title: "Promo & Event Spesial",
    imageUrl: "",
    targetUrl: "",
    buttonText: "Lihat Sekarang",
  },
  mading: {
    requireLogin: true,
    instagramDmEnabled: false,
    instagramAccountId: "",
    instagramDmTriggers: ["menfess", "curhat"],
    instagramDmMinChars: 5,
    instagramDmMaxChars: 1000,
    instagramDmQuotaPerHour: 5,
    instagramDmBlockedWords: [],
    instagramDmWelcomeMessage: "",
    instagramDmSuccessMessage: "",
  },
};

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// In-memory cache untuk memangkas latency database pada setiap HTTP request
let cachedSettings = null;
let lastSettingsFetch = 0;
const SETTINGS_CACHE_TTL = 5 * 60 * 1000; // 5 menit
const SETTINGS_CACHE_STALE_TTL = 30 * 60 * 1000; // 30 menit stale-while-revalidate

export function invalidateSettingsCache() {
  cachedSettings = null;
  lastSettingsFetch = 0;
}

// Baca semua settings dari DB, merge dengan default (shallow per-key).
export async function getSettings() {
  // During static generation (build time), return defaults immediately
  // to avoid "Dynamic server usage" errors from Next.js
  if (typeof window === "undefined" && !process.env.NEXT_RUNTIME) {
    // Check if we're in a static generation context by trying to access cookies/headers
    try {
      const { cookies } = await import("next/headers");
      await cookies(); // Will throw during static generation
    } catch {
      return clone(DEFAULT_SETTINGS);
    }
  }

  const now = Date.now();
  // Return dari cache memori jika masih fresh (0ms latency)
  if (cachedSettings && now - lastSettingsFetch < SETTINGS_CACHE_TTL) {
    return clone(cachedSettings);
  }
  // Return stale cache jika DB gagal (stale-while-revalidate)
  const serveStale = cachedSettings && now - lastSettingsFetch < SETTINGS_CACHE_STALE_TTL;

  try {
    const supa = getAdminClient();
    const { data, error } = await supa.from("settings").select("key, value");
    if (error) throw error;
    
    const merged = clone(DEFAULT_SETTINGS);
    for (const row of data || []) {
      if (Array.isArray(row.value) || Array.isArray(merged[row.key])) {
        merged[row.key] = row.value;
      } else if (merged[row.key] && typeof merged[row.key] === "object") {
        merged[row.key] = { ...merged[row.key], ...row.value };
      } else {
        merged[row.key] = row.value;
      }
    }

    try {
      const { data: dbUniversities } = await supa
        .from("universities")
        .select("id, code, name, province_id, email_domains, status")
        .eq("status", "active")
        .order("name");

      if (Array.isArray(dbUniversities) && dbUniversities.length > 0) {
        const existingShortNames = new Set((merged.campuses || []).map((c) => String(c.shortName || "").toLowerCase()));
        const existingIds = new Set((merged.campuses || []).map((c) => String(c.id || "").toLowerCase()));
        for (const u of dbUniversities) {
          if (!existingIds.has(String(u.id).toLowerCase()) && !existingShortNames.has(String(u.code).toLowerCase())) {
            merged.campuses.push({
              id: u.id,
              name: u.name,
              shortName: u.code,
              provinceId: u.province_id,
              emailDomains: u.email_domains || [],
              active: true,
            });
          }
        }
      }
    } catch { }

    cachedSettings = merged;
    lastSettingsFetch = now;
    return clone(merged);
  } catch (err) {
    console.error("[getSettings] DB error, menggunakan cache/default:", err.message);
    if (serveStale && cachedSettings) {
      return clone(cachedSettings);
    }
    return clone(DEFAULT_SETTINGS);
  }
}

export function getActiveCampuses(settings) {
  return (Array.isArray(settings?.campuses) ? settings.campuses : [])
    .filter((campus) => campus && campus.active !== false && String(campus.shortName || "").trim())
    .map((campus) => ({ ...campus, shortName: String(campus.shortName).trim() }));
}

export function getCampusProvinceId(campus) {
  const explicit = String(campus?.provinceId || campus?.province_id || "").trim().toLowerCase();
  if (explicit) return explicit;
  const campusId = String(campus?.id || "").trim().toLowerCase();
  const shortName = String(campus?.shortName || "").trim().toLowerCase();
  return ["usu", "polmed"].includes(campusId) || ["usu", "polmed"].includes(shortName)
    ? "sumatera-utara"
    : "";
}

export function isAllowedCampus(value, settings, { allowAll = false, allowGeneral = false } = {}) {
  const normalized = String(value || "").trim();
  if (allowAll && normalized.toLowerCase() === "semua") return true;
  if (allowGeneral && ["bebas", "umum"].includes(normalized.toLowerCase())) return true;
  return getActiveCampuses(settings).some(
    (campus) => campus.shortName.toLowerCase() === normalized.toLowerCase()
  );
}

// Mengecek apakah penjual memiliki tagihan komisi penjualan (sold_fee) yang belum lunas
export async function hasUnpaidSoldFees(supa, sellerWa) {
  const { data: listings } = await supa
    .from("listings")
    .select("id")
    .eq("seller_wa", sellerWa);

  if (!listings || listings.length === 0) return false;

  const listingIds = listings.map((l) => l.id);

  const { count } = await supa
    .from("payments")
    .select("id", { count: "exact", head: true })
    .in("listing_id", listingIds)
    .eq("type", "sold_fee")
    .eq("status", "pending");

  return (count || 0) > 0;
}

// Returns listing expiry date based on configurable duration from settings
export function listingExpiresAt(pricing) {
  const days = Math.max(1, Number(pricing?.listingDays) || 14);
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}
