import { getAdminClient } from "@/lib/supabaseAdmin";
import { processInstagramQueue } from "@/lib/instagramQueue";
import { buildSlug } from "@/lib/slug";
import { formatInstagramPrice } from "@/lib/listingInstagramImage";
import { registerBackgroundTask } from "@/lib/backgroundTasks";
import { DEFAULT_INSTAGRAM_FEEDS, resolveInstagramTargetsForRole } from "@/lib/instagramRouting";

function catalogCredentials() {
  const accessToken = String(process.env.META_KATALOG_IG_ACCESS_TOKEN || "").trim();
  const userId = String(process.env.META_KATALOG_IG_USER_ID || "").trim();
  return { accessToken, userId };
}

export function captionForListing(listing, origin, feedConfig = null) {
  const feed = feedConfig || DEFAULT_INSTAGRAM_FEEDS.jualan;
  const condition = listing.type === "jasa"
    ? "Jasa"
    : listing.condition === "new"
      ? "Baru"
      : "Preloved";
  const publicUrl = `${origin}/produk/${buildSlug(listing.title, listing.id)}`;
  const description = String(listing.description || "").trim().slice(0, 900);
  return [
    feed.headerLabel ? `${feed.headerLabel}\n` : "",
    listing.title,
    "",
    feed.includePrice !== false ? `Harga: ${formatInstagramPrice(listing.price)}` : "",
    `Kategori: ${listing.category || "Lainnya"}`,
    `Kondisi: ${condition}`,
    feed.includeLocation !== false ? `Lokasi: ${[listing.campus, listing.area].filter(Boolean).join(" · ") || "Sekitar kampus"}` : "",
    description ? `\n${description}` : "",
    feed.includeLink !== false ? `\nLihat detail dan hubungi penjual:\n${publicUrl}` : "",
    feed.hashtags ? `\n${feed.hashtags}` : "",
  ].filter((line) => line !== "").join("\n").slice(0, 2200);
}

export async function queueListingInstagram(listingId, { supa = getAdminClient() } = {}) {
  const { data: listing } = await supa
    .from("listings")
    .select("id, status")
    .eq("id", listingId)
    .maybeSingle();
  if (!listing || listing.status !== "active") {
    throw new Error("Iklan belum aktif atau tidak ditemukan.");
  }

  const { data: existing } = await supa
    .from("listing_instagram_publications")
    .select("status")
    .eq("listing_id", listingId)
    .maybeSingle();
  if (existing?.status === "published") return { alreadyPublished: true };

  const now = new Date().toISOString();
  const { error } = await supa.from("listing_instagram_publications").upsert(
    {
      listing_id: listingId,
      status: "queued",
      attempts: 0,
      last_error: null,
      instagram_container_id: null,
      instagram_media_id: null,
      next_attempt_at: null,
      published_at: null,
      queued_at: now,
      updated_at: now,
    },
    { onConflict: "listing_id" },
  );
  if (error) throw new Error("Gagal menambahkan iklan ke antrean Instagram.");
  return { queued: true };
}

export async function publishQueuedListingInstagram({
  origin,
  listingId = null,
  limit = 3,
}) {
  return processInstagramQueue({
    table: "listing_instagram_publications",
    targetColumn: "listing_id",
    targetId: listingId,
    limit,
    origin,
    credentials: catalogCredentials(),
    resolveTargets: async (supa, listing) => {
      const resolved = await resolveInstagramTargetsForRole(
        "jualan",
        { campus: listing?.campus, universityId: listing?.university_id, provinceId: listing?.seller_province_id },
        supa,
      );
      if (resolved.disabled) return resolved;

      const feed = resolved.feed || DEFAULT_INSTAGRAM_FEEDS.jualan;
      const minPrice = Number(feed.minPrice || 0);
      if (minPrice > 0 && Number(listing?.price || 0) < minPrice) {
        return { ...resolved, disabled: true, reason: `Harga iklan di bawah batas minimum feed (Rp ${minPrice.toLocaleString("id-ID")}).` };
      }

      if (feed.requirePhoto) {
        const hasPhoto = Boolean(String(listing?.image_url || "").trim()) ||
          (Array.isArray(listing?.images) && listing.images.length > 0);
        if (!hasPhoto) {
          return { ...resolved, disabled: true, reason: "Iklan tanpa foto dilewati sesuai filter feed IG." };
        }
      }

      const excluded = Array.isArray(feed.excludedCategories) ? feed.excludedCategories : [];
      if (excluded.length > 0) {
        const listingCat = String(listing?.category || "").trim().toLowerCase();
        const isExcluded = excluded.some((c) => String(c || "").trim().toLowerCase() === listingCat);
        if (isExcluded) {
          return { ...resolved, disabled: true, reason: `Kategori '${listing?.category}' dikecualikan dari feed IG.` };
        }
      }

      return resolved;
    },
    loadTarget: async (supa, id) => {
      const { data } = await supa
        .from("listings")
        .select("id, title, description, price, category, type, condition, campus, university_id, seller_province_id, area, image_url, images, status")
        .eq("id", id)
        .eq("status", "active")
        .maybeSingle();
      return data;
    },
    imagePath: (listing) => `/api/listings/${listing.id}/instagram-image`,
    captionFor: captionForListing,
  });
}

export async function autoPublishListingInstagram({ origin, listingId, timeoutMs = 15000 }) {
  try {
    await queueListingInstagram(listingId);
    const publishPromise = publishQueuedListingInstagram({ origin, listingId, limit: 1 }).catch((err) => {
      console.error("[autoPublishListingInstagram] publish error:", err);
      return [];
    });

    // Pertahankan proses background di Vercel Lambda setelah HTTP response terkirim
    await registerBackgroundTask(publishPromise);

    if (timeoutMs <= 0) return [];
    if (!timeoutMs) return await publishPromise;
    return await Promise.race([
      publishPromise,
      new Promise((resolve) => setTimeout(() => resolve([]), timeoutMs)),
    ]);
  } catch (err) {
    console.error("[autoPublishListingInstagram] error:", err);
    return [];
  }
}
