import { ImageResponse } from "next/og";

export const dynamic = "force-dynamic";

function rupiah(n) {
  if (!n) return "";
  return "Rp " + Number(n).toLocaleString("id-ID");
}

// Allowlist host gambar OG: cuma Supabase storage & domain sendiri. Tolak IP privat,
// localhost, dan host lain (anti-SSRF).
function isAllowedImageHost(raw) {
  let u;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== "https:") return false;
  const host = u.hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0") return false;
  if (/^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return false;
  const allowed = [];
  for (const envUrl of [
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_BASE_URL,
    process.env.R2_PUBLIC_URL,
    process.env.NEXT_PUBLIC_R2_URL,
  ]) {
    try { if (envUrl) allowed.push(new URL(envUrl).hostname.toLowerCase()); } catch {}
  }
  // Fallback statis kalau env tak tersedia di runtime edge.
  allowed.push("kampuskita.my.id", "www.kampuskita.my.id");
  return allowed.some(
    (h) =>
      host === h ||
      host.endsWith(".supabase.co") ||
      host.endsWith(".r2.dev") ||
      host.endsWith("." + h)
  );
}

const SATORI_SUPPORTED_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/gif",
]);

function normalizeSatoriMime(rawContentType, url) {
  const mime = String(rawContentType || "").split(";")[0].trim().toLowerCase();
  if (SATORI_SUPPORTED_MIME.has(mime)) {
    return mime === "image/jpg" ? "image/jpeg" : mime;
  }
  const cleanUrl = String(url || "").split("?")[0].toLowerCase();
  if (cleanUrl.endsWith(".png")) return "image/png";
  if (cleanUrl.endsWith(".jpg") || cleanUrl.endsWith(".jpeg")) return "image/jpeg";
  if (cleanUrl.endsWith(".gif")) return "image/gif";
  return null;
}

