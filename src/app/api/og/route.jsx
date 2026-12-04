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

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const title    = (searchParams.get("title")    || "Kampus Kita").slice(0, 90);
  const subtitle = (searchParams.get("subtitle") || "").slice(0, 110);
  const price    = searchParams.get("price")    || "";
  const image    = searchParams.get("image")    || "";
  const seller   = (searchParams.get("seller")   || "").slice(0, 40);
  const category = (searchParams.get("category") || "").slice(0, 30);
  const type     = searchParams.get("type")     || "jual"; // jual | jasa | open-po | blog | mading | toko | profil

  // Fetch product image as base64 so Satori can render it.
  // Anti-SSRF: hanya izinkan gambar dari host tepercaya (Supabase storage / domain
  // sendiri). Tanpa ini, ?image=http://169.254.169.254/... memaksa server fetch
  // endpoint internal/metadata.
  let imgSrc = null;
  if (image && isAllowedImageHost(image)) {
    try {
      const r = await fetch(image, { signal: AbortSignal.timeout(4000) });
      if (r.ok) {
        const buf = await r.arrayBuffer();
        const mime = r.headers.get("content-type") || "image/jpeg";
        imgSrc = `data:${mime};base64,${Buffer.from(buf).toString("base64")}`;
      }
    } catch { /* skip if slow/unavailable */ }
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
        <div style={{ position: "absolute", top: -120, right: imgSrc ? 300 : -80, width: 500, height: 500, borderRadius: "50%", background: `${accentColor}24`, display: "flex" }} />
        <div style={{ position: "absolute", bottom: -100, left: -80, width: 350, height: 350, borderRadius: "50%", background: `${accentColor}14`, display: "flex" }} />

        {/* Left content */}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "56px 60px", justifyContent: "space-between", zIndex: 1 }}>
          {/* Top: site brand */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: "#134e35", border: "1px solid rgba(110, 231, 183, 0.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ color: "#6ee7b7", fontSize: 22, fontWeight: 900 }}>K</span>
            </div>
            <span style={{ color: "rgba(255,255,255,0.92)", fontSize: 22, fontWeight: 800, letterSpacing: -0.5 }}>Kampus Kita</span>
          </div>

          {/* Middle: content */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Category badge */}
            {category && (
              <div style={{ display: "flex" }}>
                <span style={{ background: "rgba(16, 185, 129, 0.18)", color: highlightColor, border: "1px solid rgba(110, 231, 183, 0.35)", padding: "6px 16px", borderRadius: 100, fontSize: 16, fontWeight: 700 }}>
                  {category}
                </span>
              </div>
            )}
            {/* Title */}
            <p style={{ margin: 0, fontSize: title.length > 55 ? 36 : title.length > 35 ? 44 : 52, fontWeight: 800, color: "white", lineHeight: 1.15, maxWidth: imgSrc ? 640 : 960 }}>
              {title}
            </p>
            {/* Subtitle */}
            {subtitle && (
              <p style={{ margin: 0, fontSize: 22, color: "rgba(255,255,255,0.75)", lineHeight: 1.35, maxWidth: imgSrc ? 640 : 940 }}>
                {subtitle}
              </p>
            )}
            {/* Price */}
            {priceText && (
              <p style={{ margin: 0, fontSize: 40, fontWeight: 800, color: highlightColor }}>
                {priceText}
              </p>
            )}
            {/* Seller / Author */}
            {seller && (
              <p style={{ margin: 0, fontSize: 20, color: "rgba(255,255,255,0.62)" }}>
                oleh {seller}
              </p>
            )}
          </div>

          {/* Bottom: URL */}
          <p style={{ margin: 0, fontSize: 18, color: "rgba(255,255,255,0.45)", letterSpacing: 0.5 }}>
            kampuskita.my.id
          </p>
        </div>

        {/* Right: context image */}
        {imgSrc && (
          <div style={{ display: "flex", width: 380, position: "relative", overflow: "hidden", flexShrink: 0 }}>
            {/* gradient overlay */}
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to right, #0d3624 0%, transparent 38%)", zIndex: 1, display: "flex" }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgSrc} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        )}
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
