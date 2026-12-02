import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { formatWa } from "@/lib/constants";
import { sendWa } from "@/lib/fonnte";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { getSellerSessionAsync, isAdmin } from "@/lib/auth";
import { jawabGalat } from "@/lib/jawabGalat";
import { registerBackgroundTask } from "@/lib/backgroundTasks";

export const dynamic = "force-dynamic";

// GET /api/profile/change-request?seller_wa=628xxx
// Ambil semua request perubahan profil milik penjual
export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const raw = searchParams.get("seller_wa");
  const sellerWa = formatWa(raw);
  if (!sellerWa) return NextResponse.json({ error: "seller_wa wajib" }, { status: 400 });

  // Hanya pemilik (sesi) atau admin — seller_wa itu publik, jangan dipercaya mentah.
  const sessionWa = await getSellerSessionAsync();
    if (!(await isAdmin()) && (!sessionWa || sessionWa !== sellerWa)) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 403 });
  }

  const supa = getAdminClient();
  const { data, error } = await supa
    .from("profile_change_requests")
    .select("id, field, current_value, requested_value, status, requested_via, requested_at, reviewed_at, review_note")
    .eq("seller_wa", sellerWa)
    .order("requested_at", { ascending: false })
    .limit(20);

  if (error) return jawabGalat(error);
  return NextResponse.json({ requests: data || [] });
}

// POST /api/profile/change-request
// Penjual mengajukan permintaan ubah nama/bio
export async function POST(req) {
  try {
    const rl = rateLimit(getClientIp(req), { limit: 5, windowMs: 300_000 }); // 5x per 5 menit
    if (!rl.ok) return NextResponse.json({ error: "Terlalu banyak permintaan perubahan profil." }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });

    const body = await req.json();
    const sellerWa = formatWa(body.seller_wa);
    const field = body.field; // 'name' atau 'bio'
    const requestedValue = String(body.requested_value || "").trim();

    if (!sellerWa) return NextResponse.json({ error: "seller_wa wajib" }, { status: 400 });

    // Otorisasi: hanya pemilik akun (sesi) yang boleh mengajukan perubahan
    // profilnya sendiri. Tanpa ini, siapa pun bisa spam permintaan + notif admin
    // atas nama penjual lain (social-engineering admin agar menyetujui).
    const sessionWa = await getSellerSessionAsync();
  if (!(await isAdmin()) && (!sessionWa || sessionWa !== sellerWa)) {
      return NextResponse.json({ error: "Tidak diizinkan" }, { status: 403 });
    }
    if (!["name", "bio"].includes(field)) return NextResponse.json({ error: "field harus 'name' atau 'bio'" }, { status: 400 });
    if (!requestedValue) return NextResponse.json({ error: "Nilai baru wajib diisi" }, { status: 400 });
    if (field === "name" && requestedValue.length < 2) return NextResponse.json({ error: "Nama minimal 2 karakter" }, { status: 400 });
    if (field === "name" && requestedValue.length > 50) return NextResponse.json({ error: "Nama maksimal 50 karakter" }, { status: 400 });
    if (field === "bio" && requestedValue.length > 200) return NextResponse.json({ error: "Bio maksimal 200 karakter" }, { status: 400 });

    const supa = getAdminClient();

    // Cek ada pending request untuk field yang sama, cegah spam
    const { data: existing } = await supa
      .from("profile_change_requests")
      .select("id")
      .eq("seller_wa", sellerWa)
      .eq("field", field)
      .eq("status", "pending")
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: "Anda sudah memiliki permintaan yang sedang menunggu persetujuan admin" }, { status: 400 });
    }

    // Ambil nilai saat ini dari profil
    const { data: profile } = await supa
      .from("seller_profiles")
      .select("name, bio")
      .eq("wa", sellerWa)
      .maybeSingle();

    const currentValue = profile?.[field] ?? null;

    // Simpan request
    const { data: inserted, error: insErr } = await supa
      .from("profile_change_requests")
      .insert({
        seller_wa: sellerWa,
        field,
        current_value: currentValue,
        requested_value: requestedValue,
        status: "pending",
        requested_via: "web",
      })
      .select()
      .single();

    if (insErr) throw new Error(insErr.message);

    // Notifikasi admin via WA
    const adminWa = process.env.ADMIN_WA || process.env.SUPER_ADMIN_WA;
    if (adminWa) {
      const fieldLabel = field === "name" ? "Nama" : "Bio";
      const msg =
        ` *Permintaan Ubah ${fieldLabel} Profil*\n\n` +
        `Penjual: ${profile?.name || "-"}\n` +
        `No. WA: ${sellerWa}\n\n` +
        `Nilai saat ini: _${currentValue || "(kosong)"}_ \n` +
        `Nilai baru: *${requestedValue}*\n\n` +
        `Balas dengan:\n` +
        ` *SETUJUI NAMA ${sellerWa}* → setujui\n` +
        ` *TOLAK NAMA ${sellerWa}* → tolak\n\n` +
        `Tinjau di panel admin: /admin/users?view=profile-requests`;
      await registerBackgroundTask(sendWa(adminWa.split(",")[0].trim(), msg).catch(() => {}));
    }

    return NextResponse.json({ ok: true, request: inserted });
  } catch (e) {
    return jawabGalat(e);
  }
}
