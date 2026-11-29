"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

const LAYANAN = [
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
    status: "Buka • 08.00 - 20.00",
    name: "Perpustakaan Pusat USU",
    desc: "Lantai 1–4 • Ruang baca, koleksi skripsi, dan area riset mandiri.",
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
    status: "Tersedia untuk Latihan",
    name: "Pendopo Pancasila USU",
    desc: "Pusat gladi seni, tari kebudayaan, temu akbar UKM, dan pameran publik.",
    tags: [
      { icon: "groups", label: "Ruang Terbuka" },
      { icon: "schedule", label: "Area Publik" },
    ],
  },
  {
    icon: "account_balance",
    status: "08.30 - 15.30 WIB",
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
    a: "Shuttle bus LINUSKU beroperasi Senin–Jumat pukul 07.00–17.00 WIB. Pantau posisi dan halte terdekat langsung dari tab LINUSKU.",
  },
];

export default function JelajahiHubClient() {
  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState(-1);

  const filteredLayanan = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return LAYANAN;
    return LAYANAN.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <div className="min-h-screen bg-[#ecfeee] dark:bg-[#0a1710] text-[#101f15] dark:text-[#ecfeee] pb-28 lg:pb-16">
      {/* MOBILE DISCOVERY HUB (Stitch jelajahi_discovery_hub) */}
      <div className="lg:hidden max-w-lg mx-auto px-2.5 pt-3 pb-24 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-extrabold text-[#003622] dark:text-white tracking-tight">
              Jelajahi Kampus
            </h1>
            <p className="text-xs text-[#404943] dark:text-[#99d3b2] mt-0.5">
              Pusat layanan, direktori resmi &amp; ekosistem civitas akademika
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ceeb7a] text-[#161f00] text-[10px] font-extrabold shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#134e35]" />
            Terpadu
          </span>
        </div>

        {/* Search */}
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3.5 text-[#707972] text-[20px]">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari layanan, gedung, lab, kontak..."
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white dark:bg-[#112218] text-xs text-[#101f15] dark:text-white placeholder:text-[#707972] shadow-sm outline-none focus:ring-2 focus:ring-[#134e35]"
          />
        </div>

        {/* Siaga 24/7 Dark Forest Card */}
        <section className="rounded-3xl bg-[#134e35] text-white p-5 relative overflow-hidden shadow-md">
          <div className="flex items-center gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ceeb7a] text-[#161f00] text-[10px] font-extrabold">
              <span className="material-symbols-outlined text-[13px]">verified_user</span>
              Siaga 24/7
            </span>
            <span className="text-[11px] font-semibold text-[#b4f0cd]">Kanal Tanggap Cepat Kampus</span>
          </div>
          <h2 className="text-base font-extrabold leading-snug">
            Ada Kendala atau Situasi Darurat?
          </h2>
          <p className="text-xs text-[#b4f0cd] mt-1 leading-relaxed">
            Akses panduan keamanan kampus, lokasi fasilitas darurat, dan pusat informasi layanan mahasiswa.
          </p>
          <div className="flex items-center gap-2 mt-4">
            <Link
              href="/jelajahi/bantuan"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#ceeb7a] text-[#161f00] text-xs font-extrabold"
            >
              <span className="material-symbols-outlined text-[16px]">support_agent</span>
              Pusat Bantuan
            </Link>
            <Link
              href="/panduan-aman"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#003622] text-white text-xs font-bold"
            >
              <span className="material-symbols-outlined text-[16px]">shield</span>
              Panduan Aman
            </Link>
          </div>
        </section>

        {/* Layanan Utama List */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#003622] dark:text-white">Layanan Utama</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-[#112218] text-[10px] font-bold text-[#404943] dark:text-[#99d3b2]">
              {filteredLayanan.length} Modul Aktif
            </span>
          </div>
          <div className="space-y-3">
            {filteredLayanan.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-start gap-3.5 bg-white dark:bg-[#112218] rounded-2xl p-4 shadow-sm hover:shadow-md transition-all"
              >
                <div className="w-11 h-11 rounded-xl bg-[#e6f8e8] dark:bg-[#134e35]/40 text-[#003622] dark:text-[#ceeb7a] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#101f15] dark:text-white truncate">
                      {item.title}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-[#e6f8e8] dark:bg-[#134e35]/40 text-[#003622] dark:text-[#ceeb7a] text-[10px] font-bold shrink-0">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-xs text-[#404943] dark:text-[#99d3b2] mt-1 line-clamp-2 leading-relaxed">
                    {item.desc}
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-[#e0f3e3] dark:border-white/10 flex items-center justify-between text-[11px]">
                    <span className="text-[#707972]">{item.meta}</span>
                    <span className="font-extrabold text-[#003622] dark:text-[#ceeb7a]">
                      {item.cta} &rsaquo;
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Fasilitas Populer 2-Col */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#003622] dark:text-white">Fasilitas Populer</h2>
            <Link href="/jelajahi/direktori" className="text-xs font-bold text-[#134e35] dark:text-[#ceeb7a]">
              Semua Denah &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {FASILITAS.slice(0, 2).map((fac) => (
              <Link
                key={fac.name}
                href="/jelajahi/direktori"
                className="bg-white dark:bg-[#112218] rounded-2xl p-3.5 shadow-sm flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-[#e6f8e8] dark:bg-[#134e35]/40 text-[#003622] dark:text-[#ceeb7a] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">{fac.icon}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#ceeb7a] text-[#161f00] text-[9px] font-extrabold">
                    {fac.status.split("•")[0].trim()}
                  </span>
                </div>
                <div>
                  <h3 className="text-xs font-extrabold text-[#101f15] dark:text-white leading-snug">
                    {fac.name}
                  </h3>
                  <p className="text-[10px] text-[#707972] mt-1 line-clamp-2">{fac.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Tanya Jawab Singkat */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#003622] dark:text-white">Tanya Jawab Singkat</h2>
            <Link href="/faq" className="text-xs font-bold text-[#707972]">
              Panduan Cepat
            </Link>
          </div>
          <div className="space-y-2">
            {QUICK_FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className="bg-white dark:bg-[#112218] rounded-2xl p-3.5 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-2 text-left"
                  >
                    <span className="text-xs font-bold text-[#101f15] dark:text-white">{item.q}</span>
                    <span className="material-symbols-outlined text-[18px] text-[#134e35] dark:text-[#ceeb7a]">
                      {open ? "expand_less" : "expand_more"}
                    </span>
                  </button>
                  {open && (
                    <p className="mt-2 text-[11px] leading-relaxed text-[#404943] dark:text-[#99d3b2]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* DESKTOP JELAJAHI HUB (Exact Stitch jelajahi/code.html + screen.png) */}
      <div className="hidden lg:flex max-w-[1640px] mx-auto px-3 xl:px-5 py-6 flex-col gap-6">
        {/* Hero / Title Banner Jelajahi */}
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#112218] p-6 md:p-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="relative z-10 flex items-center gap-5 max-w-xl">
            <div className="w-14 h-14 rounded-2xl bg-[#e6f8e8] dark:bg-[#134e35]/40 flex items-center justify-center text-[#003622] dark:text-[#ceeb7a] shrink-0 shadow-inner">
              <span className="material-symbols-outlined text-[32px]">explore</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-[#003622] dark:text-white tracking-tight">
                  Jelajahi
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#d1ee7c] text-[#161f00] text-[10px] font-extrabold uppercase tracking-wide">
                  USU Central
                </span>
              </div>
              <p className="text-xs text-[#404943] dark:text-[#99d3b2] mt-1 leading-snug">
                Temukan direktori layanan resmi, ruang organisasi, serta aktivitas vital di sekeliling Universitas Sumatera Utara &amp; Polmed.
              </p>
            </div>
          </div>

          {/* Campus Landmark Vector Illustration */}
          <div className="relative z-10 shrink-0 w-72 md:w-80 h-28 flex items-end justify-center overflow-hidden">
            <svg className="w-full h-full" fill="none" viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M10 110C10 70 35 45 65 45C95 45 105 75 125 75C145 75 160 55 185 55C215 55 230 80 255 80C280 80 300 65 315 110H10Z" fill="#d5e7d8" opacity="0.65" />
              <path d="M40 110C40 85 55 65 80 65C105 65 115 90 135 90C155 90 170 70 195 70C220 70 235 95 260 95C285 95 305 85 320 110H40Z" fill="#b4f0cd" opacity="0.4" />
              <rect fill="#003622" height="62" rx="4" width="80" x="120" y="48" />
              <rect fill="#134e35" height="20" rx="3" width="50" x="135" y="32" />
              <path d="M160 16L176 32H144L160 16Z" fill="#d1ee7c" />
              <line stroke="#134e35" strokeWidth="2" x1="160" x2="160" y1="16" y2="8" />
              <polygon fill="#ba1a1a" points="160,8 168,11 160,14" />
              <rect fill="#ffffff" height="14" opacity="0.85" rx="2" width="10" x="128" y="58" />
              <rect fill="#ffffff" height="14" opacity="0.85" rx="2" width="10" x="144" y="58" />
              <rect fill="#ffffff" height="14" opacity="0.85" rx="2" width="10" x="166" y="58" />
              <rect fill="#ffffff" height="14" opacity="0.85" rx="2" width="10" x="182" y="58" />
              <rect fill="#ffffff" height="14" opacity="0.85" rx="2" width="10" x="128" y="80" />
              <rect fill="#ffffff" height="14" opacity="0.85" rx="2" width="10" x="182" y="80" />
              <path d="M152 110V92C152 88 156 84 160 84C164 84 168 88 168 92V110H152Z" fill="#d1ee7c" />
              <circle cx="95" cy="85" fill="#134e35" r="18" />
              <circle cx="82" cy="92" fill="#506600" r="14" />
              <rect fill="#3b4d00" height="16" width="4" x="93" y="94" />
              <circle cx="225" cy="82" fill="#134e35" r="18" />
              <circle cx="238" cy="88" fill="#506600" r="14" />
              <rect fill="#3b4d00" height="18" width="4" x="223" y="92" />
              <circle cx="35" cy="95" fill="#88d982" r="15" />
              <circle cx="280" cy="92" fill="#88d982" r="16" />
            </svg>
          </div>
        </div>

        {/* 5 Modul Layanan Utama */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#d1ee7c]" />
              <h2 className="text-base font-bold text-[#003622] dark:text-white">
                Layanan &amp; Fasilitas Terpadu
              </h2>
            </div>
            <span className="text-[11px] font-medium text-[#404943] dark:text-[#99d3b2]">
              6 Modul Akses Aktif
            </span>
          </div>

          <div className="grid grid-cols-3 xl:grid-cols-6 gap-4">
            {LAYANAN.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group bg-white dark:bg-[#112218] hover:bg-[#e6f8e8] dark:hover:bg-[#162d20] rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between min-h-[220px]"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[#e0f3e3] dark:bg-[#134e35]/40 flex items-center justify-center text-[#003622] dark:text-[#ceeb7a] group-hover:scale-105 group-hover:bg-[#003622] group-hover:text-[#d1ee7c] transition-all">
                    <span className="material-symbols-outlined text-[26px]">{item.icon}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#003622] dark:text-white mt-4">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-[#404943] dark:text-[#99d3b2] mt-2 line-clamp-3 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <div className="pt-4 flex items-center justify-between mt-auto">
                  <span className="text-[10px] text-[#707972] group-hover:text-[#003622] dark:group-hover:text-[#ceeb7a] font-semibold">
                    {item.cta}
                  </span>
                  <div className="w-8 h-8 rounded-full bg-[#e0f3e3] dark:bg-[#134e35]/40 group-hover:bg-[#003622] text-[#003622] dark:text-[#ceeb7a] group-hover:text-white flex items-center justify-center transition-colors">
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Quick Access & Emergency / Utility Hub */}
        <div className="grid grid-cols-12 gap-6 items-stretch">
          {/* Siaga Darurat & Keamanan Kampus (Left 5 Cols) */}
          <div className="col-span-5 bg-[#134e35] text-white rounded-2xl p-6 shadow-sm flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -right-8 -bottom-8 w-44 h-44 rounded-full bg-[#d1ee7c] opacity-10 pointer-events-none blur-xl" />
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ba1a1a] text-white text-[10px] font-bold">
                  <span className="material-symbols-outlined text-[14px]">emergency</span>
                  SIAGA 24/7
                </span>
                <span className="text-[10px] text-[#b4f0cd] font-semibold tracking-wider uppercase">
                  Keamanan &amp; Bantuan
                </span>
              </div>
              <h3 className="text-xl font-bold text-white leading-tight">
                Pusat Tanggap &amp; Panduan Kampus
              </h3>
              <p className="text-xs text-[#99d3b2] mt-2 leading-relaxed">
                Temukan panduan transaksi aman (COD kampus), jalur mediasi komunitas, serta pusat informasi helpdesk Kampus Kita.
              </p>

              <div className="flex flex-col gap-2.5 mt-5">
                <div className="flex items-center justify-between bg-[#003622]/70 rounded-xl p-3 px-4">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#d1ee7c] text-[20px]">shield</span>
                    <div>
                      <div className="text-[10px] text-[#b4f0cd] uppercase tracking-wider font-semibold">
                        Titik COD Aman
                      </div>
                      <div className="text-sm text-white font-bold">Panduan Keamanan</div>
                    </div>
                  </div>
                  <Link
                    href="/panduan-aman"
                    className="px-3 py-1.5 rounded-full bg-[#d1ee7c] text-[#161f00] text-[11px] font-bold hover:scale-105 transition-transform flex items-center gap-1"
                  >
                    <span>Buka</span>
                  </Link>
                </div>

                <div className="flex items-center justify-between bg-[#003622]/70 rounded-xl p-3 px-4">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#d1ee7c] text-[20px]">support_agent</span>
                    <div>
                      <div className="text-[10px] text-[#b4f0cd] uppercase tracking-wider font-semibold">
                        Helpdesk &amp; FAQ
                      </div>
                      <div className="text-sm text-white font-bold">Pusat Bantuan</div>
                    </div>
                  </div>
                  <Link
                    href="/jelajahi/bantuan"
                    className="px-3 py-1.5 rounded-full bg-[#d1ee7c] text-[#161f00] text-[11px] font-bold hover:scale-105 transition-transform flex items-center gap-1"
                  >
                    <span>Buka</span>
                  </Link>
                </div>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-[#b4f0cd]/20 flex items-center justify-between text-[#99d3b2] text-[11px]">
              <span>Kanal informasi mahasiswa terpadu</span>
              <Link href="/faq" className="text-[#d1ee7c] font-semibold hover:underline">
                Lihat FAQ &rarr;
              </Link>
            </div>
          </div>

          {/* Fasilitas & Ruang Publik Populer (Right 7 Cols) */}
          <div className="col-span-7 bg-white dark:bg-[#112218] rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-[#003622] dark:text-white">
                    Fasilitas &amp; Ruang Publik Populer
                  </h3>
                  <p className="text-[11px] text-[#404943] dark:text-[#99d3b2]">
                    Sarana belajar, olahraga, dan layanan utama di lingkungan kampus.
                  </p>
                </div>
                <Link
                  href="/jelajahi/direktori"
                  className="text-xs text-[#003622] dark:text-[#ceeb7a] font-bold flex items-center gap-1 hover:underline"
                >
                  Lihat Semua <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {FASILITAS.map((fac) => (
                  <Link
                    key={fac.name}
                    href="/jelajahi/direktori"
                    className="bg-[#e6f8e8] dark:bg-[#162d20] rounded-xl p-4 flex flex-col gap-3 group hover:bg-[#e0f3e3] dark:hover:bg-[#1c3828] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-10 h-10 rounded-lg bg-white dark:bg-[#112218] text-[#003622] dark:text-[#ceeb7a] flex items-center justify-center shadow-sm shrink-0">
                        <span className="material-symbols-outlined text-[22px]">{fac.icon}</span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ceeb7a] text-[#536b00] text-[10px] font-semibold">
                        {fac.status}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#003622] dark:text-white">{fac.name}</h4>
                      <p className="text-[11px] text-[#404943] dark:text-[#99d3b2] mt-0.5 leading-relaxed">
                        {fac.desc}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-[#404943] dark:text-[#99d3b2] text-[10px] font-semibold pt-2 border-t border-[#c0c9c1]/40 dark:border-white/10">
                      {fac.tags.map((tag) => (
                        <span key={tag.label} className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">{tag.icon}</span>
                          {tag.label}
                        </span>
                      ))}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom CTA Banner */}
        <div className="rounded-2xl bg-[#ceeb7a]/45 dark:bg-[#134e35]/40 p-5 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#ceeb7a] text-[#161f00] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">campaign</span>
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#003622] dark:text-white">
                Ingin Komunitas atau Acaramu Muncul di Direktori Jelajahi?
              </h3>
              <p className="text-xs text-[#404943] dark:text-[#99d3b2] mt-0.5">
                Daftarkan organisasi mahasiswa atau jadwal open recruitment melalui portal resmi Kampus Kita.
              </p>
            </div>
          </div>
          <Link
            href="/organisasi/daftar"
            className="px-5 py-2.5 rounded-full bg-[#003622] hover:bg-[#134e35] text-white text-xs font-extrabold shrink-0 transition-colors"
          >
            Ajukan Pendaftaran Modul
          </Link>
        </div>
      </div>
    </div>
  );
}
