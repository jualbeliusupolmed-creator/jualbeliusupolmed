"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const LOCATION_CATS = [
  { id: "Semua Lokasi", icon: "apartment" },
  { id: "Fakultas", icon: "school" },
  { id: "Gedung & Ruang", icon: "domain" },
  { id: "Perpustakaan", icon: "local_library" },
  { id: "Layanan Kesehatan", icon: "local_hospital" },
];

const LOCATIONS = [
  {
    id: 1,
    cat: "Perpustakaan",
    name: "Perpustakaan USU",
    type: "Fasilitas Akademik",
    address: "Jl. Universitas No. 1, Medan",
    phone: "(061) 8211633",
    hours: "Buka • 08.00 – 17.00 WIB",
    pin: { x: 52, y: 42 },
  },
  {
    id: 2,
    cat: "Fakultas",
    name: "Fakultas Ilmu Komputer & TI (FASILKOM-TI)",
    type: "Fakultas",
    address: "Jl. Alumni No. 3, Kampus USU",
    phone: "(061) 8228048",
    hours: "Buka • 08.00 – 16.30 WIB",
    pin: { x: 38, y: 30 },
  },
  {
    id: 3,
    cat: "Layanan Kesehatan",
    name: "Rumah Sakit & Klinik USU",
    type: "Layanan Kesehatan",
    address: "Jl. Dr. T. Mansyur No. 66, Medan",
    phone: "(061) 8216255",
    hours: "Buka • 24 Jam (IGD)",
    pin: { x: 74, y: 32 },
  },
  {
    id: 4,
    cat: "Gedung & Ruang",
    name: "Biro Rektorat USU",
    type: "Gedung & Ruang",
    address: "Jl. Dr. T. Mansyur No. 9, Medan",
    phone: "(061) 8211633",
    hours: "Buka • 08.00 – 16.00 WIB",
    pin: { x: 70, y: 58 },
  },
];

