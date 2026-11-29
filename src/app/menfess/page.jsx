import { getAdminClient } from "@/lib/supabaseAdmin";
import { getSettings } from "@/lib/settings";
import MenfessClient from "./MenfessClient";

export const dynamic = "force-dynamic";
export const revalidate = 30;

export const metadata = {
  title: "Menfess & Suara Mahasiswa | Kampus Kita",
  description:
    "Kirim curhat anonim, salam, info kampus, dan suara mahasiswa USU/POLMED. Terintegrasi langsung dengan feed web, Instagram Menfess, dan WhatsApp Story.",
  keywords: ["menfess kampus", "menfess usu", "menfess polmed", "curhat mahasiswa"],
  alternates: { canonical: "/menfess" },
};

async function getInitialMenfess() {
  try {
    const supa = getAdminClient();
    const [postsRes, settings] = await Promise.all([
      supa
        .from("mading_posts")
        .select(
          "id, type, sender_name, faculty, title, content, image_url, likes_count, comments_count, views_count, shares_count, created_at, listing_id, listings:listing_id (id, title, price, image_url, images, category, condition, campus, status)",
          { count: "exact" }
        )
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(20),
      getSettings(),
    ]);

    let posts = postsRes.data || [];
    let hasMore = (postsRes.count || 0) > 20;

    if (postsRes.error && /listing_id|listings/i.test(postsRes.error.message || "")) {
      const fallbackRes = await supa
        .from("mading_posts")
        .select(
          "id, type, sender_name, faculty, title, content, image_url, likes_count, comments_count, created_at",
          { count: "exact" }
        )
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(20);
      posts = fallbackRes.data || [];
      hasMore = (fallbackRes.count || 0) > 20;
    }

    const campuses = Array.isArray(settings?.campuses)
      ? settings.campuses.map((c) => c.shortName).filter(Boolean)
      : ["USU", "POLMED"];

    return { posts, hasMore, campuses };
  } catch {
    return { posts: [], hasMore: false, campuses: ["USU", "POLMED"] };
  }
}

export default async function MenfessPage() {
  const { posts, hasMore, campuses } = await getInitialMenfess();
  return (
    <MenfessClient
      initialPosts={posts}
      initialHasMore={hasMore}
      campuses={campuses}
    />
  );
}
