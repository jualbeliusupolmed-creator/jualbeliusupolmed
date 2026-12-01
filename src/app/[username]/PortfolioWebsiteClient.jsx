"use client";

import { useState, useEffect } from "react";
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

const THEME_CYCLE = [
  "ituaku-dark",
  "linear-clean",
  "emerald-campus",
  "ocean-breeze",
  "sunset-studio",
  "royal-violet",
];

function formatSocialUrl(platform, raw) {
  const val = String(raw || "").trim();
  if (!val) return "";
  if (/^https?:\/\//i.test(val)) return val;
  const handle = val.replace(/^@+/, "");
  if (!handle) return "";
  switch (platform) {
    case "instagram":
      return `https://instagram.com/${handle}`;
    case "linkedin":
      return handle.startsWith("in/")
        ? `https://linkedin.com/${handle}`
        : `https://linkedin.com/in/${handle}`;
    case "github":
      return `https://github.com/${handle}`;
    case "tiktok":
      return `https://tiktok.com/@${handle}`;
    case "youtube":
      return `https://youtube.com/@${handle}`;
    case "behance":
      return `https://behance.net/${handle}`;
    default:
      return `https://${handle}`;
  }
}

export default function PortfolioWebsiteClient({
  portfolio: initialPortfolio,
  initialStorefront = { listings: [], openPoBatches: [] },
}) {
  const [portfolio, setPortfolio] = useState(initialPortfolio);
  const [storefront, setStorefront] = useState(initialStorefront);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lightboxItem, setLightboxItem] = useState(null);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [cvModalOpen, setCvModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTheme, setActiveTheme] = useState(
    initialPortfolio.mosaic?.customTheme || initialPortfolio.theme || "ituaku-dark"
  );

  useEffect(() => {
    if (typeof window !== "undefined" && initialPortfolio?.username) {
      fetch(
        `/api/portofolio?username=${encodeURIComponent(initialPortfolio.username)}&storefront=1&t=${Date.now()}`,
        {
          cache: "no-store",
        }
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.portfolio) {
            setPortfolio(data.portfolio);
            setActiveTheme(
              data.portfolio.mosaic?.customTheme || data.portfolio.theme || "ituaku-dark"
            );
          }
          if (data?.storefront) {
            setStorefront(data.storefront);
          }
        })
        .catch(() => {});
    }
  }, [initialPortfolio?.username]);

  useEffect(() => {
    const anyModalOpen =
      Boolean(lightboxItem) || aboutModalOpen || cardModalOpen || cvModalOpen || mobileMenuOpen;
    if (!anyModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setLightboxItem(null);
        setAboutModalOpen(false);
        setCardModalOpen(false);
        setCvModalOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxItem, aboutModalOpen, cardModalOpen, cvModalOpen, mobileMenuOpen]);

  const mosaic = portfolio.mosaic || {};
  const socials = portfolio.socials || {};
  const vis = {
    mosaic: true,
    stats: true,
    expertise: true,
    experience: true,
    education: true,
    projects: true,
    gallery: true,
    services: true,
    storefront: true,
    testimonials: true,
    ...(mosaic.sectionsVisibility || {}),
  };
  const experiences = Array.isArray(portfolio.experiences) ? portfolio.experiences : [];
  const projects = Array.isArray(portfolio.projects) ? portfolio.projects : [];
  const services = Array.isArray(portfolio.services) ? portfolio.services : [];
  const gallery = Array.isArray(portfolio.gallery) ? portfolio.gallery : [];
  const hasExperienceSection =
    (vis.experience && experiences.length > 0) ||
    (vis.education && Array.isArray(mosaic.education) && mosaic.education.length > 0);
  const hasMosaicTopLeft = Boolean(mosaic.photoTopLeft || mosaic.captionTopLeft);
  const hasMosaicTopRight = Boolean(
    mosaic.collageTopRight || mosaic.eyebrowTopRight || mosaic.titleTopRight || portfolio.bio
  );
  const hasMosaicBottomLeft = Boolean(
    mosaic.collageBottomLeft ||
      mosaic.eyebrowBottomLeft ||
      mosaic.titleBottomLeft ||
      (vis.gallery && gallery.length > 0)
  );
  const hasMosaicBottomRight = Boolean(mosaic.photoBottomRight || mosaic.captionBottomRight);
  const hasMosaicContent =
    hasMosaicTopLeft || hasMosaicTopRight || hasMosaicBottomLeft || hasMosaicBottomRight;
  const visibleNavLinks = NAV_LINKS.filter((item) => {
    switch (item.href) {
      case "#about":
        return vis.mosaic && hasMosaicContent;
      case "#expertise":
        return vis.expertise && (portfolio.expertise || []).length > 0;
      case "#experience":
        return hasExperienceSection;
      case "#portofolio":
        return vis.projects && projects.length > 0;
      case "#services":
        return vis.services && services.length > 0;
      case "#galery":
        return vis.gallery && gallery.length > 0;
      default:
        return true;
    }
  });
  const avatarInitials = String(portfolio.full_name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const waNum = String(socials.whatsapp || portfolio.owner_wa || "").replace(/\D+/g, "");
  const normalizedWa = waNum.startsWith("0") ? `62${waNum.slice(1)}` : waNum;
  const waHref = normalizedWa
    ? `https://wa.me/${normalizedWa}?text=${encodeURIComponent(
        `Halo ${portfolio.full_name}, saya melihat web portofolio Anda (${portfolio.username}) dan ingin berdiskusi.`
      )}`
    : "#contact";

  const isLightTheme = activeTheme === "linear-clean";
  const customAccent = mosaic.accentColor || "#134e35";
  const accentTextDark = customAccent === "#134e35" ? "#34d399" : customAccent;
  const accentText = isLightTheme ? customAccent : accentTextDark;
  const semanticGreenText = isLightTheme ? "text-[#15803d]" : "text-[#34d399]";

  const themeSurface = {
    "ituaku-dark": {
      canvas: "bg-[#121214] text-white",
      altSection: "bg-[#18181B] border-white/10",
      card: "bg-[#1C1C20] border-white/10",
      headerBg: "bg-[#212121]",
    },
    "linear-clean": {
      canvas: "bg-[#F8FAFC] text-[#0F172A]",
      altSection: "bg-white border-slate-200",
      card: "bg-white border-slate-200 shadow-xs",
      headerBg: "bg-[#18181B]",
    },
    "emerald-campus": {
      canvas: "bg-[#041C13] text-white",
      altSection: "bg-[#07271B] border-emerald-500/20",
      card: "bg-[#0B3324] border-emerald-500/20",
      headerBg: "bg-[#03150E]",
    },
    "ocean-breeze": {
      canvas: "bg-[#071324] text-white",
      altSection: "bg-[#0B1D36] border-sky-400/20",
      card: "bg-[#102645] border-sky-400/20",
      headerBg: "bg-[#050E1B]",
    },
    "sunset-studio": {
      canvas: "bg-[#180E12] text-white",
      altSection: "bg-[#221319] border-orange-400/20",
      card: "bg-[#2C1820] border-orange-400/20",
      headerBg: "bg-[#120A0D]",
    },
    "royal-violet": {
      canvas: "bg-[#100C1D] text-white",
      altSection: "bg-[#17112B] border-purple-400/20",
      card: "bg-[#20183B] border-purple-400/20",
      headerBg: "bg-[#0B0814]",
    },
  }[activeTheme] || {
    canvas: "bg-[#121214] text-white",
    altSection: "bg-[#18181B] border-white/10",
    card: "bg-[#1C1C20] border-white/10",
    headerBg: "bg-[#212121]",
  };

  const fontClass =
    mosaic.fontStyle === "serif"
      ? "font-serif"
      : mosaic.fontStyle === "mono"
      ? "font-mono"
      : "font-sans";

  const heroLayout = mosaic.heroLayout || "split-right";
  const brandPrefix = mosaic.brandPrefix || "";
  const brandName = mosaic.brandName || portfolio.full_name?.split(" ")[0] || "";

  const igUrl = formatSocialUrl("instagram", socials.instagram);
  const liUrl = formatSocialUrl("linkedin", socials.linkedin);
  const ghUrl = formatSocialUrl("github", socials.github);
  const ttUrl = formatSocialUrl("tiktok", socials.tiktok);
  const ytUrl = formatSocialUrl("youtube", socials.youtube);
  const beUrl = formatSocialUrl("behance", socials.behance);

  const statsList = Array.isArray(mosaic.stats) ? mosaic.stats : [];
  const educationList = Array.isArray(mosaic.education) ? mosaic.education : [];
  const testimonialsList = Array.isArray(mosaic.testimonials) ? mosaic.testimonials : [];

  return (
    <div className={`min-h-screen ${fontClass} ${themeSurface.canvas}`}>
      {/* 1. STANDALONE PORTFOLIO NAVBAR */}
      <header className={`sticky top-0 inset-x-0 z-50 h-[70px] ${themeSurface.headerBg} text-white shadow-md`}>
        <div className="h-full max-w-[1380px] mx-auto px-5 lg:px-12 flex items-center justify-between gap-4">
          {/* Left Personal Brand Mark */}
          <a href="#home" className="flex items-baseline gap-0.5 group shrink-0">
            <span className="text-[20px] font-medium italic text-[#F26B3A] tracking-tight">
              {brandPrefix}
            </span>
            <span
              className="text-[22px] font-extrabold tracking-tight"
              style={{ color: accentTextDark }}
            >
              {brandName}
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
            {visibleNavLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#F26B3A] transition-colors whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Quick Socials + Digital Card + CV Generator + Theme Switcher */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setCardModalOpen(true)}
              title="Kartu Nama Digital & QR Code"
              aria-label="Kartu Nama Digital & QR Code"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/90 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">qr_code_2</span>
            </button>

            <button
              type="button"
              onClick={() => setCvModalOpen(true)}
              title="Cetak / Unduh CV ATS-Friendly (PDF)"
              aria-label="Cetak / Unduh CV ATS-Friendly (PDF)"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/90 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">description</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveTheme((cur) => {
                  const idx = THEME_CYCLE.indexOf(cur);
                  return THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
                })
              }
              title="Ganti Nuansa Tema Portofolio"
              aria-label="Ganti Nuansa Tema Portofolio"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">palette</span>
            </button>

            {igUrl && (
              <a
                href={igUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">photo_camera</span>
              </a>
            )}
            {liUrl && (
              <a
                href={liUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">work</span>
              </a>
            )}
            {ghUrl && (
              <a
                href={ghUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">code</span>
              </a>
            )}
            <a
              href={waHref}
              target={normalizedWa ? "_blank" : undefined}
              rel={normalizedWa ? "noopener noreferrer" : undefined}
              aria-label="Hubungi"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">mail</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Tutup Menu" : "Buka Menu"}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-11 h-11 rounded-lg bg-white/10 flex items-center justify-center text-white"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {mobileMenuOpen ? "close" : "menu"}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#1C1C1E] border-t border-white/10 px-6 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {visibleNavLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 min-h-11 py-2.5 flex items-center rounded-lg text-xs font-medium text-white/90 hover:bg-white/10"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO / HOME SECTION (#home) */}
      <section id="home" className={`relative overflow-hidden border-b ${themeSurface.altSection}`}>
        <div
          className={`max-w-[1280px] mx-auto px-6 lg:px-12 py-14 lg:py-20 ${
            heroLayout === "centered"
              ? "flex flex-col items-center text-center space-y-8"
              : "grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
          }`}
        >
          <div
            className={`${
              heroLayout === "centered"
                ? "max-w-3xl space-y-5 flex flex-col items-center"
                : heroLayout === "split-left"
                ? "lg:col-span-7 lg:order-2 space-y-5"
                : "lg:col-span-7 space-y-5"
            }`}
          >
            <div className="space-y-2">
              {mosaic.heroGreeting && (
                <p className="text-sm font-medium leading-5 opacity-85">
                  {mosaic.heroGreeting}
                </p>
              )}
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12]">
                {portfolio.full_name}
              </h1>
              <p className="text-lg sm:text-2xl font-medium opacity-85">
                {portfolio.headline}
              </p>
              {(portfolio.university || portfolio.faculty || mosaic.availabilityBadge) && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium opacity-80">
                  {portfolio.university && <span>{portfolio.university}</span>}
                  {portfolio.university && portfolio.faculty && <span aria-hidden="true">-</span>}
                  {portfolio.faculty && <span>{portfolio.faculty}</span>}
                  {mosaic.availabilityBadge && (
                    <span
                      className="px-3 py-1 rounded-full text-xs font-semibold text-white shadow-xs"
                      style={{ backgroundColor: customAccent }}
                    >
                      {mosaic.availabilityBadge}
                    </span>
                  )}
                </div>
              )}
            </div>

            {portfolio.bio && (
              <p className="text-sm sm:text-base leading-relaxed opacity-75 max-w-2xl">
                {portfolio.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={waHref}
                target={normalizedWa ? "_blank" : undefined}
                rel={normalizedWa ? "noopener noreferrer" : undefined}
                style={{ backgroundColor: customAccent }}
                className="px-7 py-3 rounded-full text-white text-xs sm:text-sm font-semibold transition-transform active:scale-95 shadow-md hover:opacity-90"
              >
                {mosaic.primaryCtaText || "Hubungi & Kolaborasi"}
              </a>
              {vis.projects && projects.length > 0 && (
                <a
                  href="#portofolio"
                  className="px-7 py-3 rounded-full border border-current/25 hover:border-current text-xs sm:text-sm font-semibold transition-colors"
                >
                  Lihat Portofolio
                </a>
              )}
              <button
                type="button"
                onClick={() => setCvModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-current/25 hover:border-current text-xs sm:text-sm font-semibold transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">print</span>
                <span>CV ATS (PDF)</span>
              </button>
              <button
                type="button"
                onClick={() => setCardModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-current/25 hover:border-current text-xs sm:text-sm font-semibold transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">qr_code_2</span>
                <span>Kartu QR</span>
              </button>
              {portfolio.cv_url && portfolio.cv_url !== "#contact" && (
                <a
                  href={portfolio.cv_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3 rounded-full text-xs sm:text-sm font-semibold opacity-85 hover:opacity-100 underline underline-offset-4"
                >
                  File CV Asli
                </a>
              )}
            </div>
          </div>

          <div
            className={`${
              heroLayout === "centered"
                ? "flex justify-center"
                : heroLayout === "split-left"
                ? "lg:col-span-5 lg:order-1 flex justify-center lg:justify-start"
                : "lg:col-span-5 flex justify-center lg:justify-end"
            }`}
          >
            <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-3xl overflow-hidden border-2 border-white/15 shadow-2xl bg-[#212121]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {portfolio.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={portfolio.avatar_url}
                  alt={portfolio.full_name}
                  width={320}
                  height={320}
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-full h-full flex items-center justify-center text-5xl font-semibold text-white/70"
                >
                  {avatarInitials}
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 text-white text-left">
                <p className="text-xs font-semibold">{portfolio.full_name}</p>
                <p className="text-[11px] text-white/75 truncate">{portfolio.headline}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Highlight Stats Bar */}
        {vis.stats && statsList.length > 0 && (
          <div className="border-t border-current/10 bg-black/15">
            <div className="max-w-[1280px] mx-auto px-6 lg:px-12 py-6 grid grid-cols-2 sm:grid-cols-4 gap-6">
              {statsList.map((st, idx) => (
                <div key={idx} className="space-y-0.5">
                  <div
                    className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                    style={{ color: accentText }}
                  >
                    {st.value}
                  </div>
                  <div className="text-xs font-medium opacity-75">{st.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. SIGNATURE 2x2 MOSAIC CHECKERBOARD GRID */}
      {vis.mosaic && hasMosaicContent && (
        <section id="about" className="w-full grid grid-cols-1 md:grid-cols-2 gap-0">
          {/* Quadrant 1 (Top-Left): Pure Full-Bleed Visual Tile */}
          {hasMosaicTopLeft && (
            <div className="relative min-h-[340px] lg:min-h-[430px] bg-[#18181B] overflow-hidden group">
              {mosaic.photoTopLeft && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={mosaic.photoTopLeft}
                  alt={mosaic.captionTopLeft || portfolio.full_name}
                  width={800}
                  height={600}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              )}
              {mosaic.captionTopLeft && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-4 pb-4 pt-10 pointer-events-none">
                  <p className="text-sm font-medium leading-5 text-white">
                    {mosaic.captionTopLeft}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Quadrant 2 (Top-Right): Interactive Scrimmed CTA Tile */}
          {hasMosaicTopRight && (
            <div className="relative min-h-[340px] lg:min-h-[430px] bg-[#18181B] overflow-hidden flex items-center justify-center text-center p-8">
              {mosaic.collageTopRight && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={mosaic.collageTopRight}
                  alt=""
                  width={800}
                  height={600}
                  className="absolute inset-0 w-full h-full object-cover scale-105 blur-[1px]"
                />
              )}
              <div className="absolute inset-0 bg-black/65 hover:bg-black/55 transition-colors" />
              <div className="relative z-10 max-w-md space-y-3 text-white">
                {mosaic.eyebrowTopRight && (
                  <p className="text-sm font-medium leading-5 text-white/90">
                    {mosaic.eyebrowTopRight}
                  </p>
                )}
                {mosaic.titleTopRight && (
                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                    {mosaic.titleTopRight}
                  </h2>
                )}
                {portfolio.bio && (
                  <p className="text-xs sm:text-sm text-white/80 line-clamp-2">
                    {portfolio.bio}
                  </p>
                )}
                {portfolio.bio && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setAboutModalOpen(true)}
                      className="px-8 py-2.5 rounded-full border-[1.5px] border-white text-white text-xs sm:text-sm font-semibold hover:bg-white hover:text-[#18181B] transition-colors"
                    >
                      Tentang Saya
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Quadrant 3 (Bottom-Left): Interactive Scrimmed Certificate Collage */}
          {hasMosaicBottomLeft && (
            <div className="relative min-h-[340px] lg:min-h-[430px] bg-[#18181B] overflow-hidden flex items-center justify-center text-center p-8">
              {mosaic.collageBottomLeft && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={mosaic.collageBottomLeft}
                  alt=""
                  width={800}
                  height={600}
                  className="absolute inset-0 w-full h-full object-cover scale-105 blur-[1px]"
                />
              )}
              <div className="absolute inset-0 bg-black/65 hover:bg-black/55 transition-colors" />
              <div className="relative z-10 max-w-md space-y-3 text-white">
                {mosaic.eyebrowBottomLeft && (
                  <p className="text-sm font-medium leading-5 text-white/90">
                    {mosaic.eyebrowBottomLeft}
                  </p>
                )}
                {mosaic.titleBottomLeft && (
                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                    {mosaic.titleBottomLeft}
                  </h2>
                )}
                {vis.gallery && gallery.length > 0 && (
                  <div className="pt-2">
                    <a
                      href="#galery"
                      className="inline-block px-8 py-2.5 rounded-full border-[1.5px] border-white text-white text-xs sm:text-sm font-semibold hover:bg-white hover:text-[#18181B] transition-colors"
                    >
                      Buka Galeri
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Quadrant 4 (Bottom-Right): Pure Full-Bleed Visual Tile */}
          {hasMosaicBottomRight && (
            <div className="relative min-h-[340px] lg:min-h-[430px] bg-[#18181B] overflow-hidden group">
              {mosaic.photoBottomRight && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={mosaic.photoBottomRight}
                  alt={mosaic.captionBottomRight || ""}
                  width={800}
                  height={600}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              )}
              {mosaic.captionBottomRight && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-4 pb-4 pt-10 pointer-events-none">
                  <p className="text-sm font-medium leading-5 text-white">
                    {mosaic.captionBottomRight}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* 4. EXPERTISE / SKILLS SECTION (#expertise) */}
      {vis.expertise && (portfolio.expertise || []).length > 0 && (
        <section id="expertise" className={`py-16 lg:py-20 border-b ${themeSurface.altSection}`}>
          <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-8">
            <div className="space-y-1">
              <p
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: accentText }}
              >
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
                  className={`rounded-2xl p-6 border ${themeSurface.card} space-y-4`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold">{group.category}</h3>
                    <span className="material-symbols-outlined text-[20px] opacity-60" aria-hidden="true">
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
      )}

      {/* 5. EXPERIENCE, ORGANIZATION & EDUCATION SECTION (#experience) */}
      {hasExperienceSection && (
        <section id="experience" className="py-16 lg:py-20 border-b border-current/10">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-12">
            {vis.experience && (portfolio.experiences || []).length > 0 && (
              <div className="space-y-6">
                <div className="space-y-1">
                  <p
                    className="text-xs font-bold uppercase tracking-widest"
                    style={{ color: accentText }}
                  >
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
                      className={`rounded-2xl p-6 border ${themeSurface.card} flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
                    >
                      <div className="flex items-start gap-4 max-w-3xl">
                        {exp.logo && (
                          <div className="w-14 h-14 rounded-xl overflow-hidden border border-white/10 shrink-0 bg-black/20">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={exp.logo}
                              alt={exp.org}
                              width={56}
                              height={56}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base sm:text-lg font-bold">{exp.role}</h3>
                            <span
                              className="px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
                              style={{ backgroundColor: customAccent }}
                            >
                              {exp.org}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
                            {exp.desc}
                          </p>
                        </div>
                      </div>
                      <div className="sm:text-right shrink-0 space-y-0.5">
                        <div className="text-xs font-bold">{exp.period}</div>
                        <div className="text-[11px] opacity-60">{exp.location}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {vis.education && educationList.length > 0 && (
              <div className="space-y-6">
                <div className="space-y-1">
                  <p
                    className="text-xs font-bold uppercase tracking-widest"
                    style={{ color: accentText }}
                  >
                    Latar Belakang Akademik
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    Pendidikan &amp; Kredensial Kampus
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {educationList.map((ed, idx) => (
                    <div
                      key={`${ed.school}-${idx}`}
                      className={`rounded-2xl p-6 border ${themeSurface.card} space-y-2.5`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold opacity-75">{ed.period}</span>
                        {ed.gpa && (
                          <span className={`px-2.5 py-0.5 rounded-full bg-[#27a644]/20 ${semanticGreenText} text-xs font-bold`}>
                            {ed.gpa}
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-bold">{ed.school}</h3>
                      <p className="text-sm font-semibold" style={{ color: accentText }}>
                        {ed.degree}
                      </p>
                      {ed.notes && (
                        <p className="text-xs sm:text-sm opacity-75 leading-relaxed">
                          {ed.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 6. PORTOFOLIO / CASE STUDIES SECTION (#portofolio) */}
      {vis.projects && (portfolio.projects || []).length > 0 && (
        <section id="portofolio" className={`py-16 lg:py-20 border-b ${themeSurface.altSection}`}>
          <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-8">
            <div className="space-y-1">
              <p
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: accentText }}
              >
                Karya &amp; Proyek
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Selected Portofolio &amp; Case Studies
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(portfolio.projects || []).map((proj, idx) => (
                <article
                  key={`${proj.title}-${idx}`}
                  className={`rounded-2xl overflow-hidden border flex flex-col justify-between ${themeSurface.card}`}
                >
                  <div>
                    {proj.image && (
                      <div className="aspect-video w-full overflow-hidden bg-black/20">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={proj.image}
                          alt={proj.title}
                          width={640}
                          height={360}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                    )}
                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-current/10 text-[11px] font-semibold opacity-80">
                          {proj.category}
                        </span>
                        {proj.metrics && (
                          <span className={`text-xs font-bold ${semanticGreenText}`}>{proj.metrics}</span>
                        )}
                      </div>
                      <h3 className="text-base font-bold leading-snug">{proj.title}</h3>
                      <p className="text-xs sm:text-sm opacity-75 leading-relaxed">
                        {proj.summary}
                      </p>
                      {Array.isArray(proj.tags) && proj.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {proj.tags.map((tg) => (
                            <span
                              key={tg}
                              className="px-2 py-0.5 rounded bg-current/10 text-[10px] font-medium opacity-75"
                            >
                              {tg}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="px-6 pb-5">
                    <a
                      href={proj.link || waHref}
                      style={{ color: accentText }}
                      className="inline-flex items-center min-h-11 text-xs font-bold hover:underline"
                    >
                      <span>Diskusikan Proyek Ini</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. GALERY & CERTIFICATES SECTION (#galery — "Behind My Work") */}
      {vis.gallery && (portfolio.gallery || []).length > 0 && (
        <section id="galery" className="py-16 lg:py-20 border-b border-current/10">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-8">
            <div className="space-y-1">
              <p
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: accentText }}
              >
                Sertifikat &amp; Dokumentasi
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Behind My Work (Galeri &amp; Kredensial)
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(portfolio.gallery || [])
                .filter((item) => item && item.image)
                .map((item, idx) => (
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
                      width={480}
                      height={360}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                    <div className="relative z-10 p-4 text-white space-y-0.5">
                      <p
                        className="text-[10px] font-semibold uppercase tracking-wider"
                        style={{ color: accentTextDark }}
                      >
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
      )}

      {/* 8. SERVICES SECTION (#services) */}
      {vis.services && (portfolio.services || []).length > 0 && (
        <section id="services" className={`py-16 lg:py-20 border-b ${themeSurface.altSection}`}>
          <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-8">
            <div className="space-y-1">
              <p
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: accentText }}
              >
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
                  className={`rounded-2xl p-6 border flex flex-col justify-between gap-5 ${themeSurface.card}`}
                >
                  <div className="space-y-3">
                    <span className={`text-xs font-bold ${semanticGreenText}`}>{svc.price}</span>
                    <h3 className="text-base font-bold">{svc.title}</h3>
                    <p className="text-xs sm:text-sm opacity-75 leading-relaxed">{svc.desc}</p>
                    {Array.isArray(svc.features) && svc.features.length > 0 && (
                      <ul className="space-y-1.5 pt-1">
                        {svc.features.map((ft) => (
                          <li key={ft} className="flex items-center gap-2 text-xs opacity-85">
                            <span className={`material-symbols-outlined text-[15px] ${semanticGreenText}`} aria-hidden="true">
                              check_circle
                            </span>
                            <span>{ft}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <a
                    href={waHref}
                    target={normalizedWa ? "_blank" : undefined}
                    rel={normalizedWa ? "noopener noreferrer" : undefined}
                    className="w-full min-h-11 py-2.5 flex items-center justify-center rounded-full border border-current/25 hover:bg-white hover:text-[#18181B] text-center text-xs font-semibold transition-colors"
                  >
                    Diskusikan Layanan Ini
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8.5 LIVE STOREFRONT & OPEN PO SECTION (#storefront) */}
      {vis.storefront &&
        ((storefront?.listings || []).length > 0 || (storefront?.openPoBatches || []).length > 0) && (
          <section id="storefront" className="py-16 lg:py-20 border-b border-current/10">
            <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                  <p
                    className="text-xs font-bold uppercase tracking-widest"
                    style={{ color: accentText }}
                  >
                    Etalase Kampus Kita
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    Produk, Jasa &amp; Pre-Order Aktif dari {portfolio.full_name}
                  </h2>
                </div>
                <Link
                  href="/"
                  className="inline-flex items-center min-h-11 text-xs font-semibold opacity-75 hover:opacity-100 underline underline-offset-4"
                >
                  Lihat Semua di Marketplace
                </Link>
              </div>

              {(storefront?.openPoBatches || []).length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider opacity-75">
                    Pre-Order (Open PO) Sedang Dibuka
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {storefront.openPoBatches.map((po) => (
                      <div
                        key={po.id}
                        className={`rounded-2xl overflow-hidden border flex flex-col justify-between ${themeSurface.card}`}
                      >
                        <div>
                          {po.image_url && (
                            <div className="aspect-video w-full overflow-hidden bg-black/20">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={po.image_url}
                                alt={po.title}
                                width={640}
                                height={360}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="p-5 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white"
                                style={{ backgroundColor: customAccent }}
                              >
                                OPEN PO • {po.category}
                              </span>
                              <span className={`text-xs font-bold ${semanticGreenText}`}>
                                {po.reserved_count}/{po.quota} Slot
                              </span>
                            </div>
                            <h4 className="text-base font-bold leading-snug">{po.title}</h4>
                            <p className={`text-sm font-extrabold ${semanticGreenText}`}>
                              Rp {Number(po.price_idr || 0).toLocaleString("id-ID")} / {po.unit}
                            </p>
                            <p className="text-xs opacity-70">
                              Titik ambil: {po.pickup_point}
                            </p>
                          </div>
                        </div>
                        <div className="px-5 pb-5">
                          <Link
                            href={`/open-po?batch=${encodeURIComponent(po.id)}`}
                            style={{ backgroundColor: customAccent }}
                            className="flex items-center justify-center w-full min-h-11 py-2.5 rounded-full text-white text-center text-xs font-semibold hover:opacity-90"
                          >
                            Ikut Pre-Order Sekarang
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(storefront?.listings || []).length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider opacity-75">
                    Barang &amp; Jasa Ready di Toko
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {storefront.listings.map((item) => (
                      <div
                        key={item.id}
                        className={`rounded-2xl overflow-hidden border flex flex-col justify-between ${themeSurface.card}`}
                      >
                        <div>
                          <div className="aspect-square w-full overflow-hidden bg-black/20 relative">
                            {item.image_url ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={item.image_url}
                                alt={item.title}
                                width={400}
                                height={400}
                                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center opacity-40">
                                <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                                  shopping_bag
                                </span>
                              </div>
                            )}
                            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-semibold">
                              {item.category || "Produk"}
                            </span>
                          </div>
                          <div className="p-4 space-y-1">
                            <h4 className="text-xs sm:text-sm font-bold line-clamp-2 leading-snug">
                              {item.title}
                            </h4>
                            <p className={`text-sm font-extrabold ${semanticGreenText}`}>
                              Rp {Number(item.price || 0).toLocaleString("id-ID")}
                            </p>
                          </div>
                        </div>
                        <div className="px-4 pb-4">
                          <a
                            href={
                              normalizedWa
                                ? `https://wa.me/${normalizedWa}?text=${encodeURIComponent(
                                    `Halo ${portfolio.full_name}, saya tertarik dengan "${item.title}" (Rp ${Number(
                                      item.price || 0
                                    ).toLocaleString("id-ID")}) di halaman portofolio Anda.`
                                  )}`
                                : `/produk/${item.id}`
                            }
                            target={normalizedWa ? "_blank" : undefined}
                            rel={normalizedWa ? "noopener noreferrer" : undefined}
                            className="flex items-center justify-center w-full min-h-11 py-2 rounded-full border border-current/25 hover:bg-white hover:text-[#18181B] text-center text-xs font-semibold transition-colors"
                          >
                            Pesan / Tanya Produk
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

      {/* 9. TESTIMONIALS & RECOMMENDATIONS */}
      {vis.testimonials && testimonialsList.length > 0 && (
        <section className="py-16 lg:py-20 border-b border-current/10">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-8">
            <div className="space-y-1">
              <p
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: accentText }}
              >
                Rekomendasi &amp; Ulasan
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Apa Kata Dosen, Klien &amp; Rekan Tim
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {testimonialsList.map((tm, idx) => (
                <div
                  key={`${tm.name}-${idx}`}
                  className={`rounded-2xl p-6 border ${themeSurface.card} space-y-4`}
                >
                  <p className="text-sm italic opacity-85 leading-relaxed">
                    &ldquo;{tm.quote}&rdquo;
                  </p>
                  <div className="flex items-center gap-3">
                    {tm.avatar ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={tm.avatar}
                          alt={tm.name}
                          width={40}
                          height={40}
                          className="w-10 h-10 rounded-full object-cover border border-white/15"
                        />
                      </>
                    ) : (
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-xs"
                        style={{ backgroundColor: customAccent }}
                      >
                        {(tm.name || "K").charAt(0)}
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-bold">{tm.name}</p>
                      <p className="text-[11px] opacity-65">{tm.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 10. CONTACT SECTION (#contact) & SUBTLE CO-BRAND ATTRIBUTION */}
      <footer id="contact" className="bg-[#18181B] text-white py-16">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-10">
          <div className="rounded-3xl bg-[#212126] border border-white/10 p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <p
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: accentTextDark }}
              >
                Get In Touch
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold">
                Tertarik Berkolaborasi atau Merekrut {portfolio.full_name}?
              </h2>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                Hubungi langsung melalui WhatsApp, email akademik, atau jaringan profesional di bawah ini.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {igUrl && (
                  <a
                    href={igUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-3.5 min-h-11 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium"
                  >
                    Instagram
                  </a>
                )}
                {liUrl && (
                  <a
                    href={liUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-3.5 min-h-11 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium"
                  >
                    LinkedIn
                  </a>
                )}
                {ghUrl && (
                  <a
                    href={ghUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-3.5 min-h-11 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium"
                  >
                    GitHub
                  </a>
                )}
                {ttUrl && (
                  <a
                    href={ttUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-3.5 min-h-11 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium"
                  >
                    TikTok
                  </a>
                )}
                {ytUrl && (
                  <a
                    href={ytUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-3.5 min-h-11 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium"
                  >
                    YouTube
                  </a>
                )}
                {beUrl && (
                  <a
                    href={beUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-3.5 min-h-11 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium"
                  >
                    Behance
                  </a>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={waHref}
                target={normalizedWa ? "_blank" : undefined}
                rel={normalizedWa ? "noopener noreferrer" : undefined}
                style={{ backgroundColor: customAccent }}
                className="inline-flex items-center justify-center min-h-11 px-7 py-3 rounded-full text-white text-xs sm:text-sm font-semibold shadow-md hover:opacity-90"
              >
                Chat via WhatsApp
              </a>
              {socials.email && (
                <a
                  href={`mailto:${socials.email}`}
                  className="inline-flex items-center justify-center min-h-11 px-6 py-3 rounded-full border border-white/30 hover:bg-white hover:text-[#18181B] text-xs sm:text-sm font-semibold transition-colors"
                >
                  Kirim Email
                </a>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/75">
            <p>
              &copy; {new Date().getFullYear()} {portfolio.full_name}. All rights reserved.
            </p>
            <div className="flex items-center gap-3">
              <Link
                href={`/dashboard/portofolio?username=${encodeURIComponent(portfolio.username)}`}
                className="inline-flex items-center min-h-11 hover:text-white transition-colors"
              >
                Edit Portofolio
              </Link>
              <span aria-hidden="true">•</span>
              <Link href="/" className="inline-flex items-center min-h-11 hover:text-white transition-colors">
                Buat Web Portofolio Mahasiswa di Kampus Kita
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Lightbox Modal for Certificates / Gallery */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title || "Detail Galeri"}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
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
              width={800}
              height={600}
              className="w-full max-h-[65vh] object-cover"
            />
            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold" style={{ color: accentTextDark }}>
                  {lightboxItem.issuer}
                </p>
                <h3 className="text-base font-bold mt-0.5">{lightboxItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="px-4 min-h-11 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold"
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
          role="dialog"
          aria-modal="true"
          aria-label={`Tentang ${portfolio.full_name}`}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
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
                aria-label="Tutup dialog Tentang"
                className="min-w-11 min-h-11 rounded-lg hover:bg-white/10 flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>
            <p className="text-xs font-semibold" style={{ color: accentTextDark }}>
              {portfolio.headline} • {portfolio.university}
            </p>
            <p className="text-sm text-white/80 leading-relaxed whitespace-pre-line">
              {portfolio.bio}
            </p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setAboutModalOpen(false)}
                className="px-5 min-h-11 py-2 rounded-full bg-white text-[#18181B] text-xs font-bold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIGITAL BUSINESS CARD & QR CODE MODAL */}
      {cardModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kartu Nama Digital dan QR Code"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setCardModalOpen(false)}
        >
          <div
            className="bg-[#141516] border border-white/15 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 text-center space-y-3 relative bg-[#141516]">
              <button
                type="button"
                onClick={() => setCardModalOpen(false)}
                aria-label="Tutup kartu nama digital"
                className="absolute top-3 right-3 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>

              <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-white/30 mx-auto shadow-lg bg-[#212121]">
                {portfolio.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={portfolio.avatar_url}
                    alt={portfolio.full_name}
                    width={80}
                    height={80}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="w-full h-full flex items-center justify-center text-xl font-semibold text-white/70"
                  >
                    {avatarInitials}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-lg font-bold">{portfolio.full_name}</h3>
                <p className="text-xs font-semibold" style={{ color: accentTextDark }}>
                  {portfolio.headline}
                </p>
                <p className="text-[11px] text-white/75 mt-0.5">
                  {portfolio.university} {portfolio.faculty ? `• ${portfolio.faculty}` : ""}
                </p>
              </div>

              {/* QR Code Container */}
              <div className="bg-white p-4 rounded-2xl inline-block mx-auto shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(
                    `https://kampuskita.my.id/${portfolio.username}`
                  )}`}
                  alt={`QR Code kampuskita.my.id/${portfolio.username}`}
                  width={176}
                  height={176}
                  className="w-44 h-44"
                />
              </div>

              <p className="text-xs font-mono text-white/80">
                kampuskita.my.id/{portfolio.username}
              </p>
            </div>

            <div className="p-5 bg-[#212126] border-t border-white/10 flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const url = `https://kampuskita.my.id/${portfolio.username}`;
                    navigator.clipboard?.writeText(url);
                    setCopiedLink(true);
                    setTimeout(() => setCopiedLink(false), 2500);
                  }}
                  className="min-h-11 py-2.5 px-4 rounded-xl bg-white text-[#18181B] text-xs font-bold hover:bg-slate-100 transition-colors"
                >
                  {copiedLink ? "Link Tersalin!" : "Salin Link Portofolio"}
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Lihat Web Portofolio & CV resmi ${portfolio.full_name} (${portfolio.headline}) di https://kampuskita.my.id/${portfolio.username}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ backgroundColor: customAccent }}
                  className="min-h-11 py-2.5 px-4 rounded-xl text-white text-xs font-bold text-center flex items-center justify-center hover:opacity-90 transition-opacity"
                >
                  Bagikan ke WA
                </a>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCardModalOpen(false);
                  setCvModalOpen(true);
                }}
                className="w-full min-h-11 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold"
              >
                Buka &amp; Cetak Resume ATS-Friendly (PDF)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ATS-FRIENDLY CV / RESUME PRINTABLE MODAL */}
      {cvModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Resume atau CV ATS-Friendly Otomatis"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setCvModalOpen(false)}
        >
          <div
            className="bg-white text-slate-900 rounded-2xl max-w-3xl w-full my-auto overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Action Toolbar (Hidden when printing) */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between gap-4 print:hidden">
              <div>
                <h3 className="text-sm font-bold">Resume / CV ATS-Friendly Otomatis</h3>
                <p className="text-[11px] text-slate-300">
                  Klik &ldquo;Cetak / Simpan PDF&rdquo; lalu pilih &ldquo;Save as PDF&rdquo; pada dialog printer browser.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{ backgroundColor: customAccent }}
                  className="inline-flex items-center gap-1.5 px-4 min-h-11 py-2 rounded-xl text-white text-xs font-bold shadow-sm"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">print</span>
                  <span>Cetak / Simpan PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCvModalOpen(false)}
                  className="px-3 min-h-11 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold"
                >
                  Tutup
                </button>
              </div>
            </div>

            {/* Printable ATS Document Area */}
            <div className="p-6 sm:p-10 space-y-6 max-h-[80vh] overflow-y-auto print:max-h-none print:overflow-visible font-sans text-slate-900">
              {/* Header Identity */}
              <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight uppercase">
                    {portfolio.full_name}
                  </h1>
                  <p className="text-sm font-bold text-slate-700 mt-0.5">{portfolio.headline}</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {portfolio.university} {portfolio.faculty ? `• ${portfolio.faculty}` : ""}
                  </p>
                </div>
                <div className="text-xs text-slate-700 sm:text-right space-y-0.5">
                  <p className="font-mono font-semibold">
                    kampuskita.my.id/{portfolio.username}
                  </p>
                  {socials.email && <p>{socials.email}</p>}
                  {normalizedWa && <p>WA: +{normalizedWa}</p>}
                </div>
              </div>

              {/* Summary */}
              {portfolio.bio && (
                <div className="space-y-1">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
                    Ringkasan Profesional
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-700">{portfolio.bio}</p>
                </div>
              )}

              {/* Education */}
              {educationList.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
                    Pendidikan
                  </h2>
                  <div className="space-y-2.5">
                    {educationList.map((ed, idx) => (
                      <div key={idx}>
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>
                            {ed.school} - {ed.degree}
                          </span>
                          <span>{ed.period}</span>
                        </div>
                        {ed.gpa && (
                          <p className="text-[11px] font-semibold text-slate-700">{ed.gpa}</p>
                        )}
                        {ed.notes && <p className="text-[11px] text-slate-600 mt-0.5">{ed.notes}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Experience */}
              {(portfolio.experiences || []).length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
                    Pengalaman Kerja, Organisasi &amp; Prestasi
                  </h2>
                  <div className="space-y-3">
                    {(portfolio.experiences || []).map((exp, idx) => (
                      <div key={idx}>
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>
                            {exp.role} • {exp.org}
                          </span>
                          <span>
                            {exp.period} {exp.location ? `(${exp.location})` : ""}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-700 mt-0.5 leading-relaxed">
                          {exp.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Projects */}
              {(portfolio.projects || []).length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
                    Proyek &amp; Studi Kasus Pilihan
                  </h2>
                  <div className="space-y-2.5">
                    {(portfolio.projects || []).map((pr, idx) => (
                      <div key={idx}>
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>
                            {pr.title} ({pr.category})
                          </span>
                          {pr.metrics && <span className="text-emerald-700">{pr.metrics}</span>}
                        </div>
                        <p className="text-[11px] text-slate-700 mt-0.5">{pr.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Skills */}
              {(portfolio.expertise || []).length > 0 && (
                <div className="space-y-1.5">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
                    Keahlian &amp; Tech Stack
                  </h2>
                  <div className="space-y-1 text-xs">
                    {(portfolio.expertise || []).map((g, idx) => (
                      <p key={idx}>
                        <strong className="font-bold">{g.category}:</strong>{" "}
                        <span className="text-slate-700">{(g.skills || []).join(", ")}</span>
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
