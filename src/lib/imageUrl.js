/**
 * Optimasi URL gambar publik Supabase Storage menggunakan endpoint
 * `/storage/v1/render/image/public/...` agar browser menerima ukuran
 * responsif dan format modern (WebP) sesuai header `Accept`.
 *
 * Aman untuk semua URL lain (dikembalikan apa adanya).
 */
export function optimizeSupabaseImageUrl(rawUrl, options = {}) {
  if (typeof rawUrl !== "string") return rawUrl;
  const trimmed = rawUrl.trim();
  if (!trimmed) return rawUrl;

  const marker = "/storage/v1/object/public/";
  if (!trimmed.includes(".supabase.co" + marker)) {
    return trimmed;
  }

  const width = Number.isFinite(options.width) ? Math.max(64, Math.min(1600, Math.round(options.width))) : 420;
  const quality = Number.isFinite(options.quality) ? Math.max(40, Math.min(95, Math.round(options.quality))) : 75;

  try {
    const parsed = new URL(trimmed);
    if (!parsed.pathname.includes(marker)) return trimmed;
    parsed.pathname = parsed.pathname.replace(marker, "/storage/v1/render/image/public/");
    parsed.searchParams.set("width", String(width));
    parsed.searchParams.set("quality", String(quality));
    return parsed.toString();
  } catch {
    return trimmed;
  }
}