async function fetchSatoriSafeDataUrl(imageUrl) {
  const lower = imageUrl.split("?")[0].toLowerCase();
  const isWebpOrAvif = lower.endsWith(".webp") || lower.endsWith(".avif");

  // Satori (ImageResponse) hanya mendukung PNG, JPEG, dan GIF — tidak mendukung WebP/AVIF.
  const targetUrl = isWebpOrAvif
    ? `https://wsrv.nl/?url=${encodeURIComponent(imageUrl)}&output=png&w=640&q=85`
    : imageUrl;

  try {
    const res = await fetch(targetUrl, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const rawMime = res.headers.get("content-type") || "";
    const safeMime = normalizeSatoriMime(rawMime, targetUrl);

    if (!safeMime) {
      // Jika server mengembalikan WebP tanpa ekstensi .webp, konversi ulang via wsrv.nl
      if (!isWebpOrAvif && /webp|avif/i.test(rawMime)) {
        const proxyUrl = `https://wsrv.nl/?url=${encodeURIComponent(imageUrl)}&output=png&w=640&q=85`;
        const proxyRes = await fetch(proxyUrl, { signal: AbortSignal.timeout(4000) });
        if (!proxyRes.ok) return null;
        const proxyMime = normalizeSatoriMime(proxyRes.headers.get("content-type"), proxyUrl);
        if (!proxyMime) return null;
        const proxyBuf = await proxyRes.arrayBuffer();
        return `data:${proxyMime};base64,${Buffer.from(proxyBuf).toString("base64")}`;
      }
      return null;
    }

    const buf = await res.arrayBuffer();
    if (!buf.byteLength) return null;
    return `data:${safeMime};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(request) {
  const reqUrl = new URL(request.url);
  const { searchParams } = reqUrl;
  const title    = (searchParams.get("title")    || "Kampus Kita").slice(0, 90);
  const subtitle = (searchParams.get("subtitle") || "").slice(0, 110);
  const price    = searchParams.get("price")    || "";
  const rawImage = searchParams.get("image")    || "";
  const image    = rawImage.startsWith("/") && !rawImage.startsWith("//")
    ? `${reqUrl.origin}${rawImage}`
    : rawImage;
  const seller   = (searchParams.get("seller")   || "").slice(0, 40);
  const category = (searchParams.get("category") || "").slice(0, 30);
  const type     = searchParams.get("type")     || "jual"; // jual | jasa | open-po | blog | mading | toko | profil

  // Fetch product/news image as base64 (PNG/JPEG only so Satori never crashes).
  // Anti-SSRF: hanya izinkan gambar dari host tepercaya (Supabase storage / R2 / domain sendiri).
  let imgSrc = null;
  if (image && isAllowedImageHost(image)) {
    imgSrc = await fetchSatoriSafeDataUrl(image);
  }

  const accentColor =
    type === "jasa"
      ? "#0ea5e9"
      : type === "blog" || type === "mading"
        ? "#10b981"
        : type === "open-po"
          ? "#34d399"
          : "#10b981";
  const highlightColor = type === "jasa" ? "#38bdf8" : "#6ee7b7";
  const priceText = price ? rupiah(price) : null;

  if (imgSrc) {
    return new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            position: "relative",
            background: "#071e14",
            fontFamily: "sans-serif",
            overflow: "hidden",
          }}
        >
          {/* Full-bleed hero photo */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgSrc}
            alt=""
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />

          {/* Top & bottom gradient scrims for crisp readability */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(7,30,20,0.55) 0%, rgba(7,30,20,0.05) 38%, rgba(7,30,20,0.88) 100%)",
              display: "flex",
            }}
          />

          {/* Foreground overlay */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              width: "100%",
              height: "100%",
              padding: "40px 48px",
              position: "relative",
              zIndex: 1,
            }}
          >
            {/* Top row: Brand pill + Category pill */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  background: "rgba(7, 30, 20, 0.78)",
                  border: "1px solid rgba(110, 231, 183, 0.35)",
                  padding: "8px 18px 8px 10px",
                  borderRadius: 100,
                }}
              >
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 999,
                    background: "#134e35",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <span style={{ color: "#6ee7b7", fontSize: 17, fontWeight: 900 }}>K</span>
                </div>
                <span style={{ color: "#ffffff", fontSize: 18, fontWeight: 800 }}>
                  Kampus Kita
                </span>
              </div>

              {category && (
                <div
                  style={{
                    display: "flex",
                    background: "rgba(19, 78, 53, 0.9)",
                    border: "1px solid rgba(110, 231, 183, 0.45)",
                    color: "#6ee7b7",
                    padding: "8px 18px",
                    borderRadius: 100,
                    fontSize: 17,
                    fontWeight: 700,
                  }}
                >
                  {category}
                </div>
              )}
            </div>

            {/* Bottom row: Bold headline + price/seller badge */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p
                style={{
                  margin: 0,
                  fontSize: title.length > 60 ? 38 : title.length > 36 ? 46 : 54,
                  fontWeight: 800,
                  color: "#ffffff",
                  lineHeight: 1.15,
                  textShadow: "0 2px 14px rgba(0,0,0,0.45)",
                }}
              >
                {title}
              </p>

              {(priceText || seller) && (
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  {priceText && (
                    <span
                      style={{
                        background: "#10b981",
                        color: "#052e1b",
                        padding: "8px 20px",
                        borderRadius: 12,
                        fontSize: 30,
                        fontWeight: 900,
                      }}
                    >
                      {priceText}
                    </span>
                  )}
                  {seller && (
                    <span style={{ fontSize: 21, fontWeight: 600, color: "rgba(255,255,255,0.88)" }}>
                      {seller}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      ),
      { width: 1200, height: 630 }
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: "linear-gradient(135deg, #071e14 0%, #0d3624 55%, #134e35 100%)",
          fontFamily: "sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Decorative circle */}
        <div style={{ position: "absolute", top: -120, right: -80, width: 500, height: 500, borderRadius: "50%", background: `${accentColor}24`, display: "flex" }} />
        <div style={{ position: "absolute", bottom: -100, left: -80, width: 350, height: 350, borderRadius: "50%", background: `${accentColor}14`, display: "flex" }} />

        {/* Content */}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "56px 64px", justifyContent: "space-between", zIndex: 1 }}>
          {/* Top: site brand */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: "#134e35", border: "1px solid rgba(110, 231, 183, 0.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ color: "#6ee7b7", fontSize: 22, fontWeight: 900 }}>K</span>
              </div>
              <span style={{ color: "rgba(255,255,255,0.92)", fontSize: 24, fontWeight: 800, letterSpacing: -0.5 }}>Kampus Kita</span>
            </div>
            {category && (
              <span style={{ background: "rgba(16, 185, 129, 0.18)", color: highlightColor, border: "1px solid rgba(110, 231, 183, 0.35)", padding: "8px 18px", borderRadius: 100, fontSize: 18, fontWeight: 700 }}>
                {category}
              </span>
            )}
          </div>

          {/* Middle: content */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <p style={{ margin: 0, fontSize: title.length > 55 ? 42 : title.length > 35 ? 50 : 58, fontWeight: 800, color: "white", lineHeight: 1.15, maxWidth: 980 }}>
              {title}
            </p>
            {subtitle && (
              <p style={{ margin: 0, fontSize: 24, color: "rgba(255,255,255,0.78)", lineHeight: 1.35, maxWidth: 940 }}>
                {subtitle}
              </p>
            )}
            {priceText && (
              <p style={{ margin: 0, fontSize: 44, fontWeight: 900, color: highlightColor }}>
                {priceText}
              </p>
            )}
          </div>

          {/* Bottom: URL */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 20, color: "rgba(255,255,255,0.55)" }}>
              {seller ? `oleh ${seller}` : "Marketplace & Komunitas Mahasiswa"}
            </span>
            <span style={{ fontSize: 20, fontWeight: 700, color: highlightColor }}>
              kampuskita.my.id
            </span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
