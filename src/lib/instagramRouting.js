import { getAdminClient } from "@/lib/supabaseAdmin";
import { getInstagramAccountCredentials } from "@/lib/instagramAccountCredentials";

export const INSTAGRAM_ROLES = ["jualan", "menfess", "kabar_kampus"];

export const DEFAULT_INSTAGRAM_FEEDS = {
  jualan: {
    autoPublish: true,
    headerLabel: "",
    includePrice: true,
    includeLocation: true,
    includeLink: true,
    hashtags: "#JualBeliUSU #POLMED #MarketplaceKampus #KatalogUSUPolmed",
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
};

export const DEFAULT_INSTAGRAM_ROUTING = {
  accounts: {},
  feeds: DEFAULT_INSTAGRAM_FEEDS,
};

function sanitizeFeedConfig(raw, defaults) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    autoPublish: src.autoPublish !== undefined ? Boolean(src.autoPublish) : defaults.autoPublish,
    headerLabel: String(src.headerLabel ?? defaults.headerLabel).trim().slice(0, 80),
    includePrice: src.includePrice !== undefined ? Boolean(src.includePrice) : Boolean(defaults.includePrice),
    includeLocation: src.includeLocation !== undefined ? Boolean(src.includeLocation) : Boolean(defaults.includeLocation),
    includeSender: src.includeSender !== undefined ? Boolean(src.includeSender) : Boolean(defaults.includeSender),
    includeLink: src.includeLink !== undefined ? Boolean(src.includeLink) : Boolean(defaults.includeLink),
    hashtags: String(src.hashtags ?? defaults.hashtags).trim().slice(0, 300),
  };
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
  return {
    accounts,
    feeds: {
      jualan: sanitizeFeedConfig(feedsIn.jualan, DEFAULT_INSTAGRAM_FEEDS.jualan),
      menfess: sanitizeFeedConfig(feedsIn.menfess, DEFAULT_INSTAGRAM_FEEDS.menfess),
      kabar_kampus: sanitizeFeedConfig(feedsIn.kabar_kampus, DEFAULT_INSTAGRAM_FEEDS.kabar_kampus),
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
