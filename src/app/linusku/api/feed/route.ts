import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/linuskuSupabase';
import { getSupabaseAdminClient, isSupabaseAdminConfigured } from '@/lib/linuskuSupabaseServer';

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
  'Berangkat Pintu 1',
  'Bus Penuh',
  'Lagi Ngetem',
  'Macet',
  'Bus Kosong / Lega',
  'Info Umum',
]);

// In-memory fallback when DB table has not been migrated yet
const memoryFeed: LinusFeedPost[] = [
  {
    id: 'seed-1',
    author_label: 'Mahasiswa USU',
    tag: 'Info Umum',
    content: 'Laporkan posisi atau kepadatan Linus di sini agar teman sejurusan tahu kondisi terbaru.',
    stop_id: 'pintu-1',
    stop_name: 'Halte Pintu 1',
    likes_count: 2,
    created_at: new Date().toISOString(),
  },
];

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get('cursor');
  const limit = Math.min(30, Math.max(5, Number(searchParams.get('limit') || 15)));

  const supabase = getSupabaseClient();
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('linus_feed_posts')
      .select('id, author_label, tag, content, stop_id, stop_name, likes_count, created_at')
      .order('created_at', { ascending: false })
      .limit(limit + 1);

    if (cursor) {
      query = query.lt('created_at', cursor);
    }

    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      const hasMore = data.length > limit;
      const posts = hasMore ? data.slice(0, limit) : data;
      const nextCursor = hasMore && posts.length > 0 ? posts[posts.length - 1].created_at : null;
      return NextResponse.json({ posts, nextCursor, source: 'supabase' });
    }
  }

  const filtered = cursor
    ? memoryFeed.filter((p) => p.created_at < cursor)
    : memoryFeed;
  const posts = filtered.slice(0, limit);
  const hasMore = filtered.length > limit;
  const nextCursor = hasMore && posts.length > 0 ? posts[posts.length - 1].created_at : null;

  return NextResponse.json({ posts, nextCursor, source: 'memory' });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const rawTag = String(body.tag || 'Info Umum').trim();
    const tag = ALLOWED_TAGS.has(rawTag) ? rawTag : 'Info Umum';
    const content = String(body.content || '').trim().slice(0, 240);
    const stopId = body.stopId ? String(body.stopId).trim().slice(0, 64) : null;
    const stopName = body.stopName ? String(body.stopName).trim().slice(0, 80) : null;
    const authorLabel = String(body.authorLabel || 'Mahasiswa USU').trim().slice(0, 40) || 'Mahasiswa USU';

    if (!content && !stopName && tag === 'Info Umum') {
      return NextResponse.json({ error: 'Isi laporan atau pilih tag cepat.' }, { status: 400 });
    }

    const newPost: LinusFeedPost = {
      id: `feed-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      author_label: authorLabel,
      tag,
      content: content || (stopName ? `${tag} di sekitar ${stopName}` : tag),
      stop_id: stopId,
      stop_name: stopName,
      likes_count: 0,
      created_at: new Date().toISOString(),
    };

    const admin = getSupabaseAdminClient();
    if (isSupabaseAdminConfigured && admin) {
      const { data, error } = await admin
        .from('linus_feed_posts')
        .insert({
          author_label: newPost.author_label,
          tag: newPost.tag,
          content: newPost.content,
          stop_id: newPost.stop_id,
          stop_name: newPost.stop_name,
        })
        .select('id, author_label, tag, content, stop_id, stop_name, likes_count, created_at')
        .single();

      if (!error && data) {
        return NextResponse.json({ post: data, source: 'supabase' }, { status: 201 });
      }
    }

    memoryFeed.unshift(newPost);
    if (memoryFeed.length > 100) memoryFeed.length = 100;
    return NextResponse.json({ post: newPost, source: 'memory' }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mengirim laporan.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const id = String(body.id || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'id laporan wajib diisi.' }, { status: 400 });
    }

    const admin = getSupabaseAdminClient();
    if (isSupabaseAdminConfigured && admin) {
      const { data: existing } = await admin
        .from('linus_feed_posts')
        .select('likes_count')
        .eq('id', id)
        .single();
      if (existing) {
        const nextLikes = Number(existing.likes_count || 0) + 1;
        await admin.from('linus_feed_posts').update({ likes_count: nextLikes }).eq('id', id);
        return NextResponse.json({ id, likes_count: nextLikes });
      }
    }

    const mem = memoryFeed.find((p) => p.id === id);
    if (mem) {
      mem.likes_count += 1;
      return NextResponse.json({ id, likes_count: mem.likes_count });
    }
    return NextResponse.json({ error: 'Laporan tidak ditemukan.' }, { status: 404 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menyukai laporan.' },
      { status: 500 }
    );
  }
}
