const RESERVED_SHORT_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "blog",
  "c",
  "cara-bergabung",
  "cari-teman",
  "chat",
  "chat-wa",
  "daftar-harga",
  "dashboard",
  "dicari",
  "distributor",
  "edit",
  "faq",
  "favorit",
  "gabung-admin",
  "jasa",
  "jelajahi",
  "jual",
  "jual-beli",
  "kebijakan-privasi",
  "keranjang",
  "linusku",
  "mading",
  "menfess",
  "offline",
  "open-po",
  "oprec",
  "organisasi",
  "panduan-aman",
  "penjual",
  "portofolio",
  "produk",
  "profil",
  "progres",
  "refund-policy",
  "return-policy",
  "sosial",
  "swap",
  "syarat-ketentuan",
  "teman",
  "toko",
]);

function normalizeDestinationUrl(rawUrl) {
  const value = String(rawUrl || "").trim();
  if (!value) throw new Error("URL tujuan direct link wajib diisi.");
  if (value.startsWith("/") && !value.startsWith("//")) {
    return value.slice(0, 1000);
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error("invalid");
    }
    return parsed.toString();
  } catch {
    throw new Error("URL tujuan harus diawali https://, http://, atau /path.");
  }
}

export function normalizeShortLinks(rawList) {
  if (!Array.isArray(rawList)) {
    throw new Error("Daftar direct link tidak valid.");
  }
  if (rawList.length > 50) {
    throw new Error("Maksimal 50 direct link kustom.");
  }

  const seen = new Set();
  const normalized = [];

  for (const item of rawList) {
    if (!item || typeof item !== "object") {
      throw new Error("Format item direct link tidak valid.");
    }
    const slug = String(item.slug || "")
      .trim()
      .replace(/^\/+/, "")
      .toLowerCase();

    if (!/^[a-z0-9][a-z0-9-_]{0,48}$/.test(slug)) {
      throw new Error(
        `Slug "${slug || "(kosong)"}" hanya boleh huruf kecil, angka, tanda hubung (-), atau garis bawah (_).`
      );
    }
    if (RESERVED_SHORT_SLUGS.has(slug)) {
      throw new Error(`Slug "/${slug}" sudah dipakai rute bawaan sistem.`);
    }
    if (seen.has(slug)) {
      throw new Error(`Slug "/${slug}" duplikat.`);
    }
    seen.add(slug);

    const url = normalizeDestinationUrl(item.url);
    const label = String(item.label || "").trim().slice(0, 80);

    normalized.push({
      slug,
      url,
      label,
      active: item.active !== false,
    });
  }

  return normalized;
}

export function findMatchingShortLink(shortLinks, rawSlug) {
  if (!Array.isArray(shortLinks) || !rawSlug) return null;
  const target = String(rawSlug).trim().replace(/^\/+/, "").toLowerCase();
  if (!target) return null;
  return (
    shortLinks.find(
      (item) =>
        item &&
        item.active !== false &&
        typeof item.slug === "string" &&
        item.slug.trim().toLowerCase() === target &&
        typeof item.url === "string" &&
        item.url.trim().length > 0
    ) || null
  );
}
