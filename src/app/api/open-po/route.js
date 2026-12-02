import { NextResponse } from "next/server";
import { fetchOpenPoBatches } from "@/lib/openPo";
import { getOpenPoSession } from "@/lib/openPoSession";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getSettings, isAllowedCampus } from "@/lib/settings";
import { rateLimit } from "@/lib/rateLimit";
import { sendWa } from "@/lib/fonnte";
import { loadMarketplaceRegion, loadUniversityProvince } from "@/lib/marketplaceRegion";
import { registerBackgroundTask } from "@/lib/backgroundTasks";
import { siteOriginFromRequest } from "@/lib/instagramQueue";
import { captionForOpenPo, getInstagramRoutingConfig, publishDirectToInstagramRole } from "@/lib/instagramRouting";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const session = await getOpenPoSession();
    let provinceId;
    if (session.wa) {
      const region = await loadMarketplaceRegion(getAdminClient(), session.wa);
      if (!region.province) return NextResponse.json({ success: true, batches: [] }, { headers: { "Cache-Control": "no-store" } });
      provinceId = region.province;
    }
    const batches = await fetchOpenPoBatches({ provinceId });
    return NextResponse.json({ success: true, source: "main-project", realCount: batches.length, batches }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ success: false, batches: [], error: "Open PO sedang tidak tersedia." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(req) {
  const session = await getOpenPoSession();
  if (!session.wa) return NextResponse.json({ error: session.error }, { status: session.status });
  const sellerWa = session.wa;
  const limit = rateLimit(`open-po-create:${sellerWa}`, { limit: 8, windowMs: 60 * 60 * 1000 });
  if (!limit.ok) return NextResponse.json({ error: "Batas pembuatan batch tercapai. Coba lagi nanti." }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim().slice(0, 100);
  const title = String(body.title || "").trim().slice(0, 120);
  const description = String(body.description || "").trim().slice(0, 2000);
  const category = String(body.category || "Lainnya").trim().slice(0, 40);
  const unit = String(body.unit || "pcs").trim().slice(0, 30);
  const campus = String(body.campus || "").trim().slice(0, 80);
  const pickupPoint = String(body.pickupPoint || "").trim().slice(0, 180);
  const pickupNote = String(body.pickupNote || "").trim().slice(0, 500);
  const price = Number(body.price);
  const quota = Number(body.quota);
  const closesAt = new Date(body.closesAt);
  const imageUrl = String(body.imageUrl || "").trim().slice(0, 1000);

  if (name.length < 2 || title.length < 2) return NextResponse.json({ error: "Nama produk dan judul batch wajib diisi." }, { status: 400 });
  if (!Number.isSafeInteger(price) || price < 0 || price > 100_000_000) return NextResponse.json({ error: "Harga harus berupa angka rupiah yang valid." }, { status: 400 });
  if (!Number.isSafeInteger(quota) || quota < 1 || quota > 100_000) return NextResponse.json({ error: "Kuota harus lebih dari nol." }, { status: 400 });
  if (Number.isNaN(closesAt.getTime()) || closesAt <= new Date() || closesAt > new Date(Date.now() + 180 * 864e5)) return NextResponse.json({ error: "Waktu tutup harus antara sekarang dan 180 hari ke depan." }, { status: 400 });
  if (pickupPoint.length < 2) return NextResponse.json({ error: "Titik pengambilan wajib diisi." }, { status: 400 });
  if (!/^https:\/\//i.test(imageUrl) && imageUrl && !imageUrl.startsWith("/")) return NextResponse.json({ error: "Foto harus memakai URL HTTPS atau path gambar situs." }, { status: 400 });

  const admin = getAdminClient();
  const region = await loadMarketplaceRegion(admin, sellerWa);
  if (!region.province) return NextResponse.json({ error: "Pilih universitas acuan di profil sebelum membuat batch PO." }, { status: 409 });
  const { data: sellerProfile } = await admin.from("seller_profiles")
    .select("campus, home_university_id")
    .eq("wa", sellerWa)
    .maybeSingle();
  const resolvedCampus = campus || sellerProfile?.campus || "";
  const settings = await getSettings();
  if (!isAllowedCampus(resolvedCampus, settings)) return NextResponse.json({ error: "Pilih kampus aktif dari daftar." }, { status: 400 });
  const targetUni = (settings.campuses || []).find((item) =>
    String(item.shortName || "").trim().toLowerCase() === resolvedCampus.toLowerCase() ||
    String(item.id || "").trim().toLowerCase() === resolvedCampus.toLowerCase()
  );
  const targetRegion = await loadUniversityProvince(admin, targetUni?.id);
  if (!targetUni || targetRegion?.province_id !== region.province) {
    return NextResponse.json({ error: "Batch PO hanya bisa dibuat untuk kampus di provinsi acuanmu." }, { status: 403 });
  }

  const { data, error } = await admin.rpc("create_open_po_batch", {
    p_seller_wa: sellerWa,
    p_name: name,
    p_description: description,
    p_category: category,
    p_unit: unit,
    p_image_url: imageUrl || null,
    p_campus: resolvedCampus,
    p_title: title,
    p_price_idr: price,
    p_quota: quota,
    p_closes_at: closesAt.toISOString(),
    p_pickup_point: pickupPoint,
    p_pickup_note: pickupNote,
    p_seller_contact_consent: body.shareContact === true,
  });
  if (error) {
    console.error("[open-po] Batch creation failed:", error.code || "database_error");
    return NextResponse.json({ error: "Batch gagal dibuat. Periksa isian dan kesiapan migrasi PO." }, { status: 503 });
  }

  // Tautkan user_id kanonikal dan university_id ke produk Open PO
  try {
    const { data: batchRow } = await admin
      .from("open_po_batches")
      .select("product_id")
      .eq("id", data)
      .maybeSingle();

    if (batchRow?.product_id) {
      await admin.from("open_po_products").update({
        user_id: sellerProfile?.user_id || null,
        university_id: targetUni.id,
      }).eq("id", batchRow.product_id);
    }
  } catch (err) {
    console.warn("[open-po] Gagal menautkan user_id/university_id ke produk:", err?.message);
  }

  // Auto-post ke Status / Story WhatsApp Bot (status@broadcast)
  const closesFormatted = closesAt.toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const storyMsg =
    `📦 *OPEN PO KAMPUS DIBUKA!* 🚀\n\n` +
    `*${name}* (${title})\n` +
    `💰 Rp ${price.toLocaleString("id-ID")} / ${unit}\n` +
    `📊 Kuota: ${quota} ${unit} | 📍 ${pickupPoint}\n` +
    `⏰ Tutup: ${closesFormatted} WIB\n\n` +
    `👉 Pesan & amankan kuota: https://www.kampuskita.my.id/open-po`;
  await registerBackgroundTask(sendWa("status@broadcast", storyMsg, imageUrl || null).catch(() => {}));

  if (imageUrl) {
    const origin = siteOriginFromRequest(req);
    const absImageUrl = /^https:\/\//i.test(imageUrl)
      ? imageUrl
      : `${origin}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
    await registerBackgroundTask(
      (async () => {
        const routing = await getInstagramRoutingConfig(admin);
        const caption = captionForOpenPo(
          {
            id: data,
            name,
            title,
            price,
            unit,
            quota,
            pickup_point: pickupPoint,
            campus: resolvedCampus,
            closes_at: closesAt.toISOString(),
            description,
          },
          origin,
          routing.feeds?.open_po,
        );
        await publishDirectToInstagramRole("open_po", {
          imageUrl: absImageUrl,
          caption,
          context: {
            campus: resolvedCampus,
            universityId: targetUni.id,
            provinceId: region.province,
          },
          supa: admin,
        });
      })().catch(() => {}),
    );
  }

  return NextResponse.json({ ok: true, id: data }, { status: 201 });
}
