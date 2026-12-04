import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { cariAman } from "@/lib/cariAman";

export const dynamic = "force-dynamic";

const EMPTY_RESULT = { listings: [], openPo: [], mading: [] };

export async function GET(req) {
  const rl = rateLimit(`search-quick:${getClientIp(req)}`, {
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
    const rawQ = req.nextUrl.searchParams.get("q") || "";
    const safeQ = cariAman(rawQ, { maks: 80 });
    if (safeQ.length < 2) {
      return NextResponse.json(EMPTY_RESULT, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const supa = getAdminClient();
    const nowIso = new Date().toISOString();

    const [listingsRes, poProductsRes, madingRes] = await Promise.all([
      supa
        .from("listings")
        .select("id, listing_code, title, price, campus, image_url")
        .eq("status", "active")
        .ilike("title", `%${safeQ}%`)
        .order("bumped_at", { ascending: false, nullsFirst: false })
        .limit(4),
      supa
        .from("open_po_products")
        .select("id")
        .eq("active", true)
        .ilike("name", `%${safeQ}%`)
        .limit(20),
      supa
        .from("mading_posts")
        .select("id, title, type, faculty")
        .in("status", ["active", "published", "approved"])
        .or(`title.ilike.%${safeQ}%,content.ilike.%${safeQ}%`)
        .order("created_at", { ascending: false })
        .limit(3),
    ]);

    const matchingProductIds = (poProductsRes.data || [])
      .map((p) => p.id)
      .filter((id) => typeof id === "string" && /^[0-9a-f-]+$/i.test(id));

    let poQuery = supa
      .from("open_po_batches")
      .select("id, title, price_idr, quota, reserved_count, product:open_po_products(name, campus, active)")
      .eq("status", "open")
      .gt("closes_at", nowIso);

    if (matchingProductIds.length > 0) {
      poQuery = poQuery.or(`title.ilike.%${safeQ}%,product_id.in.(${matchingProductIds.join(",")})`);
    } else {
      poQuery = poQuery.ilike("title", `%${safeQ}%`);
    }

    const poBatchesRes = await poQuery
      .order("closes_at", { ascending: true })
      .limit(6);

    const listings = (listingsRes.data || []).slice(0, 4).map((item) => ({
      id: item.id,
      listing_code: item.listing_code || null,
      title: item.title || "",
      price: Number(item.price || 0),
      campus: item.campus || "",
      image_url: item.image_url || "",
    }));

    const openPo = (poBatchesRes.data || [])
      .filter((b) => b.product?.active !== false && (b.reserved_count ?? 0) < (b.quota ?? 0))
      .slice(0, 3)
      .map((b) => ({
        id: b.id,
        title: b.title || "",
        price_idr: Number(b.price_idr || 0),
        campus: b.product?.campus || "",
        product_name: b.product?.name || b.title || "",
      }));

    const mading = (madingRes.data || []).slice(0, 3).map((m) => ({
      id: m.id,
      title: m.title || "",
      type: m.type || "menfess",
      faculty: m.faculty || "",
    }));

    return NextResponse.json(
      { listings, openPo, mading },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { ...EMPTY_RESULT, error: "Gagal melakukan pencarian cepat." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
