import Image from "next/image";
import { notFound } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { buildOgImageUrl } from "@/lib/og";
import { skripJsonLd } from "@/lib/jsonLd";
import { rupiah } from "@/lib/fees";
import { buildSlug } from "@/lib/slug";
import BlogArticleTools from "../BlogArticleTools";
import BlogArticleContent from "./BlogArticleContent";
import "../blog.css";

export const dynamic = "force-dynamic";

const ARTICLE_FIELDS =
  "id, title, slug, image_url, author, created_at, updated_at, excerpt, keywords, content_markdown";

function getDescription(blog) {
  const content = blog.excerpt || (blog.content_markdown || "")
    .replace(/#{1,6}\s/g, "")
    .replace(/[*_`~\[\]()]/g, "")
    .replace(/\n+/g, " ")
    .trim()
    .slice(0, 155);
  return content || `Baca artikel ${blog.title} di Kampus Kita.`;
}

function getTags(keywords) {
  return (keywords || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function formatDate(value, options = { day: "numeric", month: "long", year: "numeric" }) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("id-ID", options).format(date);
}

function formatViews(value) {
  if (value === null || value === undefined || value === "") return null;
  const views = Number(value);
  if (!Number.isFinite(views) || views < 0) return null;
  return new Intl.NumberFormat("id-ID", { notation: views >= 1000 ? "compact" : "standard" }).format(views);
}

function getReadingMinutes(content) {
  const words = (content || "")
    .replace(/[#*_`~\[\]()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

async function getBlog(slug) {
  const supabase = getAdminClient();
  const { data, error } = await supabase
    .from("blogs")
    .select(ARTICLE_FIELDS)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    console.error("[Blog] Gagal memuat artikel.", { code: error.code });
    return null;
  }
  return data;
}

async function getArticleSuggestions(blog) {
  const supabase = getAdminClient();
  const baseFields = "id, title, slug, image_url, author, created_at, excerpt, keywords";

  let recentResult = await supabase
    .from("blogs")
    .select(`${baseFields}, views`)
    .eq("status", "published")
    .neq("id", blog.id)
    .order("created_at", { ascending: false })
    .limit(12);

  if (recentResult.error && /views/i.test(recentResult.error.message || "")) {
    recentResult = await supabase
      .from("blogs")
      .select(baseFields)
      .eq("status", "published")
      .neq("id", blog.id)
      .order("created_at", { ascending: false })
      .limit(12);
  }

  let popularResult = await supabase
    .from("blogs")
    .select("id, title, slug, image_url, created_at, views")
    .eq("status", "published")
    .neq("id", blog.id)
    .not("views", "is", null)
    .gt("views", 0)
    .order("views", { ascending: false })
    .limit(5);

  if (popularResult.error) {
    popularResult = { data: [], error: null };
  }

  if (recentResult.error) {
    console.error("[Blog] Gagal memuat artikel terkait.", { code: recentResult.error.code });
  }

  const currentTags = new Set(getTags(blog.keywords).map((tag) => tag.toLocaleLowerCase("id")));
  const recent = recentResult.data || [];
  const matching = recent.filter((article) =>
    getTags(article.keywords).some((tag) => currentTags.has(tag.toLocaleLowerCase("id")))
  );
  const popular = (popularResult.data && popularResult.data.length > 0)
    ? popularResult.data
    : recent.slice(0, 5);

  let featuredListings = [];
  try {
    const { data: marketRows } = await supabase
      .from("listings")
      .select("id, title, price, image_url, campus")
      .eq("status", "active")
      .in("type", ["barang", "poster"])
      .order("featured", { ascending: false, nullsFirst: false })
      .order("bumped_at", { ascending: false, nullsFirst: false })
      .limit(4);
    featuredListings = (marketRows || []).map((item) => ({
      id: item.id,
      title: item.title,
      priceText: rupiah(item.price),
      imageUrl: item.image_url || "",
      campus: item.campus || "Kampus",
      href: `/produk/${buildSlug(item.title, item.id)}`,
    }));
  } catch {
    featuredListings = [];
  }

  return {
    related: (matching.length >= 3 ? matching : recent).slice(0, 6),
    popular: popular.slice(0, 5),
    latest: recent.slice(0, 5),
    featuredListings,
    relatedError: Boolean(recentResult.error),
    popularError: false,
  };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const blog = await getBlog(slug);
  if (!blog) return { title: "Artikel tidak ditemukan" };

  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim();
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Kampus Kita";
  const url = `${baseUrl}/blog/${blog.slug}`;
  const description = getDescription(blog);
  const keywords = getTags(blog.keywords);
  const ogImageUrl = buildOgImageUrl({
    title: blog.title,
    subtitle: description.slice(0, 95),
    category: "Berita Kampus",
    seller: blog.author || "Redaksi Kampus Kita",
    type: "blog",
    image: blog.image_url || "",
  });

  return {
    title: `${blog.title} | ${siteName}`,
    description,
    ...(keywords.length ? { keywords } : {}),
    ...(blog.author ? { authors: [{ name: blog.author }] } : {}),
    alternates: { canonical: url },
    openGraph: {
      title: blog.title,
      description,
      url,
      type: "article",
      siteName,
      locale: "id_ID",
      publishedTime: blog.created_at,
      modifiedTime: blog.updated_at || blog.created_at,
      ...(blog.author ? { authors: [blog.author] } : {}),
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: blog.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: blog.title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function BlogPost({ params }) {
  const { slug } = await params;
  const blog = await getBlog(slug);
  if (!blog) notFound();

  const { related, popular, latest, featuredListings = [], relatedError, popularError } = await getArticleSuggestions(blog);
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim();
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Kampus Kita";
  const url = `${baseUrl}/blog/${blog.slug}`;
  const description = getDescription(blog);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: blog.title,
    description,
    ...(blog.author ? { author: { "@type": "Person", name: blog.author } } : {}),
    publisher: {
      "@type": "Organization",
      name: siteName,
      url: baseUrl,
    },
    datePublished: blog.created_at,
    dateModified: blog.updated_at || blog.created_at,
    url,
    ...(blog.image_url && {
      image: { "@type": "ImageObject", url: blog.image_url, width: 1200, height: 675 },
    }),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Beranda", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "Berita Kampus", item: `${baseUrl}/blog` },
      { "@type": "ListItem", position: 3, name: blog.title, item: url },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: skripJsonLd(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: skripJsonLd(breadcrumbJsonLd) }} />
      <BlogArticleContent
        blog={blog}
        related={related}
        popular={popular}
        latest={latest}
        featuredListings={featuredListings}
        relatedError={relatedError}
        popularError={popularError}
      />
    </>
  );
}