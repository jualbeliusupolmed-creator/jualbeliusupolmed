import { NextResponse } from "next/server";

// ── Subdomain mobile — ganti ke domain yang sudah live ──
const MOBILE_SUBDOMAIN = "https://m.kampuskita.my.id";

// Regex User-Agent untuk mendeteksi perangkat mobile
const MOBILE_UA_REGEX =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|mobile|CriOS/i;

// Subdomain mobile dimatikan karena web ini sudah sepenuhnya responsif (single codebase)
const ENABLE_MOBILE_REDIRECT = false;

const ADMIN_WORKSPACE_PATHS = [
  "/admin/overview",
  "/admin/operasional-sumut",
  "/admin/marketplace",
  "/admin/users",
  "/admin/finance",
  "/admin/analytics",
  "/admin/content",
  "/admin/settings",
  "/admin/audit",
  "/admin/reports",
  "/admin/po",
  "/admin/owners",
  "/admin/organization",
  "/admin/admin-requests",
  "/admin/social",
  "/admin/instagram",
  "/admin/kategori",
  "/admin/ai",
  "/admin/penjual",
  "/admin/listings",
  "/admin/transaksi",
  "/admin/mading",
  "/admin/rating",
  "/admin/blogs",
  "/admin/toko",
  "/admin/dicari",
  "/admin/referral",
  "/admin/obrolan",
  "/admin/kontak_pembeli",
  "/admin/profil_request",
  "/admin/tawaran",
  "/admin/teman",
  "/admin/distributor",
  "/admin/keuangan",
  "/admin/moderasi",
  "/admin/tren",
  "/admin/approve-payment",
  "/admin/approve-unlock",
  "/admin/approve-toko",
  "/admin/pengaturan",
  "/admin/roles",
  "/admin/fyp",
  "/admin/emergency",
  "/admin/vouchers",
];
const ADMIN_WHATSAPP_PATHS = ["/admin/wabot", "/admin/antrean", "/admin/notifikasi", "/admin/broadcast", "/admin/broadcast_grup", "/admin/grouppost"];
const ADMIN_LEGACY_REDIRECTS = [
  ["/admin/approve-payment", "/admin/finance"],
  ["/admin/approve-unlock", "/admin/finance"],
  ["/admin/keuangan", "/admin/finance"],
  ["/admin/approve-toko", "/admin/marketplace?mode=stores"],
  ["/admin/profil_request", "/admin/users?view=profile-requests"],
  ["/admin/kontak_pembeli", "/admin/users"],
  ["/admin/moderasi", "/admin/marketplace"],
  ["/admin/dicari", "/admin/marketplace?mode=wanted"],
  ["/admin/tren", "/admin/analytics"],
  ["/admin/pengaturan", "/admin/settings"],
];

function matchesAdminPath(pathname, paths) {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function isAdminWorkspacePath(pathname) {
  return pathname === "/admin" || matchesAdminPath(pathname, ADMIN_WORKSPACE_PATHS);
}

const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://pagead2.googlesyndication.com https://ep2.adtrafficquality.google https://static.cloudflareinsights.com https://app.midtrans.com https://app.sandbox.midtrans.com https://accounts.google.com https://www.google.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https: https://tile.openstreetmap.org https://*.basemaps.cartocdn.com https://*.supabase.co",
  "connect-src 'self' https://*.supabase.co https://tile.openstreetmap.org https://*.basemaps.cartocdn.com https://api.fonnte.com https://app.midtrans.com https://api.midtrans.com https://app.sandbox.midtrans.com https://accounts.google.com https://www.google-analytics.com https://region1.google-analytics.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://static.cloudflareinsights.com",
  "frame-src 'self' https://app.midtrans.com https://api.midtrans.com https://app.sandbox.midtrans.com https://accounts.google.com https://www.google.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://ep2.adtrafficquality.google https://www.youtube.com https://www.youtube-nocookie.com https://drive.google.com https://player.vimeo.com",
  "worker-src 'self' blob:",
  "report-uri /api/csp-report",
].join("; ");

export async function middleware(request) {
  const { pathname, hostname } = request.nextUrl;

  // ── Canonical Domain 301 Redirect (jualbeliusupolmed.web.id -> kampuskita.my.id) ──
  if (hostname && hostname.includes("jualbeliusupolmed.web.id")) {
    const targetUrl = new URL(`https://www.kampuskita.my.id${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(targetUrl, { status: 301 });
  }

  // ── Redirect Mobile ke m.kampuskita.my.id ──
  // Syarat aktif: ENABLE_MOBILE_REDIRECT = true DAN subdomain m. sudah dikonfigurasi
  if (
    ENABLE_MOBILE_REDIRECT &&
    // Hanya untuk www atau bare domain (bukan sudah di m.)
    !hostname.startsWith("m.") &&
    // Hanya halaman biasa, bukan API, asset statis, atau bot crawler
    !pathname.startsWith("/api/") &&
    !pathname.startsWith("/_next/") &&
    !pathname.startsWith("/icons/") &&
    !pathname.startsWith("/images/") &&
    pathname !== "/manifest.json" &&
    pathname !== "/sw.js" &&
    pathname !== "/robots.txt" &&
    pathname !== "/sitemap.xml"
  ) {
    const userAgent = request.headers.get("user-agent") || "";
    const isMobile = MOBILE_UA_REGEX.test(userAgent);

    if (isMobile) {
      // 307 = Temporary Redirect (tidak merusak SEO desktop)
      const mobileUrl = `${MOBILE_SUBDOMAIN}${pathname}${request.nextUrl.search}`;
      return NextResponse.redirect(mobileUrl, { status: 307 });
    }
  }

  // ── Header keamanan untuk semua API routes ──
  if (pathname.startsWith("/api/")) {
    const res = NextResponse.next();

    // Keamanan dasar untuk semua API routes
    res.headers.set("X-Content-Type-Options", "nosniff");
    res.headers.set("X-Frame-Options", "DENY");
    res.headers.set("X-XSS-Protection", "1; mode=block");

    // Opsional: Tambahkan logika IP Rate Limiting di sini jika ada adapter yang ringan,
    // misalnya menyimpan IP ke edge config/Supabase. Karena kita tidak menggunakan Redis,
    // kita asumsikan Vercel WAF atau Supabase API gateway akan menangani rate limit global.

    // Setiap handler admin memeriksa sesi bertanda tangan, status akun Auth,
    // izin modul, dan cakupan yang relevan. Middleware hanya menambahkan
    // header dasar dan tidak menganggap cookie yang hadir sebagai otorisasi.
    return res;
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const legacy = ADMIN_LEGACY_REDIRECTS.find(([path]) => pathname === path || pathname.startsWith(`${path}/`));
    if (legacy) {
      const workspaceUrl = new URL(legacy[1], request.url);
      if (workspaceUrl.pathname === "/admin/finance") {
        const orderId = request.nextUrl.searchParams.get("orderId") || request.nextUrl.searchParams.get("payment_id");
        if (orderId) workspaceUrl.searchParams.set("orderId", orderId.slice(0, 120));
      }
      return NextResponse.redirect(workspaceUrl, { status: 307 });
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.delete("x-admin-path");
    requestHeaders.set("x-admin-path", pathname);
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const res = NextResponse.next();
  res.headers.set("Content-Security-Policy-Report-Only", CSP_REPORT_ONLY);
  res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  res.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  res.headers.set("X-Content-Type-Options", "nosniff");
  return res;
}

export const config = {
  // Jalankan middleware di semua halaman (kecuali _next/static, dll sudah di-exclude oleh Next.js)
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons/|images/).*)",
  ],
};
