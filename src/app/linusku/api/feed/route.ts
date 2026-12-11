import { NextRequest, NextResponse } from "next/server";
import { getClientIp, rateLimitDistributed } from "@/lib/rateLimit";
import { getSupabaseAdminClient } from "@/lib/linuskuSupabaseServer";

export interface LinusFeedPost {
  id: string;
  author_label: string;
  tag: string;
  content: string;
  stop_id: string | null;
  stop_name: string | null;
  likes_count: number;
  created_at: string;
}

const ALLOWED_TAGS = new Set([
  "Berangkat Pintu 1",
  "Bus Penuh",
  "Lagi Ngetem",
  "Macet",
  "Bus Kosong / Lega",
  "Info Umum",
]);

const FEED_COLUMNS = "id, author_label, tag, content, stop_id, stop_name, likes_count, created_at";
const UNAVAILABLE_MESSAGE = "Feed kampus sementara tidak tersedia.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function databaseUnavailable(error: unknown, operation: string) {
  console.error(`LINUS feed ${operation} failed:`, {
    name: error instanceof Error ? error.name : "DatabaseError",
  });
  return NextResponse.json({ error: UNAVAILABLE_MESSAGE }, { status: 503 });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor");
  const rawLimit = searchParams.get("limit");
  const requestedLimit = rawLimit === null ? 15 : Number(rawLimit);
  if (!Number.isSafeInteger(requestedLimit)) {
    return NextResponse.json({ error: "Parameter limit tidak valid." }, { status: 400 });
  }
  if (cursor && (cursor.length > 64 || !Number.isFinite(Date.parse(cursor)))) {
    return NextResponse.json({ error: "Cursor feed tidak valid." }, { status: 400 });
  }

  const limit = Math.min(30, Math.max(5, requestedLimit));
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: UNAVAILABLE_MESSAGE }, { status: 503 });
  }

  try {
    let query = supabase
      .from("linus_feed_posts")
      .select(FEED_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(limit + 1);

    if (cursor) {
      query = query.lt("created_at", cursor);
    }

    const { data, error } = await query;
    if (error) {
      return databaseUnavailable(error, "GET");
    }
    if (!Array.isArray(data)) {
      return databaseUnavailable(new Error("Feed query returned an invalid result."), "GET");
    }

    const hasMore = data.length > limit;
    const posts = hasMore ? data.slice(0, limit) : data;
    const nextCursor = hasMore && posts.length > 0 ? posts[posts.length - 1].created_at : null;
    return NextResponse.json({ posts, nextCursor, source: "supabase" });
  } catch (error) {
    return databaseUnavailable(error, "GET");
  }
}

export async function POST(request: NextRequest) {
  const rate = await rateLimitDistributed(`linus-feed:post:${getClientIp(request)}`, {
    limit: 5,
    windowMs: 60_000,
  });
  if (!rate.ok) {
    return NextResponse.json(
      { error: `Terlalu banyak laporan. Coba lagi dalam ${rate.retryAfter} detik.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid." }, { status: 400 });
  }
  if (!isRecord(body)) {
    return NextResponse.json({ error: "Body laporan tidak valid." }, { status: 400 });
  }

  const rawTag = body.tag === undefined ? "Info Umum" : body.tag;
  const rawContent = body.content === undefined ? "" : body.content;
  const rawStopId = body.stopId;
  const rawStopName = body.stopName;
  const rawAuthorLabel = body.authorLabel;
  if (
    typeof rawTag !== "string" ||
    typeof rawContent !== "string" ||
    (rawStopId !== undefined && rawStopId !== null && typeof rawStopId !== "string") ||
    (rawStopName !== undefined && rawStopName !== null && typeof rawStopName !== "string") ||
    (rawAuthorLabel !== undefined && typeof rawAuthorLabel !== "string")
  ) {
    return NextResponse.json({ error: "Format laporan tidak valid." }, { status: 400 });
  }

  const tag = rawTag.trim();
  if (!ALLOWED_TAGS.has(tag)) {
    return NextResponse.json({ error: "Tag laporan tidak valid." }, { status: 400 });
  }
  const content = rawContent.trim().slice(0, 240);
  const stopId = typeof rawStopId === "string" ? rawStopId.trim().slice(0, 64) || null : null;
  const stopName = typeof rawStopName === "string" ? rawStopName.trim().slice(0, 80) || null : null;
  const authorLabel = (typeof rawAuthorLabel === "string" ? rawAuthorLabel.trim().slice(0, 40) : "") || "Mahasiswa USU";

  if (!content && !stopName && tag === "Info Umum") {
    return NextResponse.json({ error: "Isi laporan atau pilih tag cepat." }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: UNAVAILABLE_MESSAGE }, { status: 503 });
  }

  try {
    const { data, error } = await admin
      .from("linus_feed_posts")
      .insert({
        author_label: authorLabel,
        tag,
        content: content || (stopName ? `${tag} di sekitar ${stopName}` : tag),
        stop_id: stopId,
        stop_name: stopName,
      })
      .select(FEED_COLUMNS)
      .single();

    if (error || !data) {
      return databaseUnavailable(error || new Error("Feed insert returned no post."), "POST");
    }
    return NextResponse.json({ post: data, source: "supabase" }, { status: 201 });
  } catch (err) {
    return databaseUnavailable(err, "POST");
  }
}

export async function PATCH(request: NextRequest) {
  const rate = await rateLimitDistributed(`linus-feed:like:${getClientIp(request)}`, {
    limit: 60,
    windowMs: 60_000,
  });
  if (!rate.ok) {
    return NextResponse.json(
      { error: `Terlalu banyak permintaan suka. Coba lagi dalam ${rate.retryAfter} detik.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid." }, { status: 400 });
  }
  if (!isRecord(body) || typeof body.id !== "string") {
    return NextResponse.json({ error: "id laporan wajib diisi." }, { status: 400 });
  }

  const id = body.id.trim();
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "id laporan tidak valid." }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: UNAVAILABLE_MESSAGE }, { status: 503 });
  }

  try {
    const { data: existing, error: lookupError } = await admin
      .from("linus_feed_posts")
      .select("likes_count")
      .eq("id", id)
      .maybeSingle();
    if (lookupError) {
      return databaseUnavailable(lookupError, "PATCH");
    }
    if (!existing) {
      return NextResponse.json({ error: "Laporan tidak ditemukan." }, { status: 404 });
    }

    const currentLikes = Number(existing.likes_count);
    if (!Number.isSafeInteger(currentLikes) || currentLikes < 0) {
      return databaseUnavailable(new Error("Stored likes_count is invalid."), "PATCH");
    }

    const { data, error } = await admin
      .from("linus_feed_posts")
      .update({ likes_count: currentLikes + 1 })
      .eq("id", id)
      .eq("likes_count", currentLikes)
      .select("id, likes_count")
      .maybeSingle();
    if (!error && !data) {
      return NextResponse.json({ error: "Jumlah suka berubah. Coba lagi." }, { status: 409 });
    }
    if (error || !data) {
      return databaseUnavailable(error || new Error("Feed update returned no post."), "PATCH");
    }
    return NextResponse.json({ id: data.id, likes_count: data.likes_count });
  } catch (error) {
    return databaseUnavailable(error, "PATCH");
  }
}
