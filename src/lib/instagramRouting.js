import { getAdminClient } from "@/lib/supabaseAdmin";
import { getInstagramAccountCredentials } from "@/lib/instagramAccountCredentials";
import { postToInstagram } from "@/lib/meta";
import { buildSlug } from "@/lib/slug";

export const INSTAGRAM_ROLES = ["jualan", "menfess", "kabar_kampus", "open_po", "wtb"];

export const DEFAULT_INSTAGRAM_FEEDS = {
  jualan: {
    autoPublish: true,
    headerLabel: "",
    includePrice: true,
    includeLocation: true,
    includeLink: true,
    hashtags: "#JualBeliUSU #POLMED #MarketplaceKampus #KatalogUSUPolmed",
    minPrice: 0,
    requirePhoto: false,
    excludedCategories: [],
  },
  menfess: {
    autoPublish: true,
    headerLabel: "MENFESS USU POLMED",
    includeSender: true,
    includeLink: false,
    hashtags: "#USU #POLMED #MenfessUSU #MenfessPOLMED",
  },
  kabar_kampus: {
    autoPublish: true,
    headerLabel: "KABAR KAMPUS",
    includeSender: true,
    includeLink: true,
    hashtags: "#KabarKampus #USU #POLMED #KampusKita",
  },
  open_po: {
    autoPublish: true,
    headerLabel: "OPEN PO KAMPUS",
    includePrice: true,
    includeLocation: true,
    includeLink: true,
    hashtags: "#OpenPOKampus #USU #POLMED #KampusKita",
  },
  wtb: {
    autoPublish: true,
    headerLabel: "DICARI (WTB)",
    includePrice: true,
    includeLocation: true,
    includeLink: true,
    hashtags: "#DicariUSU #WTBKampus #KampusKita",
  },
};

export const DEFAULT_INSTAGRAM_ROUTING = {
  accounts: {},
  feeds: DEFAULT_INSTAGRAM_FEEDS,
  quietHours: {
    enabled: false,
    startHour: 7,
    endHour: 22,
  },
  alertOnFailure: true,
  commentAutoReply: {
    enabled: false,
    keywords: ["mau", "harga", "link", "beli"],
    replyText: "Cek detail & chat penjual langsung di https://www.kampuskita.my.id atau DM kami ya!",
  },
};

function sanitizeHour(val, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(23, Math.floor(num)));
}

function sanitizeFeedConfig(raw, defaults) {
  const src = raw && typeof raw === "object" ? raw : {};
  const base = {
    autoPublish: src.autoPublish !== undefined ? Boolean(src.autoPublish) : defaults.autoPublish,
    headerLabel: String(src.headerLabel ?? defaults.headerLabel).trim().slice(0, 80),
    includePrice: src.includePrice !== undefined ? Boolean(src.includePrice) : Boolean(defaults.includePrice),
    includeLocation: src.includeLocation !== undefined ? Boolean(src.includeLocation) : Boolean(defaults.includeLocation),
    includeSender: src.includeSender !== undefined ? Boolean(src.includeSender) : Boolean(defaults.includeSender),
    includeLink: src.includeLink !== undefined ? Boolean(src.includeLink) : Boolean(defaults.includeLink),
    hashtags: String(src.hashtags ?? defaults.hashtags).trim().slice(0, 300),
  };

  if (defaults.minPrice !== undefined || src.minPrice !== undefined) {
    const rawMin = Number(src.minPrice ?? defaults.minPrice ?? 0);
    base.minPrice = Number.isFinite(rawMin) ? Math.max(0, Math.min(1_000_000_000, Math.floor(rawMin))) : 0;
  }
  if (defaults.requirePhoto !== undefined || src.requirePhoto !== undefined) {
    base.requirePhoto = src.requirePhoto !== undefined ? Boolean(src.requirePhoto) : Boolean(defaults.requirePhoto);
  }
  if (defaults.excludedCategories !== undefined || src.excludedCategories !== undefined) {
    const cats = Array.isArray(src.excludedCategories)
      ? src.excludedCategories
      : typeof src.excludedCategories === "string"
        ? src.excludedCategories.split(",")
        : defaults.excludedCategories || [];
    base.excludedCategories = [...new Set(cats.map((c) => String(c || "").trim()).filter(Boolean))].slice(0, 50);
  }

  return base;
}

