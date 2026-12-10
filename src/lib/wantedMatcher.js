import { formatWa } from "@/lib/constants";
import { buildSlug } from "@/lib/slug";
import { rupiah } from "@/lib/fees";
import { sendWa } from "@/lib/fonnte";
import { pushToWa } from "@/lib/webpush";

const STOPWORDS = new Set([
  "dicari", "cari", "butuh", "mau", "beli", "jual", "murah", "bekas", "baru",
  "preloved", "second", "seken", "yang", "dan", "atau", "untuk", "dengan",
  "dari", "budget", "harga", "cod", "wtb", "wts", "kak", "min", "buat",
  "ada", "bisa", "area", "sekitar", "kampus", "usu", "polmed", "medan",
  "mulus", "bagus", "original", "ori", "no", "minus", "warna", "ukuran",
]);

function baseUrl() {
  return (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim();
}

export function extractMatchTokens(text) {
  const words = String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return Array.from(new Set(words));
}

/**
 * Cocokkan satu iklan baru dengan daftar permintaan WTB (wanted_listings) aktif.
 * Mengembalikan maksimal 1 entri per buyer_wa agar tidak spam.
 */
export function findMatchingWantedRequests(listing, wantedList = []) {
  if (!listing?.title || !Array.isArray(wantedList) || wantedList.length === 0) {
    return [];
  }

  const cleanSellerWa = formatWa(listing.seller_wa || "");
  const listingCampus = String(listing.campus || "").trim().toLowerCase();
  const listingTokens = new Set(
    extractMatchTokens(`${listing.title} ${listing.description || ""} ${listing.category || ""}`)
  );
  if (listingTokens.size === 0) return [];

  const seenBuyer = new Set();
  const matches = [];

  for (const w of wantedList) {
    if (!w?.title || !w?.buyer_wa) continue;
    if (w.status && w.status !== "active") continue;

    const cleanBuyerWa = formatWa(w.buyer_wa);
    if (!cleanBuyerWa) continue;
    if (cleanSellerWa && cleanBuyerWa === cleanSellerWa) continue;
    if (seenBuyer.has(cleanBuyerWa)) continue;

    // Cek kecocokan kampus bila keduanya spesifik (bukan "Semua")
    const wantedCampus = String(w.campus || "").trim().toLowerCase();
    if (
      listingCampus &&
      wantedCampus &&
      listingCampus !== "semua" &&
      wantedCampus !== "semua" &&
      listingCampus !== wantedCampus
    ) {
      continue;
    }

    const wantedTokens = extractMatchTokens(w.title);
    if (wantedTokens.length === 0) continue;

    const hitCount = wantedTokens.filter((t) => listingTokens.has(t)).length;
    const minRequired = wantedTokens.length === 1 ? 1 : Math.max(2, Math.ceil(wantedTokens.length * 0.6));

    if (hitCount >= minRequired) {
      seenBuyer.add(cleanBuyerWa);
      matches.push({ ...w, cleanBuyerWa });
    }
  }

  return matches;
}

/**
 * Kirim notifikasi Web Push + WhatsApp ke pembuat WTB yang cocok saat iklan baru tayang.
 */
export async function notifyWantedListingMatches(supa, listing) {
  try {
    if (!listing?.id || !listing?.title) return { matched: 0 };

    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400_000).toISOString();
    const { data: wantedRows, error } = await supa
      .from("wanted_listings")
      .select("id, title, campus, category, buyer_wa, status")
      .eq("status", "active")
      .gte("created_at", thirtyDaysAgo)
      .order("created_at", { ascending: false })
      .limit(200);

    if (error || !wantedRows?.length) return { matched: 0 };

    const matches = findMatchingWantedRequests(listing, wantedRows).slice(0, 10);
    if (!matches.length) return { matched: 0 };

    const slugPath = `/produk/${buildSlug(listing.title, listing.id)}`;
    const fullUrl = `${baseUrl()}${slugPath}`;
    const priceLabel = rupiah(listing.price);
    const imageUrl = listing.image_url || null;

    for (const w of matches) {
      const waMsg =
        `🎯 *Ada Barang Cocok dengan WTB Kamu!*\n\n` +
        `Permintaan WTB kamu: *"${w.title}"*\n\n` +
        `📦 *${listing.title}*\n` +
        `💰 ${priceLabel}\n` +
        `🎓 Kampus: ${listing.campus || "Semua"}\n` +
        `👤 Penjual: ${listing.seller_name || "Mahasiswa"}\n\n` +
        `👉 Cek detail & hubungi penjual sekarang:\n${fullUrl}`;

      await Promise.allSettled([
        pushToWa(supa, w.cleanBuyerWa, {
          title: "Barang WTB Incaranmu Tersedia!",
          body: `${listing.title} (${priceLabel}) cocok dengan WTB "${w.title}"`,
          url: slugPath,
          tag: `wtb-match-${listing.id}`,
        }).catch(() => {}),
        sendWa(w.cleanBuyerWa, waMsg, imageUrl).catch(() => {}),
      ]);
    }

    return { matched: matches.length };
  } catch (err) {
    console.warn("[wanted-matcher] error:", err?.message);
    return { matched: 0 };
  }
}
