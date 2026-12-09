"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, PenSquare, Search } from "lucide-react";

const PAGE_SIZE = 20;

function getTags(article) {
  return String(article?.keywords || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function getUniqueArticles(current, incoming) {
  const knownIds = new Set(current.map((article) => article.id));
  return [...current, ...incoming.filter((article) => !knownIds.has(article.id))];
}

function ArticleThumb({ article, sizes, priority = false }) {
  const tag = getTags(article)[0] || "Kabar Kampus";
  if (!article?.image_url) {
    return (
      <div
        className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#134e35] to-[#082619] text-white"
        role="img"
        aria-label={`Gambar ${article?.title || "artikel"} tidak tersedia`}
      >
        <span className="px-3 text-center text-[11px] font-bold uppercase tracking-wider text-[#e2f0e6]">
          {tag}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={article.image_url}
      alt={article.title}
      fill
      sizes={sizes}
      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      priority={priority}
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}

function SectionHeading({ title, rightHref, rightLabel }) {
  return (
    <div className="mb-4 flex items-end justify-between border-b border-slate-200 pb-2 dark:border-white/10">
      <h2 className="relative text-lg font-black tracking-tight text-slate-900 dark:text-white">
        {title}
        <span className="absolute -bottom-[9px] left-0 h-[3px] w-11 bg-[#134e35] dark:bg-[#34d399]" />
      </h2>
      {rightHref && rightLabel && (
        <Link
          href={rightHref}
          className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-700 hover:text-[#134e35] dark:text-slate-300 dark:hover:text-[#34d399]"
        >
          <span>{rightLabel}</span>
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[10px] text-white dark:bg-white dark:text-slate-900">
            ›
          </span>
        </Link>
      )}
    </div>
  );
}

function SidebarEditorialBlock({ title, articles }) {
  if (!articles.length) return null;
  const top = articles[0];
  const rest = articles.slice(1, 3);

  return (
    <div>
      <SectionHeading title={title} />
      {top && (
        <article className="group relative mb-4 overflow-hidden bg-slate-900">
          <Link href={`/blog/${top.slug}`} className="block">
            <div className="relative aspect-[16/10] w-full">
              <ArticleThumb article={top} sizes="(max-width: 1024px) 100vw, 30vw" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            </div>
            <div className="absolute inset-x-0 bottom-0 p-3.5">
              <span className="inline-block bg-[#134e35] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                {getTags(top)[0] || "Tulisan"}
              </span>
              <h3 className="mt-1.5 line-clamp-3 font-serif text-base font-bold leading-snug text-white group-hover:text-[#ceeb7a]">
                {top.title}
              </h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-white/80">
                {top.author && <span>By {top.author}</span>}
                {formatDate(top.created_at) && <span>• {formatDate(top.created_at)}</span>}
              </div>
            </div>
          </Link>
        </article>
      )}

      <div className="divide-y divide-slate-200 dark:divide-white/10">
        {rest.map((article) => (
          <article key={article.id} className="group flex items-start justify-between gap-3 py-3 first:pt-0">
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#134e35] dark:text-[#34d399]">
                {getTags(article)[0] || "Tulisan"}
              </span>
              <h3 className="mt-0.5 line-clamp-3 font-serif text-[13px] font-bold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399]">
                <Link href={`/blog/${article.slug}`}>{article.title}</Link>
              </h3>
              <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                {formatDate(article.created_at)}
              </span>
            </div>
            <Link
              href={`/blog/${article.slug}`}
              className="relative h-16 w-24 shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-800"
              aria-label={article.title}
            >
              <ArticleThumb article={article} sizes="96px" />
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function BlogListing({
  initialArticles = [],
  initialTotal = 0,
  initialError = "",
}) {
  const [articles, setArticles] = useState(initialArticles);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialArticles.length ? 1 : 0);
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [tickerIndex, setTickerIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  const tags = useMemo(() => {
    const counts = new Map();
    for (const article of articles) {
      for (const tag of getTags(article)) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return [...counts]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "id"))
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id");
    return articles
      .filter((article) => {
        const articleTags = getTags(article);
        if (selectedTag && !articleTags.includes(selectedTag)) return false;
        if (!normalizedQuery) return true;
        return [
          article.title,
          article.author,
          article.excerpt,
          article.content_markdown,
          article.keywords,
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("id")
          .includes(normalizedQuery);
      })
      .sort(
        (left, right) =>
          new Date(right.created_at || 0).getTime() - new Date(left.created_at || 0).getTime()
      );
  }, [articles, query, selectedTag]);

  const tickerItems = articles.slice(0, 6);
  const activeTicker = tickerItems[tickerIndex % Math.max(tickerItems.length, 1)] || null;

  const hasFilter = Boolean(query.trim() || selectedTag);

  // Alokasi slot mengikuti urutan blok suarausu.or.id
  const leadStory = !hasFilter ? filteredArticles[0] || null : null;
  const subHeroThree = !hasFilter ? filteredArticles.slice(1, 4) : [];
  const leftFeedList = !hasFilter ? filteredArticles.slice(4, 8) : [];
  const latestPostsGrid = hasFilter ? filteredArticles : filteredArticles.slice(8);
  const displayLatestPosts = latestPostsGrid.length > 0 ? latestPostsGrid : filteredArticles;

  const popularSorted = useMemo(() => {
    return [...articles].sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
  }, [articles]);
  const highlightsList = popularSorted.slice(0, 3);
  const moreNewsList = popularSorted.slice(3, 6).length ? popularSorted.slice(3, 6) : popularSorted.slice(0, 3);

  const hasMore = articles.length < total;

  async function loadArticles() {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const nextPage = page + 1;
      const response = await fetch(`/api/blog?page=${nextPage}&limit=${PAGE_SIZE}`, {
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true || !Array.isArray(result.blogs)) {
        throw new Error(result.error || "Berita berikutnya belum dapat dimuat.");
      }
      setArticles((current) => getUniqueArticles(current, result.blogs));
      setPage(nextPage);
      setTotal(Number(result.total) || 0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Berita berikutnya belum dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }

  async function retryFirstPage() {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/blog?page=1&limit=${PAGE_SIZE}`, { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true || !Array.isArray(result.blogs)) {
        throw new Error(result.error || "Berita belum dapat dimuat.");
      }
      setArticles(result.blogs);
      setPage(1);
      setTotal(Number(result.total) || 0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Berita belum dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white pb-24 text-slate-900 dark:bg-[#09130e] dark:text-slate-100 md:pb-14">
      {/* ── SUB-MENU RUBRIK + CARI + KIRIM TULISAN ── */}
      <div className="border-b border-slate-200 bg-white dark:border-white/10 dark:bg-[#0e1b14]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <nav
            aria-label="Rubrik berita"
            className="flex min-w-0 flex-1 items-center gap-4 overflow-x-auto [scrollbar-width:none]"
          >
            <button
              type="button"
              onClick={() => setSelectedTag("")}
              className={`shrink-0 py-1 text-xs font-extrabold transition-colors ${
                !selectedTag
                  ? "text-[#134e35] underline decoration-2 underline-offset-4 dark:text-[#34d399]"
                  : "text-slate-700 hover:text-[#134e35] dark:text-slate-300"
              }`}
            >
              Semua
            </button>
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag((cur) => (cur === tag ? "" : tag))}
                className={`shrink-0 py-1 text-xs font-extrabold transition-colors ${
                  selectedTag === tag
                    ? "text-[#134e35] underline decoration-2 underline-offset-4 dark:text-[#34d399]"
                    : "text-slate-700 hover:text-[#134e35] dark:text-slate-300"
                }`}
              >
                {tag}
              </button>
            ))}
          </nav>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-52 sm:flex-initial">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="blog-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari berita…"
                aria-label="Cari berita"
                className="w-full rounded border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2 text-xs text-slate-900 outline-none focus:border-[#134e35] focus:bg-white dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
            </div>
            <Link
              href="/dashboard?tab=blog"
              className="inline-flex shrink-0 items-center gap-1 rounded bg-[#134e35] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0b3826]"
            >
              <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sm:hidden">Tulis</span>
              <span className="hidden sm:inline">Kirim Tulisan</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── TOP NEWS TICKER BAR (PERSIS SCREENSHOT 1 SUARA USU) ── */}
      {activeTicker && (
        <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="shrink-0 bg-[#003622] px-2.5 py-1 text-[11px] font-black tracking-wide text-white dark:bg-[#134e35]">
                Top News
              </span>
              <div className="flex min-w-0 items-center gap-2 truncate text-xs">
                <Link
                  href={`/blog/${activeTicker.slug}`}
                  className="truncate font-semibold text-slate-800 hover:text-[#134e35] dark:text-slate-100 dark:hover:text-[#34d399]"
                >
                  {activeTicker.title}
                </Link>
                {formatDate(activeTicker.created_at) && (
                  <span className="hidden shrink-0 text-slate-500 dark:text-slate-400 sm:inline">
                    {formatDate(activeTicker.created_at)}
                  </span>
                )}
              </div>
            </div>

            {tickerItems.length > 1 && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label="Berita terkini sebelumnya"
                  onClick={() =>
                    setTickerIndex((i) => (i - 1 + tickerItems.length) % tickerItems.length)
                  }
                  className="flex h-6 w-6 items-center justify-center border border-slate-200 text-slate-600 hover:border-[#134e35] hover:text-[#134e35] dark:border-white/15 dark:text-slate-300"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Berita terkini berikutnya"
                  onClick={() => setTickerIndex((i) => (i + 1) % tickerItems.length)}
                  className="flex h-6 w-6 items-center justify-center border border-slate-200 text-slate-600 hover:border-[#134e35] hover:text-[#134e35] dark:border-white/15 dark:text-slate-300"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-red-200 bg-red-50 p-4 text-xs text-red-900 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200"
          >
            <div>
              <strong className="block font-bold">Berita belum dapat dimuat</strong>
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={articles.length ? loadArticles : retryFirstPage}
              disabled={loading}
              className="rounded bg-red-700 px-4 py-1.5 font-bold text-white hover:bg-red-800 disabled:opacity-50"
            >
              {loading ? "Memuat..." : "Coba lagi"}
            </button>
          </div>
        )}

        {!articles.length && !error && (
          <div className="border border-slate-200 bg-slate-50 p-10 text-center dark:border-white/10 dark:bg-white/5">
            <h1 className="text-base font-extrabold text-slate-900 dark:text-white">
              Belum ada artikel terbit
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Artikel akan tampil di sini setelah diterbitkan melalui Ruang Penulis.
            </p>
            <Link
              href="/dashboard?tab=blog"
              className="mt-4 inline-flex items-center gap-1.5 rounded bg-[#134e35] px-5 py-2 text-xs font-bold text-white"
            >
              Buka Ruang Penulis
            </Link>
          </div>
        )}

        {articles.length > 0 && !filteredArticles.length && (
          <div className="border border-slate-200 bg-slate-50 p-10 text-center dark:border-white/10 dark:bg-white/5">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Tidak ada berita yang cocok
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ubah kata pencarian atau pilih rubrik lain.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedTag("");
              }}
              className="mt-4 rounded bg-[#134e35] px-5 py-2 text-xs font-bold text-white"
            >
              Reset Filter
            </button>
          </div>
        )}

        {/* ── MAIN 8 + 4 EDITORIAL LAYOUT (PERSIS SCREENSHOT 1 & 2 SUARA USU) ── */}
        {!hasFilter && leadStory && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* LEFT 8 COLS: LEAD BOX + 3-COL GRID + HORIZONTAL NEWS LIST */}
            <div className="space-y-8 lg:col-span-8">
              {/* Top Lead Story Box (Foto di atas pada mobile, Kanan 60% pada desktop) */}
              <article className="group grid grid-cols-1 border border-slate-200 bg-white dark:border-white/10 dark:bg-[#0f1e15] sm:grid-cols-12">
                <div className="order-2 flex flex-col justify-center p-4 sm:order-1 sm:col-span-5 sm:p-5">
                  <span className="inline-block w-fit bg-[#134e35] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                    {getTags(leadStory)[0] || "Kabar Kampus"}
                  </span>
                  <h1 className="mt-2.5 font-serif text-lg font-bold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399] sm:mt-3 sm:text-2xl">
                    <Link href={`/blog/${leadStory.slug}`}>{leadStory.title}</Link>
                  </h1>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 sm:mt-3">
                    {leadStory.author && (
                      <span>
                        By <strong className="text-slate-700 dark:text-slate-200">{leadStory.author}</strong>
                      </span>
                    )}
                    {formatDate(leadStory.created_at) && <span>• {formatDate(leadStory.created_at)}</span>}
                  </div>
                </div>
                <Link
                  href={`/blog/${leadStory.slug}`}
                  className="order-1 relative block aspect-[16/10] w-full overflow-hidden sm:order-2 sm:col-span-7 sm:aspect-auto sm:min-h-[260px]"
                >
                  <ArticleThumb
                    article={leadStory}
                    priority
                    sizes="(max-width: 768px) 100vw, 45vw"
                  />
                </Link>
              </article>

              {/* 3-Column Grid on desktop, compact horizontal cards on mobile */}
              {subHeroThree.length > 0 && (
                <div className="grid grid-cols-1 divide-y divide-slate-200 border-y border-slate-200 dark:divide-white/10 dark:border-white/10 sm:grid-cols-3 sm:gap-5 sm:divide-y-0 sm:border-y-0">
                  {subHeroThree.map((article) => (
                    <article key={article.id} className="group flex items-start gap-3 py-3 sm:block sm:py-0">
                      <Link
                        href={`/blog/${article.slug}`}
                        className="relative block aspect-[4/3] w-28 shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-800 sm:w-full"
                      >
                        <ArticleThumb
                          article={article}
                          sizes="(max-width: 640px) 112px, 25vw"
                        />
                        <span className="hidden sm:inline-block absolute bottom-2 left-2 bg-[#134e35] px-2 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-white">
                          {getTags(article)[0] || "Kabar Kampus"}
                        </span>
                      </Link>
                      <div className="min-w-0 flex-1">
                        <span className="inline-block bg-[#134e35] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white sm:hidden">
                          {getTags(article)[0] || "Kabar Kampus"}
                        </span>
                        <h2 className="mt-1 line-clamp-3 font-serif text-sm font-bold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399] sm:mt-2.5 sm:text-[15px]">
                          <Link href={`/blog/${article.slug}`}>{article.title}</Link>
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 sm:mt-1.5 sm:text-[11px]">
                          {article.author && <span className="truncate max-w-[140px]">By {article.author}</span>}
                          {formatDate(article.created_at) && <span>• {formatDate(article.created_at)}</span>}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {/* Horizontal List Rows (Compact side-by-side on mobile & desktop) */}
              {leftFeedList.length > 0 && (
                <div className="divide-y divide-slate-200 border-t border-slate-200 dark:divide-white/10 dark:border-white/10">
                  {leftFeedList.map((article) => (
                    <article
                      key={article.id}
                      className="group flex items-start gap-3 py-3.5 sm:grid sm:grid-cols-12 sm:items-center sm:gap-4 sm:py-5"
                    >
                      <Link
                        href={`/blog/${article.slug}`}
                        className="relative block aspect-[16/10] w-28 shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-800 sm:col-span-5 sm:w-full"
                      >
                        <ArticleThumb
                          article={article}
                          sizes="(max-width: 640px) 112px, 30vw"
                        />
                      </Link>
                      <div className="min-w-0 flex-1 sm:col-span-7">
                        <span className="inline-block bg-[#134e35] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white sm:px-2.5 sm:text-[10px]">
                          {getTags(article)[0] || "Tulisan"}
                        </span>
                        <h3 className="mt-1 line-clamp-2 font-serif text-sm font-bold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399] sm:mt-2 sm:text-lg">
                          <Link href={`/blog/${article.slug}`}>{article.title}</Link>
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 sm:mt-2 sm:text-[11px]">
                          {article.author && <span className="truncate max-w-[140px]">By {article.author}</span>}
                          {formatDate(article.created_at) && <span>• {formatDate(article.created_at)}</span>}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT 4 COLS SIDEBAR: HIGHLIGHTS + COMMUNITY TILES + MORE NEWS */}
            <aside className="space-y-8 lg:col-span-4" aria-label="Sidebar berita">
              <SidebarEditorialBlock title="Highlights" articles={highlightsList} />

              {/* 2-Column Community / Kanal Links (Branding Kampus Kita) */}
              <div className="grid grid-cols-2 gap-1.5 text-xs font-extrabold text-white">
                <a
                  href="https://www.whatsapp.com/channel/0029Vb6tc2BKLaHfF2UFeO1h"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between bg-[#134e35] px-3 py-2.5 hover:bg-[#0d3b27]"
                >
                  <span>Saluran WA</span>
                  <span className="text-[10px] font-bold text-[#ceeb7a]">Gabung</span>
                </a>
                <Link
                  href="/menfess"
                  className="flex items-center justify-between bg-[#0f172a] px-3 py-2.5 hover:bg-slate-800"
                >
                  <span>Menfess</span>
                  <span className="text-[10px] font-bold text-slate-300">Anonim</span>
                </Link>
                <Link
                  href="/dashboard?tab=blog"
                  className="flex items-center justify-between bg-[#065f46] px-3 py-2.5 hover:bg-[#047857]"
                >
                  <span>Ruang Penulis</span>
                  <span className="text-[10px] font-bold text-emerald-200">Tulis</span>
                </Link>
                <Link
                  href="/jual-beli"
                  className="flex items-center justify-between bg-[#1e3a8a] px-3 py-2.5 hover:bg-[#1e40af]"
                >
                  <span>Jual Beli</span>
                  <span className="text-[10px] font-bold text-blue-200">Pasar</span>
                </Link>
              </div>

              <SidebarEditorialBlock title="More News" articles={moreNewsList} />
            </aside>
          </div>
        )}

        {/* ── FULL-WIDTH "LATEST POSTS" 4-COLUMN GRID (PERSIS SCREENSHOT 3 SUARA USU) ── */}
        {filteredArticles.length > 0 && (
          <section aria-label="Latest Posts" className="mt-10 border-t border-slate-200 pt-7 dark:border-white/10">
            <SectionHeading
              title={
                selectedTag
                  ? `Rubrik: ${selectedTag}`
                  : query.trim()
                    ? `Hasil Pencarian: "${query.trim()}"`
                    : "Latest Posts"
              }
              rightHref="/dashboard?tab=blog"
              rightLabel="Kirim Tulisan"
            />

            <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 sm:gap-y-7 lg:grid-cols-4">
              {displayLatestPosts.map((article) => (
                <article key={article.id} className="group">
                  <Link
                    href={`/blog/${article.slug}`}
                    className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800"
                  >
                    <ArticleThumb
                      article={article}
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                    />
                    <span className="absolute bottom-1.5 left-1.5 bg-[#134e35] px-1.5 py-0.5 text-[8.5px] font-black uppercase tracking-wider text-white sm:bottom-2 sm:left-2 sm:px-2 sm:text-[9.5px]">
                      {getTags(article)[0] || "Kabar Kampus"}
                    </span>
                  </Link>
                  <h3 className="mt-2 line-clamp-3 font-serif text-[13px] font-bold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399] sm:mt-2.5 sm:text-[15px]">
                    <Link href={`/blog/${article.slug}`}>{article.title}</Link>
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 sm:mt-1.5 sm:gap-1.5 sm:text-[11px]">
                    {article.author && <span className="truncate max-w-[110px] sm:max-w-none">By {article.author}</span>}
                    {formatDate(article.created_at) && <span>• {formatDate(article.created_at)}</span>}
                  </div>
                </article>
              ))}
            </div>

            {hasMore && (
              <div className="mt-8 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={loadArticles}
                  disabled={loading}
                  className="bg-[#134e35] px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition-colors hover:bg-[#0b3826] disabled:opacity-50"
                >
                  {loading ? "Memuat..." : "Find More"}
                </button>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {articles.length} dari {total} artikel
                </span>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
