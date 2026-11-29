"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { UKM_CATEGORIES } from "@/lib/organisasi";
import { Icon } from "@/components/Icons";

export default function OrganisasiClient({ initialOrganisasi = [] }) {
  const [organisasi, setOrganisasi] = useState(initialOrganisasi);
  const [loading, setLoading] = useState(initialOrganisasi.length === 0);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedFaculty, setSelectedFaculty] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (selectedCategory !== "all") params.set("category", selectedCategory);
        if (searchQuery) params.set("q", searchQuery);

        const res = await fetch(`/api/organisasi?${params.toString()}`);
        const data = await res.json();
        setOrganisasi(data.organisasi || []);
      } catch (err) {
        console.error("Gagal memuat direktori organisasi:", err);
      } finally {
        setLoading(false);
      }
    }

    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-28 lg:pb-16 font-sans text-[var(--text-ink)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* HEADER SECTION (Exact Stitch komunitas_ukm/code.html) */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#134e35] flex items-center justify-center text-[#34d399] shadow-sm flex-shrink-0">
              <span className="material-symbols-outlined text-[30px]">groups</span>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-ink)] tracking-tight">
                Komunitas &amp; UKM
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-subtle)] mt-0.5 max-w-xl">
                Jelajahi Unit Kegiatan Mahasiswa, himpunan, BEM, dan organisasi resmi di lingkungan kampus.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Link
              href="/organisasi/daftar"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#134e35] hover:bg-[#0b3826] dark:hover:bg-[#059669] text-white text-xs font-extrabold transition-all shadow-sm active:scale-95"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Daftarkan Komunitas</span>
            </Link>
            <Link
              href="/oprec"
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full bg-[var(--bg-surface-1)] border-[var(--border-hairline)] border border-[var(--border-hairline)] text-[var(--text-ink)] dark:text-[#34d399] text-xs font-bold hover:bg-[var(--bg-surface-2)] transition-all"
            >
              <span>Portal Oprec</span>
            </Link>
          </div>
        </section>

        {/* CATEGORIES PILLS */}
        <section className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 ${selectedCategory === "all"
              ? "bg-[#134e35] text-white shadow-sm"
              : "bg-[var(--bg-surface-1)] border-[var(--border-hairline)] text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)]"
              }`}
          >
            Semua
          </button>
          {UKM_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 flex items-center gap-1.5 ${selectedCategory === cat.id
                ? "bg-[#134e35] text-white shadow-sm"
                : "bg-[var(--bg-surface-1)] border-[var(--border-hairline)] text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)]"
                }`}
            >
              <span>{cat.label.replace(/^[^\w]+/, "").trim()}</span>
            </button>
          ))}
        </section>

        {/* SEARCH BAR & FACULTY DROPDOWN (Stitch komunitas_ukm) */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-9 relative">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[20px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari organisasi, kampus, atau fakultas"
              placeholder='Cari UKM atau komunitas (mis. "Paduan Suara", "HMIF", "Robotika")...'
              className="w-full pl-11 pr-4 py-3 bg-[var(--bg-surface-1)] border-[var(--border-hairline)] text-[var(--text-ink)] text-xs sm:text-sm rounded-full outline-none transition-all placeholder:text-[var(--text-subtle)] shadow-sm focus:ring-2 focus:ring-[#003622]/20"
            />
          </div>
          <div className="md:col-span-3 relative flex items-center">
            <select
              value={selectedFaculty}
              onChange={(e) => setSelectedFaculty(e.target.value)}
              aria-label="Filter Fakultas"
              className="w-full appearance-none pl-4 pr-10 py-3 rounded-full bg-[var(--bg-surface-1)] border-[var(--border-hairline)] text-[var(--text-ink)] text-xs sm:text-sm font-semibold shadow-sm outline-none focus:ring-2 focus:ring-[#003622]/20 cursor-pointer"
            >
              <option value="">Semua Fakultas</option>
              <option value="Fasilkom-TI">Fasilkom-TI</option>
              <option value="Fakultas Teknik">Fakultas Teknik</option>
              <option value="Ekonomi & Bisnis">Ekonomi &amp; Bisnis</option>
              <option value="Kedokteran">Kedokteran</option>
              <option value="FISIP">FISIP</option>
              <option value="Ilmu Budaya">Ilmu Budaya</option>
              <option value="Hukum">Hukum</option>
            </select>
            <span className="material-symbols-outlined absolute right-4 text-[var(--text-subtle)] text-[20px] pointer-events-none">
              expand_more
            </span>
          </div>
        </section>

        {/* DIRECTORY GRID CONTENT (3-Col Cards matching Stitch komunitas_ukm) */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-white/70 dark:bg-[var(--bg-surface-1)]" />
            ))}
          </div>
        ) : organisasi.filter((o) => !selectedFaculty || (o.faculty || "").toLowerCase().includes(selectedFaculty.toLowerCase())).length === 0 ? (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="sm:col-span-2 bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-2xl p-10 text-center flex flex-col items-center justify-center space-y-4 shadow-sm">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--bg-surface-2)] text-[var(--text-ink)]">
                <span className="material-symbols-outlined text-[32px]">groups</span>
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[var(--text-ink)]">
                  Organisasi Tidak Ditemukan
                </h3>
                <p className="mt-1 text-xs text-[var(--text-subtle)] max-w-sm">
                  Belum ada organisasi terdaftar yang cocok dengan saringan atau kata kunci pencarian saat ini.
                </p>
              </div>
              <Link
                href="/organisasi/daftar"
                className="inline-flex items-center gap-2 rounded-full bg-[#134e35] text-white text-xs font-extrabold py-2.5 px-5"
              >
                <span>+ Daftarkan Organisasimu Sekarang</span>
              </Link>
            </div>

            <article className="bg-[#134e35] text-white dark:bg-[#10b981]/65 dark:bg-[#134e35] rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden group">
              <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-[#134e35] text-white dark:bg-[#10b981]/60 pointer-events-none" />
              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-[#134e35] text-[var(--text-ink)] dark:text-[#34d399] text-[10px] font-bold mb-4">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#506600] animate-ping" />
                  <span>Informasi Terkini</span>
                </div>
                <h3 className="text-xl font-extrabold text-[var(--text-ink)] mb-2">
                  Open Recruitment UKM &amp; Komunitas
                </h3>
                <p className="text-[13px] text-[var(--text-muted)] dark:text-[#e6f8e8] leading-relaxed">
                  Lihat daftar UKM dan organisasi mahasiswa yang sedang membuka pendaftaran anggota baru untuk semester ini.
                </p>
              </div>
              <div className="relative z-10 pt-4">
                <Link
                  href="/oprec"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#134e35] text-white text-xs font-bold hover:bg-[#134e35] transition-all shadow-sm"
                >
                  <span>Lihat Sekarang</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </Link>
              </div>
            </article>
          </section>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {organisasi
              .filter((o) => !selectedFaculty || (o.faculty || "").toLowerCase().includes(selectedFaculty.toLowerCase()))
              .map((org) => {
              const catObj = UKM_CATEGORIES.find((c) => c.id === org.ukm_category);
              const catLabel = catObj ? catObj.label.replace(/^[^\w]+/, "").trim() : "Organisasi";
              const igClean = org.ukm_instagram?.replace(/^@/, "");

              return (
                <article
                  key={org.id}
                  className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div>
                    {/* Top Cover Banner with Bottom-Right Lime Category Pill */}
                    <div className="h-44 w-full bg-gradient-to-br from-[#003622] via-[#134e35] to-[#1b6345] relative overflow-hidden flex items-center justify-center">
                      {org.photo_url ? (
                        <Image
                          src={org.photo_url}
                          alt={org.ukm_name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                          sizes="(max-width: 768px) 100vw, 33vw"
                        />
                      ) : (
                        <span className="material-symbols-outlined text-[60px] text-white/25 group-hover:scale-110 transition-transform">
                          groups
                        </span>
                      )}

                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-black/45 backdrop-blur-xs text-white text-[10px] font-bold">
                          {org.campus}
                        </span>
                        {org.is_demo ? (
                          <span
                            title="Belum mendaftar — ditampilkan sebagai contoh direktori"
                            className="px-2.5 py-0.5 rounded-full bg-white/90 text-[#101f15] text-[10px] font-bold"
                          >
                            Contoh
                          </span>
                        ) : org.ukm_verified ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold">
                            Resmi
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-white/90 text-[var(--text-ink)] text-[10px] font-bold">
                            Terdaftar
                          </span>
                        )}
                      </div>

                      <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#134e35] text-white text-[10px] font-extrabold shadow-sm">
                        {catLabel}
                      </span>
                    </div>

                    <div className="p-5">
                      <h2 className="text-[16px] font-bold text-[var(--text-ink)] mb-1 group-hover:text-[#134e35] dark:text-[#34d399] transition-colors">
                        {org.ukm_name}
                      </h2>
                      <p className="text-[11px] font-semibold text-[var(--text-subtle)] mb-2">
                        {org.faculty || "Tingkat Universitas"}
                      </p>
                      <p className="text-[13px] text-[var(--text-muted)] dark:text-[#e6f8e8] line-clamp-2 leading-relaxed">
                        {org.bio || "Organisasi mahasiswa di lingkungan kampus."}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-1 flex items-center justify-between gap-2">
                    {igClean ? (
                      <a
                        href={`https://instagram.com/${igClean}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[var(--text-subtle)] hover:text-[var(--text-ink)] flex items-center gap-1"
                      >
                        <Icon.Instagram className="h-3.5 w-3.5" />
                        <span>@{igClean}</span>
                      </a>
                    ) : (
                      <span className="text-[11px] text-[var(--text-subtle)]">Komunitas Kampus</span>
                    )}

                    <Link
                      href="/mading?tab=organisasi"
                      className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-ink)] dark:text-[#34d399] font-bold group-hover:gap-2 transition-all"
                    >
                      <span>Lihat Profil</span>
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </Link>
                  </div>
                </article>
              );
            })}

            {/* Highlight / Promo Card: Open Recruitment (Exact Stitch komunitas_ukm) */}
            <article className="bg-[#134e35] text-white dark:bg-[#10b981]/65 dark:bg-[#134e35] rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden group">
              <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-[#134e35] text-white dark:bg-[#10b981]/60 pointer-events-none" />
              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-[#134e35] text-[var(--text-ink)] dark:text-[#34d399] text-[10px] font-bold mb-4">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#506600] animate-ping" />
                  <span>Informasi Terkini</span>
                </div>
                <h3 className="text-xl font-extrabold text-[var(--text-ink)] mb-2">
                  Open Recruitment UKM &amp; Komunitas
                </h3>
                <p className="text-[13px] text-[var(--text-muted)] dark:text-[#e6f8e8] leading-relaxed">
                  Lihat daftar UKM dan organisasi mahasiswa yang sedang membuka pendaftaran anggota baru untuk semester ini.
                </p>
              </div>
              <div className="relative z-10 pt-4">
                <Link
                  href="/oprec"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#134e35] text-white text-xs font-bold hover:bg-[#134e35] transition-all shadow-sm"
                >
                  <span>Lihat Sekarang</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </Link>
              </div>
            </article>
          </section>
        )}
      </div>
    </div>
  );
}
