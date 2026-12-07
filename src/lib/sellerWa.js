const NON_PHONE_PREFIX = /^(?:google_|usr_|ig_|fb_|wa_|line_)/i;

export function normalizeSellerWa(wa) {
  if (!wa || typeof wa !== "string") return null;
  const trimmed = wa.trim();
  if (!trimmed || NON_PHONE_PREFIX.test(trimmed) || trimmed.includes("@")) return null;
  if (!/^[+\d\s().-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;
  let normalized = digits;
  if (digits.startsWith("0")) normalized = "62" + digits.slice(1);
  else if (digits.startsWith("8")) normalized = "62" + digits;
  if (normalized.length < 10 || normalized.length > 15) return null;
  return normalized;
}

export function isValidSellerWa(wa) {
  return Boolean(normalizeSellerWa(wa));
}

export function resolveSellerWaFromRecord(listing, profile = null, { requireOtp = false } = {}) {
  const effectiveProfile = profile || listing?.seller_profiles || null;
  if (effectiveProfile) {
    if (requireOtp && effectiveProfile.wa_verified !== true) return null;
    if (effectiveProfile.wa_verified === false) return null;
  }
  return (
    normalizeSellerWa(listing?.seller_wa) ||
    normalizeSellerWa(effectiveProfile?.phone_wa) ||
    null
  );
}
