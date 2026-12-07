export function matchWhatsAppUrl(value?: string | null): string | null {
  const digits = String(value || "").replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return normalized.length >= 8 && normalized.length <= 15 ? `https://wa.me/${normalized}` : null;
}

export function matchInstagramUrl(value?: string | null): string | null {
  const username = String(value || "")
    .replace(/^@/, "")
    .trim();
  return /^[a-zA-Z0-9._]{1,30}$/.test(username) ? `https://www.instagram.com/${encodeURIComponent(username)}` : null;
}
