"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const COMMUNITIES = [
  {
    id: "psm-usu",
    name: "UKM Paduan Suara USU",
    category: "UKM",
    faculty: "Universitas",
    description: "Wadah pengembangan bakat mahasiswa di bidang seni tarik suara dan paduan suara tingkat nasional.",
    icon: "music_note",
  },
  {
    id: "ukm-olahraga",
    name: "UKM Olahraga USU",
    category: "UKM",
    faculty: "Universitas",
    description: "Pengembangan minat dan prestasi olahraga mahasiswa: basket, futsal, badminton, dan atletik.",
    icon: "sports_basketball",
  },
  {
    id: "hmif-usu",
    name: "Himpunan Mahasiswa Teknik Informatika",
    category: "Himpunan",
    faculty: "Fasilkom-TI",
    description: "Organisasi mahasiswa Program Studi Teknik Informatika & Ilmu Komputer untuk kolaborasi teknologi.",
    icon: "terminal",
  },
  {
    id: "paguyuban-riau",
    name: "Paguyuban Riau USU",
    category: "Paguyuban Daerah",
    faculty: "Lintas Fakultas",
    description: "Wadah silaturahmi mahasiswa asal daerah Riau di lingkungan kampus USU & Polmed.",
    icon: "diversity_3",
  },
  {
    id: "fotografi-usu",
    name: "Komunitas Fotografi USU",
    category: "Komunitas Minat",
    faculty: "Lintas Fakultas",
    description: "Komunitas penggemar fotografi analog maupun digital serta dokumentasi kegiatan kampus.",
    icon: "photo_camera",
  },
];

const CATEGORIES = ["Semua", "UKM", "Himpunan", "Paguyuban Daerah", "Komunitas Minat"];
const FACULTIES = ["Semua Fakultas", "Universitas", "Fasilkom-TI", "Lintas Fakultas"];

export default function KomunitasPage() {
  const [category, setCategory] = useState("Semua");
  const [faculty, setFaculty] = useState("Semua Fakultas");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!selected) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selected]);

  const filtered = COMMUNITIES.filter((c) => {
    if (category !== "Semua" && c.category !== category) return false;
    if (faculty !== "Semua Fakultas" && c.faculty !== faculty) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-28 lg:pb-16 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-[18px] bg-[#134e35] text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px]" aria-hidden="true">groups</span>
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[var(--text-ink)] tracking-tight">
                Komunitas & UKM
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-subtle)]">
                Jelajahi Unit Kegiatan Mahasiswa, himpunan, dan komunitas di lingkungan kampus.
              </p>
            </div>
          </div>

          <Link
            href="/organisasi"
            className="inline-flex min-h-11 items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
            Daftarkan Komunitas
          </Link>
        </div>

        {/* Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 min-h-11 px-4 py-2 rounded-full text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${category === cat
                ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                : "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)]"
                }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search + Faculty Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[20px]" aria-hidden="true">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari UKM atau komunitas kampus"
              placeholder='Cari UKM atau komunitas (mis. "Paduan Suara", "HMIF")'
              className="w-full min-h-11 pl-11 pr-4 py-3 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-sm text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
            />
          </div>
          <select
            value={faculty}
            onChange={(e) => setFaculty(e.target.value)}
            aria-label="Filter berdasarkan fakultas atau lingkup"
            className="sm:w-56 min-h-11 px-4 py-3 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-xs font-bold text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
          >
            {FACULTIES.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>

        {/* 3-Col Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[var(--text-ink)]">
              Belum ada komunitas yang cocok dengan filter ini.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("Semua");
                setFaculty("Semua Fakultas");
                setSearch("");
              }}
              className="inline-flex min-h-11 items-center justify-center px-5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="relative h-44 bg-[#141516] flex items-center justify-center overflow-hidden">
                    <span className="material-symbols-outlined text-[64px] text-white/25 group-hover:scale-110 transition-transform" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#134e35] text-white text-[11px] font-extrabold">
                      {item.category}
                    </span>
                  </div>
                  <div className="p-5 space-y-2">
                    <h3 className="text-base font-extrabold text-[var(--text-ink)]">{item.name}</h3>
                    <p className="text-xs text-[var(--text-subtle)] leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5 pt-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--text-subtle)]">{item.faculty}</span>
                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    className="inline-flex min-h-11 items-center gap-1 px-2 text-xs font-extrabold text-[#134e35] dark:text-[#34d399] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-lg"
                  >
                    Lihat Profil
                  </button>
                </div>
              </article>
            ))}

            {/* Open Recruitment Promo Card */}
            <div className="bg-[#134e35] text-white rounded-[18px] p-6 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-extrabold">
                    Informasi Terkini
                  </span>
                  <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px] text-white" aria-hidden="true">campaign</span>
                  </div>
                </div>
                <h3 className="text-xl font-extrabold leading-snug text-white">Open Recruitment UKM & Komunitas</h3>
                <p className="text-xs text-white/90 leading-relaxed">
                  Lihat daftar UKM dan organisasi mahasiswa yang sedang membuka pendaftaran anggota baru untuk semester ini.
                </p>
              </div>
              <Link
                href="/organisasi"
                className="mt-6 inline-flex min-h-11 items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#134e35] text-xs font-extrabold w-fit hover:bg-white/90 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
              >
                Lihat Sekarang
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Modal Detail */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.name}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] max-w-md w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-[#134e35] text-white text-xs font-extrabold">{selected.category}</span>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Tutup detail komunitas"
                className="min-w-11 min-h-11 flex items-center justify-center rounded-full hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
              </button>
            </div>
            <h3 className="text-lg font-extrabold text-[var(--text-ink)]">{selected.name}</h3>
            <p className="text-sm text-[var(--text-subtle)] leading-relaxed">{selected.description}</p>
            <div className="rounded-[18px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3.5 text-xs space-y-1">
              <p><b>Fakultas / Lingkup:</b> {selected.faculty}</p>
              <p><b>Kategori:</b> {selected.category}</p>
            </div>
            <div className="flex gap-2">
              <Link
                href="/organisasi"
                className="flex-1 min-h-11 flex items-center justify-center text-center py-2.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-extrabold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                Portal Organisasi
              </Link>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="min-h-11 px-5 py-2.5 rounded-full border border-[var(--border-hairline)] text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