export function normalizeInstagramRouting(raw, legacyMadingAccountId = null) {
  const src = raw && typeof raw === "object" ? raw : {};
  const accountsIn = src.accounts && typeof src.accounts === "object" ? src.accounts : {};
  const accounts = {};

  for (const [accountId, cfg] of Object.entries(accountsIn)) {
    const id = String(accountId || "").trim();
    if (!id || !cfg || typeof cfg !== "object") continue;
    const roles = Array.isArray(cfg.roles)
      ? [...new Set(cfg.roles.map((r) => String(r || "").trim()).filter((r) => INSTAGRAM_ROLES.includes(r)))]
      : [];
    accounts[id] = {
      roles,
      scopeMode: cfg.scopeMode === "all" ? "all" : "matched_campus",
      enabled: cfg.enabled !== false,
    };
  }

  // Backward-compatibility: jika belum ada routing eksplisit untuk madingAccountId lama,
  // pastikan akun mading yang sudah dipilih tetap aktif untuk menfess & kabar_kampus.
  const legacyId = String(legacyMadingAccountId || "").trim();
  if (legacyId && !accounts[legacyId]) {
    accounts[legacyId] = {
      roles: ["menfess", "kabar_kampus"],
      scopeMode: "all",
      enabled: true,
    };
  }

  const feedsIn = src.feeds && typeof src.feeds === "object" ? src.feeds : {};
  const qhIn = src.quietHours && typeof src.quietHours === "object" ? src.quietHours : {};
  const carIn = src.commentAutoReply && typeof src.commentAutoReply === "object" ? src.commentAutoReply : {};

  const rawKeywords = Array.isArray(carIn.keywords)
    ? carIn.keywords
    : typeof carIn.keywords === "string"
      ? carIn.keywords.split(",")
      : DEFAULT_INSTAGRAM_ROUTING.commentAutoReply.keywords;
  const keywords = [...new Set(rawKeywords.map((k) => String(k || "").trim().toLowerCase()).filter(Boolean))].slice(0, 30);

  return {
    accounts,
    feeds: {
      jualan: sanitizeFeedConfig(feedsIn.jualan, DEFAULT_INSTAGRAM_FEEDS.jualan),
      menfess: sanitizeFeedConfig(feedsIn.menfess, DEFAULT_INSTAGRAM_FEEDS.menfess),
      kabar_kampus: sanitizeFeedConfig(feedsIn.kabar_kampus, DEFAULT_INSTAGRAM_FEEDS.kabar_kampus),
      open_po: sanitizeFeedConfig(feedsIn.open_po, DEFAULT_INSTAGRAM_FEEDS.open_po),
      wtb: sanitizeFeedConfig(feedsIn.wtb, DEFAULT_INSTAGRAM_FEEDS.wtb),
    },
    quietHours: {
      enabled: qhIn.enabled !== undefined ? Boolean(qhIn.enabled) : DEFAULT_INSTAGRAM_ROUTING.quietHours.enabled,
      startHour: sanitizeHour(qhIn.startHour, DEFAULT_INSTAGRAM_ROUTING.quietHours.startHour),
      endHour: sanitizeHour(qhIn.endHour, DEFAULT_INSTAGRAM_ROUTING.quietHours.endHour),
    },
    alertOnFailure: src.alertOnFailure !== undefined ? Boolean(src.alertOnFailure) : DEFAULT_INSTAGRAM_ROUTING.alertOnFailure,
    commentAutoReply: {
      enabled: carIn.enabled !== undefined ? Boolean(carIn.enabled) : DEFAULT_INSTAGRAM_ROUTING.commentAutoReply.enabled,
      keywords,
      replyText: String(carIn.replyText ?? DEFAULT_INSTAGRAM_ROUTING.commentAutoReply.replyText).trim().slice(0, 500),
    },
  };
}

export async function getInstagramRoutingConfig(supa = getAdminClient()) {
  try {
    const [{ data: routingRow }, { data: madingRow }] = await Promise.all([
      supa.from("settings").select("value").eq("key", "instagram_routing").maybeSingle(),
      supa.from("settings").select("value").eq("key", "mading").maybeSingle(),
    ]);
    const legacyMadingId = String(madingRow?.value?.instagramAccountId || "").trim() || null;
    return normalizeInstagramRouting(routingRow?.value, legacyMadingId);
  } catch {
    return normalizeInstagramRouting(null, null);
  }
}

