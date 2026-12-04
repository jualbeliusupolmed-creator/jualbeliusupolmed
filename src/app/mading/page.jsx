import { Suspense } from "react";
import { getAdminClient } from "@/lib/supabaseAdmin";
import MadingClient from "./MadingClient";
import { skripJsonLd } from "@/lib/jsonLd";

export const dynamic = "force-dynamic";
export const revalidate = 60; // ISR revalidate 60 detik

export const metadata = {
  title: "Mading & Menfess Kampus — Suara Mahasiswa",
  description: "Mading digital mahasiswa lintas kampus. Bagikan curhat, info seputar kampus, cari barang hilang, dan dengarkan suara komunitas secara anonim, aman, dan real-time.",
  keywords: ["menfess kampus", "mading kampus", "suara mahasiswa", "info kampus"],
  alternates: { canonical: "/mading" },
  openGraph: {
    title: "Mading & Menfess Kampus — Suara Mahasiswa | Kampus Kita",
    description: "Ruang curhat dan mading digital mahasiswa. Baca curhatan terhangat dan info kampus terbaru.",
    url: "/mading",
    type: "website",
    locale: "id_ID",
    siteName: "Kampus Kita",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mading & Menfess Kampus — Suara Mahasiswa | Kampus Kita",
    description: "Ruang curhat dan mading digital mahasiswa. Baca curhatan terhangat dan info kampus terbaru.",
  },
};

async function getInitialMadingPosts() {
  try {
    const supa = getAdminClient();
    const [resMading, resBlog] = await Promise.all([
      supa
        .from("mading_posts")
        .select("id, type, sender_name, faculty, title, content, image_url, likes_count, comments_count, views_count, shares_count, created_at", { count: "exact" })
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(20),
      supa
        .from("blogs")
        .select("id, title, slug, excerpt, content_markdown, image_url, author, created_at", { count: "exact" })
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    const madingItems = (resMading.data || []).map((p) => ({ ...p, _kind: "mading" }));
    const blogItems = (resBlog.data || []).map((b) => ({
      ...b,
      content: b.excerpt || b.content_markdown || "",
      author_name: b.author || "Redaksi",
      _kind: "blog",
    }));

    return {
      posts: [...madingItems, ...blogItems].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      ),
      hasMoreMading: (resMading.count || 0) > 20,
      hasMoreBlogs: (resBlog.count || 0) > 5,
      error: resMading.error || resBlog.error
        ? "Sebagian konten belum dapat dimuat. Coba muat halaman kembali."
        : "",
    };
  } catch (err) {
    console.error("getInitialMadingPosts error:", err instanceof Error ? err.message : "unknown error");
    return {
      posts: [],
      hasMoreMading: false,
      hasMoreBlogs: false,
      error: "Konten Mading belum dapat dimuat. Coba muat halaman kembali.",
    };
  }
}

export default async function MadingPage() {
  const { posts: initialPosts, hasMoreMading, hasMoreBlogs, error: initialError } = await getInitialMadingPosts();
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim();

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Mading & Menfess Mahasiswa",
    "description": "Daftar postingan terbaru mading digital dan menfess mahasiswa.",
    "itemListElement": initialPosts.slice(0, 10).map((post, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": post.title || (post.content ? post.content.slice(0, 50) + "..." : "Menfess"),
      "url": `${baseUrl}/mading`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: skripJsonLd(itemListJsonLd) }}
      />
      <Suspense fallback={null}>
        <MadingClient
          initialPosts={initialPosts}
          initialHasMoreMading={hasMoreMading}
          initialHasMoreBlogs={hasMoreBlogs}
          initialError={initialError}
        />
      </Suspense>
    </>
  );
}
