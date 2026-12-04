"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { appendUniqueMadingPosts } from "@/lib/madingPagination";

const CATEGORIES = ["Semua", "Berita", "Pengumuman", "Kegiatan", "Menfess"];

function formatDate(d) {
  if (!d) return "Baru saja";
  try {
    return new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "Baru saja";
  }
}

function getPostHref(post) {
  if (post._kind === "blog" && post.slug) return `/blog/${post.slug}`;
  return `/mading/${post.id}`;
}

function getPostBadge(post) {
  if (post._kind === "blog") return "Berita";
  if (post.type === "info") return "Pengumuman";
  if (post.type === "event") return "Kegiatan";
  return "Menfess";
}

export default function MadingClient({
  initialPosts = [],
  initialHasMoreMading = false,
  initialHasMoreBlogs = false,
  initialError = "",
}) {
  const searchParams = useSearchParams();
  const urlQuery = searchParams?.get("q") || "";
  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  useEffect(() => {
    setSearchQuery(urlQuery);
  }, [urlQuery]);
  const [sortBy, setSortBy] = useState("newest");
  const [visibleCount, setVisibleCount] = useState(12);
  const [allPosts, setAllPosts] = useState(initialPosts);
  const [madingPage, setMadingPage] = useState(1);
  const [blogPage, setBlogPage] = useState(1);
  const [hasMoreMading, setHasMoreMading] = useState(initialHasMoreMading);
  const [hasMoreBlogs, setHasMoreBlogs] = useState(initialHasMoreBlogs);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState("");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = allPosts.filter((p) => {
      if (q) {
        const text = `${p.title || ""} ${p.content || ""} ${p.sender_name || ""} ${p.author_name || ""} ${p.faculty || ""}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      if (selectedCategory !== "Semua") {
        const badge = getPostBadge(p).toLowerCase();
        const postCategory = String(p.category || "").toLowerCase();
        const cat = selectedCategory.toLowerCase();
        if (badge !== cat && postCategory !== cat) return false;
      }
      return true;
    });

    if (sortBy === "popular") {
      list = [...list].sort((a, b) => Number(b.views_count || b.views || 0) - Number(a.views_count || a.views || 0));
    }
    return list;
  }, [allPosts, searchQuery, selectedCategory, sortBy]);

  const featuredPost = filtered[0] || null;
  const latestPosts = filtered.slice(1, 1 + visibleCount);
  const popularPosts = useMemo(
    () =>
      [...allPosts]
        .sort((a, b) => Number(b.views_count || b.views || 0) - Number(a.views_count || a.views || 0))
        .slice(0, 4),
    [allPosts]
  );
  const hasMoreData = hasMoreMading || hasMoreBlogs;
  const canRevealMore = filtered.length > visibleCount + 1;

  async function loadNextPage() {
    if (loadingMore || !hasMoreData) return;
    setLoadingMore(true);
    setLoadMoreError("");
    try {
      const requests = [];
      if (hasMoreMading) {
        const nextPage = madingPage + 1;
        requests.push(
          fetch(`/api/mading?page=${nextPage}&limit=20`, { cache: "no-store" })
            .then(async (response) => {
              const result = await response.json().catch(() => ({}));
              if (!response.ok) throw new Error(result.error || "Postingan Mading berikutnya belum dapat dimuat.");
              if (!Array.isArray(result.posts)) throw new Error("Respons Mading tidak valid.");
              return { kind: "mading", result, nextPage };
            })
        );
      }
      if (hasMoreBlogs) {
        const nextPage = blogPage + 1;
        requests.push(
          fetch(`/api/blog?page=${nextPage}&limit=5`, { cache: "no-store" })
            .then(async (response) => {
              const result = await response.json().catch(() => ({}));
              if (!response.ok || result.success !== true) {
                throw new Error(result.error || "Artikel berikutnya belum dapat dimuat.");
              }
              if (!Array.isArray(result.blogs)) throw new Error("Respons artikel tidak valid.");
              return { kind: "blog", result, nextPage };
            })
        );
      }

      const pages = await Promise.all(requests);
      const newPosts = [];
      for (const page of pages) {
        if (page.kind === "mading") {
          newPosts.push(...page.result.posts.map((post) => ({ ...post, _kind: "mading" })));
          setMadingPage(page.nextPage);
          setHasMoreMading(Number(page.result.totalPages) > page.nextPage);
        } else {
          newPosts.push(
            ...page.result.blogs.map((blog) => ({
              ...blog,
              content: blog.content || blog.excerpt || blog.content_markdown || "",
              author_name: blog.author_name || blog.author || "Tim Redaksi",
              _kind: "blog",
            }))
          );
          setBlogPage(page.nextPage);
          setHasMoreBlogs(Number(page.result.totalPages) > page.nextPage);
        }
      }

      setAllPosts((current) => appendUniqueMadingPosts(current, newPosts));
    } catch (cause) {
      setLoadMoreError(cause instanceof Error ? cause.message : "Konten berikutnya belum dapat dimuat.");
    } finally {
      setLoadingMore(false);
    }
  }

  function showMore() {
    if (canRevealMore) {
      setVisibleCount((count) => count + 10);
      return;
    }
    void loadNextPage();
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)]">
      {initialError && (
        <p role="alert" className="mx-auto max-w-7xl px-4 sm:px-6 pt-3 text-xs text-rose-700">
          {initialError}
        </p>
      )}
      {!allPosts.length && !initialError && (
        <p className="mx-auto max-w-7xl px-4 sm:px-6 pt-3 text-xs text-[var(--text-subtle)]">
          Belum ada konten Mading atau artikel yang dipublikasikan.
        </p>
      )}
      {/* ==================== MOBILE VIEW (< lg) — 100% STITCH berita_kampus_kita_mobile ==================== */}
      <div className="lg:hidden max-w-md mx-auto pb-28">
        {/* Page Header Title & Campus Illustration */}
        <section className="px-5 pt-4 pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="max-w-[65%]">
              <h1 className="text-2xl font-bold text-[var(--text-ink)] tracking-tight leading-tight">
                Berita <span className="text-[#134e35] dark:text-[#34d399]">Kampus Kita</span>
              </h1>
              <p className="text-xs text-[var(--text-subtle)] mt-1.5 leading-relaxed">
                Informasi, kegiatan, prestasi, dan kabar terbaru seputar kampus.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                href="/menfess"
                className="shrink-0 min-h-11 inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-ink)] text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[15px] text-[#134e35] dark:text-[#34d399]">campaign</span>
                <span>Menfess</span>
              </Link>
              <Link
                href="/dashboard?tab=blog"
                className="shrink-0 min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">edit_square</span>
                <span>Tulis</span>
              </Link>
            </div>
          </div>

          <div className="mt-3 relative">
            <span aria-hidden="true" className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[18px]">
              search
            </span>
            <input
              type="search"
              aria-label="Cari berita, menfess, atau topik"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari berita, menfess, atau topik..."
              className="w-full min-h-11 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] pl-10 pr-4 py-2.5 text-xs focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            />
          </div>
        </section>

        {/* Horizontal Category Chips */}
        <section className="mt-2">
          <div className="flex items-center space-x-2 overflow-x-auto px-5 py-2 no-scrollbar">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "min-h-11 px-4 py-2 rounded-full text-xs flex-shrink-0 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                    active
                      ? "font-semibold bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                      : "font-medium text-[var(--text-ink)] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-2)]"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </section>

        {allPosts.length > 0 && filtered.length === 0 && (
          <section className="px-5 mt-4">
            <div className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-6 text-center">
              <p className="text-sm font-bold text-[var(--text-ink)]">Tidak ada berita yang cocok</p>
              <p className="mt-1 text-xs text-[var(--text-subtle)]">Coba ubah kata kunci atau pilih kategori lain.</p>
              <button
                type="button"
                onClick={() => { setSearchQuery(""); setSelectedCategory("Semua"); }}
                className="mt-3 min-h-11 inline-flex items-center justify-center rounded-full bg-[#134e35] hover:bg-[#0b3826] px-4 py-2 text-xs font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                Reset Filter
              </button>
            </div>
          </section>
        )}

        {/* Hero Featured News Card */}
        {featuredPost && (
          <section className="px-5 mt-3">
            <Link href={getPostHref(featuredPost)} className="block relative h-56 rounded-[18px] border border-[var(--border-hairline)] overflow-hidden group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]">
              {featuredPost.image_url ? (
                <img
                  src={featuredPost.image_url}
                  alt={featuredPost.title || "Berita Kampus"}
                  width={640}
                  height={360}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full bg-[#1d1d1f] dark:bg-[#272729]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
              <div className="absolute top-3.5 left-3.5">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#134e35] text-white">
                  {getPostBadge(featuredPost)}
                </span>
              </div>
              <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                <h2 className="text-base font-bold leading-snug line-clamp-2">
                  {featuredPost.title || featuredPost.content?.slice(0, 80)}
                </h2>
                <div className="flex items-center space-x-4 mt-2 text-[11px] text-[#d2d2d7]">
                  <span>{formatDate(featuredPost.created_at)}</span>
                  <span>{featuredPost.views_count || featuredPost.views || 0} dibaca</span>
                </div>
              </div>
            </Link>
          </section>
        )}

        {/* Berita Terbaru List */}
        <section className="px-5 mt-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[var(--text-ink)] tracking-tight">Berita Terbaru</h2>
            <button
              type="button"
              onClick={() => setSortBy((s) => (s === "newest" ? "popular" : "newest"))}
              className="min-h-11 px-2 rounded-lg flex items-center space-x-1 text-xs text-[var(--text-subtle)] font-medium hover:text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span>
                Urutkan: <strong className="text-[var(--text-ink)] font-semibold">{sortBy === "newest" ? "Terbaru" : "Populer"}</strong>
              </span>
              <span aria-hidden="true" className="material-symbols-outlined text-[16px]">expand_more</span>
            </button>
          </div>

          <div className="space-y-3">
            {latestPosts.map((post) => (
              <Link
                key={`${post._kind}-${post.id}`}
                href={getPostHref(post)}
                className="p-2.5 bg-[var(--bg-surface-1)] rounded-[18px] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] flex space-x-3 items-center group transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <div className="relative w-28 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-[var(--bg-surface-2)]">
                  {post.image_url ? (
                    <img src={post.image_url} alt={post.title || "Berita"} width={112} height={80} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--text-ink)]">
                      <span aria-hidden="true" className="material-symbols-outlined text-[24px]">article</span>
                    </div>
                  )}
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#134e35] text-white text-[9px] font-semibold">
                    {getPostBadge(post)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[13px] font-bold text-[var(--text-ink)] line-clamp-2 leading-snug">
                    {post.title || post.content?.slice(0, 70)}
                  </h3>
                  <div className="flex items-center gap-3 mt-1.5 text-[10.5px] text-[var(--text-subtle)]">
                    <span>{formatDate(post.created_at)}</span>
                    <span>• {post.views_count || post.views || 0}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {(canRevealMore || hasMoreData) && (
            <div className="mt-4 space-y-2">
              {loadMoreError && <p role="alert" className="text-center text-xs text-rose-700">{loadMoreError}</p>}
              <button
                type="button"
                onClick={showMore}
                disabled={loadingMore}
                className="w-full min-h-11 py-2.5 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-ink)] flex items-center justify-center disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span>{loadingMore ? "Memuat..." : "Lihat Berita Lainnya"}</span>
              </button>
            </div>
          )}
        </section>

        {/* Berita Populer */}
        <section className="px-5 mt-6">
          <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4 space-y-3">
            <div className="flex items-center gap-1.5">
              <span aria-hidden="true" className="material-symbols-outlined text-orange-500 text-[18px]">local_fire_department</span>
              <h3 className="text-sm font-bold text-[var(--text-ink)]">Berita Populer</h3>
            </div>
            <div className="space-y-2.5">
              {popularPosts.slice(0, 3).map((post, i) => (
                <Link
                  key={`pop-${post.id}`}
                  href={getPostHref(post)}
                  className="bg-[var(--bg-canvas)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] rounded-[11px] p-2.5 flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <span className="w-6 h-6 rounded-full bg-[#134e35] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[var(--text-ink)] truncate">
                      {post.title || post.content?.slice(0, 60)}
                    </p>
                    <p className="text-[10px] text-[var(--text-subtle)]">{post.views_count || post.views || 0} dibaca</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* ==================== DESKTOP VIEW (lg+) — COMPACT ==================== */}
      <div className="hidden lg:block max-w-[1440px] mx-auto px-3 xl:px-5 py-4 pb-16 space-y-4">
        {/* Header Card */}
        <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-4 border border-[var(--border-hairline)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--bg-surface-2)] text-[var(--text-ink)] flex items-center justify-center border border-[var(--border-hairline)]">
              <span aria-hidden="true" className="material-symbols-outlined text-[22px]">newspaper</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-[var(--text-ink)] tracking-tight">Berita Kampus</h1>
              <p className="text-[11.5px] text-[var(--text-subtle)]">
                Informasi, kegiatan, dan cerita terbaru di lingkungan kampus.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative w-64">
              <span aria-hidden="true" className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[16px]">
                search
              </span>
              <input
                type="search"
                aria-label="Cari berita atau artikel"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berita atau artikel..."
                className="w-full min-h-11 pl-9 pr-3 py-2 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-xs text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              />
            </div>
            <Link
              href="/menfess"
              className="min-h-11 px-4 py-2 rounded-full bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] text-[var(--text-ink)] text-xs font-semibold flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[15px] text-[#134e35] dark:text-[#34d399]">campaign</span>
              <span>Kirim Menfess</span>
            </Link>
            <Link
              href="/dashboard?tab=blog"
              className="min-h-11 px-4 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[15px]">edit_square</span>
              <span>Tulis Berita</span>
            </Link>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "min-h-11 px-4 py-2 rounded-full text-[11.5px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                  active
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {allPosts.length > 0 && filtered.length === 0 && (
          <div className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-8 text-center">
            <p className="text-sm font-bold text-[var(--text-ink)]">Tidak ada berita yang cocok dengan pencarian atau kategori ini</p>
            <p className="mt-1 text-xs text-[var(--text-subtle)]">Coba kata kunci lain atau tampilkan semua kategori.</p>
            <button
              type="button"
              onClick={() => { setSearchQuery(""); setSelectedCategory("Semua"); }}
              className="mt-4 min-h-11 inline-flex items-center justify-center rounded-full bg-[#134e35] hover:bg-[#0b3826] px-5 py-2 text-xs font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              Reset Filter
            </button>
          </div>
        )}

        {/* Main 12-Col Grid */}
        <div className="grid grid-cols-12 gap-4 items-start">
          {/* Featured Hero (Col 1-5) */}
          <div className="col-span-5">
            {featuredPost && (
              <Link
                href={getPostHref(featuredPost)}
                className="block bg-[var(--bg-surface-1)] rounded-[18px] overflow-hidden border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <div className="relative h-64 bg-[var(--bg-surface-2)]">
                  {featuredPost.image_url ? (
                    <img
                      src={featuredPost.image_url}
                      alt={featuredPost.title || "Featured"}
                      width={640}
                      height={360}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#1d1d1f] dark:bg-[#272729]" />
                  )}
                  <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#134e35] text-white text-xs font-semibold">
                    {getPostBadge(featuredPost)}
                  </span>
                </div>
                <div className="p-5 space-y-2">
                  <h2 className="text-lg font-bold text-[var(--text-ink)] leading-snug group-hover:text-[#134e35] dark:group-hover:text-[#34d399] transition-colors">
                    {featuredPost.title || featuredPost.content?.slice(0, 90)}
                  </h2>
                  <p className="text-xs text-[var(--text-subtle)] line-clamp-3 leading-relaxed">
                    {featuredPost.content}
                  </p>
                  <div className="pt-2 flex items-center gap-3 text-[11px] text-[var(--text-subtle)]">
                    <span>{formatDate(featuredPost.created_at)}</span>
                    <span>• {featuredPost.author_name || featuredPost.sender_name || "Tim Redaksi"}</span>
                  </div>
                </div>
              </Link>
            )}
          </div>

          {/* Middle List (Col 6-9) */}
          <div className="col-span-4 space-y-3.5">
            {latestPosts.slice(0, 4).map((post) => (
              <Link
                key={`desk-${post._kind}-${post.id}`}
                href={getPostHref(post)}
                className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] rounded-[18px] p-3 flex items-center gap-3.5 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <div className="w-24 h-20 rounded-xl overflow-hidden bg-[var(--bg-surface-2)] shrink-0">
                  {post.image_url ? (
                    <img src={post.image_url} alt={post.title || "Berita"} width={96} height={80} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--text-ink)]">
                      <span aria-hidden="true" className="material-symbols-outlined text-[24px]">article</span>
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] text-[10px] font-semibold">
                    {getPostBadge(post)}
                  </span>
                  <h3 className="text-xs font-bold text-[var(--text-ink)] line-clamp-2 group-hover:text-[#134e35] dark:group-hover:text-[#34d399] transition-colors">
                    {post.title || post.content?.slice(0, 75)}
                  </h3>
                  <p className="text-[10px] text-[var(--text-subtle)]">{formatDate(post.created_at)}</p>
                </div>
              </Link>
            ))}
          </div>

          {/* Right Sidebar: Terbaru / Populer (Col 10-12) */}
          <aside className="col-span-3 bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--text-ink)]">Terpopuler</h2>
              <span className="text-xs font-semibold text-[#134e35] dark:text-[#34d399]">Semua</span>
            </div>
            <div className="space-y-3.5">
              {popularPosts.map((post, idx) => (
                <Link
                  key={`dpop-${post.id}`}
                  href={getPostHref(post)}
                  className="flex items-start gap-2.5 pb-3 border-b border-[var(--border-hairline)] last:border-0 last:pb-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-lg"
                >
                  <span className="w-5 h-5 rounded-full bg-[#134e35] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-[var(--text-ink)] line-clamp-2 group-hover:text-[#134e35] dark:group-hover:text-[#34d399] transition-colors">
                      {post.title || post.content?.slice(0, 65)}
                    </h4>
                    <p className="text-[10px] text-[var(--text-subtle)] mt-1">{formatDate(post.created_at)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </aside>
        </div>

        {/* Full Archive Grid */}
        {latestPosts.length > 4 && (
          <div className="grid grid-cols-3 gap-5 pt-2">
            {latestPosts.slice(4).map((post) => (
              <Link
                key={`arch-${post._kind}-${post.id}`}
                href={getPostHref(post)}
                className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] rounded-[18px] p-4 space-y-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] text-[10px] font-semibold">
                  {getPostBadge(post)}
                </span>
                <h3 className="text-sm font-bold text-[var(--text-ink)] line-clamp-2">
                  {post.title || post.content?.slice(0, 80)}
                </h3>
                <p className="text-xs text-[var(--text-subtle)] line-clamp-2">{post.content}</p>
                <p className="text-[10px] text-[var(--text-subtle)]">{formatDate(post.created_at)}</p>
              </Link>
            ))}
          </div>
        )}
        {(canRevealMore || hasMoreData) && (
          <div className="space-y-2 pt-2">
            {loadMoreError && <p role="alert" className="text-center text-xs text-rose-700">{loadMoreError}</p>}
            <button
              type="button"
              onClick={showMore}
              disabled={loadingMore}
              className="w-full min-h-11 px-5 py-3 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-ink)] text-xs font-semibold disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              {loadingMore ? "Memuat..." : "Muat berita lainnya"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
