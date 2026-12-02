import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getSellerSessionAsync, isAdmin } from "@/lib/auth";
import { jawabGalat } from "@/lib/jawabGalat";

export const dynamic = "force-dynamic";

// PATCH /api/wanted/[id] -> update status (e.g. mark as resolved)
export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { action, status } = body;

    const supa = getAdminClient();

    const { data: current, error: errCurrent } = await supa.from("wanted_listings").select("buyer_wa").eq("id", id).single();
    if (errCurrent || !current) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const sessionWa = await getSellerSessionAsync();
    if (!(await isAdmin()) && sessionWa !== current.buyer_wa) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (action === "resolve" || status === "resolved") {
      const { data, error } = await supa
        .from("wanted_listings")
        .update({ status: "resolved" })
        .eq("id", id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, listing: data });
    }

    return NextResponse.json({ error: "Aksi tidak dikenal" }, { status: 400 });
  } catch (e) {
    return jawabGalat(e);
  }
}

// DELETE /api/wanted/[id] -> delete listing
export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    const supa = getAdminClient();
    
    const { data: current, error: errCurrent } = await supa.from("wanted_listings").select("buyer_wa").eq("id", id).single();
    if (errCurrent || !current) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const sessionWa = await getSellerSessionAsync();
    if (!(await isAdmin()) && sessionWa !== current.buyer_wa) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { error } = await supa.from("wanted_listings").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return jawabGalat(e);
  }
}
