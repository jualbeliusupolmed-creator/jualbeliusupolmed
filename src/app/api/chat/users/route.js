import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getUserSessionAsync } from "@/lib/auth";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { jawabGalat } from "@/lib/jawabGalat";
import { createDirectChatTargetToken } from "@/lib/directChatToken";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const myWa = await getUserSessionAsync();
    if (!myWa) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limiter = rateLimit(`chat-users:${myWa}:${getClientIp(req)}`, {
      limit: 30,
      windowMs: 60_000,
    });
    if (!limiter.ok) {
      return NextResponse.json(
        { error: `Terlalu sering mencari pengguna. Coba lagi dalam ${limiter.retryAfter} detik.` },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(req.url);
    const q = String(searchParams.get("q") || "")
      .replace(/[%_,()]/g, " ")
      .trim()
      .slice(0, 60);

    const supa = getAdminClient();
    let query = supa
      .from("seller_profiles")
      .select("wa, name, slug, campus, avatar_url, student_verified, trusted_seller")
      .neq("wa", myWa)
      .order("updated_at", { ascending: false, nullsFirst: false })
      .limit(25);

    if (q) {
      query = query.or(`name.ilike.%${q}%,slug.ilike.%${q}%,campus.ilike.%${q}%`);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    const users = (data || [])
      .filter((row) => row?.wa && row.wa !== myWa)
      .map((row) => ({
        targetToken: createDirectChatTargetToken(row.wa),
        name: row.name || "Pengguna Kampus Kita",
        slug: row.slug || "",
        campus: row.campus || "",
        avatar_url: row.avatar_url || "",
        student_verified: Boolean(row.student_verified),
        trusted_seller: Boolean(row.trusted_seller),
      }));

    return NextResponse.json({ ok: true, users });
  } catch (e) {
    return jawabGalat(e);
  }
}
