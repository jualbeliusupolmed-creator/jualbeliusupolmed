import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getUserSessionAsync } from "@/lib/auth";
import { getAdminActor } from "@/lib/admin-access";
import { censorProfanity } from "@/lib/profanity";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { siarkanPesanBaru } from "@/lib/chatRealtime";
import { jawabGalat } from "@/lib/jawabGalat";
import { encodeSellerSlug } from "@/lib/sellerSlug";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

const GLOBAL_SENTINEL = "__global_room__";

async function ensureGlobalChatRoom(supa) {
  const { data: existing } = await supa
    .from("chat_rooms")
    .select("id, status, updated_at")
    .eq("type", "direct")
    .eq("user1_id", GLOBAL_SENTINEL)
    .eq("user2_id", GLOBAL_SENTINEL)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing?.id) return existing;

  const { data: created, error } = await supa
    .from("chat_rooms")
    .insert({
      type: "direct",
      listing_id: null,
      user1_id: GLOBAL_SENTINEL,
      user1_alias: "Obrolan Global Kampus",
      user1_faculty: "Semua Kampus",
      user2_id: GLOBAL_SENTINEL,
      user2_alias: "Semua Pengguna",
      user2_faculty: "Publik",
      status: "active",
    })
    .select("id, status, updated_at")
    .single();

  if (error || !created?.id) {
    throw new Error("Gagal menyiapkan ruang obrolan global: " + (error?.message || "unknown error"));
  }
  return created;
}

function sanitizeGlobalMessage(row, currentWa) {
  return {
    id: row.id,
    room_id: row.room_id,
    sender_alias: row.sender_alias || "Mahasiswa",
    sender_key: encodeSellerSlug(row.sender_id) || "user",
    isMine: row.sender_id === currentWa,
    message: row.message,
    created_at: row.created_at,
  };
}

export async function GET() {
  try {
    const wa = await getUserSessionAsync().catch(() => null);
    const adminActor = !wa ? await getAdminActor().catch(() => null) : null;
    const actingId = wa || (adminActor?.userId ? `admin:${adminActor.userId}` : null);

    const supa = getAdminClient();
    const room = await ensureGlobalChatRoom(supa);

    const { data: rows, error } = await supa
      .from("chat_messages")
      .select("id, room_id, sender_id, sender_alias, message, created_at")
      .eq("room_id", room.id)
      .order("created_at", { ascending: false })
      .limit(80);

    if (error) {
      throw new Error("Gagal memuat pesan obrolan global: " + error.message);
    }

    const messages = (rows || [])
      .slice()
      .reverse()
      .map((row) => sanitizeGlobalMessage(row, actingId));

    return NextResponse.json({
      ok: true,
      roomId: room.id,
      messages,
    });
  } catch (e) {
    return jawabGalat(e);
  }
}

export async function POST(req) {
  try {
    const wa = await getUserSessionAsync().catch(() => null);
    const adminActor = !wa ? await getAdminActor().catch(() => null) : null;
    const actingId = wa || (adminActor?.userId ? `admin:${adminActor.userId}` : null);
    if (!actingId) {
      return NextResponse.json(
        { error: "Masuk terlebih dahulu untuk mengirim pesan di Obrolan Global." },
        { status: 401 }
      );
    }

    const limiter = rateLimit(`chat-global:${actingId}:${getClientIp(req)}`, {
      limit: 15,
      windowMs: 30_000,
    });
    if (!limiter.ok) {
      return NextResponse.json(
        { error: `Terlalu cepat mengirim pesan. Coba lagi dalam ${limiter.retryAfter} detik.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawMessage = typeof body.message === "string" ? body.message.trim().slice(0, 500) : "";
    if (!rawMessage) {
      return NextResponse.json({ error: "Pesan tidak boleh kosong." }, { status: 400 });
    }

    const supa = getAdminClient();

    if (wa) {
      const { data: ban } = await supa
        .from("chat_bans")
        .select("until")
        .eq("subject_id", wa)
        .gt("until", new Date().toISOString())
        .maybeSingle();
      if (ban) {
        return NextResponse.json(
          {
            error:
              `Kamu diblokir sementara dari obrolan karena laporan pengguna lain ` +
              `(sampai ${new Date(ban.until).toLocaleDateString("id-ID")}).`,
          },
          { status: 403 }
        );
      }
    }

    const room = await ensureGlobalChatRoom(supa);
    let senderAlias = "Mahasiswa";
    if (wa) {
      const { data: profile } = await supa
        .from("seller_profiles")
        .select("name, campus")
        .eq("wa", wa)
        .maybeSingle();
      const baseName = profile?.name || "Mahasiswa";
      senderAlias = profile?.campus ? `${baseName} (${profile.campus})` : baseName;
    } else if (adminActor) {
      senderAlias = `${adminActor.label || "Admin"} (Admin)`;
    }
    const cleanMessage = censorProfanity(rawMessage);

    const { data: inserted, error: msgError } = await supa
      .from("chat_messages")
      .insert({
        room_id: room.id,
        sender_id: actingId,
        sender_alias: senderAlias,
        message: cleanMessage,
      })
      .select("id, room_id, sender_id, sender_alias, message, created_at")
      .single();

    if (msgError || !inserted) {
      throw new Error("Gagal mengirim pesan: " + (msgError?.message || "unknown error"));
    }

    await supa
      .from("chat_rooms")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", room.id);

    await siarkanPesanBaru(supa, room.id);

    return NextResponse.json({
      ok: true,
      roomId: room.id,
      message: sanitizeGlobalMessage(inserted, actingId),
    });
  } catch (e) {
    return jawabGalat(e);
  }
}