export default function DirektoriKampusPage() {
  const [cat, setCat] = useState("Semua Lokasi");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("map");
  const [selectedLoc, setSelectedLoc] = useState(LOCATIONS[0]);

  const categoryCounts = useMemo(() => {
    const counts = { "Semua Lokasi": LOCATIONS.length };
    for (const loc of LOCATIONS) {
      counts[loc.cat] = (counts[loc.cat] || 0) + 1;
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LOCATIONS.filter((l) => {
      if (cat !== "Semua Lokasi" && l.cat !== cat) return false;
      if (q && !`${l.name} ${l.address} ${l.type}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [cat, search]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)]">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6 pb-28 lg:pb-16 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Link
              href="/jelajahi"
              aria-label="Kembali ke Jelajahi"
              className="w-11 h-11 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-ink)] dark:text-[#34d399] flex items-center justify-center shrink-0 hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">domain</span>
            </Link>
            <div>
              <h1 className="text-xl lg:text-2xl font-extrabold text-[var(--text-ink)]">
                Direktori Kampus
              </h1>
              <p className="text-xs text-[var(--text-subtle)]">
                Cari lokasi gedung, fakultas, fasilitas, dan layanan di lingkungan kampus.
              </p>
            </div>
          </div>

          <div className="inline-flex p-1 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                viewMode === "list"
                  ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                  : "text-[var(--text-subtle)]"
              )}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">format_list_bulleted</span>
              <span>Daftar</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                viewMode === "map"
                  ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                  : "text-[var(--text-subtle)]"
              )}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">map</span>
              <span>Denah Kampus</span>
            </button>
          </div>
        </div>

        {/* Full Width Search */}
        <div className="relative">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[20px]" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Cari gedung, fakultas, atau fasilitas kampus"
            placeholder='Cari gedung, fakultas, fasilitas (mis. "FISIP", "perpustakaan")'
            className="w-full min-h-11 pl-11 pr-4 py-3 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
          />
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Categories Sidebar with Icons & Count */}
          <aside className="lg:col-span-3 bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-3.5 flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar">
            {LOCATION_CATS.map((c) => {
              const active = cat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCat(c.id)}
                  className={cn(
                    "min-h-11 px-3.5 py-2.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2 whitespace-nowrap transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                    active
                      ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                      : "text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)]/50"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{c.icon}</span>
                    <span>{c.id}</span>
                  </span>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-extrabold",
                      active ? "bg-[#134e35] text-white" : "text-[var(--text-subtle)]"
                    )}
                  >
                    {categoryCounts[c.id] || 0}
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Right Area: Interactive Campus Map OR List */}
          <div className="lg:col-span-9 space-y-4">
            {viewMode === "map" ? (
              <div className="relative rounded-[18px] bg-[var(--bg-surface-2)] dark:bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] overflow-hidden min-h-[420px] sm:min-h-[480px] flex flex-col justify-between p-4 sm:p-5">
                {/* Stylized Campus Map SVG Background */}
                <svg
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  viewBox="0 0 800 500"
                  preserveAspectRatio="xMidYMid slice"
                  aria-hidden="true"
                >
                  <rect width="800" height="500" fill="#f5f5f7" className="dark:fill-[#1d1d1f]" />
                  <ellipse cx="400" cy="250" rx="280" ry="170" fill="none" stroke="#ffffff" className="dark:stroke-[#272729]" strokeWidth="14" opacity="0.9" />
                  <path d="M80 120 Q 400 220 720 140" fill="none" stroke="#d2d2d7" className="dark:stroke-[#38383d]" strokeWidth="18" opacity="0.55" />
                  <path d="M520 40 L 440 460" fill="none" stroke="#d2d2d7" className="dark:stroke-[#38383d]" strokeWidth="16" opacity="0.55" />
                  <path d="M120 260 L 680 280" fill="none" stroke="#ffffff" className="dark:stroke-[#272729]" strokeWidth="10" opacity="0.8" />
                  <rect x="330" y="230" width="90" height="60" rx="12" fill="#e0e0e0" className="dark:fill-[#272729]" opacity="0.7" />
                  <circle cx="230" cy="180" r="45" fill="#e0e0e0" className="dark:fill-[#272729]" opacity="0.6" />
                  <circle cx="580" cy="300" r="55" fill="#e0e0e0" className="dark:fill-[#272729]" opacity="0.6" />
                </svg>

                {/* Interactive Map Pins */}
                <div className="relative flex-1 min-h-[260px]">
                  {filtered.map((loc) => {
                    const isSelected = selectedLoc?.id === loc.id;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => setSelectedLoc(loc)}
                        aria-label={`Pilih lokasi ${loc.name}`}
                        style={{ left: `${loc.pin.x}%`, top: `${loc.pin.y}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 min-w-11 min-h-11 flex flex-col items-center justify-center gap-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-xl p-1"
                      >
                        {isSelected && (
                          <span className="px-3 py-1 rounded-full bg-[#134e35] text-white text-[11px] font-bold whitespace-nowrap">
                            {loc.name}
                          </span>
                        )}
                        <span
                          className={cn(
                            "w-9 h-9 rounded-full flex items-center justify-center transition-transform",
                            isSelected
                              ? "bg-[#134e35] text-white scale-110 ring-4 ring-white dark:ring-[#1d1d1f]"
                              : "bg-[#134e35] text-white group-hover:scale-110 ring-2 ring-white dark:ring-[#1d1d1f]"
                          )}
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">location_on</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Floating Detail Card at Bottom */}
                {selectedLoc && (
                  <div className="relative z-10 bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-extrabold text-[var(--text-ink)]">
                          {selectedLoc.name}
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-muted)] text-[10px] font-bold">
                          {selectedLoc.type}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-subtle)]">
                        {selectedLoc.address} &bull; {selectedLoc.phone}
                      </p>
                      <p className="text-xs font-bold text-[#134e35] dark:text-[#34d399]">
                        {selectedLoc.hours}
                      </p>
                    </div>

                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(selectedLoc.name)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center justify-center px-5 py-2.5 rounded-full bg-[var(--bg-surface-2)] hover:bg-[#134e35] hover:text-white text-[var(--text-ink)] text-xs font-extrabold text-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    >
                      Buka di Maps
                    </a>
                  </div>
                )}
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-8 text-center space-y-3">
                <p className="text-sm font-semibold text-[var(--text-ink)]">
                  Tidak ada lokasi yang cocok dengan pencarian &ldquo;{search}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCat("Semua Lokasi");
                  }}
                  className="inline-flex min-h-11 items-center justify-center px-5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filtered.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      setSelectedLoc(loc);
                      setViewMode("map");
                    }}
                    className={cn(
                      "bg-[var(--bg-surface-1)] rounded-[18px] p-5 text-left border transition-colors space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                      selectedLoc?.id === loc.id ? "border-[#134e35] dark:border-[#34d399]" : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    <span className="px-2.5 py-0.5 rounded-full bg-[#134e35] text-white text-[10px] font-extrabold">
                      {loc.type}
                    </span>
                    <h3 className="text-sm font-extrabold text-[var(--text-ink)] pt-1">{loc.name}</h3>
                    <p className="text-xs text-[var(--text-subtle)]">{loc.address}</p>
                    <p className="text-[11px] font-semibold text-[#134e35] dark:text-[#34d399]">{loc.hours}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
