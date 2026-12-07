import { NextResponse } from "next/server";
import { getSellerSessionAsync } from "@/lib/auth";
import { formatWa } from "@/lib/constants";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getClientIp, rateLimitDistributed } from "@/lib/rateLimit";

const REPORT_FIELDS =
  "id, type, title, description, location, reporter_name, contact_info, status, created_at";
const OWNER_TABLE = "campus_lost_found_report_owners";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supa = getAdminClient();
    const { data, error } = await supa
      .from("campus_lost_found_reports")
      .select(REPORT_FIELDS)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Lost & Found query failed:", error.message);
      return NextResponse.json({ error: "Daftar laporan belum dapat dimuat." }, { status: 503 });
    }

    const reports = data || [];
    const sessionWa = formatWa((await getSellerSessionAsync()) || "");
    if (!sessionWa || reports.length === 0) {
      return NextResponse.json({
        reports: reports.map((report) => ({ ...report, is_owner: false })),
      });
    }

    const { data: ownedReports, error: ownerError } = await supa
      .from(OWNER_TABLE)
      .select("report_id")
      .eq("reporter_wa", sessionWa)
      .in("report_id", reports.map((report) => report.id));

    if (ownerError) {
      console.error("Lost & Found ownership query failed:", ownerError.message);
      return NextResponse.json({ error: "Status kepemilikan laporan belum dapat dimuat." }, { status: 503 });
    }

    const ownedIds = new Set((ownedReports || []).map((owner) => owner.report_id));
    return NextResponse.json({
      reports: reports.map((report) => ({
        ...report,
        is_owner: ownedIds.has(report.id),
      })),
    });
  } catch (error) {
    console.error("Lost & Found list request failed:", error);
    return NextResponse.json({ error: "Daftar laporan belum dapat dimuat." }, { status: 503 });
  }
}

export async function POST(request) {
  const rate = await rateLimitDistributed(
    `lost-found:ip:${getClientIp(request)}`,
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
    return NextResponse.json({ error: "Isi laporan tidak valid." }, { status: 400 });
  }

  const type = body?.type;
  const title = String(body?.title || "").trim();
  const description = String(body?.description || "").trim();
  const location = String(body?.location || "").trim();
  const reporterName = String(body?.reporter_name || "Mahasiswa USU").trim();
  const contactInfo = String(body?.contact_info || "").trim();

  if (
    !["HILANG", "DITEMUKAN"].includes(type) ||
    !title ||
    !description ||
    !location ||
    !contactInfo ||
    title.length > 120 ||
    description.length > 600 ||
    location.length > 80 ||
    reporterName.length > 60 ||
    contactInfo.length > 120
  ) {
    return NextResponse.json({ error: "Periksa kembali kelengkapan data laporan." }, { status: 400 });
  }

  let sessionWa;
  let supa;
  try {
    sessionWa = formatWa((await getSellerSessionAsync()) || "");
    supa = getAdminClient();
  } catch (error) {
    console.error("Lost & Found session setup failed:", error?.message || error);
    return NextResponse.json({ error: "Sesi belum dapat diverifikasi." }, { status: 503 });
  }
  let report;

  try {
    const { data, error } = await supa
      .from("campus_lost_found_reports")
      .insert({
        type,
        title,
        description,
        location,
        reporter_name: reporterName || "Mahasiswa USU",
        contact_info: contactInfo,
        status: "aktif",
      })
      .select(REPORT_FIELDS)
      .single();

    if (error || !data) {
      console.error("Lost & Found insert failed:", error?.message || "No row returned");
      return NextResponse.json({ error: "Laporan gagal disimpan. Coba lagi." }, { status: 503 });
    }
    report = data;
  } catch (error) {
    console.error("Lost & Found insert request failed:", error);
    return NextResponse.json({ error: "Laporan gagal disimpan. Coba lagi." }, { status: 503 });
  }

  if (sessionWa) {
    try {
      const { error } = await supa.from(OWNER_TABLE).insert({
        report_id: report.id,
        reporter_wa: sessionWa,
      });

      if (error) throw error;
    } catch (error) {
      console.error("Lost & Found ownership insert failed:", error?.message || error);
      const { error: cleanupError } = await supa
        .from("campus_lost_found_reports")
        .delete()
        .eq("id", report.id);
      if (cleanupError) {
        console.error("Lost & Found report cleanup failed:", cleanupError.message);
      }
      return NextResponse.json({ error: "Laporan gagal disimpan. Coba lagi." }, { status: 503 });
    }
  }

  return NextResponse.json({
    report: { ...report, is_owner: Boolean(sessionWa) },
  }, { status: 201 });
}

export async function PATCH(request) {
  let sessionWa;
  try {
    sessionWa = formatWa((await getSellerSessionAsync()) || "");
  } catch (error) {
    console.error("Lost & Found session lookup failed:", error?.message || error);
    return NextResponse.json({ error: "Sesi belum dapat diverifikasi." }, { status: 503 });
  }
  if (!sessionWa) {
    return NextResponse.json({ error: "Masuk untuk mengubah status laporan." }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Data perubahan tidak valid." }, { status: 400 });
  }

  const id = String(body?.id || "").trim();
  const status = body?.status;
  if (!UUID_PATTERN.test(id) || !["aktif", "selesai"].includes(status)) {
    return NextResponse.json({ error: "ID atau status laporan tidak valid." }, { status: 400 });
  }

  try {
    const supa = getAdminClient();
    const { data: ownership, error: ownerError } = await supa
      .from(OWNER_TABLE)
      .select("report_id")
      .eq("report_id", id)
      .eq("reporter_wa", sessionWa)
      .maybeSingle();

    if (ownerError) {
      console.error("Lost & Found ownership check failed:", ownerError.message);
      return NextResponse.json({ error: "Kepemilikan laporan belum dapat diverifikasi." }, { status: 503 });
    }
    if (!ownership) {
      return NextResponse.json({ error: "Hanya pelapor yang dapat mengubah status laporan." }, { status: 403 });
    }

    const { data: report, error } = await supa
      .from("campus_lost_found_reports")
      .update({ status })
      .eq("id", id)
      .select("id, status")
      .maybeSingle();

    if (error) {
      console.error("Lost & Found status update failed:", error.message);
      return NextResponse.json({ error: "Status laporan gagal diperbarui." }, { status: 503 });
    }
    if (!report) {
      return NextResponse.json({ error: "Laporan tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ report: { ...report, is_owner: true } });
  } catch (error) {
    console.error("Lost & Found status request failed:", error);
    return NextResponse.json({ error: "Status laporan gagal diperbarui." }, { status: 503 });
  }
}
