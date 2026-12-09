"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import BlogArticleTools from "../BlogArticleTools";
import { parseVideoEmbed } from "@/lib/videoEmbed";
import { KampusKitaMark } from "@/components/KampusKitaLogo";

function getTags(keywords) {
  return (keywords || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function formatFullDateTime(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const datePart = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(".", ":");
  return `${datePart} ${timePart} WIB`;
}

function formatShortDateTime(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const datePart = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(".", ":");
  return `${datePart} ${timePart} WIB`;
}

function formatCompactDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatRelativeTime(value) {
  if (!value) return "Baru saja";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Baru saja";
  const diffMinutes = Math.max(1, Math.floor((Date.now() - date.getTime()) / 60000));
  if (diffMinutes < 60) return `${diffMinutes} menit lalu`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 7) return `${diffDays} hari lalu`;
  return formatCompactDate(value) || "Artikel terbit";
}

function getReadingMinutes(content) {
  const words = (content || "")
    .replace(/[#*_`~\[\]()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function renderVideoOrParagraph(children, baseClass) {
  const arr = Array.isArray(children) ? children : [children];
  if (arr.length === 1) {
    const first = arr[0];
    const candidate =
      typeof first === "string"
        ? first.trim()
        : first?.props?.href || (typeof first?.props?.children === "string" ? first.props.children.trim() : "");
    const embed = parseVideoEmbed(candidate);
    if (embed) {
      return (
        <div className="my-4 aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-black shadow-xs">
          <iframe
            src={embed.embedUrl}
            title={`Video ${embed.provider}`}
            className="w-full h-full"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }
  }
  return <p className={baseClass}>{children}</p>;
}

const MOBILE_MARKDOWN_COMPONENTS = {
  p: ({ children }) => renderVideoOrParagraph(children, "text-slate-700 leading-relaxed"),
  h2: ({ children }) => (
    <h2 className="text-base font-bold text-slate-900 pt-1 tracking-tight">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-[15px] font-bold text-slate-900 pt-1 tracking-tight">{children}</h3>
  ),
  blockquote: ({ children }) => (
    <div className="my-4 p-4 rounded-xl bg-[var(--bg-canvas)] border-l-4 border-[#134e35]">
      <div className="flex items-start gap-2.5">
        <span className="text-[var(--text-ink)] text-3xl font-serif leading-none select-none">“</span>
        <div className="italic text-slate-800 font-medium text-[14px] leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  ),
};

export default function BlogArticleContent({
  blog,
  related = [],
  popular = [],
  latest = [],
  featuredListings = [],
  relatedError = false,
}) {
  const router = useRouter();
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const savedSlugs = JSON.parse(localStorage.getItem("kampuskita:blog-bookmarks") || "[]");
      setSaved(Array.isArray(savedSlugs) && savedSlugs.includes(blog.slug));
    } catch {
      setSaved(false);
    }
  }, [blog.slug]);

  const tags = getTags(blog.keywords);
  const primaryCategory = tags[0] || "Berita Kampus";
  const publishedFull = formatFullDateTime(blog.created_at);
  const readingMinutes = getReadingMinutes(blog.content_markdown);
  const year = blog.created_at ? new Date(blog.created_at).getFullYear() : new Date().getFullYear();

  const terkiriList = (latest.length ? latest : related).slice(0, 5);
  const topNewsArticle = popular[0] || related[0] || null;
  const galleryArticle =
    related.find((item) => item.image_url && item.id !== topNewsArticle?.id) ||
    latest.find((item) => item.image_url && item.id !== topNewsArticle?.id) ||
    topNewsArticle;

  const shareUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `https://www.kampuskita.my.id/blog/${blog.slug}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(blog.title || "Berita Kampus Kita");

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(false);
    }
  }

  function handleToggleBookmark() {
    try {
      const stored = JSON.parse(localStorage.getItem("kampuskita:blog-bookmarks") || "[]");
      const savedSlugs = Array.isArray(stored) ? stored : [];
      const next = saved
        ? savedSlugs.filter((s) => s !== blog.slug)
        : [...new Set([...savedSlugs, blog.slug])];
      localStorage.setItem("kampuskita:blog-bookmarks", JSON.stringify(next));
      setSaved(!saved);
    } catch {
      // Abaikan jika penyimpanan lokal diblokir browser
    }
  }

  async function handleNativeShare() {
    try {
      if (navigator.share) {
        await navigator.share({ title: blog.title, url: window.location.href });
        return;
      }
      await handleCopyUrl();
    } catch {
      // Abaikan pembatalan share oleh pengguna
    }
  }

  return (
    <>
      {/* ==================== MOBILE VIEW (< lg) ==================== */}
      <div className="lg:hidden min-h-screen bg-white text-slate-800 antialiased pb-28">
        {/* Sticky App Top Bar */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100">
          <nav
            className="flex items-center justify-between px-4 py-2.5 max-w-md mx-auto"
            aria-label="Navigasi Artikel"
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Kembali"
                onClick={() => (window.history.length > 1 ? router.back() : router.push("/mading?tab=blog"))}
                className="p-1 -ml-1 text-slate-800 hover:text-[var(--text-ink)] transition"
              >
                <svg className="w-6 h-6 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
                  <path
                    d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <Link href="/blog" className="flex items-center gap-2">
                <KampusKitaMark size={28} variant="dark-badge" className="shrink-0" />
                <span className="font-extrabold text-lg tracking-tight text-[var(--text-ink)]">
                  Kampus Kita
                </span>
              </Link>
            </div>

            <div className="flex items-center space-x-1 text-slate-700">
              <button
                type="button"
                aria-label="Simpan Artikel"
                aria-pressed={saved}
                onClick={handleToggleBookmark}
                className={`p-2 transition rounded-full hover:bg-slate-50 ${saved ? "text-[var(--text-ink)]" : "hover:text-[var(--text-ink)]"}`}
              >
                <svg
                  className={`w-5 h-5 stroke-current stroke-2 ${saved ? "fill-current" : "fill-none"}`}
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Bagikan Berita"
                onClick={handleNativeShare}
                className="p-2 hover:text-[var(--text-ink)] transition rounded-full hover:bg-slate-50"
              >
                <svg className="w-5 h-5 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
                  <path
                    d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Cetak Artikel"
                onClick={() => window.print()}
                className="p-2 hover:text-[var(--text-ink)] transition rounded-full hover:bg-slate-50"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <circle cx="12" cy="5" r="1.75" />
                  <circle cx="12" cy="12" r="1.75" />
                  <circle cx="12" cy="19" r="1.75" />
                </svg>
              </button>
            </div>
          </nav>
        </header>

        {/* Mobile Main Content */}
        <main className="px-5 pt-4 max-w-md mx-auto">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-3">
            <Link href="/" className="hover:text-[var(--text-ink)] transition">
              Home
            </Link>
            <span className="text-slate-300">/</span>
            <Link href="/blog" className="hover:text-[var(--text-ink)] transition">
              Berita
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-[var(--text-ink)] font-semibold truncate">{primaryCategory}</span>
          </nav>

          {/* Category Pill */}
          <div className="mb-2">
            <span className="inline-block px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full bg-[#e6f7e9] text-[#1b6343] tracking-wider">
              {primaryCategory}
            </span>
          </div>

          {/* Headline */}
          <h1 className="text-2xl font-extrabold text-slate-900 leading-[1.25] tracking-tight mb-2">
            {blog.title}
          </h1>

          {/* Release Information & Date Bar */}
          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-slate-500 pb-3 mb-4 border-b border-slate-200">
            <svg className="w-3.5 h-3.5 fill-current text-slate-600 dark:text-slate-300 shrink-0" viewBox="0 0 20 20">
              <path
                clipRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z"
                fillRule="evenodd"
              />
            </svg>
            {publishedFull && <time dateTime={blog.created_at}>{publishedFull}</time>}
            <span className="text-slate-300">•</span>
            <span className="text-slate-600 dark:text-slate-300">{readingMinutes} mnt baca</span>
          </div>

          {/* Hero Image & Caption */}
          {blog.image_url && (
            <figure className="mb-5 overflow-hidden rounded-xl bg-slate-50 border border-slate-100">
              <Image
                src={blog.image_url}
                alt={blog.title}
                width={900}
                height={520}
                sizes="100vw"
                className="w-full h-auto object-cover max-h-[260px]"
                priority
              />
              <figcaption className="p-3 text-[11px] text-slate-600 bg-slate-50 leading-relaxed border-t border-slate-100 italic">
                <strong className="font-semibold text-slate-800 not-italic">Arsip Foto</strong>:{" "}
                {blog.excerpt || blog.title}
              </figcaption>
            </figure>
          )}

          {/* Editorial Content */}
          <article className="space-y-4 text-[14.5px] leading-relaxed text-slate-800">
            <ReactMarkdown components={MOBILE_MARKDOWN_COMPONENTS}>
              {blog.content_markdown || ""}
            </ReactMarkdown>
          </article>

          {/* Pewarta & Hak Cipta Box */}
          <div className="mt-5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-500 w-16">Pewarta:</span>
              <span className="font-bold text-slate-900">
                {blog.author || "Tim Redaksi Kampus Kita"}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 mt-2 text-[10.5px] font-bold tracking-wider text-slate-500 uppercase">
              COPYRIGHT © KAMPUS KITA {year}
            </div>
          </div>

          {/* Social Share Suite Mobile */}
          <div className="mt-5 pt-3.5 pb-3 border-y border-slate-200">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
              Bagikan Artikel Ini:
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1877F2] text-white text-xs font-semibold rounded-lg hover:opacity-95 transition"
              >
                <span>Facebook</span>
              </a>
              <a
                href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-black text-white text-xs font-semibold rounded-lg hover:opacity-95 transition"
              >
                <span>𝕏</span>
              </a>
              <a
                href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#25D366] text-white text-xs font-semibold rounded-lg hover:opacity-95 transition"
              >
                <span>WhatsApp</span>
              </a>
              <a
                href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#229ED9] text-white text-xs font-semibold rounded-lg hover:opacity-95 transition"
              >
                <span>Telegram</span>
              </a>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 transition"
              >
                <span>{copiedUrl ? "Tersalin!" : "Salin Tautan"}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 transition"
              >
                <span>Cetak</span>
              </button>
            </div>
          </div>

          {/* Tag Terkait */}
          {tags.length > 0 && (
            <div className="mt-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                Tag Terkait:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/mading?tab=blog&q=${encodeURIComponent(tag)}`}
                    className="px-2.5 py-1 bg-[var(--bg-canvas)] text-[var(--text-ink)] hover:bg-emerald-100 rounded-full text-xs font-semibold transition uppercase"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Marketplace Kampus Widget (Mobile) */}
          {featuredListings.length > 0 && (
            <section className="mt-7 rounded-xl border border-[#e2f0e6] bg-[#f7fbf8] p-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#003622]">Marketplace Kampus</h2>
                <Link href="/jual-beli" className="text-xs font-bold text-[#134e35] hover:underline">
                  Lihat Semua &gt;
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {featuredListings.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="group overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-[#134e35]"
                  >
                    <div className="relative aspect-[4/3] w-full bg-slate-100">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" loading="lazy" />
                      ) : null}
                    </div>
                    <div className="p-2">
                      <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-slate-900 group-hover:text-[#134e35]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs font-extrabold text-[#003622]">{item.priceText}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Terkini (Ranking 1-5) */}
          <section className="mt-7 pt-4 border-t-2 border-[#134e35]">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#134e35]" />
                <h2 className="text-base font-bold text-slate-900 tracking-tight">Terkini</h2>
              </div>
              <span className="text-xs font-semibold text-[var(--text-ink)]">Update 24 Jam</span>
            </div>
            <div className="space-y-2.5">
              {terkiriList.map((item, idx) => (
                <Link
                  key={item.id}
                  href={`/blog/${item.slug}`}
                  className="flex items-start gap-3 p-2 rounded-xl bg-slate-50 hover:bg-emerald-50 transition"
                >
                  <div className="w-6 h-6 rounded-md bg-[#e6f7e9] text-[var(--text-ink)] font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                      {item.title}
                    </h3>
                    <span className="text-[10px] text-slate-600 dark:text-slate-300 mt-1 inline-block">
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Berita Terkait (Mobile Card List) */}
          <section className="mt-7">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">Berita Terkait</h2>
              <Link
                href="/blog"
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Semua
              </Link>
            </div>
            {relatedError ? (
              <p className="text-xs text-slate-500">Berita terkait belum dapat dimuat.</p>
            ) : (
              <div className="space-y-3">
                {related.slice(0, 4).map((article) => {
                  const tagLabel = getTags(article.keywords)[0] || "Berita";
                  return (
                    <Link
                      key={article.id}
                      href={`/blog/${article.slug}`}
                      className="flex gap-3 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 transition"
                    >
                      {article.image_url ? (
                        <Image
                          src={article.image_url}
                          alt={article.title}
                          width={160}
                          height={160}
                          className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-lg bg-[#e6f7e9] text-[var(--text-ink)] font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                          KK
                        </div>
                      )}
                      <div className="flex flex-col justify-between py-0.5 min-w-0">
                        <span className="text-[10px] font-bold text-[#1b6343] bg-[#e6f7e9] px-2 py-0.5 rounded-full w-max max-w-full truncate">
                          {tagLabel}
                        </span>
                        <h3 className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
                          {article.title}
                        </h3>
                        <span className="text-[10px] text-slate-600 dark:text-slate-300">
                          {formatCompactDate(article.created_at) || "Terbit"} •{" "}
                          {getReadingMinutes(article.excerpt || "")} mnt baca
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>

      {/* ==================== DESKTOP VIEW (lg+) ==================== */}
      <div className="hidden lg:block min-h-screen bg-[#f8faf9] text-slate-800 antialiased">
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col w-full">
            {/* Article Breadcrumb */}
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 py-2 px-3.5 bg-slate-100 rounded-md text-xs text-slate-600 mb-5 overflow-hidden text-ellipsis whitespace-nowrap"
            >
              <Link
                href="/"
                className="flex items-center gap-1 hover:text-[var(--text-ink)] font-medium shrink-0"
              >
                <span className="material-symbols-outlined text-[15px]">home</span>
                <span>Home</span>
              </Link>
              <span className="text-slate-600 dark:text-slate-300" aria-hidden="true">
                &gt;
              </span>
              <Link href="/blog" className="hover:text-[var(--text-ink)] font-medium shrink-0">
                Berita
              </Link>
              <span className="text-slate-600 dark:text-slate-300" aria-hidden="true">
                &gt;
              </span>
              <span className="text-slate-800 font-semibold truncate">{blog.title}</span>
            </nav>

            {/* Article Headline & Header Zone */}
            <header className="mb-8">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight mb-3">
                {blog.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pb-3 border-b border-slate-200">
                <span className="material-symbols-outlined text-[15px] text-slate-600 dark:text-slate-300">
                  schedule
                </span>
                {publishedFull && <time dateTime={blog.created_at}>{publishedFull}</time>}
                <span>· {readingMinutes} menit baca</span>
              </div>
            </header>

            {/* Two-Column Editorial Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* LEFT COLUMN: Main Editorial Content (~68%) */}
              <article className="lg:col-span-8 flex flex-col gap-6">
                {blog.image_url && (
                  <figure className="flex flex-col gap-2 mb-2">
                    <div className="overflow-hidden rounded bg-slate-200 aspect-video relative">
                      <Image
                        src={blog.image_url}
                        alt={blog.title}
                        width={1200}
                        height={675}
                        sizes="66vw"
                        className="w-full h-full object-cover"
                        priority
                      />
                    </div>
                    <figcaption className="text-xs text-slate-500 italic mt-1.5 leading-relaxed">
                      {blog.excerpt || `Dokumentasi liputan: ${blog.title}`}
                    </figcaption>
                  </figure>
                )}

                <BlogArticleTools slug={blog.slug} title={blog.title}>
                  <div className="blog-article-copy flex flex-col gap-4 text-slate-800 text-[15px] leading-relaxed">
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => renderVideoOrParagraph(children, "leading-relaxed"),
                      }}
                    >
                      {blog.content_markdown || ""}
                    </ReactMarkdown>
                  </div>
                </BlogArticleTools>

                {/* Pewarta & Copyright */}
                <div className="mt-6 pt-4 border-t border-slate-200 text-xs text-slate-600 flex flex-col gap-1">
                  <p>
                    Pewarta:{" "}
                    <span className="font-medium text-slate-800">
                      {blog.author || "Tim Redaksi Kampus Kita"}
                    </span>
                  </p>
                  <p className="text-slate-500 font-semibold mt-1">
                    COPYRIGHT © KAMPUS KITA {year}
                  </p>
                </div>

                {/* Bagikan Strip */}
                <div className="mt-4 flex flex-col gap-2">
                  <span className="text-xs font-bold text-slate-700">Bagikan:</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded flex items-center justify-center bg-[#1877F2] text-white hover:opacity-90 font-bold text-sm shadow-sm"
                      title="Bagikan ke Facebook"
                      aria-label="Bagikan ke Facebook"
                    >
                      f
                    </a>
                    <a
                      href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded flex items-center justify-center bg-black text-white hover:opacity-90 font-bold text-xs shadow-sm"
                      title="Bagikan ke X"
                      aria-label="Bagikan ke X"
                    >
                      𝕏
                    </a>
                    <a
                      href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded flex items-center justify-center bg-[#25D366] text-white hover:opacity-90 shadow-sm"
                      title="Bagikan ke WhatsApp"
                      aria-label="Bagikan ke WhatsApp"
                    >
                      <span className="material-symbols-outlined text-[16px]">chat</span>
                    </a>
                    <a
                      href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded flex items-center justify-center bg-[#229ED9] text-white hover:opacity-90 shadow-sm"
                      title="Bagikan ke Telegram"
                      aria-label="Bagikan ke Telegram"
                    >
                      <span className="material-symbols-outlined text-[16px]">send</span>
                    </a>
                    <a
                      href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded flex items-center justify-center bg-[#0A66C2] text-white hover:opacity-90 font-bold text-xs shadow-sm"
                      title="Bagikan ke LinkedIn"
                      aria-label="Bagikan ke LinkedIn"
                    >
                      in
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="h-8 px-2.5 rounded flex items-center gap-1 bg-slate-800 text-white hover:bg-slate-700 text-xs font-medium shadow-sm"
                      title="Salin URL"
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        {copiedUrl ? "check" : "link"}
                      </span>
                      <span>{copiedUrl ? "Tersalin" : "Salin"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="h-8 px-2.5 rounded flex items-center gap-1 bg-slate-800 text-white hover:bg-slate-700 text-xs font-medium shadow-sm"
                      title="Cetak Berita"
                    >
                      <span className="material-symbols-outlined text-[15px]">print</span>
                      <span>Cetak</span>
                    </button>
                  </div>
                </div>

                {/* Topik Terkait */}
                {tags.length > 0 && (
                  <div className="mt-6 flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <span className="material-symbols-outlined text-[16px] text-[var(--text-ink)]">
                        sell
                      </span>
                      <span>Topik Terkait:</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <Link
                          key={tag}
                          href={`/mading?tab=blog&q=${encodeURIComponent(tag)}`}
                          className="px-2.5 py-1 bg-white border border-slate-300 rounded text-xs text-slate-700 hover:border-[#134e35] hover:text-[var(--text-ink)] transition-colors font-medium uppercase"
                        >
                          {tag}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </article>

              {/* RIGHT COLUMN: Sticky Sidebar Widgets (~32%) */}
              <aside
                className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-24"
                aria-label="Berita lainnya"
              >
                {/* Widget 1: Terkini (Numbered 1-5) */}
                <div className="flex flex-col bg-white border-t-2 border-[#134e35] pt-3 px-4 pb-3 rounded-b shadow-sm">
                  <div className="flex items-center justify-between pb-2 mb-1 border-b border-slate-200">
                    <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                      Terkini
                    </h2>
                    <Link
                      href="/blog"
                      className="text-xs font-semibold text-[var(--text-ink)] hover:underline"
                    >
                      Lihat Semua &gt;
                    </Link>
                  </div>
                  {terkiriList.length > 0 ? (
                    <div className="flex flex-col divide-y divide-slate-100">
                      {terkiriList.map((item, idx) => (
                        <Link
                          key={item.id}
                          href={`/blog/${item.slug}`}
                          className="py-2.5 flex items-start gap-2.5 group"
                        >
                          <span className="w-5 h-5 rounded-full bg-[var(--bg-canvas)] text-[var(--text-ink)] font-bold text-[11px] flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:bg-[#134e35] group-hover:text-white transition-colors">
                            {idx + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-xs font-semibold text-slate-800 group-hover:text-[var(--text-ink)] transition-colors line-clamp-2 leading-snug">
                              {item.title}
                            </h3>
                            <span className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 block">
                              {formatRelativeTime(item.created_at)}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 py-3">Belum ada berita terkini.</p>
                  )}
                </div>

                {/* Widget 2: Top News */}
                {topNewsArticle && (
                  <div className="flex flex-col bg-white border-t-2 border-[#134e35] pt-3 px-4 pb-4 rounded-b shadow-sm">
                    <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-200">
                      <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                        Top News
                      </h2>
                    </div>
                    <Link href={`/blog/${topNewsArticle.slug}`} className="flex flex-col gap-2 group">
                      <div className="aspect-video w-full overflow-hidden rounded bg-slate-200 relative">
                        {topNewsArticle.image_url ? (
                          <Image
                            src={topNewsArticle.image_url}
                            alt={topNewsArticle.title}
                            width={640}
                            height={360}
                            sizes="32vw"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full bg-[var(--bg-canvas)] flex items-center justify-center text-[var(--text-ink)] font-extrabold text-lg">
                            KAMPUS KITA
                          </div>
                        )}
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 group-hover:text-[var(--text-ink)] transition-colors leading-snug line-clamp-2">
                        {topNewsArticle.title}
                      </h3>
                      <span className="text-[11px] text-slate-600 dark:text-slate-300">
                        {formatRelativeTime(topNewsArticle.created_at)}
                      </span>
                    </Link>
                  </div>
                )}

                {/* Widget 3: Foto / Galeri Kampus */}
                {galleryArticle && (
                  <div className="flex flex-col bg-white border-t-2 border-[#134e35] pt-3 px-4 pb-4 rounded-b shadow-sm">
                    <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-200">
                      <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                        Foto
                      </h2>
                    </div>
                    <Link
                      href={`/blog/${galleryArticle.slug}`}
                      className="relative aspect-video rounded overflow-hidden group block bg-slate-200"
                    >
                      {galleryArticle.image_url ? (
                        <Image
                          src={galleryArticle.image_url}
                          alt={galleryArticle.title}
                          width={640}
                          height={360}
                          sizes="32vw"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#134e35]" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-3 text-white">
                        <span className="text-[10px] uppercase font-bold text-[#34d399] tracking-wider mb-0.5">
                          Galeri Kampus
                        </span>
                        <h3 className="text-xs font-bold leading-snug line-clamp-2 group-hover:underline">
                          {galleryArticle.title}
                        </h3>
                        <span className="text-[10px] text-slate-300 mt-1">
                          {formatRelativeTime(galleryArticle.created_at)}
                        </span>
                      </div>
                    </Link>
                  </div>
                )}
                {/* Widget 4: Marketplace Kampus */}
                {featuredListings.length > 0 && (
                  <div className="flex flex-col bg-white border-t-2 border-[#134e35] pt-3 px-4 pb-4 rounded-b shadow-sm">
                    <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200">
                      <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                        Marketplace Kampus
                      </h2>
                      <Link href="/jual-beli" className="text-[11px] font-bold text-[#134e35] hover:underline">
                        Jelajahi &gt;
                      </Link>
                    </div>
                    <div className="space-y-3">
                      {featuredListings.map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          className="flex items-center gap-3 group"
                        >
                          <div className="w-16 h-12 rounded bg-slate-100 overflow-hidden shrink-0">
                            {item.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                loading="lazy"
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-xs font-bold text-slate-900 group-hover:text-[#134e35] line-clamp-2 leading-snug">
                              {item.title}
                            </h3>
                            <div className="mt-0.5 flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-[#003622]">{item.priceText}</span>
                              <span className="text-[10px] text-slate-500 truncate">{item.campus}</span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2">
                      <Link
                        href="/jual"
                        className="rounded bg-[#134e35] py-1.5 text-center text-[11px] font-bold text-white hover:bg-[#0b3826]"
                      >
                        + Pasang Iklan
                      </Link>
                      <Link
                        href="/open-po"
                        className="rounded border border-[#134e35] py-1.5 text-center text-[11px] font-bold text-[#134e35] hover:bg-emerald-50"
                      >
                        Cek Open PO
                      </Link>
                    </div>
                  </div>
                )}
              </aside>
            </div>

            {/* BOTTOM SECTION: Full-Width Related Articles Grid */}
            <section
              className="mt-12 pt-6 border-t-2 border-[#134e35] flex flex-col gap-4"
              aria-labelledby="berita-terkait-heading"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <h2
                  id="berita-terkait-heading"
                  className="text-base font-extrabold text-slate-900 uppercase tracking-tight"
                >
                  Berita Terkait
                </h2>
                <Link
                  href="/blog"
                  className="text-xs font-bold text-[var(--text-ink)] hover:underline"
                >
                  Lihat Semua &gt;
                </Link>
              </div>

              {relatedError ? (
                <p className="text-xs text-slate-500 py-4" role="alert">
                  Berita terkait belum dapat dimuat.
                </p>
              ) : related.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                  {related.slice(0, 6).map((article) => (
                    <Link
                      key={article.id}
                      href={`/blog/${article.slug}`}
                      className="flex flex-col gap-2 group"
                    >
                      <div className="aspect-video w-full overflow-hidden rounded bg-slate-200 relative">
                        {article.image_url ? (
                          <Image
                            src={article.image_url}
                            alt={article.title}
                            width={640}
                            height={360}
                            sizes="33vw"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full bg-[var(--bg-canvas)] flex items-center justify-center text-[var(--text-ink)] font-extrabold text-sm">
                            KAMPUS KITA
                          </div>
                        )}
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 group-hover:text-[var(--text-ink)] transition-colors line-clamp-2 leading-snug">
                        {article.title}
                      </h3>
                      <span className="text-[11px] text-slate-600 dark:text-slate-300">
                        {formatShortDateTime(article.created_at) || "Artikel terbit"}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-4">Belum ada berita terkait lainnya.</p>
              )}
            </section>
          </div>
        </main>
      </div>
    </>
  );
}
