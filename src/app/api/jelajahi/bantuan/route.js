import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSellerSessionAsync } from "@/lib/auth";
import { formatWa } from "@/lib/constants";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getClientIp, rateLimitDistributed } from "@/lib/rateLimit";

const TICKET_FIELDS =
  "id, ticket_code, category, subject, message, reporter_name, status, created_at";
const CATEGORIES = new Set([
  "Transaksi & COD",
  "Open PO",
  "LINUSKU",
  "Akun & Verifikasi",
  "Lainnya",
]);

export const dynamic = "force-dynamic";

export async function GET() {
  let reporterWa;
  try {
    reporterWa = formatWa((await getSellerSessionAsync()) || "");
  } catch (error) {
    console.error("Helpdesk session lookup failed:", error?.message || error);
    return NextResponse.json({ error: "Sesi belum dapat diverifikasi." }, { status: 503 });
  }
  if (!reporterWa) {
    return NextResponse.json({ error: "Masuk untuk melihat riwayat tiket bantuan." }, { status: 401 });
  }

  try {
    const { data, error } = await getAdminClient()
      .from("campus_helpdesk_tickets")
      .select(TICKET_FIELDS)
      .eq("reporter_wa", reporterWa)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      console.error("Helpdesk history query failed:", error.message);
      return NextResponse.json({ error: "Riwayat tiket belum dapat dimuat." }, { status: 503 });
    }

    return NextResponse.json({ tickets: data || [] });
  } catch (error) {
    console.error("Helpdesk history request failed:", error);
    return NextResponse.json({ error: "Riwayat tiket belum dapat dimuat." }, { status: 503 });
  }
}

export async function POST(request) {
  const rate = await rateLimitDistributed(
    `helpdesk:ip:${getClientIp(request)}`,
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
    return NextResponse.json({ error: "Isi tiket tidak valid." }, { status: 400 });
  }

  const category = String(body?.category || "").trim();
  const subject = String(body?.subject || "").trim();
  const message = String(body?.message || "").trim();
  const reporterName = String(body?.reporter_name || "Mahasiswa").trim();
  const reporterContact = String(body?.reporter_contact || "").trim();

  if (
    !CATEGORIES.has(category) ||
    !subject ||
    !message ||
    !reporterContact ||
    subject.length > 140 ||
    message.length > 800 ||
    reporterName.length > 60 ||
    reporterContact.length > 80
  ) {
    return NextResponse.json({ error: "Periksa kategori dan kelengkapan data tiket." }, { status: 400 });
  }

  let sessionWa;
  try {
    sessionWa = formatWa((await getSellerSessionAsync()) || "");
  } catch (error) {
    console.error("Helpdesk session lookup failed:", error?.message || error);
    return NextResponse.json({ error: "Sesi belum dapat diverifikasi." }, { status: 503 });
  }
  const ticket = {
    ticket_code: `KK-${randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`,
    category,
    subject,
    message,
    reporter_name: reporterName || "Mahasiswa",
    reporter_contact: reporterContact,
    reporter_wa: sessionWa || null,
    status: "terbuka",
  };

  try {
    const { data, error } = await getAdminClient()
      .from("campus_helpdesk_tickets")
      .insert(ticket)
      .select(TICKET_FIELDS)
      .single();

    if (error || !data) {
      console.error("Helpdesk ticket insert failed:", error?.message || "No row returned");
      return NextResponse.json({ error: "Tiket gagal disimpan. Coba lagi." }, { status: 503 });
    }

    return NextResponse.json({ ticket: data }, { status: 201 });
  } catch (error) {
    console.error("Helpdesk ticket request failed:", error);
    return NextResponse.json({ error: "Tiket gagal disimpan. Coba lagi." }, { status: 503 });
  }
}
