"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const LAYANAN = [
  {
    href: "/portofolio",
    icon: "badge",
    title: "Portofolio & Talenta",
    badge: "Web CV Pribadi",
    desc: "Direktori web portofolio mandiri mahasiswa (kampuskita.my.id/username), rekam jejak karya, dan layanan freelance.",
    meta: "Talenta USU & POLMED",
    cta: "Lihat Talenta",
  },
  {
    href: "/menfess",
    icon: "campaign",
    title: "Menfess Kampus",
    badge: "Anonim & IG",
    desc: "Kirim curhat anonim, salam, dan suara mahasiswa. Otomatis masuk antrean IG Menfess & WA Story.",
    meta: "Suara Mahasiswa",
    cta: "Buka Menfess",
  },
  {
    href: "/jelajahi/agenda",
    icon: "calendar_month",
    title: "Agenda Kampus",
    badge: "Event & Seminar",
    desc: "Seminar, workshop, lomba, dan kegiatan kemahasiswaan yang berlangsung di kampus.",
    meta: "Update dari Mading",
    cta: "Buka Jadwal",
  },
  {
    href: "/jelajahi/direktori",
    icon: "location_city",
    title: "Direktori Kampus",
    badge: "Denah & Lokasi",
    desc: "Lokasi gedung fakultas, perpustakaan, laboratorium, serta fasilitas fisik terpadu.",
    meta: "Peta & Jam Layanan",
    cta: "Peta Lokasi",
  },
  {
    href: "/jelajahi/lost-found",
    icon: "find_in_page",
    title: "Lost & Found",
    badge: "Barang Hilang",
    desc: "Informasi barang hilang dan info temuan barang oleh sesama mahasiswa di area kampus.",
    meta: "Portal Informasi",
    cta: "Lapor Temuan",
  },
  {
    href: "/organisasi",
    icon: "groups",
    title: "Komunitas & UKM",
    badge: "Organisasi",
    desc: "Daftar UKM, ormawa, paguyuban daerah, dan klub riset minat bakat mahasiswa.",
    meta: "Open Recruitment",
    cta: "Gabung Klub",
  },
  {
    href: "/linusku",
    icon: "directions_bus",
    title: "LINUSKU Bus Kampus",
    badge: "Live Tracker",
    desc: "Pantau posisi shuttle bus listrik USU secara real-time, cek rute koridor, dan lihat halte terdekat.",
    meta: "Gratis Mahasiswa",
    cta: "Buka Peta Bus",
  },
  {
    href: "/jelajahi/bantuan",
    icon: "help",
    title: "Pusat Bantuan",
    badge: "Helpdesk",
    desc: "Panduan aplikasi, FAQ transaksi aman, dan pusat informasi layanan Kampus Kita.",
    meta: "FAQ & Panduan",
    cta: "Buka Bantuan",
  },
];

const FASILITAS = [
  {
    icon: "menu_book",
    status: "08.00 - 20.00",
    name: "Perpustakaan Pusat USU",
    desc: "Lantai 1-4 • Ruang baca, koleksi skripsi, dan area riset mandiri.",
    tags: [
      { icon: "wifi", label: "WiFi Kampus" },
      { icon: "chair", label: "Ruang Baca" },
    ],
  },
  {
    icon: "sports_basketball",
    status: "Tersedia",
    name: "Gelanggang Remaja & Stadion",
    desc: "Lapangan futsal indoor, lintasan atletik, dan lapangan basket.",
    tags: [
      { icon: "event_available", label: "Jadwal UKM" },
      { icon: "stadium", label: "Area Olahraga" },
    ],
  },
  {
    icon: "theater_comedy",
    status: "Latihan Publik",
    name: "Pendopo Pancasila USU",
    desc: "Pusat gladi seni, tari kebudayaan, temu akbar UKM, dan pameran publik.",
    tags: [
      { icon: "groups", label: "Ruang Terbuka" },
      { icon: "schedule", label: "Area Publik" },
    ],
  },
  {
    icon: "account_balance",
    status: "08.30 - 15.30",
    name: "Pusat Layanan Terpadu (PLT)",
    desc: "Layanan administrasi akademik, pengurusan KTM, serta fasilitas ATM Center.",
    tags: [
      { icon: "atm", label: "ATM Center" },
      { icon: "support_agent", label: "Layanan Terpadu" },
    ],
  },
];

