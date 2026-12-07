import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getUserSessionAsync } from "@/lib/auth";
import { sendWa } from "@/lib/fonnte";
import { jawabGalat } from "@/lib/jawabGalat";
import { registerBackgroundTask } from "@/lib/backgroundTasks";

export const dynamic = "force-dynamic";

// GET /api/oprec/[id] — Detail formulir Oprec + submissions (untuk pengurus)
export async function GET(req, { params }) {
  const { id } = await params;
  try {
    const supa = getAdminClient();
    const { searchParams } = new URL(req.url);
    const withSubmissions = searchParams.get("submissions") === "true";

    const { data: oprec, error } = await supa
      .from("oprec_events")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("GET /api/oprec/[id] database error:", error);
      return NextResponse.json(
        { error: "Data Oprec sementara tidak tersedia." },
        { status: 503 }
      );
    }

    if (!oprec) {
      return NextResponse.json({ error: "Formulir Oprec tidak ditemukan." }, { status: 404 });
    }

    if (!withSubmissions) {
      return NextResponse.json({ oprec });
    }

    // Verifikasi pemilik
    const wa = await getUserSessionAsync();
    if (!wa || wa !== oprec.ukm_wa) {
      return NextResponse.json({ error: "Hanya pengurus organisasi yang dapat melihat data pendaftar." }, { status: 403 });
    }

    // Fetch submissions
    const { data: submissions, error: subErr } = await supa
      .from("oprec_submissions")
      .select("*")
      .eq("oprec_id", id)
      .order("created_at", { ascending: false });

    if (subErr) {
      console.error("GET /api/oprec/[id] submissions error:", subErr);
      return NextResponse.json(
        { error: "Data pendaftar Oprec sementara tidak tersedia." },
        { status: 503 }
      );
    }

    // Hitung statistik
    const stats = {
      total: submissions?.length || 0,
      pending: submissions?.filter((s) => s.status === "pending").length || 0,
      diterima: submissions?.filter((s) => s.status === "accepted").length || 0,
      ditolak: submissions?.filter((s) => s.status === "rejected").length || 0,
    };

    return NextResponse.json({ oprec, submissions: submissions || [], stats });
  } catch (err) {
    console.error("GET /api/oprec/[id] error:", err);
    return NextResponse.json({ error: "Gagal memuat detail Oprec." }, { status: 500 });
  }
}

// PATCH /api/oprec/[id] — Update status submission atau oprec
export async function PATCH(req, { params }) {
  const { id } = await params;
  try {
    const wa = await getUserSessionAsync();
    if (!wa) {
      return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
    }

    const supa = getAdminClient();
    const body = await req.json();
    const { action, submission_id, reviewer_note, status: newStatus } = body;

    // Verifikasi pemilik oprec
    const { data: oprec } = await supa
      .from("oprec_events")
      .select("id, ukm_wa, title, ukm_name")
      .eq("id", id)
      .maybeSingle();

    if (!oprec || oprec.ukm_wa !== wa) {
      return NextResponse.json({ error: "Akses ditolak. Hanya pengurus UKM yang dapat melakukan aksi ini." }, { status: 403 });
    }

    if (action === "update_submission_status" && submission_id) {
      // Update status satu pendaftar
      const validStatuses = ["pending", "accepted", "rejected", "reviewed"];
      if (!validStatuses.includes(newStatus)) {
        return NextResponse.json({ error: "Status tidak valid." }, { status: 400 });
      }

      const { data, error } = await supa
        .from("oprec_submissions")
        .update({
          status: newStatus,
          reviewer_note: reviewer_note || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", submission_id)
        .eq("oprec_id", id)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: "Gagal memperbarui status pendaftar." }, { status: 500 });
      }

      // Kirim Notifikasi WA ke pendaftar
      if (newStatus === "accepted" || newStatus === "rejected") {
        const isAccepted = newStatus === "accepted";
        const msg = 
          `Halo *${data.applicant_name}*,\n\n` +
          `Pengumuman Seleksi Open Recruitment *${oprec.title}*:\n` +
          `Status: ${isAccepted ? " *DITERIMA*" : " *DITOLAK*"}\n\n` +
          (data.reviewer_note ? `Catatan Pengurus:\n_${data.reviewer_note}_\n\n` : "") +
          (isAccepted ? `Selamat bergabung di ${oprec.ukm_name}! ` : `Tetap semangat dan coba lagi tahun depan! `);
        
        // Fire and forget; sendWa mengelola pengiriman Baileys dan antrean notifikasi.
        await registerBackgroundTask(sendWa(data.applicant_wa, msg).catch(() => {}));
      }

      return NextResponse.json({ success: true, submission: data });
    }

    if (action === "close_oprec") {
      // Tutup oprec (hentikan pendaftaran baru)
      const { error } = await supa
        .from("oprec_events")
        .update({ status: "closed", updated_at: new Date().toISOString() })
        .eq("id", id);

      if (error) return NextResponse.json({ error: "Gagal menutup Oprec." }, { status: 500 });
      return NextResponse.json({ success: true, message: "Formulir Oprec berhasil ditutup." });
    }

    if (action === "reopen_oprec") {
      const { error } = await supa
        .from("oprec_events")
        .update({ status: "active", updated_at: new Date().toISOString() })
        .eq("id", id);

      if (error) return NextResponse.json({ error: "Gagal membuka kembali Oprec." }, { status: 500 });
      return NextResponse.json({ success: true, message: "Formulir Oprec berhasil dibuka kembali." });
    }

    return NextResponse.json({ error: "Action tidak dikenal." }, { status: 400 });
  } catch (err) {
    console.error("PATCH /api/oprec/[id] error:", err);
    return jawabGalat(err);
  }
}

// DELETE /api/oprec/[id] — Tutup / Hapus formulir Oprec
export async function DELETE(req, { params }) {
  const { id } = await params;
  try {
    const wa = await getUserSessionAsync();
    if (!wa) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supa = getAdminClient();
    const { data: deleted, error } = await supa
      .from("oprec_events")
      .delete()
      .eq("id", id)
      .eq("ukm_wa", wa)
      .select("id")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Gagal menghapus formulir." }, { status: 500 });
    }
    if (!deleted) {
      return NextResponse.json(
        { error: "Formulir Oprec tidak ditemukan atau akses ditolak." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return jawabGalat(err);
  }
}
