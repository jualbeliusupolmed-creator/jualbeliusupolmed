import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { fetchListingsWithProfiles } from "@/lib/dbHelpers";
import { encodeSellerSlug, parseSellerParam } from "@/lib/sellerSlug";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { jawabGalat } from "@/lib/jawabGalat";

export const dynamic = "force-dynamic";

const PUBLIC_STORE_COLS =
  "wa, name, bio, slug, store_name, tagline, logo_url, banner_url, campus, store_area, store_hours, store_instagram, store_open, store_announcement, trusted_seller, student_verified, store_status";

const PUBLIC_LISTING_COLS =
  "id, listing_code, title, price, image_url, images, campus, area, category, condition, status, seller_name, seller_wa, bumped_at, created_at";

/**
 * GET /api/toko/public?slug=...
 * Public storefront + catalog API for /toko/[slug] and /penjual/[wa] native views.
 * Never returns private WhatsApp numbers or non-public store fields.
 */
export async function GET(req) {
  const rl = rateLimit(`toko-public:${getClientIp(req)}`, {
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
    const slug = String(req.nextUrl.searchParams.get("slug") || "").trim();
    if (!slug) {
      return NextResponse.json({ error: "Parameter slug toko wajib diisi." }, { status: 400 });
    }

    const supa = getAdminClient();
    const parsed = parseSellerParam(slug);

    let seller = null;
    if (parsed.type === "slug") {
      const { data: bySlug } = await supa
        .from("seller_profiles")
        .select(PUBLIC_STORE_COLS)
        .eq("slug", parsed.value)
        .maybeSingle();
      seller = bySlug;

      if (!seller && parsed.value.startsWith("p_")) {
        const { data: candidates } = await supa
          .from("seller_profiles")
          .select(PUBLIC_STORE_COLS)
          .limit(300);
        seller = (candidates || []).find((pr) => encodeSellerSlug(pr.wa) === parsed.value) || null;
      }
    } else if (parsed.type === "legacy_phone") {
      const { data: byWa } = await supa
        .from("seller_profiles")
        .select(PUBLIC_STORE_COLS)
        .eq("wa", parsed.value)
        .maybeSingle();
      seller = byWa;
    }

    if (!seller) {
      return NextResponse.json({ error: "Toko atau penjual tidak ditemukan." }, { status: 404 });
    }

    const { data: listings } = await fetchListingsWithProfiles(
      supa
        .from("listings")
        .select(PUBLIC_LISTING_COLS)
        .eq("seller_wa", seller.wa)
        .eq("status", "active")
        .order("bumped_at", { ascending: false, nullsFirst: false })
        .limit(40)
    );

    const { data: ratingRows } = await supa
      .from("seller_ratings")
      .select("id, rating, comment, buyer_name, created_at")
      .eq("seller_wa", seller.wa)
      .order("created_at", { ascending: false })
      .limit(10);

    const ratings = Array.isArray(ratingRows) ? ratingRows : [];
    const avg =
      ratings.length > 0
        ? Number((ratings.reduce((sum, r) => sum + Number(r.rating || 0), 0) / ratings.length).toFixed(1))
        : null;

    const { wa: _hiddenWa, ...publicStore } = seller;

    return NextResponse.json(
      {
        store: {
          ...publicStore,
          slug: publicStore.slug || slug,
        },
        listings: listings || [],
        ratingSummary: { avg, count: ratings.length, reviews: ratings },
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
