import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isListingAvailable } from "@/lib/listingAvailability";
import { getSellerSessionAsync } from "@/lib/auth";
import { loadListingSellerProvince, loadMarketplaceRegion } from "@/lib/marketplaceRegion";
import { buildSlug } from "@/lib/slug";
import { normalizeSellerWa } from "@/lib/sellerWa";
import { siarkanPesanBaru } from "@/lib/chatRealtime";

export const dynamic = "force-dynamic";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function htmlErrorResponse({ status, title, message, primaryHref, primaryLabel, secondaryHref, secondaryLabel }) {
  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} — Kampus Kita</title>
  <style>
    :root { color-scheme: light dark; }
    body {
      margin: 0;
      min-height: 100dvh;
      display: grid;
      place-items: center;
      padding: 20px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f6faf7;
      color: #101f15;
    }
    @media (prefers-color-scheme: dark) {
      body { background: #0b140f; color: #e8f3ec; }
      .card { background: #122118 !important; border-color: rgba(255,255,255,0.12) !important; }
      .muted { color: #a7c0b0 !important; }
      .btn-sec { background: rgba(255,255,255,0.08) !important; color: #e8f3ec !important; border-color: rgba(255,255,255,0.14) !important; }
    }
    .card {
      width: 100%;
      max-width: 420px;
      background: #ffffff;
      border: 1px solid #d9ebe0;
      border-radius: 24px;
      padding: 28px 24px;
      box-shadow: 0 12px 32px -12px rgba(19,78,53,0.14);
      text-align: center;
    }
    h1 { margin: 0 0 8px; font-size: 18px; font-weight: 800; line-height: 1.3; }
    .muted { margin: 0 0 22px; font-size: 13.5px; line-height: 1.55; color: #404943; }
    .actions { display: flex; flex-direction: column; gap: 10px; }
    a {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 0 18px;
      border-radius: 9999px;
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
    }
    .btn-pri { background: #134e35; color: #ffffff; }
    .btn-sec { background: #f3f7f4; color: #101f15; border: 1px solid #d9ebe0; }
  </style>
</head>
<body>
  <main class="card">
    <h1>${escapeHtml(title)}</h1>
    <p class="muted">${escapeHtml(message)}</p>
    <div class="actions">
      ${primaryHref ? `<a class="btn-pri" href="${escapeHtml(primaryHref)}">${escapeHtml(primaryLabel)}</a>` : ""}
      ${secondaryHref ? `<a class="btn-sec" href="${escapeHtml(secondaryHref)}">${escapeHtml(secondaryLabel)}</a>` : ""}
    </div>
  </main>
</body>
</html>`;
  return new NextResponse(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function normalisasiNomorWa(wa) {
  return normalizeSellerWa(wa);
}

export async function GET(request, { params }) {
  return contactListing(request, params, null, false);
}

export async function POST(request, { params }) {
  const form = await request.formData().catch(() => null);
  const message = typeof form?.get("message") === "string" ? form.get("message") : "";
  return contactListing(request, params, message, true);
}

async function contactListing(request, params, requestedMessage, isPost) {
  const wantsJson = (() => {
    try {
      const { searchParams } = new URL(request.url);
      if (searchParams.get("format") === "json") return true;
      const accept = request.headers.get("accept") || "";
      return accept.includes("application/json") && !accept.includes("text/html");
    } catch {
      return false;
    }
  })();

  const respondError = ({ status, title, message, primaryHref, primaryLabel, secondaryHref, secondaryLabel }) => {
    if (wantsJson) {
      return NextResponse.json(
        { ok: false, error: title || message, message },
        { status, headers: { "Cache-Control": "no-store" } }
      );
    }
    return htmlErrorResponse({ status, title, message, primaryHref, primaryLabel, secondaryHref, secondaryLabel });
  };

  try {
    const routeParams = await params;
    const listingId = routeParams?.id;
    if (typeof listingId !== "string" || !UUID_PATTERN.test(listingId)) {
      if (wantsJson) {
        return NextResponse.json(
          { ok: false, error: "Produk tidak ditemukan.", message: "Buka kembali produk dari marketplace." },
          { status: 404, headers: { "Cache-Control": "no-store" } }
        );
      }
      return new NextResponse("Produk tidak ditemukan. Buka kembali produk dari marketplace.", {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    }

    // Rate limiting: cegah crawler/bot memanen atau membombardir redirect WA
    const ip = getClientIp(request);
    const limiter = rateLimit(`chat-wa-redir:${ip}`, { limit: 30, windowMs: 60_000 });
    if (!limiter.ok) {
      if (wantsJson) {
        return NextResponse.json(
          { ok: false, error: "Terlalu banyak permintaan kontak.", message: "Coba lagi dalam beberapa saat." },
          { status: 429, headers: { "Retry-After": String(limiter.retryAfter || 60), "Cache-Control": "no-store" } }
        );
      }
      return new NextResponse("Terlalu banyak permintaan kontak. Coba lagi dalam beberapa saat.", {
        status: 429,
        headers: { "Retry-After": String(limiter.retryAfter || 60) },
      });
    }

    const supa = getAdminClient();
    const { data: listing, error } = await supa
      .from("listings")
      .select("id, title, seller_wa, seller_name, status, stock, listing_code, university_id")
      .eq("id", listingId)
      .maybeSingle();

    if (error) {
      console.error("[chat-wa] Listing lookup failed:", error.code || "unknown database error");
      return respondError({
        status: 503,
        title: "Kontak Penjual Sementara Tidak Dapat Dibuka",
        message: "Kontak penjual sementara tidak dapat dibuka. Coba lagi nanti.",
      });
    }

    if (!listing) {
      return respondError({
        status: 404,
        title: "Produk Tidak Ditemukan",
        message: "Produk tidak ditemukan atau sudah tidak tersedia.",
      });
    }

    const productPath = `/produk/${buildSlug(listing.title, listing.id)}`;
    if (!isListingAvailable(listing)) {
      return respondError({
        status: 410,
        title: "Produk Sudah Tidak Tersedia",
        message: "Produk ini sudah terjual atau stoknya habis. Kamu bisa melihat detail atau mencari barang serupa lainnya.",
        primaryHref: productPath,
        primaryLabel: "Lihat Halaman Produk",
        secondaryHref: "/jual-beli",
        secondaryLabel: "Jelajahi Marketplace",
      });
    }

    const sessionIdentity = await getSellerSessionAsync();
    if (sessionIdentity) {
      const buyerRegion = await loadMarketplaceRegion(supa, sessionIdentity);
      if (!buyerRegion.province) {
        return respondError({
          status: 409,
          title: "Pilih Kampus di Profil Dulu",
          message: "Pilih universitas acuan di profil sebelum menghubungi penjual via WhatsApp.",
          primaryHref: "/dashboard?tab=profil",
          primaryLabel: "Atur Kampus di Profil",
          secondaryHref: productPath,
          secondaryLabel: "Kembali ke Produk",
        });
      }
      const sellerProvince = await loadListingSellerProvince(supa, listing);
      if (!sellerProvince || sellerProvince !== buyerRegion.province) {
        return respondError({
          status: 403,
          title: "Beda Provinsi dengan Penjual",
          message: "Kontak transaksi hanya tersedia untuk pengguna dari provinsi yang sama dengan penjual.",
          primaryHref: productPath,
          primaryLabel: "Kembali ke Produk",
          secondaryHref: "/jual-beli",
          secondaryLabel: "Jelajahi Marketplace",
        });
      }
    }

    let rawSellerWa = listing.seller_wa;
    let normalizedWa = normalisasiNomorWa(rawSellerWa);
    let sellerProf = null;
    try {
      const { data } = await supa
        .from("seller_profiles")
        .select("phone_wa, wa_verified")
        .eq("wa", rawSellerWa)
        .maybeSingle();
      sellerProf = data || null;
    } catch {}

    const otpUnverified = Boolean(sellerProf && Object.hasOwn(sellerProf, "wa_verified") && sellerProf.wa_verified !== true);
    if (otpUnverified) {
      normalizedWa = null;
    } else if ((!normalizedWa || normalizedWa.length < 10) && sellerProf?.phone_wa) {
      normalizedWa = normalisasiNomorWa(sellerProf.phone_wa);
    }

    if (!normalizedWa || normalizedWa.length < 10) {
      return respondError({
        status: 409,
        title: otpUnverified ? "Nomor WhatsApp Penjual Belum Terverifikasi OTP" : "Nomor WhatsApp Penjual Belum Valid",
        message: otpUnverified
          ? "Penjual belum memverifikasi nomor WhatsApp dengan OTP. Silakan gunakan obrolan dalam aplikasi atau kembali ke halaman produk."
          : "Kontak WhatsApp penjual belum dapat dihubungi. Silakan gunakan obrolan dalam aplikasi atau kembali ke halaman produk.",
        primaryHref: productPath,
        primaryLabel: "Kembali ke Produk",
        secondaryHref: "/jual-beli",
        secondaryLabel: "Jelajahi Marketplace",
      });
    }

    // Ambil opsi titik COD jika ada dalam query param
    const { searchParams } = new URL(request.url);
    const codSpot = searchParams.get("cod")?.trim();

    const defaultMessage = `Halo ${listing.seller_name || "Kak"}, saya tertarik dengan barang "${listing.title}" di Kampus Kita (Kode: #${listing.listing_code || listing.id.slice(0, 8)}).`;
    let pesanText = String(requestedMessage || defaultMessage).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 1000) || defaultMessage;
    if (codSpot) {
      pesanText += `\nBisa janjian COD di ${codSpot}? Terima kasih!`;
    } else {
      pesanText += ` Apakah masih tersedia?`;
    }

    // Catat kontak pembeli secara anonim/aman ke log prospek tanpa membocorkan nomor ke publik
    try {
      await supa.from("buyer_contacts").insert({
        listing_id: listing.id,
        listing_code: listing.listing_code || null,
        listing_title: listing.title,
        seller_wa: normalizedWa,
        seller_name: listing.seller_name || "Penjual",
        deal_status: "pending",
      });
    } catch (e) {
      // Gagal logging tidak boleh menggagalkan redirect kontak
      console.warn("[chat-wa] Log prospek kontak gagal dicatat:", e?.message || e);
    }

    // Kirim pemberitahuan ke chat internal (website) penjual agar tetap tercatat di /chat
    try {
      const buyerKey = sessionIdentity || "guest_wa";
      if (listing.seller_wa && buyerKey !== listing.seller_wa) {
        let buyerAlias = "Calon Pembeli (Tamu)";
        if (sessionIdentity) {
          const { data: buyerProf } = await supa
            .from("seller_profiles")
            .select("name")
            .eq("wa", sessionIdentity)
            .maybeSingle();
          buyerAlias = buyerProf?.name || "Mahasiswa";
        }

        const { data: existingRoom } = await supa
          .from("chat_rooms")
          .select("id")
          .eq("type", "marketplace")
          .eq("listing_id", listing.id)
          .eq("user1_id", buyerKey)
          .eq("user2_id", listing.seller_wa)
          .maybeSingle();

        let roomId = existingRoom?.id || null;
        if (!roomId) {
          const { data: newRoom } = await supa
            .from("chat_rooms")
            .insert({
              type: "marketplace",
              listing_id: listing.id,
              user1_id: buyerKey,
              user1_alias: buyerAlias,
              user1_faculty: "Umum",
              user2_id: listing.seller_wa,
              user2_alias: listing.seller_name || "Penjual",
              user2_faculty: "Umum",
              status: "active",
            })
            .select("id")
            .single();
          roomId = newRoom?.id || null;
        }

        if (roomId) {
          const notifText = `🔔 [Notifikasi] ${buyerAlias} menghubungi kamu via WhatsApp untuk "${listing.title}"${codSpot ? ` (Titik COD: ${codSpot})` : ""}.`;
          await supa.from("chat_messages").insert({
            room_id: roomId,
            sender_id: buyerKey,
            sender_alias: buyerAlias,
            message: notifText,
          });
          await siarkanPesanBaru(supa, roomId).catch(() => {});
        }
      }
    } catch (e) {
      console.warn("[chat-wa] Pemberitahuan chat internal gagal dibuat:", e?.message || e);
    }

    const targetWaUrl = `https://wa.me/${normalizedWa}?text=${encodeURIComponent(pesanText)}`;
    if (wantsJson) {
      return NextResponse.json(
        { ok: true, whatsappUrl: targetWaUrl },
        {
          headers: {
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
          },
        }
      );
    }
    const redirect = NextResponse.redirect(targetWaUrl, { status: isPost ? 303 : 302 });
    redirect.headers.set("Referrer-Policy", "no-referrer");
    redirect.headers.set("Cache-Control", "no-store");
    return redirect;
  } catch (err) {
    console.error("/chat-wa/[id] failed:", err?.code || "unexpected_error");
    if (wantsJson) {
      return NextResponse.json(
        {
          ok: false,
          error: "WhatsApp belum dapat dibuka.",
          message: "Coba lagi sebentar, atau buka halaman produk untuk menghubungi penjual.",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }
    return new NextResponse("WhatsApp belum dapat dibuka. Coba lagi sebentar, atau buka halaman produk untuk menghubungi penjual.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
