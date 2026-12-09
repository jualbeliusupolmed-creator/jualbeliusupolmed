import { NextResponse } from "next/server";
import { getAdminActor, hasAdminPermission } from "@/lib/admin-access";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { syncUsuNews } from "@/lib/usuNewsSync";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const actor = await getAdminActor();
  if (!actor || (actor.role !== "superadmin" && !hasAdminPermission(actor, "content", "manage"))) {
    return NextResponse.json({ error: "Tidak berwenang menarik berita USU." }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const limit = Math.max(1, Math.min(40, Number(body.limit) || 24));

  try {
    const result = await syncUsuNews({ limit });
    const supa = getAdminClient();
    await supa.from("admin_audit_events").insert({
      actor_id: actor.userId,
      action: "content_sync_usu_news",
      metadata: {
        fetched: result.fetched,
        inserted: result.inserted,
        skipped: result.skipped,
        failed: result.failed,
      },
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || "Gagal menarik berita dari usu.ac.id." },
      { status: 502 },
    );
  }
}
