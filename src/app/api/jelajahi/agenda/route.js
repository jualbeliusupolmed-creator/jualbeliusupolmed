import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getClientIp, rateLimitDistributed } from "@/lib/rateLimit";

const REGISTRATION_FIELDS =
  "id, event_id, event_title, participant_name, faculty_or_unit, created_at";
const EVENT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const eventId = (searchParams.get("eventId") || "").trim();
  if (eventId.length > 80) {
    return NextResponse.json({ error: "ID kegiatan tidak valid." }, { status: 400 });
  }

  try {
    const supabase = getAdminClient();
    if (!supabase) {
      return NextResponse.json({ error: "Data pendaftaran belum tersedia." }, { status: 503 });
    }

    let query = supabase
      .from("campus_agenda_registrations")
      .select("id", { count: "exact", head: true });

    if (eventId) query = query.eq("event_id", eventId);

    const { count, error } = await query;
    if (error) {
      console.error("Agenda registrations query failed:", error.message);
      return NextResponse.json({ error: "Data pendaftaran belum dapat dimuat." }, { status: 503 });
    }

    return NextResponse.json({
      count: count || 0,
      source: "supabase",
    });
  } catch (error) {
    console.error("Agenda registrations request failed:", error);
    return NextResponse.json({ error: "Data pendaftaran belum dapat dimuat." }, { status: 503 });
  }
}

export async function POST(request) {
  const rate = await rateLimitDistributed(
    `agenda-registration:ip:${getClientIp(request)}`,
    { limit: 5, windowMs: 60_000 }
  );
  if (!rate.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Data pendaftaran tidak valid." }, { status: 400 });
  }

  const eventId = typeof body?.event_id === "string" ? body.event_id.trim() : "";
  const participantName =
    typeof body?.participant_name === "string" ? body.participant_name.trim() : "";
  const participantContact =
    typeof body?.participant_contact === "string" ? body.participant_contact.trim() : "";
  const facultyOrUnit =
    typeof body?.faculty_or_unit === "string" ? body.faculty_or_unit.trim() : "";

  if (
    !eventId ||
    !EVENT_ID_PATTERN.test(eventId) ||
    !participantName ||
    !participantContact ||
    participantName.length > 80 ||
    participantContact.length > 80 ||
    facultyOrUnit.length > 80
  ) {
    return NextResponse.json(
      { error: "Periksa kembali nama peserta, kontak, dan data kegiatan." },
      { status: 400 }
    );
  }

  try {
    const supabase = getAdminClient();
    if (!supabase) {
      return NextResponse.json({ error: "Pendaftaran belum dapat disimpan." }, { status: 503 });
    }

    const { data: event, error: eventError } = await supabase
      .from("mading_posts")
      .select("id, title, content")
      .eq("id", eventId)
      .eq("type", "event")
      .eq("status", "active")
      .maybeSingle();

    if (eventError) {
      console.error("Agenda event lookup failed:", eventError.message);
      return NextResponse.json({ error: "Kegiatan belum dapat diverifikasi." }, { status: 503 });
    }
    if (!event) {
      return NextResponse.json({ error: "Kegiatan tidak ditemukan atau sudah tidak aktif." }, { status: 404 });
    }

    const eventTitle = String(event.title || event.content || "Kegiatan Kampus")
      .trim()
      .slice(0, 160);
    const { data, error } = await supabase
      .from("campus_agenda_registrations")
      .insert({
        event_id: eventId,
        event_title: eventTitle,
        participant_name: participantName,
        participant_contact: participantContact,
        faculty_or_unit: facultyOrUnit,
      })
      .select(REGISTRATION_FIELDS)
      .single();

    if (error || !data) {
      console.error("Agenda registration insert failed:", error?.message || "No row returned");
      return NextResponse.json({ error: "Pendaftaran gagal disimpan. Coba lagi." }, { status: 503 });
    }

    return NextResponse.json({ registration: data, source: "supabase" }, { status: 201 });
  } catch (error) {
    console.error("Agenda registration request failed:", error);
    return NextResponse.json({ error: "Pendaftaran gagal disimpan. Coba lagi." }, { status: 503 });
  }
}
