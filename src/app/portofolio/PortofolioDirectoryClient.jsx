"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";

const SKILL_FILTERS = [
  { id: "all", label: "Semua Talenta", icon: "groups" },
  { id: "dev", label: "Web & Software Dev", keywords: ["react", "next", "web", "developer", "engineer", "software", "node", "full-stack", "frontend", "backend"], icon: "code" },
  { id: "data", label: "Data & Riset Skripsi", keywords: ["data", "sql", "python", "looker", "excel", "analis", "analytics", "statistik", "skripsi"], icon: "monitoring" },
  { id: "design", label: "UI/UX & Desain Kreatif", keywords: ["ui", "ux", "figma", "desain", "design", "grafis", "video", "foto", "canva", "brand"], icon: "palette" },
  { id: "marketing", label: "Marketing, Bisnis & Event", keywords: ["marketing", "seo", "bisnis", "copywriting", "event", "mc", "public", "social"], icon: "campaign" },
];

export default function PortofolioDirectoryClient({ initialPortfolios = [] }) {
  const [portfolios, setPortfolios] = useState(initialPortfolios);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [isLoading, setIsLoading] = useState(initialPortfolios.length === 0);
  const [fetchError, setFetchError] = useState(null);

  const loadPortfolios = useCallback(() => {
    setIsLoading(true);
    setFetchError(null);
    fetch("/api/portofolio?list=1", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        if (Array.isArray(data?.portfolios) && data.portfolios.length > 0) {
          setPortfolios(data.portfolios);
        }
      })
      .catch(() => {
        setFetchError("Gagal memuat daftar portofolio. Periksa koneksi lalu coba lagi.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    loadPortfolios();
  }, [loadPortfolios]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const activeCat = SKILL_FILTERS.find((c) => c.id === category);

    return portfolios.filter((p) => {
      const allSkills = (p.expertise || [])
        .flatMap((g) => [g.category, ...(g.skills || [])])
        .join(" ")
        .toLowerCase();
      const allServices = (p.services || [])
        .map((s) => `${s.title} ${s.desc}`)
        .join(" ")
        .toLowerCase();
      const corpus = `${p.username} ${p.full_name} ${p.headline} ${p.university} ${p.faculty} ${p.bio} ${allSkills} ${allServices}`.toLowerCase();

      if (q && !corpus.includes(q)) return false;
      if (activeCat && activeCat.id !== "all" && Array.isArray(activeCat.keywords)) {
        const matchesCat = activeCat.keywords.some((kw) => corpus.includes(kw));
        if (!matchesCat) return false;
      }
      return true;
    });
  }, [portfolios, search, category]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-28 lg:pb-16">
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 pt-6 sm:pt-10 space-y-8">
        {/* Hero Banner */}
        <header className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold text-[#134e35] dark:text-[#34d399]">
              Direktori Talenta &amp; Portofolio Mahasiswa
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-[-0.03em] leading-tight">
              Temukan Talenta, Proyek &amp; Freelancer Terbaik Kampus
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-subtle)] leading-relaxed">
              Setiap mahasiswa USU &amp; POLMED kini memiliki halaman web portofolio mandiri tanpa distraksi di{" "}
              <code className="font-mono font-semibold text-[#134e35] dark:text-[#34d399]">
                kampuskita.my.id/username
              </code>
              . Lihat rekam jejak akademik, proyek, sertifikasi, dan layanan mereka.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <Link
              href="/dashboard/portofolio"
              className="inline-flex items-center justify-center gap-2 px-5 min-h-11 py-3 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">badge</span>
              <span>Buat / Edit Web Portofolioku</span>
            </Link>
            <Link
              href="/jasa"
              className="inline-flex items-center justify-center gap-2 px-5 min-h-11 py-2.5 rounded-full bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">work</span>
              <span>Marketplace Jasa Mahasiswa</span>
            </Link>
          </div>
        </header>

        {/* Search & Category Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {SKILL_FILTERS.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-4 min-h-11 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                    active
                      ? "bg-[#1d1d1f] text-white border-[#1d1d1f] dark:bg-white dark:text-[#1d1d1f] dark:border-white"
                      : "bg-[var(--bg-surface-1)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:bg-[var(--bg-surface-2)]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-80 shrink-0">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[18px]" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari portofolio mahasiswa berdasarkan nama, jurusan, skill, atau layanan"
              placeholder="Cari nama, jurusan, skill, layanan..."
              className="w-full pl-9 pr-3 min-h-11 py-2 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
            />
          </div>
        </div>

        {fetchError && (
          <div className="rounded-[18px] bg-rose-500/10 border border-rose-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs font-medium text-rose-700 dark:text-rose-300">{fetchError}</p>
            <button
              type="button"
              onClick={loadPortfolios}
              className="inline-flex items-center justify-center px-5 min-h-11 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Portfolio Cards Grid */}
        {isLoading && portfolios.length === 0 ? (
          <div className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-10 text-center">
            <p className="text-sm font-medium text-[var(--text-subtle)]">Memuat direktori portofolio...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-10 text-center space-y-3">
            <p className="text-sm font-semibold">Belum ada portofolio yang cocok dengan filter ini.</p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategory("all");
              }}
              className="px-5 min-h-11 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              Tampilkan Semua Talenta
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((p) => {
              const topSkills = (p.expertise || [])
                .flatMap((g) => g.skills || [])
                .slice(0, 5);
              const firstService = (p.services || [])[0];
              const accent = p.mosaic?.accentColor || "#134e35";

              return (
                <article
                  key={p.username}
                  className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] hover:border-[#134e35] dark:hover:border-[#34d399] overflow-hidden flex flex-col justify-between transition-colors"
                >
                  <div>
                    {/* Mini Mosaic Cover Header */}
                    <div className="h-24 relative bg-[#141516] overflow-hidden">
                      {p.mosaic?.photoTopLeft && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={p.mosaic.photoTopLeft}
                          alt={p.full_name}
                          width={400}
                          height={96}
                          className="w-full h-full object-cover opacity-65"
                        />
                      )}
                      <div className="absolute inset-0 bg-black/40" />
                      <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-mono">
                        /{p.username}
                      </div>
                      {p.mosaic?.availabilityBadge && (
                        <div
                          className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-white text-[10px] font-semibold"
                          style={{ backgroundColor: accent }}
                        >
                          {p.mosaic.availabilityBadge}
                        </div>
                      )}
                    </div>

                    {/* Profile Avatar & Bio */}
                    <div className="px-5 pt-0 pb-5 -mt-8 relative z-10 space-y-3">
                      <div className="flex items-end justify-between gap-3">
                        <div className="w-16 h-16 rounded-[18px] overflow-hidden border-2 border-[var(--bg-surface-1)] bg-[#141516] shrink-0 flex items-center justify-center">
                          {p.avatar_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={p.avatar_url}
                              alt={p.full_name}
                              width={64}
                              height={64}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-lg font-bold text-[#34d399]" aria-hidden="true">
                              {(p.full_name || p.username || "?").charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-subtle)]">
                            {p.university || "USU"}
                          </span>
                          {p.faculty && (
                            <p className="text-[10px] text-[var(--text-subtle)] truncate max-w-[170px]">
                              {p.faculty}
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <h2 className="text-base font-bold leading-snug">{p.full_name}</h2>
                        <p className="text-xs font-semibold text-[#134e35] dark:text-[#34d399]">
                          {p.headline}
                        </p>
                      </div>

                      <p className="text-xs text-[var(--text-subtle)] line-clamp-2 leading-relaxed">
                        {p.bio}
                      </p>

                      {topSkills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {topSkills.map((sk) => (
                            <span
                              key={sk}
                              className="px-2 py-0.5 rounded-md bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-[10px] font-medium"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}

                      {firstService && (
                        <div className="p-2.5 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11px]">
                          <div className="min-w-0">
                            <span className="text-[10px] text-[var(--text-subtle)] block">
                              Layanan Tersedia:
                            </span>
                            <p className="font-semibold truncate">{firstService.title}</p>
                          </div>
                          <span className="font-bold text-[#134e35] dark:text-[#34d399] shrink-0">
                            {firstService.price}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface-2)]/50 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[var(--text-subtle)] truncate">
                      kampuskita.my.id/{p.username}
                    </span>
                    <Link
                      href={`/${p.username}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 px-4 min-h-11 py-1.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    >
                      <span>Buka Web</span>
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">open_in_new</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