const QUICK_FAQS = [
  {
    q: "Bagaimana cara mendaftarkan organisasi atau UKM?",
    a: "Buka menu Komunitas & UKM lalu pilih tombol Daftarkan Komunitas untuk mengisi profil resmi organisasi dan tautan Open Recruitment.",
  },
  {
    q: "Di mana lokasi titik temu COD yang aman di kampus?",
    a: "Disarankan memilih area ramai dan terbuka seperti Pendopo USU, Perpustakaan Pusat, atau Kantin Pusat pada jam operasional kampus.",
  },
  {
    q: "Kapan operasional shuttle bus LINUSKU?",
    a: "Shuttle bus LINUSKU beroperasi Senin-Jumat pukul 07.00-17.00 WIB. Pantau posisi dan halte terdekat langsung dari tab LINUSKU.",
  },
];

export default function JelajahiHubClient() {
  const searchParams = useSearchParams();
  const urlQuery = searchParams?.get("q") || "";
  const [search, setSearch] = useState(urlQuery);
  const [openFaq, setOpenFaq] = useState(-1);

  useEffect(() => {
    setSearch(urlQuery);
  }, [urlQuery]);

  const normalizedQuery = search.trim().toLowerCase();

  const filteredLayanan = useMemo(() => {
    if (!normalizedQuery) return LAYANAN;
    return LAYANAN.filter(
      (item) =>
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.desc.toLowerCase().includes(normalizedQuery) ||
        item.badge.toLowerCase().includes(normalizedQuery) ||
        item.meta.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredFasilitas = useMemo(() => {
    if (!normalizedQuery) return FASILITAS;
    return FASILITAS.filter(
      (fac) =>
        fac.name.toLowerCase().includes(normalizedQuery) ||
        fac.desc.toLowerCase().includes(normalizedQuery) ||
        fac.status.toLowerCase().includes(normalizedQuery) ||
        fac.tags.some((tag) => tag.label.toLowerCase().includes(normalizedQuery))
    );
  }, [normalizedQuery]);

  const filteredFaqs = useMemo(() => {
    if (!normalizedQuery) return QUICK_FAQS;
    return QUICK_FAQS.filter(
      (faq) =>
        faq.q.toLowerCase().includes(normalizedQuery) ||
        faq.a.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const allEmpty =
    Boolean(normalizedQuery) &&
    filteredLayanan.length === 0 &&
    filteredFasilitas.length === 0 &&
    filteredFaqs.length === 0;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-28 lg:pb-16 selection:bg-[#134e35]/30 selection:text-white">
      <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 pt-6 sm:pt-10 space-y-10">
        {/* Hero Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--border-hairline)]">
          <div className="max-w-2xl space-y-2.5">
            <h1 className="text-[28px] sm:text-[40px] font-semibold text-[var(--text-ink)] leading-[1.12] tracking-[-0.03em]">
              Jelajahi Ekosistem Kampus
            </h1>
            <p className="text-[14px] sm:text-[15px] text-[var(--text-subtle)] leading-[1.55] max-w-xl">
              Direktori layanan resmi, ruang organisasi mahasiswa, fasilitas kampus, dan kanal bantuan dalam satu antarmuka yang ringkas.
            </p>
          </div>

          <div className="w-full md:w-80 shrink-0">
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-[var(--text-subtle)] text-[18px] pointer-events-none" aria-hidden="true">
                search
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Cari layanan atau fasilitas kampus"
                placeholder="Cari layanan, gedung, UKM..."
                className="w-full min-h-11 pl-9 pr-3 py-2 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] text-[13px] text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] transition-colors"
              />
            </div>
          </div>
        </header>

        {allEmpty ? (
          <section className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-8 text-center">
            <p className="text-[13px] text-[var(--text-subtle)]">
              Tidak ada layanan, fasilitas, atau FAQ yang cocok dengan pencarian &ldquo;{search}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setSearch("")}
              className="mt-2.5 inline-flex min-h-11 items-center px-3 text-[12px] font-medium text-[#134e35] dark:text-[#34d399] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-lg"
            >
              Reset pencarian
            </button>
          </section>
        ) : (
          <>
            {/* Section 1: Modul Layanan Utama */}
            {filteredLayanan.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-medium text-[var(--text-ink)] tracking-[-0.01em]">
                    Layanan &amp; Modul Aktif
                  </h2>
                  <span className="text-[12px] font-mono text-[var(--text-subtle)]">
                    {filteredLayanan.length} / {LAYANAN.length} modul
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredLayanan.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group rounded-[18px] bg-[var(--bg-surface-1)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] p-4 flex flex-col justify-between gap-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="w-8 h-8 rounded-lg bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-muted)] group-hover:text-[#134e35] dark:group-hover:text-[#34d399] group-hover:border-[var(--border-strong)] transition-colors">
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{item.icon}</span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-subtle)]">
                            {item.badge}
                          </span>
                        </div>
                        <div>
                          <h3 className="text-[15px] font-medium text-[var(--text-ink)] tracking-[-0.01em] group-hover:text-[#134e35] dark:group-hover:text-[#34d399]">
                            {item.title}
                          </h3>
                          <p className="text-[13px] text-[var(--text-subtle)] mt-1 leading-[1.45] line-clamp-2">
                            {item.desc}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-[12px]">
                        <span className="text-[var(--text-subtle)]">{item.meta}</span>
                        <span className="font-medium text-[var(--text-muted)] group-hover:text-[#134e35] dark:group-hover:text-[#34d399] inline-flex items-center gap-1 transition-colors">
                          <span>{item.cta}</span>
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

        {/* Section 2: Pusat Tanggap (Left) + Fasilitas Kampus (Right) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Pusat Tanggap & Keamanan */}
          <div className="lg:col-span-5 rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-muted)]">
                  Siaga 24/7
                </span>
                <span className="text-[11px] font-mono text-[var(--text-subtle)]">Keamanan &amp; Bantuan</span>
              </div>
              <h2 className="text-[20px] font-medium text-[var(--text-ink)] tracking-[-0.02em] leading-snug">
                Pusat Tanggap &amp; Panduan Kampus
              </h2>
              <p className="text-[13px] text-[var(--text-subtle)] leading-[1.5]">
                Akses panduan transaksi COD aman, lokasi fasilitas darurat, serta pusat bantuan mahasiswa Kampus Kita.
              </p>

              <div className="space-y-2 pt-1">
                <Link
                  href="/panduan-aman"
                  className="flex min-h-11 items-center justify-between p-3 rounded-lg bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[18px]" aria-hidden="true">shield</span>
                    <div>
                      <div className="text-[11px] text-[var(--text-subtle)]">Titik COD Aman</div>
                      <div className="text-[13px] font-medium text-[var(--text-ink)]">Panduan Keamanan</div>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-[var(--text-subtle)] text-[16px]" aria-hidden="true">chevron_right</span>
                </Link>

                <Link
                  href="/jelajahi/bantuan"
                  className="flex min-h-11 items-center justify-between p-3 rounded-lg bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[18px]" aria-hidden="true">support_agent</span>
                    <div>
                      <div className="text-[11px] text-[var(--text-subtle)]">Helpdesk &amp; FAQ</div>
                      <div className="text-[13px] font-medium text-[var(--text-ink)]">Pusat Bantuan</div>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-[var(--text-subtle)] text-[16px]" aria-hidden="true">chevron_right</span>
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-[12px]">
              <span className="text-[var(--text-subtle)]">Kanal informasi terpadu</span>
              <Link href="/faq" className="inline-flex min-h-11 items-center text-[var(--text-muted)] hover:text-[#134e35] dark:hover:text-[#34d399] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-lg px-2">
                Lihat FAQ
              </Link>
            </div>
          </div>

          {/* Fasilitas & Ruang Publik */}
          <div className="lg:col-span-7 rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-medium text-[var(--text-ink)] tracking-[-0.01em]">
                  Fasilitas &amp; Ruang Publik Populer
                </h2>
                <p className="text-[12px] text-[var(--text-subtle)] mt-0.5">
                  Sarana belajar, olahraga, dan layanan utama di lingkungan kampus.
                </p>
              </div>
              <Link
                href="/jelajahi/direktori"
                className="min-h-11 text-[12px] font-medium text-[var(--text-muted)] hover:text-[#134e35] dark:hover:text-[#34d399] inline-flex items-center gap-0.5 shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-lg px-2"
              >
                <span>Semua Denah</span>
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">chevron_right</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredFasilitas.length === 0 ? (
                <div className="sm:col-span-2 rounded-[14px] bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] p-4 text-center text-[12px] text-[var(--text-subtle)]">
                  Tidak ada fasilitas yang cocok dengan &ldquo;{search}&rdquo;.
                </div>
              ) : (
                filteredFasilitas.map((fac) => (
                  <Link
                    key={fac.name}
                    href="/jelajahi/direktori"
                    className="rounded-[18px] bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] p-3.5 flex flex-col justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-7 h-7 rounded-lg bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] text-[var(--text-muted)] flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{fac.icon}</span>
                        </div>
                        <span className="text-[11px] font-mono text-[#134e35] dark:text-[#34d399]">{fac.status}</span>
                      </div>
                      <div>
                        <h3 className="text-[13.5px] font-medium text-[var(--text-ink)]">{fac.name}</h3>
                        <p className="text-[12px] text-[var(--text-subtle)] mt-0.5 leading-[1.4] line-clamp-2">
                          {fac.desc}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-[var(--text-subtle)] pt-2 border-t border-[var(--border-hairline)]">
                      {fac.tags.map((tag) => (
                        <span key={tag.label} className="inline-flex items-center gap-1">
                          <span className="material-symbols-outlined text-[13px]" aria-hidden="true">{tag.icon}</span>
                          {tag.label}
                        </span>
                      ))}
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Tanya Jawab Singkat + CTA Pendaftaran Organisasi */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-medium text-[var(--text-ink)] tracking-[-0.01em]">
                Tanya Jawab Singkat
              </h2>
              <Link href="/faq" className="inline-flex min-h-11 items-center text-[12px] text-[var(--text-subtle)] hover:text-[#134e35] dark:hover:text-[#34d399] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-lg px-2">
                Panduan Lengkap
              </Link>
            </div>
            <div className="divide-y divide-[var(--border-hairline)] rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] overflow-hidden">
              {filteredFaqs.length === 0 ? (
                <p className="p-4 text-center text-[12px] text-[var(--text-subtle)]">
                  Tidak ada FAQ yang cocok dengan &ldquo;{search}&rdquo;.
                </p>
              ) : (
                filteredFaqs.map((item, idx) => {
                  const open = openFaq === idx;
                  return (
                    <div key={item.q} className="px-4 py-1.5">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? -1 : idx)}
                        aria-expanded={open}
                        className="w-full min-h-11 py-2 flex items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-lg"
                      >
                        <span className="text-[13px] font-medium text-[var(--text-ink)]">{item.q}</span>
                        <span className="material-symbols-outlined text-[18px] text-[var(--text-subtle)] shrink-0" aria-hidden="true">
                          {open ? "expand_less" : "expand_more"}
                        </span>
                      </button>
                      {open && (
                        <p className="pb-2.5 text-[12.5px] leading-[1.5] text-[var(--text-subtle)] pr-6">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[18px] bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#134e35] dark:text-[#34d399]">
                Portal Organisasi
              </span>
              <h2 className="text-[18px] font-medium text-[var(--text-ink)] tracking-[-0.02em] leading-snug">
                Daftarkan Komunitas atau Acaramu ke Direktori
              </h2>
              <p className="text-[13px] text-[var(--text-subtle)] leading-[1.5]">
                Tampilkan profil UKM, himpunan jurusan, dan jadwal open recruitment resmi di halaman Jelajahi Kampus Kita.
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <Link
                href="/organisasi/daftar"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span>Ajukan Pendaftaran</span>
              </Link>
              <Link
                href="/organisasi"
                className="inline-flex min-h-11 items-center justify-center px-5 py-2 rounded-full bg-[var(--bg-surface-1)] hover:bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] text-[var(--text-muted)] text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                Lihat Daftar
              </Link>
            </div>
          </div>
        </section>
          </>
        )}
      </div>
    </div>
  );
}
