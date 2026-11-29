import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";

const memoryTickets = [];

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const contact = (searchParams.get("contact") || "").trim();

  try {
    const supabase = getAdminClient();
    if (supabase) {
      let query = supabase
        .from("campus_helpdesk_tickets")
        .select("id, ticket_code, category, subject, message, reporter_name, status, created_at")
        .order("created_at", { ascending: false })
        .limit(20);

      if (contact) {
        query = query.eq("reporter_contact", contact);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        return NextResponse.json({ tickets: data, source: "supabase" });
      }
    }
  } catch {
    // fallback
  }

  const list = contact
    ? memoryTickets.filter((t) => t.reporter_contact === contact)
    : memoryTickets.slice(0, 20);
  return NextResponse.json({
    tickets: list.map(({ reporter_contact, ...rest }) => rest),
    source: "memory",
  });
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const category = String(body.category || "Umum").trim().slice(0, 40) || "Umum";
    const subject = String(body.subject || "").trim().slice(0, 140);
    const message = String(body.message || "").trim().slice(0, 800);
    const reporter_name = String(body.reporter_name || "Mahasiswa").trim().slice(0, 60) || "Mahasiswa";
    const reporter_contact = String(body.reporter_contact || "").trim().slice(0, 80);

    if (!subject || !message || !reporter_contact) {
      return NextResponse.json(
        { error: "Subjek, isi aduan/pertanyaan, dan kontak (WA/Email) wajib diisi." },
        { status: 400 }
      );
    }

    const ticket_code = `KK-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    const row = {
      id: `tkt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ticket_code,
      category,
      subject,
      message,
      reporter_name,
      reporter_contact,
      status: "terbuka",
      created_at: new Date().toISOString(),
    };

    try {
      const supabase = getAdminClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("campus_helpdesk_tickets")
          .insert({
            ticket_code: row.ticket_code,
            category: row.category,
            subject: row.subject,
            message: row.message,
            reporter_name: row.reporter_name,
            reporter_contact: row.reporter_contact,
            status: "terbuka",
          })
          .select("id, ticket_code, category, subject, message, reporter_name, status, created_at")
          .single();

        if (!error && data) {
          return NextResponse.json({ ticket: data, source: "supabase" }, { status: 201 });
        }
      }
    } catch {
      // fallback
    }

    memoryTickets.unshift(row);
    if (memoryTickets.length > 100) memoryTickets.length = 100;
    const { reporter_contact: _omit, ...publicTicket } = row;
    return NextResponse.json({ ticket: publicTicket, source: "memory" }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membuat tiket bantuan." },
      { status: 500 }
    );
  }
}
