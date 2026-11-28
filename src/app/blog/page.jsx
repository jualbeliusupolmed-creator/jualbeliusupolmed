import { getAdminClient } from "@/lib/supabaseAdmin";
import BlogListing from "./BlogListing";
import "./blog.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Berita Kampus",
  description: "Artikel yang telah dipublikasikan di Kampus Kita.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Berita Kampus",
    description: "Artikel yang telah dipublikasikan di Kampus Kita.",
    url: "/blog",
    siteName: "Kampus Kita",
    locale: "id_ID",
    type: "website",
  },
};

const PAGE_SIZE = 20;

export default async function BlogPage() {
  const supabase = getAdminClient();
  const { data: articles, count, error } = await supabase
    .from("blogs")
    .select(
      "id, title, slug, image_url, author, created_at, excerpt, keywords, content_markdown",
      { count: "exact" },
    )
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .range(0, PAGE_SIZE - 1);

  if (error) {
    console.error("[Blog] Gagal memuat artikel published.", { code: error.code });
  }

  return (
    <BlogListing
      initialArticles={articles || []}
      initialTotal={count || 0}
      initialError={error ? "Terjadi kendala saat mengambil artikel. Coba muat ulang." : ""}
    />
  );
}