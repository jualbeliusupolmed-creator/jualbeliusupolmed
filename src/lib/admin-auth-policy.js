export function isGoogleAuthIdentity(user) {
  return Boolean(
    user?.app_metadata?.provider === "google"
      || user?.app_metadata?.providers?.includes("google")
      || user?.identities?.some((identity) => identity.provider === "google")
  );
}

// Semua superadmin nasional platform. Periksa juga SUPERADMIN_AUTH_USER_IDS (koma-separated)
// dan SUPERADMIN_AUTH_USER_ID (singular, legacy) di env Cloudflare.
export const SUPERADMIN_EMAILS = [
  "jualbeliusupolmed@gmail.com",
  "kampuskitaapp@gmail.com",
];

export function getSuperadminIds() {
  const multi = String(process.env.SUPERADMIN_AUTH_USER_IDS || "");
  const single = String(process.env.SUPERADMIN_AUTH_USER_ID || "");
  const ids = [...multi.split(","), single]
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return new Set(ids);
}

export function isSuperadminEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  return Boolean(normalized && SUPERADMIN_EMAILS.includes(normalized));
}

export function isSuperadminIdentity(userId, email = "", extraSuperadminId = "") {
  const normalizedUserId = String(userId || "").trim().toLowerCase();
  if (normalizedUserId && getSuperadminIds().has(normalizedUserId)) return true;
  const normalizedExtra = String(extraSuperadminId || "").trim().toLowerCase();
  if (normalizedExtra && normalizedUserId === normalizedExtra) return true;
  return isSuperadminEmail(email);
}

export function resolveAdminLoginRole(userId, superadminId, hasActiveMembership, email = "") {
  if (isSuperadminIdentity(userId, email, superadminId)) return "superadmin";
  return hasActiveMembership ? "owner" : null;
}

// Actors passed here must come from server-side authentication, never request bodies.
export function isSuperadminActor(actor) {
  return Boolean(actor && (actor.role === "superadmin" ||
    actor.roles?.some((role) => role.role_code === "superadmin")));
}
