import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";

const memoryRegistrations = [];

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const eventId = (searchParams.get("eventId") || "").trim();

  try {
    const supabase = getAdminClient();
    if (supabase) {
      let query = supabase
        .from("campus_agenda_registrations")
        .select("id, event_id, event_title, participant_name, faculty_or_unit, created_at")
        .order("created_at", { ascending: false })
        .limit(50);

      if (eventId) {
        query = query.eq("event_id", eventId);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        return NextResponse.json({ registrations: data, count: data.length, source: "supabase" });
      }
    }
  } catch {
    // fallback
  }

  const list = eventId
    ? memoryRegistrations.filter((r) => r.event_id === eventId)
    : memoryRegistrations;
  return NextResponse.json({
    registrations: list.map(({ participant_contact, ...rest }) => rest),
    count: list.length,
    source: "memory",
  });
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const event_id = String(body.event_id || "").trim().slice(0, 80);
    const event_title = String(body.event_title || "Kegiatan Kampus").trim().slice(0, 160);
    const participant_name = String(body.participant_name || "").trim().slice(0, 80);
    const participant_contact = String(body.participant_contact || "").trim().slice(0, 80);
    const faculty_or_unit = String(body.faculty_or_unit || "").trim().slice(0, 80);

    if (!event_id || !participant_name || !participant_contact) {
      return NextResponse.json(
        { error: "Nama peserta dan kontak WhatsApp/Email wajib diisi untuk mendaftar." },
        { status: 400 }
      );
    }

    const row = {
      id: `reg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      event_id,
      event_title,
      participant_name,
      participant_contact,
      faculty_or_unit,
      created_at: new Date().toISOString(),
    };

    try {
      const supabase = getAdminClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("campus_agenda_registrations")
          .insert({
            event_id: row.event_id,
            event_title: row.event_title,
            participant_name: row.participant_name,
            participant_contact: row.participant_contact,
            faculty_or_unit: row.faculty_or_unit,
          })
          .select("id, event_id, event_title, participant_name, faculty_or_unit, created_at")
          .single();

        if (!error && data) {
          return NextResponse.json({ registration: data, source: "supabase" }, { status: 201 });
        }
      }
    } catch {
      // fallback
    }

    memoryRegistrations.unshift(row);
    const { participant_contact: _omit, ...publicReg } = row;
    return NextResponse.json({ registration: publicReg, source: "memory" }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan pendaftaran kegiatan." },
      { status: 500 }
    );
  }
}