export function accountMatchesScope(account, scopeMode, context = {}) {
  if (scopeMode === "all") return true;
  if (!account) return false;
  const targetUni = String(context.universityId || "").trim().toLowerCase();
  const targetCampus = String(context.campus || "").trim().toLowerCase();
  const targetProv = String(context.provinceId || "").trim().toLowerCase();

  if (account.scope_type === "province") {
    if (!targetProv) return true;
    return String(account.province_id || account.scope_id || "").trim().toLowerCase() === targetProv;
  }

  if (account.scope_type === "university") {
    const accUni = String(account.university_id || account.scope_id || "").trim().toLowerCase();
    const accCode = String(account.universities?.code || "").trim().toLowerCase();
    if (!targetUni && !targetCampus) return true;
    return (targetUni && accUni === targetUni) || (targetCampus && (accCode === targetCampus || accUni === targetCampus));
  }

  return true;
}

export async function resolveInstagramTargetsForRole(role, context = {}, supa = getAdminClient()) {
  const config = await getInstagramRoutingConfig(supa);
  const feed = config.feeds?.[role] || DEFAULT_INSTAGRAM_FEEDS[role] || DEFAULT_INSTAGRAM_FEEDS.jualan;
  if (feed.autoPublish === false && !context.ignoreAutoPublish) {
    return { disabled: true, feed, targets: [] };
  }

  const matchedIds = Object.entries(config.accounts)
    .filter(([, cfg]) => cfg.enabled !== false && Array.isArray(cfg.roles) && cfg.roles.includes(role))
    .map(([id, cfg]) => ({ id, scopeMode: cfg.scopeMode || "matched_campus" }));

  if (matchedIds.length === 0) {
    return { disabled: false, feed, targets: [] };
  }

  const { data: rows } = await supa
    .from("organization_social_accounts")
    .select("id, provider, scope_type, scope_id, province_id, university_id, handle, external_account_id, status, universities(code)")
    .in("id", matchedIds.map((m) => m.id))
    .eq("provider", "instagram");

  const modeById = new Map(matchedIds.map((m) => [m.id, m.scopeMode]));
  const targets = [];
  for (const acc of rows || []) {
    const scopeMode = modeById.get(acc.id) || "matched_campus";
    if (!accountMatchesScope(acc, scopeMode, context)) continue;
    const creds = await getInstagramAccountCredentials(supa, acc).catch(() => null);
    if (!creds?.token || !acc.external_account_id) continue;
    targets.push({
      accountId: acc.id,
      handle: acc.handle,
      userId: acc.external_account_id,
      accessToken: creds.token,
      apiBase: creds.apiBase || "https://graph.facebook.com",
    });
  }

  return { disabled: false, feed, targets };
}

const WIB_OFFSET_MS = 7 * 3600 * 1000;

export function isWithinQuietHours(quietHours, now = new Date()) {
  if (!quietHours?.enabled) return false;
  const startHour = sanitizeHour(quietHours.startHour, 7);
  const endHour = sanitizeHour(quietHours.endHour, 22);
  if (startHour === endHour) return false;

  const wibDate = new Date(now.getTime() + WIB_OFFSET_MS);
  const hour = wibDate.getUTCHours();
  const isActive = startHour < endHour
    ? hour >= startHour && hour < endHour
    : hour >= startHour || hour < endHour;
  return !isActive;
}

export function nextActiveWindowIso(quietHours, now = new Date()) {
  if (!isWithinQuietHours(quietHours, now)) return now.toISOString();
  const startHour = sanitizeHour(quietHours?.startHour, 7);
  const wibDate = new Date(now.getTime() + WIB_OFFSET_MS);
  const targetWib = new Date(
    Date.UTC(
      wibDate.getUTCFullYear(),
      wibDate.getUTCMonth(),
      wibDate.getUTCDate(),
      startHour,
      0,
      0,
      0,
    ),
  );
  if (targetWib.getTime() <= wibDate.getTime()) {
    targetWib.setUTCDate(targetWib.getUTCDate() + 1);
  }
  return new Date(targetWib.getTime() - WIB_OFFSET_MS).toISOString();
}

