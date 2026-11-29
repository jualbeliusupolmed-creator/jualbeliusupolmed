import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";

const memoryReports = [
  {
    id: "lf-seed-1",
    type: "DITEMUKAN",
    title: "KTM & Kunci Motor Honda di Perpustakaan Pusat",
    description: "Ditemukan di meja baca lantai 2 Perpustakaan Pusat USU.Saat ini dititipkan di meja layanan informasi lantai 1.",
    location: "Perpustakaan USU",
    reporter_name: "Petugas Perpustakaan",
    contact_info: "Meja Layanan Lt. 1 Perpustakaan USU (bawa identitas)",
    status: "aktif",
    created_at: new Date(Date.now() - 3600 * 1000 * 3).toISOString(),
  },
];

export async function GET() {
  try {
    const supabase = getAdminClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("campus_lost_found_reports")
        .select("id, type, title, description, location, reporter_name, contact_info, status, created_at")
        .order("created_at", { ascending: false })
        .limit(50);

      if (!error && Array.isArray(data)) {
        return NextResponse.json({ reports: data, source: "supabase" });
      }
    }
  } catch {
    // fallback to memory store if table not yet migrated
  }

  return NextResponse.json({ reports: memoryReports, source: "memory" });
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const type = body.type === "DITEMUKAN" ? "DITEMUKAN" : "HILANG";
    const title = String(body.title || "").trim().slice(0, 120);
    const description = String(body.description || "").trim().slice(0, 600);
    const location = String(body.location || "Area FISIP USU").trim().slice(0, 80);
    const reporter_name = String(body.reporter_name || "Mahasiswa USU").trim().slice(0, 60) || "Mahasiswa USU";
    const contact_info = String(body.contact_info || "").trim().slice(0, 120);

    if (!title || !description || !contact_info) {
      return NextResponse.json(
        { error: "Nama barang, deskripsi/ciri, dan kontak/titik klaim wajib diisi." },
        { status: 400 }
      );
    }

    const row = {
      id: `lf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      title,
      description,
      location,
      reporter_name,
      contact_info,
      status: "aktif",
      created_at: new Date().toISOString(),
    };

    try {
      const supabase = getAdminClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("campus_lost_found_reports")
          .insert({
            type: row.type,
            title: row.title,
            description: row.description,
            location: row.location,
            reporter_name: row.reporter_name,
            contact_info: row.contact_info,
            status: "aktif",
          })
          .select("id, type, title, description, location, reporter_name, contact_info, status, created_at")
          .single();

        if (!error && data) {
          return NextResponse.json({ report: data, source: "supabase" }, { status: 201 });
        }
      }
    } catch {
      // fallback to memory store
    }

    memoryReports.unshift(row);
    if (memoryReports.length > 100) memoryReports.length = 100;
    return NextResponse.json({ report: row, source: "memory" }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan laporan Lost & Found." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const id = String(body.id || "").trim();
    const status = body.status === "selesai" ? "selesai" : "aktif";
    if (!id) {
      return NextResponse.json({ error: "id laporan wajib diisi." }, { status: 400 });
    }

    try {
      const supabase = getAdminClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("campus_lost_found_reports")
          .update({ status })
          .eq("id", id)
          .select("id, status")
          .single();
        if (!error && data) {
          return NextResponse.json({ report: data, source: "supabase" });
        }
      }
    } catch {
      // fallback
    }

    const found = memoryReports.find((r) => r.id === id);
    if (found) {
      found.status = status;
      return NextResponse.json({ report: found, source: "memory" });
    }
    return NextResponse.json({ error: "Laporan tidak ditemukan." }, { status: 404 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memperbarui status laporan." },
      { status: 500 }
    );
  }
}
