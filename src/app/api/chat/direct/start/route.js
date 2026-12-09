import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getUserSessionAsync } from "@/lib/auth";
import { censorProfanity } from "@/lib/profanity";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { siarkanPesanBaru } from "@/lib/chatRealtime";
import { jawabGalat } from "@/lib/jawabGalat";
import { verifyDirectChatTargetToken } from "@/lib/directChatToken";
import { sendWa } from "@/lib/fonnte";
import { registerBackgroundTask } from "@/lib/backgroundTasks";
import { isValidSellerWa } from "@/lib/sellerWa";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const myWa = await getUserSessionAsync();
    if (!myWa) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const laju = rateLimit(`direct-chat-start:${myWa}:${getClientIp(req)}`, {
      limit: 15,
      windowMs: 60_000,
    });
    if (!laju.ok) {
      return NextResponse.json(
        { error: `Terlalu sering memulai obrolan. Coba lagi dalam ${laju.retryAfter} detik.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const targetWa = verifyDirectChatTargetToken(body.targetToken);
    if (!targetWa) {
      return NextResponse.json({ error: "Pengguna tujuan tidak valid." }, { status: 400 });
    }
    if (targetWa === myWa) {
      return NextResponse.json({ error: "Tidak dapat memulai obrolan dengan akun sendiri." }, { status: 400 });
    }

    const rawMessage = String(body.message || "").trim().slice(0, 500);
    const message = rawMessage ? censorProfanity(rawMessage) : "";

    const supa = getAdminClient();

    const { data: ban } = await supa
      .from("chat_bans")
      .select("until")
      .eq("subject_id", myWa)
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

    const [{ data: myProfile }, { data: targetProfile }] = await Promise.all([
      supa.from("seller_profiles").select("name").eq("wa", myWa).maybeSingle(),
      supa.from("seller_profiles").select("wa, name, phone_wa, wa_verified").eq("wa", targetWa).maybeSingle(),
    ]);

    if (!targetProfile) {
      return NextResponse.json({ error: "Pengguna tujuan tidak ditemukan." }, { status: 404 });
    }

    const myName = myProfile?.name || "Mahasiswa";
    const targetName = targetProfile.name || "Pengguna Kampus Kita";

    // Cari room direct yang sudah ada di antara kedua user (dua arah)
    const { data: existingRoom } = await supa
      .from("chat_rooms")
      .select("id")
      .eq("type", "direct")
      .or(`and(user1_id.eq.${myWa},user2_id.eq.${targetWa}),and(user1_id.eq.${targetWa},user2_id.eq.${myWa})`)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let roomId = existingRoom?.id || null;
    const isNewRoom = !roomId;

    if (!roomId) {
      const { data: newRoom, error: roomError } = await supa
        .from("chat_rooms")
        .insert({
          type: "direct",
          listing_id: null,
          user1_id: myWa,
          user1_alias: myName,
          user1_faculty: "Umum",
          user2_id: targetWa,
          user2_alias: targetName,
          user2_faculty: "Umum",
          status: "active",
        })
        .select("id")
        .single();

      if (roomError || !newRoom?.id) {
        throw new Error("Gagal membuat ruang obrolan: " + (roomError?.message || "unknown error"));
      }
      roomId = newRoom.id;
    }

    if (message) {
      const { error: msgError } = await supa.from("chat_messages").insert({
        room_id: roomId,
        sender_id: myWa,
        sender_alias: myName,
        message,
      });
      if (msgError) {
        throw new Error("Gagal mengirim pesan: " + msgError.message);
      }
      await siarkanPesanBaru(supa, roomId);
    }

    if (isNewRoom && targetProfile.wa_verified === true) {
      const targetPhone = isValidSellerWa(targetProfile.phone_wa)
        ? targetProfile.phone_wa
        : isValidSellerWa(targetProfile.wa)
          ? targetProfile.wa
          : null;
      if (targetPhone) {
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id";
        const waMsg =
          `*Pesan Baru di Kampus Kita!* \n\n` +
          `*${myName}* memulai obrolan langsung denganmu.\n\n` +
          `Balas pesannya di Web:\n${baseUrl}/chat?room=${roomId}`;
        await registerBackgroundTask(sendWa(targetPhone, waMsg, null, 14400).catch(console.error));
      }
    }

    return NextResponse.json({ ok: true, roomId });
  } catch (e) {
    console.error("API direct chat start error:", e);
    return jawabGalat(e);
  }
}
