"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flame,
  PenSquare,
  Search,
  Sparkles,
} from "lucide-react";

const PAGE_SIZE = 20;

function getExcerpt(article, maxLen = 155) {
  const source = article?.excerpt || article?.content_markdown || "";
  return source
    .replace(/#{1,6}\s/g, "")
    .replace(/[*_`~\[\]()]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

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
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatViews(value) {
  if (value === null || value === undefined || value === "") return null;
  const views = Number(value);
  if (!Number.isFinite(views) || views <= 0) return null;
  return new Intl.NumberFormat("id-ID", {
    notation: views >= 1000 ? "compact" : "standard",
  }).format(views);
}

function estimateReadMins(article) {
  const words = String(article?.content_markdown || article?.excerpt || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

function getUniqueArticles(current, incoming) {
  const knownIds = new Set(current.map((article) => article.id));
  return [...current, ...incoming.filter((article) => !knownIds.has(article.id))];
}

function EditorialThumb({ article, sizes, priority = false, className = "" }) {
  const tag = getTags(article)[0] || "Kabar Kampus";
  if (!article?.image_url) {
    return (
      <div
        className={`relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#134e35] via-[#0d3a27] to-[#082418] text-white/90 ${className}`}
        role="img"
        aria-label={`Gambar ${article?.title || "artikel"} tidak tersedia`}
      >
        <span className="px-3 text-center text-xs font-extrabold uppercase tracking-wider text-emerald-100">
          {tag}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full overflow-hidden bg-slate-100 dark:bg-slate-800 ${className}`}>
      <Image
        src={article.image_url}
        alt={article.title}
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-500 group-hover:scale-105"
        priority={priority}
        fetchPriority={priority ? "high" : "auto"}
      />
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
  const [sortBy, setSortBy] = useState("newest");
  const [featuredIndex, setFeaturedIndex] = useState(0);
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
    const matching = articles.filter((article) => {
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
    });

    return matching.sort((left, right) => {
      if (sortBy === "popular") {
        return Number(right.views || 0) - Number(left.views || 0);
      }
      return new Date(right.created_at || 0).getTime() - new Date(left.created_at || 0).getTime();
    });
  }, [articles, query, selectedTag, sortBy]);

  const hasFilter = Boolean(query.trim() || selectedTag);
  const heroPool = filteredArticles.slice(0, 3);
  const activeHeroIndex = heroPool.length ? featuredIndex % heroPool.length : 0;
  const heroMain = heroPool[activeHeroIndex] || null;
  const heroSide = hasFilter
    ? []
    : filteredArticles.filter((a) => a.id !== heroMain?.id).slice(0, 3);
  const sideIds = new Set([heroMain?.id, ...heroSide.map((a) => a.id)].filter(Boolean));
  const remaining = hasFilter
    ? filteredArticles
    : filteredArticles.filter((a) => !sideIds.has(a.id));

  const highlightStrip = hasFilter ? [] : remaining.slice(0, 4);
  const feedArticles = hasFilter ? remaining : remaining.slice(4);

  const popularArticles = useMemo(() => {
    const withViews = [...articles].sort(
      (a, b) => Number(b.views || 0) - Number(a.views || 0)
    );
    return withViews.slice(0, 5);
  }, [articles]);

  const tickerArticle = articles[0] || null;
  const hasMore = articles.length < total;
  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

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
    <div className="min-h-screen bg-[#f7faf8] pb-24 text-slate-900 dark:bg-[#09130e] dark:text-slate-100 md:pb-12">
      {/* ── EDITORIAL BREAKING TICKER + DATE BAR (SUARA USU STYLE) ── */}
      <div className="border-b border-[#e2f0e6] bg-white dark:border-white/10 dark:bg-[#0e1b14]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#134e35] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
              <Flame className="h-3 w-3 text-[#ceeb7a]" aria-hidden="true" />
              Terkini
            </span>
            {tickerArticle ? (
              <Link
                href={`/blog/${tickerArticle.slug}`}
                className="truncate text-xs font-semibold text-slate-700 hover:text-[#134e35] dark:text-slate-200 dark:hover:text-[#34d399]"
              >
                {tickerArticle.title}
              </Link>
            ) : (
              <span className="truncate text-xs text-slate-500">
                Portal berita, opini, &amp; aktivitas mahasiswa Kampus Kita
              </span>
            )}
          </div>

          <div className="hidden items-center gap-3 text-[11px] font-medium text-slate-500 dark:text-slate-400 md:flex">
            <span>{todayLabel}</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <Link
              href="/menfess"
              className="font-semibold text-[#134e35] hover:underline dark:text-[#34d399]"
            >
              Menfess
            </Link>
            <Link
              href="/dashboard?tab=blog"
              className="inline-flex items-center gap-1 rounded-full bg-[#e2f0e6] px-2.5 py-0.5 font-bold text-[#134e35] hover:bg-[#cde5d4] dark:bg-emerald-950 dark:text-emerald-300"
            >
              <PenSquare className="h-3 w-3" aria-hidden="true" />
              Kirim Tulisan
            </Link>
          </div>
        </div>
      </div>

      {/* ── PORTAL MASTHEAD + RUBRIK NAV + SEARCH ── */}
      <header className="border-b border-[#e2f0e6] bg-white/95 dark:border-white/10 dark:bg-[#0f1e15]/95">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-5 w-1.5 rounded-full bg-[#134e35] dark:bg-[#34d399]" />
                <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#134e35] dark:text-[#34d399]">
                  Media Interaksi Insan Kampus
                </span>
              </div>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-[#003622] dark:text-white sm:text-3xl">
                Berita &amp; Wacana <span className="text-[#134e35] dark:text-[#34d399]">Kampus Kita</span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-64 sm:flex-none">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="blog-search-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari berita, opini, penulis…"
                  aria-label="Cari berita"
                  className="w-full rounded-full border border-[#d7e8dc] bg-[#f7faf8] py-2 pl-9 pr-3.5 text-xs text-slate-900 outline-none focus:border-[#134e35] focus:bg-white focus:ring-2 focus:ring-[#134e35]/15 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-[#34d399]"
                />
              </div>

              <select
                id="blog-sort-select"
                aria-label="Urutkan berita"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-full border border-[#d7e8dc] bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-[#134e35] dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
              >
                <option value="newest">Terbaru</option>
                <option value="popular">Terpopuler</option>
              </select>

              <Link
                href="/dashboard?tab=blog"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#134e35] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0b3826] md:hidden"
              >
                <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Tulis
              </Link>
            </div>
          </div>

          {/* Rubrik / Category Strip */}
          <nav
            aria-label="Rubrik berita"
            className="mt-3.5 flex items-center gap-1.5 overflow-x-auto border-t border-[#eef5f0] pt-3 [scrollbar-width:none] dark:border-white/10"
          >
            <button
              type="button"
              onClick={() => setSelectedTag("")}
              className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                !selectedTag
                  ? "bg-[#134e35] text-white"
                  : "bg-[#eef5f0] text-slate-700 hover:bg-[#dcebe1] dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
              }`}
            >
              Semua Rubrik
            </button>
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag((cur) => (cur === tag ? "" : tag))}
                className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                  selectedTag === tag
                    ? "bg-[#134e35] text-white"
                    : "bg-[#eef5f0] text-slate-700 hover:bg-[#dcebe1] dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
                }`}
              >
                {tag}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-900 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200"
          >
            <div>
              <strong className="block font-bold">Berita belum dapat dimuat</strong>
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={articles.length ? loadArticles : retryFirstPage}
              disabled={loading}
              className="rounded-full bg-red-700 px-4 py-1.5 font-bold text-white hover:bg-red-800 disabled:opacity-50"
            >
              {loading ? "Memuat..." : "Coba lagi"}
            </button>
          </div>
        )}

        {!articles.length && !error && (
          <div className="rounded-2xl border border-[#e2f0e6] bg-white p-10 text-center dark:border-white/10 dark:bg-[#0f1e15]">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Belum ada artikel terbit
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Artikel akan tampil di sini setelah diterbitkan melalui Ruang Penulis.
            </p>
            <Link
              href="/dashboard?tab=blog"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#134e35] px-5 py-2 text-xs font-bold text-white hover:bg-[#0b3826]"
            >
              Buka Ruang Penulis
            </Link>
          </div>
        )}

        {articles.length > 0 && !filteredArticles.length && (
          <div className="rounded-2xl border border-[#e2f0e6] bg-white p-10 text-center dark:border-white/10 dark:bg-[#0f1e15]">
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
              className="mt-4 rounded-full bg-[#134e35] px-5 py-2 text-xs font-bold text-white hover:bg-[#0b3826]"
            >
              Reset Filter
            </button>
          </div>
        )}

        {/* ── SECTION 1: HERO HEADLINE MAGAZINE GRID (SUARA USU 1 + 3) ── */}
        {!hasFilter && heroMain && (
          <section aria-label="Headline utama" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Main Featured Headline (7 cols) */}
            <div className="lg:col-span-7">
              <article className="group relative overflow-hidden rounded-2xl border border-[#e2f0e6] bg-[#091f15] shadow-sm dark:border-white/10">
                <Link href={`/blog/${heroMain.slug}`} className="block">
                  <div className="relative aspect-[16/10] w-full">
                    <EditorialThumb
                      article={heroMain}
                      priority
                      sizes="(max-width: 1024px) 100vw, 58vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#134e35] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                        {getTags(heroMain)[0] || "Utama"}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/80">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {estimateReadMins(heroMain)} mnt baca
                      </span>
                    </div>

                    <h2 className="line-clamp-2 text-lg font-black leading-snug text-white group-hover:text-[#ceeb7a] sm:text-2xl">
                      {heroMain.title}
                    </h2>

                    <p className="mt-1.5 hidden line-clamp-2 text-xs text-white/80 sm:block">
                      {getExcerpt(heroMain, 160)}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-white/75">
                      {heroMain.author && <span className="font-bold text-white">{heroMain.author}</span>}
                      {formatDate(heroMain.created_at) && (
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" aria-hidden="true" />
                          {formatDate(heroMain.created_at)}
                        </span>
                      )}
                      {formatViews(heroMain.views) && (
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          {formatViews(heroMain.views)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                {heroPool.length > 1 && (
                  <div className="absolute right-3 top-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Headline sebelumnya"
                      onClick={() =>
                        setFeaturedIndex((i) => (i - 1 + heroPool.length) % heroPool.length)
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs hover:bg-[#134e35]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Headline berikutnya"
                      onClick={() => setFeaturedIndex((i) => (i + 1) % heroPool.length)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs hover:bg-[#134e35]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </article>
            </div>

            {/* Right Column: 3 Secondary Editorial Cards (5 cols) */}
            <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
              <div className="flex items-center justify-between border-b-2 border-[#134e35] pb-1.5 dark:border-[#34d399]">
                <h2 className="text-xs font-black uppercase tracking-wider text-[#003622] dark:text-white">
                  Pilihan Redaksi
                </h2>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Sorotan Kampus
                </span>
              </div>

              {heroSide.map((article) => (
                <article
                  key={article.id}
                  className="group flex gap-3.5 rounded-2xl border border-[#e2f0e6] bg-white p-2.5 transition-colors hover:border-[#134e35]/40 dark:border-white/10 dark:bg-[#0f1e15]"
                >
                  <Link
                    href={`/blog/${article.slug}`}
                    className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xl sm:w-32"
                  >
                    <EditorialThumb
                      article={article}
                      sizes="(max-width: 640px) 112px, 128px"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <span className="mb-1 inline-block w-fit rounded bg-[#e2f0e6] px-2 py-0.5 text-[10px] font-bold text-[#134e35] dark:bg-emerald-950 dark:text-emerald-300">
                      {getTags(article)[0] || "Kabar Kampus"}
                    </span>
                    <h3 className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399]">
                      <Link href={`/blog/${article.slug}`}>{article.title}</Link>
                    </h3>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {article.author && <span className="truncate font-semibold">{article.author}</span>}
                      {formatDate(article.created_at) && <span>• {formatDate(article.created_at)}</span>}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ── SECTION 2: 4-COLUMN EDITORIAL STRIP (SUARA USU CGRID) ── */}
        {highlightStrip.length > 0 && (
          <section aria-label="Sorotan dan tulisan" className="mt-8">
            <div className="mb-4 flex items-center justify-between border-b-2 border-[#134e35] pb-2 dark:border-[#34d399]">
              <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-[#003622] dark:text-white">
                <Sparkles className="h-4 w-4 text-[#134e35] dark:text-[#34d399]" aria-hidden="true" />
                Sorotan &amp; Tulisan
              </h2>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Lintas Kampus
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {highlightStrip.map((article) => (
                <article
                  key={article.id}
                  className="group overflow-hidden rounded-2xl border border-[#e2f0e6] bg-white transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-[#0f1e15]"
                >
                  <Link href={`/blog/${article.slug}`} className="relative block aspect-[16/10] w-full">
                    <EditorialThumb
                      article={article}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                    <span className="absolute left-2.5 top-2.5 rounded bg-[#134e35]/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                      {getTags(article)[0] || "Berita"}
                    </span>
                  </Link>
                  <div className="p-3.5">
                    <h3 className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399]">
                      <Link href={`/blog/${article.slug}`}>{article.title}</Link>
                    </h3>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{formatDate(article.created_at) || "Terbaru"}</span>
                      {formatViews(article.views) && <span>{formatViews(article.views)} dibaca</span>}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ── SECTION 3: MAIN NEWS FEED (8 COLS) + TERPOPULER SIDEBAR (4 COLS) ── */}
        {filteredArticles.length > 0 && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Feed (8 cols) */}
            <section className="lg:col-span-8" aria-label="Daftar berita terbaru">
              <div className="mb-4 flex items-center justify-between border-b-2 border-[#134e35] pb-2 dark:border-[#34d399]">
                <h2 className="text-sm font-black uppercase tracking-wider text-[#003622] dark:text-white">
                  {selectedTag
                    ? `Rubrik: ${selectedTag}`
                    : query.trim()
                      ? `Hasil Pencarian: "${query.trim()}"`
                      : "Berita Terbaru"}
                </h2>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {filteredArticles.length} artikel
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {(feedArticles.length > 0 ? feedArticles : filteredArticles).map((article) => {
                  const excerpt = getExcerpt(article, 130);
                  const tag = getTags(article)[0];
                  return (
                    <article
                      key={article.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-[#e2f0e6] bg-white transition-all hover:border-[#134e35]/40 hover:shadow-sm dark:border-white/10 dark:bg-[#0f1e15]"
                    >
                      <Link href={`/blog/${article.slug}`} className="relative block aspect-[16/9] w-full">
                        <EditorialThumb
                          article={article}
                          sizes="(max-width: 640px) 100vw, 33vw"
                        />
                        {tag && (
                          <span className="absolute left-3 top-3 rounded bg-[#134e35]/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                            {tag}
                          </span>
                        )}
                      </Link>
                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="line-clamp-2 text-base font-extrabold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399]">
                          <Link href={`/blog/${article.slug}`}>{article.title}</Link>
                        </h3>
                        {excerpt && (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {excerpt}
                          </p>
                        )}
                        <div className="mt-auto flex flex-wrap items-center gap-3 pt-3 text-[11px] text-slate-500 dark:text-slate-400">
                          {article.author && <span className="font-bold text-slate-700 dark:text-slate-200">{article.author}</span>}
                          {formatDate(article.created_at) && (
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="h-3 w-3" aria-hidden="true" />
                              {formatDate(article.created_at)}
                            </span>
                          )}
                          {formatViews(article.views) && (
                            <span className="inline-flex items-center gap-1">
                              <Eye className="h-3 w-3" aria-hidden="true" />
                              {formatViews(article.views)}
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {hasMore && (
                <div className="mt-6 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={loadArticles}
                    disabled={loading}
                    className="rounded-full bg-[#134e35] px-6 py-2.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#0b3826] disabled:opacity-50"
                  >
                    {loading ? "Memuat berita..." : "Lihat Berita Lainnya"}
                  </button>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Menampilkan {articles.length} dari {total} artikel
                  </span>
                </div>
              )}
            </section>

            {/* Right Sidebar (4 cols) */}
            <aside className="space-y-6 lg:col-span-4" aria-label="Sidebar editorial">
              {/* Terpopuler Numbered List (Suara USU style) */}
              {popularArticles.length > 0 && (
                <div className="rounded-2xl border border-[#e2f0e6] bg-white p-4 dark:border-white/10 dark:bg-[#0f1e15]">
                  <div className="mb-3 flex items-center justify-between border-b-2 border-[#134e35] pb-2 dark:border-[#34d399]">
                    <h2 className="text-xs font-black uppercase tracking-wider text-[#003622] dark:text-white">
                      Terpopuler
                    </h2>
                    <Flame className="h-4 w-4 text-[#134e35] dark:text-[#34d399]" aria-hidden="true" />
                  </div>
                  <ol className="divide-y divide-[#eef5f0] dark:divide-white/10">
                    {popularArticles.map((article, idx) => (
                      <li key={article.id} className="group flex items-start gap-3 py-3 first:pt-1 last:pb-1">
                        <span className="w-6 shrink-0 text-lg font-black leading-none text-[#134e35]/35 group-hover:text-[#134e35] dark:text-[#34d399]/40 dark:group-hover:text-[#34d399]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="line-clamp-2 text-xs font-extrabold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399]">
                            <Link href={`/blog/${article.slug}`}>{article.title}</Link>
                          </h3>
                          <div className="mt-1 flex items-center gap-2 text-[10.5px] text-slate-500 dark:text-slate-400">
                            {formatDate(article.created_at) && <span>{formatDate(article.created_at)}</span>}
                            {formatViews(article.views) && <span>• {formatViews(article.views)} dibaca</span>}
                          </div>
                        </div>
                        <Link
                          href={`/blog/${article.slug}`}
                          className="relative h-14 w-16 shrink-0 overflow-hidden rounded-lg"
                          aria-label={article.title}
                        >
                          <EditorialThumb article={article} sizes="64px" />
                        </Link>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Rubrik / Tag Cloud */}
              {tags.length > 0 && (
                <div className="rounded-2xl border border-[#e2f0e6] bg-white p-4 dark:border-white/10 dark:bg-[#0f1e15]">
                  <h2 className="mb-3 border-b-2 border-[#134e35] pb-2 text-xs font-black uppercase tracking-wider text-[#003622] dark:text-white dark:border-[#34d399]">
                    Rubrik &amp; Topik
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag((cur) => (cur === tag ? "" : tag))}
                        className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                          selectedTag === tag
                            ? "bg-[#134e35] text-white"
                            : "bg-[#eef5f0] text-slate-700 hover:bg-[#dcebe1] dark:bg-white/10 dark:text-slate-200"
                        }`}
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Kirim Tulisan CTA */}
              <div className="rounded-2xl bg-gradient-to-br from-[#134e35] to-[#082c1d] p-5 text-white shadow-sm">
                <span className="inline-block rounded bg-white/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#ceeb7a]">
                  Citizen Journalism
                </span>
                <h2 className="mt-2 text-base font-black leading-snug">
                  Punya liputan, opini, atau kabar kampus?
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/90">
                  Kirim tulisanmu lewat Ruang Penulis untuk ditinjau redaksi dan dibaca mahasiswa lintas kampus.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href="/dashboard?tab=blog"
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#134e35] hover:bg-[#e2f0e6]"
                  >
                    <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    Buka Ruang Penulis
                  </Link>
                  <Link
                    href="/menfess"
                    className="inline-flex items-center rounded-full border border-white/30 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/10"
                  >
                    Menfess
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
