"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, PenSquare, Search } from "lucide-react";

const PAGE_SIZE = 20;

function getExcerpt(article, maxLen = 175) {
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
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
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

function SectionTitle({ title }) {
  return (
    <div className="mb-5 border-b border-slate-200 pb-2.5 dark:border-white/10">
      <h2 className="relative inline-block text-xl font-black tracking-tight text-[#003622] dark:text-white">
        {title}
        <span className="absolute -bottom-[11px] left-0 h-[3px] w-12 bg-[#134e35] dark:bg-[#34d399]" />
      </h2>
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
  const leadStory = !hasFilter ? filteredArticles[0] || null : null;
  const topThreeGrid = !hasFilter ? filteredArticles.slice(1, 4) : [];
  const highlightsGrid = !hasFilter ? filteredArticles.slice(4, 8) : [];
  const mainFeed = hasFilter ? filteredArticles : filteredArticles.slice(8);
  const displayFeed = mainFeed.length > 0 ? mainFeed : filteredArticles;

  const sidebarPicks = useMemo(() => {
    return [...articles]
      .sort((a, b) => Number(b.views || 0) - Number(a.views || 0))
      .slice(0, 5);
  }, [articles]);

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
      {/* ── 1. SUB-BAR RUBRIK + SEARCH (SUARA USU MENU STYLE) ── */}
      <div className="border-b border-slate-200 bg-white dark:border-white/10 dark:bg-[#0e1b14]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <nav
            aria-label="Rubrik berita"
            className="flex min-w-0 flex-1 items-center gap-4 overflow-x-auto [scrollbar-width:none]"
          >
            <button
              type="button"
              onClick={() => setSelectedTag("")}
              className={`shrink-0 border-b-2 py-1 text-xs font-extrabold uppercase tracking-wide transition-colors ${
                !selectedTag
                  ? "border-[#134e35] text-[#134e35] dark:border-[#34d399] dark:text-[#34d399]"
                  : "border-transparent text-slate-600 hover:text-[#134e35] dark:text-slate-300"
              }`}
            >
              Semua
            </button>
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag((cur) => (cur === tag ? "" : tag))}
                className={`shrink-0 border-b-2 py-1 text-xs font-extrabold uppercase tracking-wide transition-colors ${
                  selectedTag === tag
                    ? "border-[#134e35] text-[#134e35] dark:border-[#34d399] dark:text-[#34d399]"
                    : "border-transparent text-slate-600 hover:text-[#134e35] dark:text-slate-300"
                }`}
              >
                {tag}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="relative w-44 sm:w-56">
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
                className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-900 outline-none focus:border-[#134e35] focus:bg-white dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
            </div>
            <Link
              href="/dashboard?tab=blog"
              className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#134e35] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0b3826]"
            >
              <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Kirim Tulisan</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── 2. NEWS TICKER BAR (PERSIS jl_ticker_wp SUARA USU) ── */}
      {activeTicker && (
        <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          <div className="flex items-center justify-between gap-2 border border-slate-200 bg-[#f6faf7] dark:border-white/10 dark:bg-white/5">
            <div className="flex min-w-0 flex-1 items-center">
              <span className="shrink-0 bg-[#134e35] px-3 py-2 text-[11px] font-black uppercase tracking-wider text-white">
                Terkini
              </span>
              <Link
                href={`/blog/${activeTicker.slug}`}
                className="truncate px-3 py-1.5 text-xs font-semibold text-slate-800 hover:text-[#134e35] dark:text-slate-100 dark:hover:text-[#34d399]"
              >
                {activeTicker.title}
              </Link>
            </div>
            {tickerItems.length > 1 && (
              <div className="flex shrink-0 items-center border-l border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  aria-label="Berita terkini sebelumnya"
                  onClick={() =>
                    setTickerIndex((i) => (i - 1 + tickerItems.length) % tickerItems.length)
                  }
                  className="p-2 text-slate-500 hover:text-[#134e35] dark:text-slate-300"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Berita terkini berikutnya"
                  onClick={() => setTickerIndex((i) => (i + 1) % tickerItems.length)}
                  className="border-l border-slate-200 p-2 text-slate-500 hover:text-[#134e35] dark:border-white/10 dark:text-slate-300"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-900 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200"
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

        {/* ── 3. TOP LEAD HORIZONTAL CARD (jl_m_list SUARA USU) ── */}
        {leadStory && (
          <section aria-label="Berita utama" className="border-b border-slate-200 pb-6 dark:border-white/10">
            <article className="group grid grid-cols-1 items-center gap-5 md:grid-cols-12 md:gap-7">
              <Link
                href={`/blog/${leadStory.slug}`}
                className="relative block aspect-[16/10] w-full overflow-hidden rounded-lg md:col-span-6"
              >
                <ArticleThumb
                  article={leadStory}
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </Link>
              <div className="md:col-span-6">
                <span className="inline-block rounded bg-[#134e35] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                  {getTags(leadStory)[0] || "Kabar Kampus"}
                </span>
                <h1 className="mt-2.5 text-2xl font-black leading-tight tracking-tight text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399] sm:text-[28px]">
                  <Link href={`/blog/${leadStory.slug}`}>{leadStory.title}</Link>
                </h1>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  {leadStory.author && (
                    <span>
                      By <strong className="text-slate-800 dark:text-slate-200">{leadStory.author}</strong>
                    </span>
                  )}
                  {formatDate(leadStory.created_at) && <span>• {formatDate(leadStory.created_at)}</span>}
                </div>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {getExcerpt(leadStory, 210)}
                </p>
              </div>
            </article>

            {/* ── 4. 3-COLUMN SECONDARY GRID (jl_mgrid 3 KOLOM SUARA USU) ── */}
            {topThreeGrid.length > 0 && (
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
                {topThreeGrid.map((article) => (
                  <article key={article.id} className="group">
                    <Link
                      href={`/blog/${article.slug}`}
                      className="relative block aspect-[16/10] w-full overflow-hidden rounded-lg"
                    >
                      <ArticleThumb
                        article={article}
                        sizes="(max-width: 640px) 100vw, 33vw"
                      />
                    </Link>
                    <div className="pt-3">
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#134e35] dark:text-[#34d399]">
                        {getTags(article)[0] || "Kabar Kampus"}
                      </span>
                      <h2 className="mt-1 line-clamp-2 text-[17px] font-extrabold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399]">
                        <Link href={`/blog/${article.slug}`}>{article.title}</Link>
                      </h2>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {article.author && <span>By {article.author}</span>}
                        {formatDate(article.created_at) && <span>• {formatDate(article.created_at)}</span>}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ── 5. HIGHLIGHTS 4-COLUMN GRID (PERSIS SECTION "Highlights" SUARA USU) ── */}
        {highlightsGrid.length > 0 && (
          <section aria-label="Highlights" className="mt-8">
            <SectionTitle title="Highlights" />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {highlightsGrid.map((article) => (
                <article key={article.id} className="group">
                  <Link
                    href={`/blog/${article.slug}`}
                    className="relative block aspect-[16/10] w-full overflow-hidden rounded-lg"
                  >
                    <ArticleThumb
                      article={article}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                  </Link>
                  <div className="pt-2.5">
                    <span className="inline-block rounded bg-[#e2f0e6] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#134e35] dark:bg-emerald-950 dark:text-emerald-300">
                      {getTags(article)[0] || "Tulisan"}
                    </span>
                    <h3 className="mt-1.5 line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399]">
                      <Link href={`/blog/${article.slug}`}>{article.title}</Link>
                    </h3>
                    <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                      {formatDate(article.created_at)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ── 6. DON'T MISS / BERITA LAINNYA (8 COLS) + OUR PICKS / TERPOPULER (4 COLS) ── */}
        {filteredArticles.length > 0 && (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <section className="lg:col-span-8" aria-label="Jangan lewatkan">
              <SectionTitle
                title={
                  selectedTag
                    ? `Rubrik: ${selectedTag}`
                    : query.trim()
                      ? `Hasil: "${query.trim()}"`
                      : "Don't Miss"
                }
              />
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {displayFeed.map((article) => (
                  <article key={article.id} className="group">
                    <Link
                      href={`/blog/${article.slug}`}
                      className="relative block aspect-[16/10] w-full overflow-hidden rounded-lg"
                    >
                      <ArticleThumb
                        article={article}
                        sizes="(max-width: 640px) 100vw, 33vw"
                      />
                    </Link>
                    <div className="pt-3">
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#134e35] dark:text-[#34d399]">
                        {getTags(article)[0] || "Kabar Kampus"}
                      </span>
                      <h3 className="mt-1 line-clamp-2 text-base font-extrabold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399]">
                        <Link href={`/blog/${article.slug}`}>{article.title}</Link>
                      </h3>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {article.author && <span>By {article.author}</span>}
                        {formatDate(article.created_at) && <span>• {formatDate(article.created_at)}</span>}
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {getExcerpt(article, 130)}
                      </p>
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
                    className="rounded-md bg-[#134e35] px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition-colors hover:bg-[#0b3826] disabled:opacity-50"
                  >
                    {loading ? "Memuat..." : "Muat Berita Lainnya"}
                  </button>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {articles.length} dari {total} artikel
                  </span>
                </div>
              )}
            </section>

            {/* Right Sidebar: Our Picks & Kirim Tulisan */}
            <aside className="space-y-7 lg:col-span-4" aria-label="Our Picks">
              {sidebarPicks.length > 0 && (
                <div>
                  <SectionTitle title="Our Picks" />
                  <div className="divide-y divide-slate-200 dark:divide-white/10">
                    {sidebarPicks.map((article, idx) => (
                      <article key={article.id} className="group flex items-start gap-3 py-3 first:pt-0">
                        <span className="w-6 shrink-0 text-base font-black text-[#134e35] dark:text-[#34d399]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="line-clamp-2 text-xs font-extrabold leading-snug text-slate-900 group-hover:text-[#134e35] dark:text-white dark:group-hover:text-[#34d399]">
                            <Link href={`/blog/${article.slug}`}>{article.title}</Link>
                          </h3>
                          <span className="mt-1 block text-[10.5px] text-slate-500 dark:text-slate-400">
                            {formatDate(article.created_at)}
                          </span>
                        </div>
                        <Link
                          href={`/blog/${article.slug}`}
                          className="relative h-14 w-16 shrink-0 overflow-hidden rounded"
                          aria-label={article.title}
                        >
                          <ArticleThumb article={article} sizes="64px" />
                        </Link>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-[#d6e9dc] bg-[#f4faf6] p-5 dark:border-white/10 dark:bg-white/5">
                <h3 className="text-sm font-black text-[#003622] dark:text-white">
                  Punya liputan atau opini?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Kirim artikel kampusmu lewat Ruang Penulis untuk ditinjau redaksi Kampus Kita.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href="/dashboard?tab=blog"
                    className="rounded bg-[#134e35] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#0b3826]"
                  >
                    Buka Ruang Penulis
                  </Link>
                  <Link
                    href="/menfess"
                    className="rounded border border-[#134e35]/30 px-3 py-1.5 text-xs font-bold text-[#134e35] hover:bg-[#e2f0e6] dark:text-[#34d399]"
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
