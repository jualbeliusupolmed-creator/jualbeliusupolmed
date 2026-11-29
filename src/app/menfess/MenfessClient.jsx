"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { buildSlug } from "@/lib/slug";

function formatRupiah(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "Rp 0";
  return `Rp ${num.toLocaleString("id-ID")}`;
}

const TYPE_OPTIONS = [
  { id: "all", label: "Semua" },
  { id: "menfess", label: "Menfess" },
  { id: "info", label: "Info Kampus" },
  { id: "organisasi", label: "Organisasi" },
];

const TYPE_BADGE = {
  menfess: { label: "Menfess", cls: "bg-[#e6f7e9] text-[#1b6343]" },
  info: { label: "Info Kampus", cls: "bg-amber-100 text-amber-900" },
  organisasi: { label: "Organisasi", cls: "bg-sky-100 text-sky-900" },
};

function formatRelative(value) {
  if (!value) return "Baru saja";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Baru saja";
  const diffMin = Math.max(1, Math.floor((Date.now() - date.getTime()) / 60000));
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay <= 7) return `${diffDay} hari lalu`;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function MenfessClient({
  initialPosts = [],
  initialHasMore = false,
  campuses = ["USU", "POLMED"],
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(1);
  const [activeType, setActiveType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingFeed, setLoadingFeed] = useState(false);

  // Composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [type, setType] = useState("menfess");
  const [faculty, setFaculty] = useState(campuses[0] || "Umum");
  const [senderName, setSenderName] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ kind: "", text: "" });
  const textareaRef = useRef(null);

  function openComposer() {
    setComposerOpen(true);
    setFeedback({ kind: "", text: "" });
    setTimeout(() => textareaRef.current?.focus(), 60);
  }

  async function fetchFeed({ nextType = activeType, nextQuery = searchQuery, nextPage = 1, append = false }) {
    setLoadingFeed(true);
    try {
      const params = new URLSearchParams({
        type: nextType,
        page: String(nextPage),
        limit: "20",
      });
      if (nextQuery.trim()) params.set("q", nextQuery.trim());
      const res = await fetch(`/api/mading?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memuat menfess.");
      const incoming = Array.isArray(data.posts) ? data.posts : [];
      setPosts((prev) => {
        if (!append) return incoming;
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...incoming.filter((p) => !seen.has(p.id))];
      });
      setPage(nextPage);
      setHasMore(nextPage < (data.totalPages || 1));
    } catch (err) {
      setFeedback({ kind: "error", text: err?.message || "Gagal memuat menfess. Coba muat ulang." });
    } finally {
      setLoadingFeed(false);
    }
  }

  function handleSelectType(nextType) {
    setActiveType(nextType);
    fetchFeed({ nextType, nextQuery: searchQuery, nextPage: 1, append: false });
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    fetchFeed({ nextType: activeType, nextQuery: searchQuery, nextPage: 1, append: false });
  }

  async function handleSubmitMenfess(e) {
    e.preventDefault();
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    setFeedback({ kind: "", text: "" });
    try {
      const res = await fetch("/api/mading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          faculty,
          sender_name: senderName.trim() || "Anonim",
          content: content.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengirim menfess.");
      }
      if (data.post) {
        setPosts((prev) => [data.post, ...prev]);
      }
      setContent("");
      setSenderName("");
      setComposerOpen(false);
      setFeedback({
        kind: "ok",
        text: "Menfess berhasil dikirim! Tampil di feed & masuk antrean IG Menfess / WA Story.",
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Gagal mengirim menfess.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-slate-800 pb-28">
      <div className="max-w-6xl mx-auto px-2.5 sm:px-4 xl:px-5 py-4 sm:py-6 space-y-4">
        {/* Header Hero */}
        <header className="bg-white rounded-2xl p-5 sm:p-6 border border-[var(--border-hairline)] shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#e6f7e9] text-[#1b6343] text-[11px] font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-[14px]">campaign</span>
              <span>Anonim • Auto IG &amp; WA Story</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-ink)] tracking-tight">
              Menfess Kampus
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Ruang curhat anonim, salam, dan info komunitas mahasiswa. Terpisah dari portal{" "}
              <Link href="/blog" className="font-bold text-[var(--text-ink)] hover:underline">
                Berita Kampus
              </Link>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={openComposer}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#134e35] text-white text-xs sm:text-sm font-bold shadow-sm hover:bg-[#0a2e1f] transition"
          >
            <span className="material-symbols-outlined text-[18px]">edit_note</span>
            <span>Kirim Menfess</span>
          </button>
        </header>

        {/* Quick Composer Bar / Form */}
        <section className="bg-white rounded-2xl p-4 border border-[var(--border-hairline)] shadow-sm">
          {!composerOpen ? (
            <button
              type="button"
              onClick={openComposer}
              className="w-full flex items-center gap-3 text-left p-2.5 rounded-xl bg-slate-50 hover:bg-[#e6f7e9]/60 border border-slate-200 transition"
            >
              <div className="w-9 h-9 rounded-full bg-[#134e35] text-[#34d399] flex items-center justify-center font-extrabold text-xs shrink-0">
                ?
              </div>
              <span className="text-xs sm:text-sm text-slate-500 flex-1">
                Lagi kepikiran apa di kampus? Tulis menfess anonim di sini...
              </span>
              <span className="px-3 py-1 rounded-full bg-[#134e35] text-white dark:bg-[#10b981] text-white text-[11px] font-extrabold shrink-0">
                Tulis
              </span>
            </button>
          ) : (
            <form onSubmit={handleSubmitMenfess} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[var(--text-ink)]">Tulis Menfess Baru</h2>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Tutup
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  aria-label="Kategori postingan"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs font-semibold text-slate-800 focus:border-[#134e35] focus:ring-[#134e35]"
                >
                  <option value="menfess">Menfess / Curhat</option>
                  <option value="info">Info Kampus</option>
                  <option value="organisasi">Organisasi / UKM</option>
                </select>
                <select
                  aria-label="Kampus"
                  value={faculty}
                  onChange={(e) => setFaculty(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs font-semibold text-slate-800 focus:border-[#134e35] focus:ring-[#134e35]"
                >
                  <option value="Umum">Semua Kampus (Umum)</option>
                  {campuses.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={30}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Alias pengirim (opsional, default Anonim)"
                  className="rounded-xl border-slate-200 text-xs text-slate-800 placeholder:text-slate-600 dark:text-slate-300 focus:border-[#134e35] focus:ring-[#134e35]"
                />
              </div>

              <textarea
                ref={textareaRef}
                rows={4}
                maxLength={1000}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tulis pesanmu dengan sopan tanpa menyebut nama/inisial target doxxing..."
                className="w-full rounded-xl border-slate-200 text-sm text-slate-800 placeholder:text-slate-600 dark:text-slate-300 focus:border-[#134e35] focus:ring-[#134e35]"
              />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <p className="text-[11px] text-slate-500">
                  Otomatis tampil di web &amp; masuk antrean IG Menfess / WA Story ({content.length}/1000).
                </p>
                <button
                  type="submit"
                  disabled={submitting || !content.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-[#134e35] text-white text-xs font-bold hover:bg-[#0a2e1f] disabled:opacity-50 transition"
                >
                  <span className="material-symbols-outlined text-[16px]">send</span>
                  <span>{submitting ? "Mengirim..." : "Kirim Anonim"}</span>
                </button>
              </div>
            </form>
          )}

          {feedback.text && (
            <p
              role="status"
              className={`mt-3 text-xs font-semibold px-3 py-2 rounded-xl ${
                feedback.kind === "ok"
                  ? "bg-[#e6f7e9] text-[#1b6343]"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {feedback.text}
            </p>
          )}
        </section>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectType(opt.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                  activeType === opt.id
                    ? "bg-[#134e35] text-white shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-[#134e35]/40"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearchSubmit} className="relative sm:w-64">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kata kunci menfess..."
              className="w-full pl-3.5 pr-9 py-1.5 rounded-full bg-white border border-slate-200 text-xs text-slate-800 placeholder:text-slate-600 dark:text-slate-300 focus:border-[#134e35] focus:ring-[#134e35]"
            />
            <button
              type="submit"
              aria-label="Cari menfess"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-300 hover:text-[var(--text-ink)]"
            >
              <span className="material-symbols-outlined text-[17px]">search</span>
            </button>
          </form>
        </div>

        {/* Confession Feed */}
        <section className="space-y-3.5" aria-label="Daftar Menfess">
          {posts.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-200/80">
              <p className="text-sm font-bold text-slate-700">Belum ada menfess yang cocok.</p>
              <p className="text-xs text-slate-500 mt-1">
                Jadilah yang pertama mengirim menfess atau coba kata kunci lain.
              </p>
            </div>
          ) : (
            posts.map((post) => {
              const badge = TYPE_BADGE[post.type] || TYPE_BADGE.menfess;
              const sender = post.sender_name || "Anonim";
              const initial = sender.slice(0, 2).toUpperCase();
              const tagged = post.listings && post.listings.status === "active" ? post.listings : null;
              return (
                <article
                  key={post.id}
                  className="bg-white rounded-2xl p-4 sm:p-5 border border-[var(--border-hairline)] shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#e6f7e9] text-[var(--text-ink)] font-extrabold text-xs flex items-center justify-center shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-extrabold text-slate-900 truncate">
                            {sender}
                          </span>
                          {post.faculty && (
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                              {post.faculty}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-600 dark:text-slate-300">
                          {formatRelative(post.created_at)}
                        </span>
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>

                  <Link href={`/mading/${post.id}`} className="block space-y-2.5 group">
                    {post.title && (
                      <h2 className="text-sm font-bold text-slate-900 group-hover:text-[var(--text-ink)] transition-colors">
                        {post.title}
                      </h2>
                    )}
                    <p className="text-[14.5px] leading-relaxed text-slate-800 whitespace-pre-line">
                      {post.content}
                    </p>
                    {post.image_url && (
                      <div className="overflow-hidden rounded-xl border border-slate-100 bg-slate-50 max-h-80">
                        <Image
                          src={post.image_url}
                          alt={post.title || "Lampiran menfess"}
                          width={800}
                          height={500}
                          className="w-full h-auto max-h-80 object-cover"
                        />
                      </div>
                    )}
                  </Link>

                  {tagged && (
                    <Link
                      href={`/produk/${buildSlug(tagged.title, tagged.id)}`}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] hover:bg-[#e6f7e9] transition"
                    >
                      {tagged.image_url && (
                        <Image
                          src={tagged.image_url}
                          alt={tagged.title}
                          width={64}
                          height={64}
                          className="w-12 h-12 rounded-lg object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 truncate">{tagged.title}</p>
                        <p className="text-[11px] font-extrabold text-[var(--text-ink)]">
                          {formatRupiah(tagged.price)}
                        </p>
                      </div>
                      <span className="text-[11px] font-bold text-[var(--text-ink)] shrink-0">
                        Lihat
                      </span>
                    </Link>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-4">
                      <Link
                        href={`/mading/${post.id}`}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-ink)] font-semibold"
                      >
                        <span className="material-symbols-outlined text-[16px]">favorite</span>
                        <span>{post.likes_count || 0}</span>
                      </Link>
                      <Link
                        href={`/mading/${post.id}`}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-ink)] font-semibold"
                      >
                        <span className="material-symbols-outlined text-[16px]">chat_bubble</span>
                        <span>{post.comments_count || 0} Balasan</span>
                      </Link>
                    </div>
                    <Link
                      href={`/mading/${post.id}`}
                      className="text-[11px] font-bold text-[var(--text-ink)] hover:underline"
                    >
                      Buka Thread
                    </Link>
                  </div>
                </article>
              );
            })
          )}
        </section>

        {hasMore && (
          <div className="text-center pt-2">
            <button
              type="button"
              disabled={loadingFeed}
              onClick={() =>
                fetchFeed({
                  nextType: activeType,
                  nextQuery: searchQuery,
                  nextPage: page + 1,
                  append: true,
                })
              }
              className="px-5 py-2.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-[var(--text-ink)] hover:bg-[#e6f7e9] transition disabled:opacity-50"
            >
              {loadingFeed ? "Memuat..." : "Muat Menfess Lainnya"}
            </button>
          </div>
        )}
      </div>

      {/* Mobile Floating Action Button */}
      <button
        type="button"
        onClick={openComposer}
        className="lg:hidden fixed bottom-24 right-4 z-40 inline-flex items-center gap-1.5 px-4 py-3 rounded-full bg-[#134e35] text-white text-xs font-extrabold shadow-xl hover:bg-[#0a2e1f] active:scale-95 transition"
      >
        <span className="material-symbols-outlined text-[18px]">add</span>
        <span>Kirim Menfess</span>
      </button>
    </div>
  );
}
