export function buildDefaultPromoSlides(promoBanner = {}) {
  return [
    {
      id: "promo-main",
      enabled: promoBanner?.enabled !== false,
      badge: promoBanner?.badge || "Open PO",
      title: promoBanner?.title || "Ikuti Open PO Terbaru!",
      subtitle:
        promoBanner?.subtitle ||
        "Pesan bareng teman sejurusan, lebih hemat ongkir, praktis, dan terpercaya.",
      cta: promoBanner?.cta || "Lihat Open PO",
      href: promoBanner?.href || "/open-po",
      imageUrl: promoBanner?.imageUrl || "",
      theme: "default",
    },
    {
      id: "promo-linusku",
      enabled: true,
      badge: "LINUSKU Live",
      title: "Pantau Bus Kampus Real-Time",
      subtitle: "Cek posisi armada, rute koridor, dan halte terdekat di sekitar USU.",
      cta: "Buka Peta",
      href: "/linusku",
      imageUrl: "",
      theme: "default",
    },
    {
      id: "promo-wtb",
      enabled: true,
      badge: "Titip Cari",
      title: "Belum Ketemu Barangnya? Buat WTB!",
      subtitle:
        "Pasang permintaan barang beserta budget, biar penjual kampus yang hubungi kamu.",
      cta: "Buat WTB",
      href: "/dicari",
      imageUrl: "",
      theme: "default",
    },
  ];
}

const ALLOWED_THEMES = new Set(["default", "emerald", "dark", "amber"]);

function safeBannerHref(rawHref) {
  const value = String(rawHref || "").trim();
  if (!value) return "/";
  if (value.startsWith("/") && !value.startsWith("//")) {
    return value.slice(0, 500);
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    // fallback below
  }
  throw new Error("Link tujuan banner harus diawali /, https://, atau http://.");
}

function safeBannerImageUrl(rawUrl) {
  const value = String(rawUrl || "").trim();
  if (!value) return "";
  if (value.startsWith("/") && !value.startsWith("//")) return value.slice(0, 500);
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:") return parsed.toString().slice(0, 500);
  } catch {
    // invalid
  }
  throw new Error("URL gambar banner harus berupa HTTPS yang valid.");
}

export function normalizePromoSlides(rawSlides) {
  if (!Array.isArray(rawSlides)) {
    throw new Error("Daftar slide banner tidak valid.");
  }
  if (rawSlides.length > 20) {
    throw new Error("Maksimal 20 slide banner.");
  }

  return rawSlides.map((slide, index) => {
    if (!slide || typeof slide !== "object") {
      throw new Error("Data slide banner tidak valid.");
    }
    const id =
      String(slide.id || `slide-${index + 1}`)
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, 40) || `slide-${index + 1}`;
    const badge = String(slide.badge || "").trim().slice(0, 32);
    const title = String(slide.title || "").trim().slice(0, 120);
    const subtitle = String(slide.subtitle || "").trim().slice(0, 240);
    const cta = String(slide.cta || "").trim().slice(0, 40);
    const imageUrl = safeBannerImageUrl(slide.imageUrl);
    const href = safeBannerHref(slide.href);
    const theme = ALLOWED_THEMES.has(slide.theme) ? slide.theme : "default";

    if (!title && !imageUrl) {
      throw new Error(`Slide #${index + 1} wajib memiliki Judul atau Gambar banner.`);
    }

    return {
      id,
      enabled: slide.enabled !== false,
      badge,
      title,
      subtitle,
      cta,
      href,
      imageUrl,
      theme,
    };
  });
}

export function buildPublicPromoSlides(settings) {
  const site = settings?.site || {};
  const hasCustomSlides = Array.isArray(settings?.promoSlides);
  if (!hasCustomSlides && site.promoBannerEnabled === false) return [];

  const slides = hasCustomSlides
    ? settings.promoSlides
    : buildDefaultPromoSlides({
        enabled: site.promoBannerEnabled !== false,
        badge: site.promoBannerBadge,
        title: site.promoBannerTitle,
        subtitle: site.promoBannerSubtitle,
        cta: site.promoBannerCta,
        href: site.promoBannerHref,
        imageUrl: site.promoBannerImageUrl,
      });

  return normalizePromoSlides(slides).filter((slide) => slide.enabled);
}
