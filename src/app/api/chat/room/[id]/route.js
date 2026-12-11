import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { censorProfanity } from "@/lib/profanity";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { getUserSessionAsync } from "@/lib/auth";
import { hashIdentitas } from "@/lib/identitasHash";
import { siarkanPesanBaru } from "@/lib/chatRealtime";
import { pushToWa } from "@/lib/webpush";
import { registerBackgroundTask } from "@/lib/backgroundTasks";
import { formatWa } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

// Obrolan ini anonim, tapi anonim BUKAN publik: isi room hanya boleh dibaca dan
// ditulis oleh dua peserta yang dipertemukan matchmaking.
async function ambilRoomUntuk(supa, roomId, userId) {
  if (!roomId) return { error: "Room ID wajib diisi", status: 400 };
  const wa = await getUserSessionAsync();
  if (!wa) return { error: "Unauthorized", status: 401 };
  const { data: room, error } = await supa
    .from("chat_rooms")
    .select("*")
    .eq("id", roomId)
    .single();
  if (error || !room) return { error: "Ruangan obrolan tidak ditemukan", status: 404 };
  if (room.type === "marketplace" || room.type === "direct") {
    if (room.user1_id !== wa && room.user2_id !== wa) {
      return { error: "Kamu bukan peserta obrolan ini", status: 403 };
    }
    return { room, actingUserId: wa };
  } else {
    const hashedWa = hashIdentitas(wa);
    if (room.user1_id !== hashedWa && room.user2_id !== hashedWa) {
      return { error: "Kamu bukan peserta obrolan ini", status: 403 };
    }
    return { room, actingUserId: hashedWa };
  }
}

// GET /api/chat/room/[id]?userId=... - Ambil data ruangan & pesan
export async function GET(request, { params }) {
  try {
    const resolvedParams = await params;
    const roomId = resolvedParams?.id;
    const userId = new URL(request.url).searchParams.get("userId");

    const supa = getAdminClient();
    const hasil = await ambilRoomUntuk(supa, roomId, userId);
    if (hasil.error) return NextResponse.json({ error: hasil.error }, { status: hasil.status });

    const { data: messages, error: messagesError } = await supa
      .from("chat_messages")
      .select("*")
      .eq("room_id", roomId)
      .order("created_at", { ascending: true });

    if (messagesError) {
      return NextResponse.json({ error: "Pesan belum dapat dimuat. Coba lagi." }, { status: 503 });
    }
    return NextResponse.json({
      room: hasil.room,
      messages: messages || [],
      myId: hasil.actingUserId,
    });
  } catch (err) {
    console.error("GET /api/chat/room/[id] error:", err);
    return NextResponse.json({ error: "Gagal memuat pesan obrolan" }, { status: 500 });
  }
}

// POST /api/chat/room/[id] - Kirim pesan ke ruangan
export async function POST(request, { params }) {
  try {
    const resolvedParams = await params;
    const roomId = resolvedParams?.id;
    const body = await request.json();
    const { message } = body;

    // `senderId` sengaja TIDAK lagi dibaca dari body: identitas pengirim datang
    // dari sesi login (ambilRoomUntuk), dan klien memang berhenti mengirimnya.
    if (!roomId || !message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Pesan tidak boleh kosong" }, { status: 400 });
    }

    const laju = rateLimit(`chat-msg:${getClientIp(request)}`, { limit: 25, windowMs: 30_000 });
    if (!laju.ok) {
      return NextResponse.json(
        { error: `Terlalu cepat. Coba lagi dalam ${laju.retryAfter} detik.` },
        { status: 429 }
      );
    }

    const cleanMessage = censorProfanity(message.trim().slice(0, 500));

    const supa = getAdminClient();

    const hasil = await ambilRoomUntuk(supa, roomId, null);
    if (hasil.error) return NextResponse.json({ error: hasil.error }, { status: hasil.status });
    if (hasil.room.status === "closed") {
      return NextResponse.json({ error: "Obrolan ini telah berakhir" }, { status: 400 });
    }
    
    // Gunakan actingUserId dari session jika marketplace
    const actingUserId = hasil.actingUserId;
    
    // Alias selalu berasal dari room yang terbentuk saat matching, bukan dari
    // payload klien.
    const finalAlias = hasil.room.user1_id === actingUserId
      ? hasil.room.user1_alias
      : hasil.room.user2_alias;

    const { data, error } = await supa
      .from("chat_messages")
      .insert({
        room_id: roomId,
        sender_id: actingUserId,
        sender_alias: finalAlias,
        message: cleanMessage,
      })
      .select()
      .single();

    if (error) {
      console.error("Insert chat_messages error:", error);
      return NextResponse.json({ error: "Gagal mengirim pesan" }, { status: 500 });
    }

    // Broadcast Realtime ke web
    await siarkanPesanBaru(supa, roomId);

    // Kirim Web Push ke penerima jika obrolan marketplace/direct (identitas WA)
    if (hasil.room.type === "marketplace" || hasil.room.type === "direct") {
      const recipientId =
        hasil.room.user1_id === actingUserId ? hasil.room.user2_id : hasil.room.user1_id;
      const recipientWa = formatWa(recipientId);
      if (recipientWa && recipientWa !== formatWa(actingUserId)) {
        const preview = cleanMessage.startsWith("{")
          ? "Ada pembaruan obrolan baru"
          : cleanMessage.slice(0, 120);
        await registerBackgroundTask(
          pushToWa(supa, recipientWa, {
            title: `Pesan baru dari ${finalAlias || "Mahasiswa"}`,
            body: preview,
            url: `/chat?room=${encodeURIComponent(roomId)}`,
            tag: `chat-${roomId}`,
          }).catch(() => {})
        );
      }
    }

    return NextResponse.json({ success: true, message: data });
  } catch (err) {
    console.error("POST /api/chat/room/[id] error:", err);
    return NextResponse.json({ error: "Terjadi kesalahan internal server" }, { status: 500 });
  }
}

// DELETE /api/chat/room/[id]?userId=... - Tinggalkan / akhiri obrolan
export async function DELETE(request, { params }) {
  try {
    const resolvedParams = await params;
    const roomId = resolvedParams?.id;
    const userId = new URL(request.url).searchParams.get("userId");

    const supa = getAdminClient();
    const hasil = await ambilRoomUntuk(supa, roomId, userId);
    if (hasil.error) return NextResponse.json({ error: hasil.error }, { status: hasil.status });

    await supa
      .from("chat_rooms")
      .update({ status: "closed", updated_at: new Date().toISOString() })
      .eq("id", roomId);

    // Kirim pesan sistem bahwa lawan obrolan telah keluar
    await supa.from("chat_messages").insert({
      room_id: roomId,
      sender_id: "system",
      sender_alias: "Sistem",
      message: " Temanmu telah meninggalkan obrolan.",
    });

    await siarkanPesanBaru(supa, roomId);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/chat/room/[id] error:", err);
    return NextResponse.json({ error: "Gagal mengakhiri obrolan" }, { status: 500 });
  }
}
