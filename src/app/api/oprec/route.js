import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getUserSessionAsync } from "@/lib/auth";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { formatWa } from "@/lib/constants";
import { jawabGalat } from "@/lib/jawabGalat";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

// GET /api/oprec — Fetch daftar formulir Oprec aktif
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const campus = searchParams.get("campus");
    const ukm_wa = searchParams.get("ukm_wa");
    const status = searchParams.get("status") || "active";

    let ownerWa = null;
    if (ukm_wa) {
      const sessionWa = await getUserSessionAsync();
      if (!sessionWa) {
        return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
      }

      ownerWa = formatWa(sessionWa) || String(sessionWa).trim();
      const requestedWa = formatWa(ukm_wa) || ukm_wa.trim();
      if (requestedWa !== ownerWa) {
        return NextResponse.json({ error: "Tidak memiliki akses ke Oprec akun ini." }, { status: 403 });
      }
    }

    const supa = getAdminClient();

    let query = supa
      .from("oprec_events")
      .select("*")
      .order("created_at", { ascending: false });

    if (status !== "all") query = query.eq("status", status);
    if (campus && campus !== "Semua") query = query.eq("campus", campus);
    if (ownerWa) query = query.eq("ukm_wa", ownerWa);

    const { data, error } = await query;

    if (error) {
      console.error("GET /api/oprec database error:", error);
      return NextResponse.json(
        { error: "Data Oprec sementara tidak tersedia." },
        { status: 503 }
      );
    }

    const oprecList = data || [];

    return NextResponse.json({
      oprecs: oprecList,
      total: oprecList.length,
    });
  } catch (err) {
    console.error("GET /api/oprec error:", err);
    return NextResponse.json({ error: "Gagal memuat data Oprec." }, { status: 500 });
  }
}

// POST /api/oprec — Buat formulir Oprec baru (Khusus Akun Organisasi / PIC Terdaftar)
export async function POST(req) {
  try {
    const rl = rateLimit(`create_oprec:${getClientIp(req)}`, { limit: 15, windowMs: 600_000 });
    if (!rl.ok) {
      return NextResponse.json({ error: "Terlalu banyak request. Tunggu sebentar." }, { status: 429 });
    }

    const wa = await getUserSessionAsync();
    if (!wa) {
      return NextResponse.json({ error: "Silakan login dengan akun Organisasi / UKM terlebih dahulu." }, { status: 401 });
    }

    const supa = getAdminClient();

    // Verifikasi apakah profil ini adalah Akun Organisasi (UKM / BEM / HIMA)
    const { data: profile } = await supa
      .from("seller_profiles")
      .select("name, ukm_name, account_type, ukm_verified, campus, faculty")
      .eq("wa", wa)
      .maybeSingle();

    const isUkm = profile?.account_type === "ukm" || profile?.ukm_verified || Boolean(profile?.ukm_name);
    if (!isUkm) {
      return NextResponse.json(
        {
          error: "Pembuatan formulir Oprec hanya dapat dilakukan oleh akun resmi Organisasi / UKM. Silakan daftarkan akun organisasimu terlebih dahulu.",
          needsUkmRegister: true,
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      title,
      description,
      divisions,
      requirements,
      custom_fields, // Inputan kustom tambahan (tulisan / gambar / dokumen)
      deadline,
      wa_group_link,
      banner_url,
      campus,
      faculty,
    } = body;

    if (!title || title.trim().length < 5) {
      return NextResponse.json({ error: "Judul Oprec minimal 5 karakter." }, { status: 400 });
    }

    if (!deadline) {
      return NextResponse.json({ error: "Batas waktu pendaftaran (deadline) wajib diisi." }, { status: 400 });
    }

    const kampusAktif = (await getSettings()).campuses || [];
    const ukmName = profile?.ukm_name || profile?.name || "Organisasi Mahasiswa";
    const ukmCampus = campus || profile?.campus || kampusAktif[0]?.shortName || "Kampus";
    if (!kampusAktif.some((item) => item?.active !== false && String(item.shortName).toLowerCase() === String(ukmCampus).toLowerCase())) {
      return NextResponse.json({ error: "Kampus Oprec tidak tersedia." }, { status: 400 });
    }
    const ukmFaculty = faculty || profile?.faculty || "Universitas";

    const insertPayload = {
      ukm_wa: wa,
      ukm_name: ukmName,
      campus: ukmCampus,
      faculty: ukmFaculty,
      title: title.trim(),
      description: description ? description.trim() : "",
      divisions: Array.isArray(divisions) && divisions.length > 0 ? divisions : ["Divisi 1", "Divisi 2"],
      requirements: requirements ? requirements.trim() : "",
      custom_fields: Array.isArray(custom_fields) ? custom_fields : [],
      deadline: new Date(deadline).toISOString(),
      wa_group_link: wa_group_link ? wa_group_link.trim() : null,
      banner_url: banner_url || null,
      status: "active",
      created_at: new Date().toISOString(),
    };

    const { data, error } = await supa
      .from("oprec_events")
      .insert(insertPayload)
      .select()
      .single();

    if (error) {
      console.error("Insert oprec error:", error.message);
      return jawabGalat(error, {
        status: 503,
        pesan: "Formulir Oprec belum dapat disimpan. Coba lagi setelah layanan siap.",
      });
    }

    return NextResponse.json({ success: true, oprec: data });
  } catch (err) {
    console.error("POST /api/oprec error:", err);
    return NextResponse.json({ error: "Terjadi kesalahan internal server." }, { status: 500 });
  }
}
