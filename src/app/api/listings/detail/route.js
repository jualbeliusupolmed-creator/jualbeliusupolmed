import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { fetchListingsWithProfiles, toPublicListing } from "@/lib/dbHelpers";
import { formatListingSpecs } from "@/lib/listingSpecs";
import { looksLikeListingCode, normalizeListingCode } from "@/lib/listingCode";
import { buildSlug, getShortIdFromSlug, isUUID } from "@/lib/slug";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { jawabGalat } from "@/lib/jawabGalat";

export const dynamic = "force-dynamic";

const PUBLIC_LISTING_COLUMNS =
  "id, listing_code, title, description, price, stock, rental_period, type, category, condition, campus, area, image_url, images, specs, seller_name, seller_wa, status, views, created_at, bumped_at, featured";

/**
 * GET /api/listings/detail?slug=... | ?id=...
 * Public listing detail endpoint used by native mobile screens and deep-links.
 * Intentionally omits private seller WhatsApp numbers via toPublicListing().
 */
export async function GET(req) {
  const rl = rateLimit(`listing-detail:${getClientIp(req)}`, {
    limit: 60,
    windowMs: 60_000,
  });
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Terlalu banyak permintaan. Coba lagi dalam ${rl.retryAfter} detik.` },
      { status: 429 }
    );
  }

  try {
    const sp = req.nextUrl.searchParams;
    const rawKey = String(sp.get("slug") || sp.get("id") || "").trim();
    if (!rawKey) {
      return NextResponse.json({ error: "Parameter slug atau id wajib diisi." }, { status: 400 });
    }

    const supa = getAdminClient();
    let rawListing = null;

    if (isUUID(rawKey)) {
      const { data } = await supa
        .from("listings")
        .select(PUBLIC_LISTING_COLUMNS)
        .eq("id", rawKey)
        .maybeSingle();
      rawListing = data;
    } else if (looksLikeListingCode(rawKey)) {
      const code = normalizeListingCode(rawKey);
      const { data } = await supa
        .from("listings")
        .select(PUBLIC_LISTING_COLUMNS)
        .eq("listing_code", code)
        .maybeSingle();
      rawListing = data;
    } else {
      const shortId = getShortIdFromSlug(rawKey);
      if (shortId && shortId.length >= 4 && /^[0-9a-f-]+$/i.test(shortId)) {
        const cleanHex = shortId.replace(/-/g, "").slice(0, 8);
        const minId = `${cleanHex.padEnd(8, "0")}-0000-0000-0000-000000000000`;
        const maxId = `${cleanHex.padEnd(8, "f")}-ffff-ffff-ffff-ffffffffffff`;
        const { data: rows } = await supa
          .from("listings")
          .select("id")
          .gte("id", minId)
          .lte("id", maxId)
          .limit(10);

        const matchedId = rows?.find((r) =>
          String(r.id || "").replace(/-/g, "").startsWith(cleanHex)
        )?.id;

        if (matchedId) {
          const { data } = await supa
            .from("listings")
            .select(PUBLIC_LISTING_COLUMNS)
            .eq("id", matchedId)
            .maybeSingle();
          rawListing = data;
        }
      }
    }

    if (!rawListing || !["active", "sold"].includes(String(rawListing.status || ""))) {
      return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
    }

    let sellerProfile = null;
    if (rawListing.seller_wa) {
      try {
        const { data: profile } = await supa
          .from("seller_profiles")
          .select(
            "wa, slug, store_name, store_status, trusted_seller, distributor, subscription_tier, subscription_expires_at, student_verified, student_campus, home_university_id, verified_university_id, affiliation_status"
          )
          .eq("wa", rawListing.seller_wa)
          .maybeSingle();
        sellerProfile = profile || null;
      } catch {
        sellerProfile = null;
      }
    }

    const publicListing = toPublicListing({
      ...rawListing,
      seller_profiles: sellerProfile,
    });

    let ratingSummary = { avg: null, count: 0, reviews: [] };
    if (rawListing.seller_wa) {
      try {
        const { data: ratingRows } = await supa
          .from("seller_ratings")
          .select("id, rating, comment, buyer_name, created_at")
          .eq("seller_wa", rawListing.seller_wa)
          .order("created_at", { ascending: false })
          .limit(10);
        const rows = Array.isArray(ratingRows) ? ratingRows : [];
        const avg =
          rows.length > 0
            ? Number((rows.reduce((sum, r) => sum + Number(r.rating || 0), 0) / rows.length).toFixed(1))
            : null;
        ratingSummary = { avg, count: rows.length, reviews: rows };
      } catch {
        ratingSummary = { avg: null, count: 0, reviews: [] };
      }
    }

    let related = [];
    if (rawListing.category) {
      try {
        const relatedRes = await fetchListingsWithProfiles(
          supa
            .from("listings")
            .select(PUBLIC_LISTING_COLUMNS)
            .eq("status", "active")
            .eq("category", rawListing.category)
            .neq("id", rawListing.id)
            .order("bumped_at", { ascending: false, nullsFirst: false })
            .limit(6)
        );
        related = relatedRes?.data || [];
      } catch {
        related = [];
      }
    }

    const formattedSpecs = formatListingSpecs(publicListing.category, publicListing.specs);
    return NextResponse.json(
      {
        listing: {
          ...publicListing,
          negotiable: /\bnego\b/i.test(String(publicListing.description || "")),
          slug: buildSlug(publicListing.title, publicListing.id),
          formattedSpecs,
        },
        related,
        ratingSummary,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
        },
      }
    );
  } catch (e) {
    return jawabGalat(e);
  }
}
