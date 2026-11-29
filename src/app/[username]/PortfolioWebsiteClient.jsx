"use client";

import { useState } from "react";
import Link from "next/link";

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Expertise", href: "#expertise" },
  { label: "Experience", href: "#experience" },
  { label: "Portofolio", href: "#portofolio" },
  { label: "Services", href: "#services" },
  { label: "Galery", href: "#galery" },
  { label: "Contact", href: "#contact" },
];

export default function PortfolioWebsiteClient({ portfolio }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lightboxItem, setLightboxItem] = useState(null);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [activeTheme, setActiveTheme] = useState(portfolio.theme || "ituaku-dark");

  const mosaic = portfolio.mosaic || {};
  const socials = portfolio.socials || {};
  const waNum = String(socials.whatsapp || "").replace(/\D+/g, "");
  const waHref = waNum
    ? `https://wa.me/${waNum}?text=${encodeURIComponent(
        `Halo ${portfolio.full_name}, saya melihat web portofolio Anda (${portfolio.username}) dan ingin berdiskusi.`
      )}`
    : "#contact";

  const isLightTheme = activeTheme === "linear-clean";
  const accentBg =
    activeTheme === "emerald-campus"
      ? "bg-[#134e35] hover:bg-[#0b3826]"
      : "bg-[#E63946] hover:bg-[#d12836]";
  const accentText =
    activeTheme === "emerald-campus" ? "text-[#34d399]" : "text-[#F26B3A]";

  return (
    <div
      className={`min-h-screen font-sans selection:bg-[#E63946]/30 ${
        isLightTheme ? "bg-[#F8FAFC] text-[#0F172A]" : "bg-[#121214] text-white"
      }`}
    >
      {/* 1. STANDALONE PORTFOLIO NAVBAR (ituAku 3-zone header: Brand Left, 8 Nav Links Center, Socials Right) */}
      <header className="sticky top-0 inset-x-0 z-50 h-[70px] bg-[#212121] text-white shadow-md">
        <div className="h-full max-w-[1380px] mx-auto px-5 lg:px-12 flex items-center justify-between gap-4">
          {/* Left Personal Brand Mark */}
          <a href="#home" className="flex items-baseline gap-0.5 group shrink-0">
            <span className="text-[20px] font-medium italic text-[#F26B3A] tracking-tight">
              itu
            </span>
            <span className="text-[22px] font-extrabold text-[#E63946] tracking-tight">
              {portfolio.full_name?.split(" ")[0] || "Aku"}
            </span>
            <span className="ml-2 px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white/75 hidden sm:inline-block">
              /{portfolio.username}
            </span>
          </a>

          {/* Center 8 Anchor Links */}
          <nav
            aria-label="Navigasi Portofolio"
            className="hidden lg:flex items-center gap-6 xl:gap-7 text-[14px] font-normal text-white/90"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#F26B3A] transition-colors whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Quick Socials + Theme Switcher + Mobile Hamburger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                setActiveTheme((cur) =>
                  cur === "ituaku-dark"
                    ? "linear-clean"
                    : cur === "linear-clean"
                    ? "emerald-campus"
                    : "ituaku-dark"
                )
              }
              title="Ganti Nuansa Tema Portofolio"
              aria-label="Ganti Nuansa Tema Portofolio"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">palette</span>
            </button>

            {socials.instagram && (
              <a
                href={socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">photo_camera</span>
              </a>
            )}
            {socials.linkedin && (
              <a
                href={socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">work</span>
              </a>
            )}
            <a
              href={waHref}
              target={waNum ? "_blank" : undefined}
              rel={waNum ? "noopener noreferrer" : undefined}
              aria-label="Hubungi"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">mail</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Buka Menu"
              className="lg:hidden w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white"
            >
              <span className="material-symbols-outlined text-[20px]">
                {mobileMenuOpen ? "close" : "menu"}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#1C1C1E] border-t border-white/10 px-6 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-lg text-xs font-medium text-white/90 hover:bg-white/10"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO / HOME SECTION (#home) */}
      <section
        id="home"
        className={`relative overflow-hidden border-b ${
          isLightTheme ? "bg-white border-slate-200" : "bg-[#18181B] border-white/10"
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-6 lg:px-12 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-current/10 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-[#27a644]" />
              <span>{portfolio.university}</span>
              {portfolio.faculty && (
                <>
                  <span className="opacity-40">•</span>
                  <span className="opacity-80">{portfolio.faculty}</span>
                </>
              )}
            </div>

            <div className="space-y-2">
              <p className={`text-sm font-semibold uppercase tracking-widest ${accentText}`}>
                Halo, Itu Aku —
              </p>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12]">
                {portfolio.full_name}
              </h1>
              <p className="text-lg sm:text-2xl font-medium opacity-85">
                {portfolio.headline}
              </p>
            </div>

            <p className="text-sm sm:text-base leading-relaxed opacity-75 max-w-2xl">
              {portfolio.bio}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={waHref}
                target={waNum ? "_blank" : undefined}
                rel={waNum ? "noopener noreferrer" : undefined}
                className={`px-7 py-3 rounded-full text-white text-xs sm:text-sm font-semibold transition-transform active:scale-95 shadow-md ${accentBg}`}
              >
                Hubungi &amp; Kolaborasi
              </a>
              <a
                href="#portofolio"
                className="px-7 py-3 rounded-full border border-current/25 hover:border-current text-xs sm:text-sm font-semibold transition-colors"
              >
                Lihat Portofolio
              </a>
              {portfolio.cv_url && (
                <a
                  href={portfolio.cv_url}
                  className="px-5 py-3 rounded-full text-xs sm:text-sm font-medium opacity-75 hover:opacity-100 underline underline-offset-4"
                >
                  Unduh CV
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-3xl overflow-hidden border-2 border-white/15 shadow-2xl bg-[#212121]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  portfolio.avatar_url ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80"
                }
                alt={portfolio.full_name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 text-white">
                <p className="text-xs font-semibold">{portfolio.full_name}</p>
                <p className="text-[11px] text-white/75 truncate">{portfolio.headline}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SIGNATURE 2x2 MOSAIC CHECKERBOARD GRID (Exact devha.ituaku.com Pattern) */}
      <section id="about" className="w-full grid grid-cols-1 md:grid-cols-2 gap-0">
        {/* Quadrant 1 (Top-Left): Pure Full-Bleed Visual Tile */}
        <div className="relative min-h-[340px] lg:min-h-[430px] bg-[#18181B] overflow-hidden group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={
              mosaic.photoTopLeft ||
              "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80"
            }
            alt={mosaic.captionTopLeft || portfolio.full_name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-x-0 bottom-4 text-center pointer-events-none">
            <span className="px-3 py-1 rounded bg-black/45 text-[11px] font-semibold tracking-widest uppercase text-white/85">
              {mosaic.captionTopLeft || `${portfolio.full_name} • ALL RIGHTS RESERVED`}
            </span>
          </div>
        </div>

        {/* Quadrant 2 (Top-Right): Interactive Scrimmed CTA Tile ("Kenal lebih jauh" -> "Tentang Saya") */}
        <div className="relative min-h-[340px] lg:min-h-[430px] bg-[#18181B] overflow-hidden flex items-center justify-center text-center p-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={
              mosaic.collageTopRight ||
              "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1000&q=80"
            }
            alt="Tentang Saya"
            className="absolute inset-0 w-full h-full object-cover scale-105 blur-[1px]"
          />
          <div className="absolute inset-0 bg-black/65 hover:bg-black/55 transition-colors" />
          <div className="relative z-10 max-w-md space-y-3 text-white">
            <p className="text-[14px] font-bold tracking-wide text-white/90">
              {mosaic.eyebrowTopRight || "Kenal lebih jauh"}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              {mosaic.titleTopRight || "Tentang Saya"}
            </h2>
            <p className="text-xs sm:text-sm text-white/80 line-clamp-2">
              {portfolio.bio}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setAboutModalOpen(true)}
                className="px-8 py-2.5 rounded-full border-[1.5px] border-white text-white text-xs sm:text-sm font-semibold hover:bg-white hover:text-[#18181B] transition-colors"
              >
                Tentang Saya
              </button>
            </div>
          </div>
        </div>

        {/* Quadrant 3 (Bottom-Left): Interactive Scrimmed Certificate Collage ("Galeri Foto" -> "Behind My Work") */}
        <div className="relative min-h-[340px] lg:min-h-[430px] bg-[#18181B] overflow-hidden flex items-center justify-center text-center p-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={
              mosaic.collageBottomLeft ||
              "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1000&q=80"
            }
            alt="Behind My Work"
            className="absolute inset-0 w-full h-full object-cover scale-105 blur-[1px]"
          />
          <div className="absolute inset-0 bg-black/65 hover:bg-black/55 transition-colors" />
          <div className="relative z-10 max-w-md space-y-3 text-white">
            <p className="text-[14px] font-bold tracking-wide text-white/90">
              {mosaic.eyebrowBottomLeft || "Galeri Foto"}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              {mosaic.titleBottomLeft || "Behind My Work"}
            </h2>
            <p className="text-xs sm:text-sm text-white/80">
              Koleksi sertifikat kompetensi, penghargaan lomba, dan dokumentasi kegiatan.
            </p>
            <div className="pt-2">
              <a
                href="#galery"
                className="inline-block px-8 py-2.5 rounded-full border-[1.5px] border-white text-white text-xs sm:text-sm font-semibold hover:bg-white hover:text-[#18181B] transition-colors"
              >
                Buka Galeri
              </a>
            </div>
          </div>
        </div>

        {/* Quadrant 4 (Bottom-Right): Pure Full-Bleed Visual Tile */}
        <div className="relative min-h-[340px] lg:min-h-[430px] bg-[#18181B] overflow-hidden group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={
              mosaic.photoBottomRight ||
              "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80"
            }
            alt="Aktivitas & Kolaborasi"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
        </div>
      </section>

      {/* 4. EXPERTISE / SKILLS SECTION (#expertise) */}
      <section
        id="expertise"
        className={`py-16 lg:py-20 border-b ${
          isLightTheme ? "bg-[#F8FAFC] border-slate-200" : "bg-[#141417] border-white/10"
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-8">
          <div className="space-y-1">
            <p className={`text-xs font-bold uppercase tracking-widest ${accentText}`}>
              Keahlian Utama
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Expertise &amp; Tech Stack
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {(portfolio.expertise || []).map((group, idx) => (
              <div
                key={group.category || idx}
                className={`rounded-2xl p-6 border ${
                  isLightTheme
                    ? "bg-white border-slate-200 shadow-xs"
                    : "bg-[#1C1C20] border-white/10"
                } space-y-4`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold">{group.category}</h3>
                  <span className="material-symbols-outlined text-[20px] opacity-60">
                    verified
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(group.skills || []).map((skill) => (
                    <span
                      key={skill}
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        isLightTheme
                          ? "bg-slate-100 text-slate-800"
                          : "bg-white/10 text-white/90"
                      }`}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. EXPERIENCE & ACHIEVEMENTS SECTION (#experience) */}
      <section
        id="experience"
        className={`py-16 lg:py-20 border-b ${
          isLightTheme ? "bg-white border-slate-200" : "bg-[#121214] border-white/10"
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-8">
          <div className="space-y-1">
            <p className={`text-xs font-bold uppercase tracking-widest ${accentText}`}>
              Rekam Jejak
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Experience, Organisasi &amp; Prestasi
            </h2>
          </div>

          <div className="space-y-4">
            {(portfolio.experiences || []).map((exp, idx) => (
              <div
                key={`${exp.role}-${idx}`}
                className={`rounded-2xl p-6 border ${
                  isLightTheme
                    ? "bg-[#F8FAFC] border-slate-200"
                    : "bg-[#1C1C20] border-white/10"
                } flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
              >
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-bold">{exp.role}</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E63946]/15 text-[#F26B3A] text-xs font-semibold">
                      {exp.org}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm opacity-80 leading-relaxed">{exp.desc}</p>
                </div>
                <div className="sm:text-right shrink-0 space-y-0.5">
                  <div className="text-xs font-bold">{exp.period}</div>
                  <div className="text-[11px] opacity-60">{exp.location}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. PORTOFOLIO / CASE STUDIES SECTION (#portofolio) */}
      <section
        id="portofolio"
        className={`py-16 lg:py-20 border-b ${
          isLightTheme ? "bg-[#F8FAFC] border-slate-200" : "bg-[#18181B] border-white/10"
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-8">
          <div className="space-y-1">
            <p className={`text-xs font-bold uppercase tracking-widest ${accentText}`}>
              Karya &amp; Proyek
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Selected Portofolio
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {(portfolio.projects || []).map((proj, idx) => (
              <article
                key={`${proj.title}-${idx}`}
                className={`rounded-2xl p-6 border flex flex-col justify-between gap-4 ${
                  isLightTheme
                    ? "bg-white border-slate-200 shadow-xs"
                    : "bg-[#212126] border-white/10"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] font-semibold opacity-80">
                      {proj.category}
                    </span>
                    {proj.metrics && (
                      <span className="text-xs font-bold text-[#27a644]">{proj.metrics}</span>
                    )}
                  </div>
                  <h3 className="text-base font-bold leading-snug">{proj.title}</h3>
                  <p className="text-xs sm:text-sm opacity-75 leading-relaxed">{proj.summary}</p>
                </div>
                <a
                  href={proj.link || "#contact"}
                  className={`inline-flex items-center gap-1 text-xs font-bold ${accentText} hover:underline`}
                >
                  <span>Lihat Studi Kasus</span>
                  <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. GALERY & CERTIFICATES SECTION (#galery — "Behind My Work") */}
      <section
        id="galery"
        className={`py-16 lg:py-20 border-b ${
          isLightTheme ? "bg-white border-slate-200" : "bg-[#121214] border-white/10"
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-8">
          <div className="space-y-1">
            <p className={`text-xs font-bold uppercase tracking-widest ${accentText}`}>
              Sertifikat &amp; Dokumentasi
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Behind My Work (Galeri &amp; Kredensial)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(portfolio.gallery || []).map((item, idx) => (
              <button
                key={`${item.title}-${idx}`}
                type="button"
                onClick={() => setLightboxItem(item)}
                className="group text-left rounded-2xl overflow-hidden border border-white/10 bg-[#1C1C20] relative aspect-[4/3] flex flex-col justify-end"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt={item.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="relative z-10 p-4 text-white space-y-0.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#F26B3A]">
                    {item.issuer}
                  </p>
                  <h3 className="text-xs sm:text-sm font-bold leading-snug line-clamp-2">
                    {item.title}
                  </h3>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 8. SERVICES SECTION (#services) */}
      <section
        id="services"
        className={`py-16 lg:py-20 border-b ${
          isLightTheme ? "bg-[#F8FAFC] border-slate-200" : "bg-[#18181B] border-white/10"
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-8">
          <div className="space-y-1">
            <p className={`text-xs font-bold uppercase tracking-widest ${accentText}`}>
              Layanan &amp; Kolaborasi
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Services Available for Hire
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {(portfolio.services || []).map((svc, idx) => (
              <div
                key={`${svc.title}-${idx}`}
                className={`rounded-2xl p-6 border flex flex-col justify-between gap-4 ${
                  isLightTheme
                    ? "bg-white border-slate-200 shadow-xs"
                    : "bg-[#212126] border-white/10"
                }`}
              >
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#27a644]">{svc.price}</span>
                  <h3 className="text-base font-bold">{svc.title}</h3>
                  <p className="text-xs sm:text-sm opacity-75 leading-relaxed">{svc.desc}</p>
                </div>
                <a
                  href={waHref}
                  target={waNum ? "_blank" : undefined}
                  rel={waNum ? "noopener noreferrer" : undefined}
                  className="w-full py-2.5 rounded-full border border-current/25 hover:bg-white hover:text-[#18181B] text-center text-xs font-semibold transition-colors"
                >
                  Diskusikan Layanan Ini
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. CONTACT SECTION (#contact) & SUBTLE CO-BRAND ATTRIBUTION */}
      <footer id="contact" className="bg-[#18181B] text-white py-16">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-10">
          <div className="rounded-3xl bg-[#212126] border border-white/10 p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-bold uppercase tracking-widest text-[#F26B3A]">
                Get In Touch
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold">
                Tertarik Berkolaborasi atau Merekrut {portfolio.full_name}?
              </h2>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                Hubungi langsung melalui WhatsApp, email akademik, atau jaringan profesional di bawah ini.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={waHref}
                target={waNum ? "_blank" : undefined}
                rel={waNum ? "noopener noreferrer" : undefined}
                className={`px-7 py-3 rounded-full text-white text-xs sm:text-sm font-semibold shadow-md ${accentBg}`}
              >
                Chat via WhatsApp
              </a>
              {socials.email && (
                <a
                  href={`mailto:${socials.email}`}
                  className="px-6 py-3 rounded-full border border-white/30 hover:bg-white hover:text-[#18181B] text-xs sm:text-sm font-semibold transition-colors"
                >
                  Kirim Email
                </a>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
            <p>
              &copy; {new Date().getFullYear()} {portfolio.full_name}. All rights reserved.
            </p>
            <div className="flex items-center gap-3">
              <Link
                href={`/dashboard/portofolio?username=${encodeURIComponent(portfolio.username || "budi")}`}
                className="hover:text-white transition-colors"
              >
                Edit Portofolio
              </Link>
              <span>•</span>
              <Link href="/" className="hover:text-white transition-colors">
                Buat Web Portofolio Mahasiswa di Kampus Kita
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Lightbox Modal for Certificates / Gallery */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="bg-[#1C1C20] border border-white/15 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxItem.image}
              alt={lightboxItem.title}
              className="w-full max-h-[65vh] object-cover"
            />
            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#F26B3A]">{lightboxItem.issuer}</p>
                <h3 className="text-base font-bold mt-0.5">{lightboxItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* About Story Modal */}
      {aboutModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAboutModalOpen(false)}
        >
          <div
            className="bg-[#1C1C20] border border-white/15 rounded-2xl max-w-lg w-full p-6 space-y-4 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Tentang {portfolio.full_name}</h3>
              <button
                type="button"
                onClick={() => setAboutModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <p className="text-xs font-semibold text-[#F26B3A]">
              {portfolio.headline} • {portfolio.university}
            </p>
            <p className="text-sm text-white/80 leading-relaxed">{portfolio.bio}</p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setAboutModalOpen(false)}
                className="px-5 py-2 rounded-full bg-white text-[#18181B] text-xs font-bold"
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