export function captionForOpenPo(batch, origin = "https://www.kampuskita.my.id", feedConfig = null) {
  const feed = feedConfig || DEFAULT_INSTAGRAM_FEEDS.open_po;
  const price = Number(batch?.price ?? batch?.price_idr ?? 0);
  const unit = String(batch?.unit || "pcs").trim();
  const quota = Number(batch?.quota || 0);
  const pickupPoint = String(batch?.pickup_point || batch?.pickupPoint || "").trim();
  const campus = String(batch?.campus || "").trim();
  const closesAtRaw = batch?.closes_at || batch?.closesAt;
  const closesFormatted = closesAtRaw
    ? new Date(closesAtRaw).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      })
    : "";
  const description = String(batch?.description || "").trim().slice(0, 700);
  const link = batch?.id ? `${origin}/open-po?batch=${encodeURIComponent(batch.id)}` : `${origin}/open-po`;
  const titleLine = [batch?.name, batch?.title].filter(Boolean).join(" — ") || "Open PO Kampus";

  return [
    feed.headerLabel ? `${feed.headerLabel}\n` : "",
    titleLine,
    "",
    feed.includePrice !== false ? `Harga: Rp ${price.toLocaleString("id-ID")} / ${unit}` : "",
    quota > 0 ? `Kuota: ${quota} ${unit}` : "",
    feed.includeLocation !== false && (pickupPoint || campus)
      ? `Lokasi Ambil: ${[campus, pickupPoint].filter(Boolean).join(" · ")}`
      : "",
    closesFormatted ? `Tutup PO: ${closesFormatted} WIB` : "",
    description ? `\n${description}` : "",
    feed.includeLink !== false ? `\nPesan & amankan kuota:\n${link}` : "",
    feed.hashtags ? `\n${feed.hashtags}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n")
    .slice(0, 2200);
}

export function captionForWanted(wanted, origin = "https://www.kampuskita.my.id", feedConfig = null) {
  const feed = feedConfig || DEFAULT_INSTAGRAM_FEEDS.wtb;
  const budget = Number(wanted?.budget || 0);
  const description = String(wanted?.description || "").trim().slice(0, 700);
  const location = [wanted?.campus, wanted?.area].filter(Boolean).join(" · ") || "Sekitar kampus";
  const slugPart = wanted?.title && wanted?.id ? `${buildSlug(wanted.title, wanted.id)}` : "";
  const link = slugPart ? `${origin}/dicari` : `${origin}/dicari`;

  return [
    feed.headerLabel ? `${feed.headerLabel}\n` : "",
    wanted?.title || "Dicari Barang Kampus",
    "",
    feed.includePrice !== false
      ? `Budget: ${budget > 0 ? `Rp ${budget.toLocaleString("id-ID")}` : "Nego / Fleksibel"}`
      : "",
    wanted?.category ? `Kategori: ${wanted.category}` : "",
    feed.includeLocation !== false ? `Lokasi: ${location}` : "",
    description ? `\n${description}` : "",
    feed.includeLink !== false ? `\nPunya barangnya? Tawarkan di:\n${link}` : "",
    feed.hashtags ? `\n${feed.hashtags}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n")
    .slice(0, 2200);
}

export async function publishDirectToInstagramRole(
  role,
  { imageUrl, caption, context = {}, supa = getAdminClient() } = {},
) {
  const cleanImage = String(imageUrl || "").trim();
  if (!cleanImage || !/^https:\/\//i.test(cleanImage)) {
    return { ok: false, count: 0, results: [], skipped: true, reason: "no_image" };
  }

  const resolved = await resolveInstagramTargetsForRole(role, context, supa);
  if (resolved.disabled || !resolved.targets?.length) {
    return { ok: true, count: 0, results: [], disabled: Boolean(resolved.disabled) };
  }

  const results = [];
  for (const acct of resolved.targets) {
    try {
      const res = await postToInstagram(acct.userId, acct.accessToken, cleanImage, caption, {
        apiBase: acct.apiBase,
      });
      results.push({
        accountId: acct.accountId,
        handle: acct.handle,
        ok: true,
        mediaId: res?.id || null,
      });
    } catch (err) {
      results.push({
        accountId: acct.accountId,
        handle: acct.handle,
        ok: false,
        error: String(err?.message || "Publikasi gagal").slice(0, 300),
      });
    }
  }

  const count = results.filter((r) => r.ok).length;
  return { ok: count > 0, count, results };
}
