import "./globals.css";
import localFont from "next/font/local";
import LayoutWrapper from "@/components/LayoutWrapper";
import BackToTop from "@/components/BackToTop";
import AdSenseScript from "@/components/AdSenseScript";
import DeferredStylesheet from "@/components/DeferredStylesheet";
import { Toaster } from "sonner";
import Script from "next/script";
import { getSettings } from "@/lib/settings";
import { buildOgImageUrl } from "@/lib/og";
import { cn } from "@/lib/utils";
import { skripJsonLd } from "@/lib/jsonLd";



const MATERIAL_SYMBOL_ICON_NAMES = [
  "account_balance", "add", "add_a_photo", "add_box", "add_circle", "add_photo_alternate",
  "alt_route", "apartment", "apps", "arrow_back", "arrow_forward", "article", "atm", "badge",
  "bakery_dining", "bar_chart", "block", "bolt", "book", "bookmark", "calendar_month",
  "calendar_today", "campaign", "cancel", "chair", "chat", "chat_bubble", "chat_bubble_outline",
  "check", "check_circle", "checkroom", "chevron_left", "chevron_right", "close",
  "close_fullscreen", "code", "confirmation_number", "credit_card", "dark_mode", "dashboard",
  "delete", "departure_board", "deployed_code", "description", "devices", "directions_bus",
  "diversity_3", "domain", "download", "draft", "edit_document", "edit_note", "edit_square",
  "electric_bolt", "electric_car", "error", "event_available", "event_busy", "event_seat",
  "expand_less", "expand_more", "explore", "favorite", "favorite_border", "find_in_page", "flag",
  "format_list_bulleted", "format_list_numbered", "format_quote", "forum", "grid_view", "group",
  "group_add", "groups", "handshake", "help", "home", "hourglass_top", "image", "info",
  "inventory_2", "light_mode", "lightbulb", "link", "local_cafe", "local_fire_department",
  "local_hospital", "local_library", "local_mall", "location_city", "location_on", "logout",
  "mail", "manage_accounts", "manage_search", "map", "menu", "menu_book", "monitoring",
  "more_horiz", "motion_photos_off", "music_note", "my_location", "newspaper", "notifications",
  "open_in_full", "open_in_new", "palette", "pause", "payments", "person", "person_outline",
  "photo_camera", "play_arrow", "print", "progress_activity", "publish", "qr_code_2",
  "receipt_long", "refresh", "remove", "replay", "route", "satellite_alt", "save", "schedule",
  "school", "search", "search_off", "sell", "send", "sensors", "share", "shield", "shopping_bag",
  "shopping_basket", "shopping_cart", "sports_basketball", "stadium", "star", "storefront",
  "support_agent", "sync", "terminal", "theater_comedy", "thumb_up", "timelapse",
  "tips_and_updates", "traffic", "trending_up", "tune", "upload", "upload_file", "verified",
  "verified_user", "view_comfy", "visibility", "warning", "wifi", "work", "workspace_premium",
].join(",");

const MATERIAL_SYMBOLS_HREF = `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0&icon_names=${MATERIAL_SYMBOL_ICON_NAMES}&display=swap`;

const BASE_URL =
  (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim();

const jakartaSans = localFont({
  src: [
    { path: "../assets/fonts/plus-jakarta-sans/PlusJakartaSans-Regular.ttf", weight: "400" },
    { path: "../assets/fonts/plus-jakarta-sans/PlusJakartaSans-SemiBold.ttf", weight: "600" },
  ],
  display: "swap",
  preload: true,
  variable: "--font-jakarta",
});

export async function generateMetadata() {
  const settings = await getSettings();
  const site = settings.site || {};
  const isCampusSpecific = (value) =>
    /\b(?:USU|POLMED|Medan|Padang Bulan)\b/i.test(value || "");
  const configuredTitle = typeof site.metaTitle === "string" ? site.metaTitle.trim() : "";
  const configuredDescription = typeof site.metaDescription === "string" ? site.metaDescription.trim() : "";
  const configuredKeywords = typeof site.metaKeywords === "string" ? site.metaKeywords.trim() : "";
  const baseTitle = configuredTitle && !isCampusSpecific(configuredTitle)
    ? configuredTitle
    : "Kampus Kita: Marketplace dan Komunitas Mahasiswa Indonesia";
  const baseDesc = configuredDescription && !isCampusSpecific(configuredDescription)
    ? configuredDescription
    : "Platform digital untuk mahasiswa lintas kampus di Indonesia: jual-beli, Open PO, komunitas, dan transaksi COD di lokasi yang disepakati.";
  const keywordsString = configuredKeywords && !isCampusSpecific(configuredKeywords)
    ? configuredKeywords
    : "marketplace mahasiswa Indonesia, jual beli mahasiswa, komunitas kampus, open PO mahasiswa, COD kampus";
  const siteName = "Kampus Kita";
  const keywords = keywordsString.split(",").map(k => k.trim()).filter(Boolean);

  const faviconUrl = site.faviconUrl;

  const defaultOgImage = buildOgImageUrl({
    title: baseTitle,
    subtitle: "Jual Beli, Open PO, Mading & LINUSKU Mahasiswa",
    category: "Ekosistem Digital Mahasiswa",
  });

  const metadataObj = {
    title: {
      default: baseTitle,
      template: `%s | ${siteName}`,
    },
    description: baseDesc,
    keywords: keywords,
    manifest: "/manifest.json",
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: "Kampus Kita",
    },
    metadataBase: new URL(BASE_URL),
    alternates: { canonical: "/" },
    openGraph: {
      title: baseTitle,
      description: baseDesc,
      type: "website",
      url: "/",
      siteName,
      locale: "id_ID",
      images: [{ url: defaultOgImage, width: 1200, height: 630, alt: baseTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: baseTitle,
      description: baseDesc,
      images: [defaultOgImage],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large" },
    },
  };

  if (faviconUrl) {
    metadataObj.icons = {
      icon: faviconUrl,
      shortcut: faviconUrl,
      apple: faviconUrl,
    };
  }

  return metadataObj;
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#134e35",
};

export default async function RootLayout({ children }) {
  const settings = await getSettings();
  const site = settings.site || {};
  const baseTitle = site.metaTitle || "Kampus Kita: Marketplace dan Komunitas Mahasiswa Indonesia";
  const siteName = (baseTitle.includes(":") ? baseTitle.split(":")[0] : baseTitle.split("—")[0]).trim();
  const logoUrl = site.logoUrl || `${BASE_URL}/icons/icon-512x512.png`;

  const siteJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${BASE_URL}/#website`,
        url: BASE_URL,
        name: siteName,
        description: site.metaDescription || "Platform digital untuk mahasiswa lintas kampus di Indonesia.",
        inLanguage: "id-ID",
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${BASE_URL}/jual-beli?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": `${BASE_URL}/#organization`,
        name: siteName,
        url: BASE_URL,
        logo: logoUrl,
        areaServed: "Indonesia",
      },
    ],
  };

  return (
    <html lang="id" className={cn("font-sans overflow-x-clip", jakartaSans.variable)} suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="google-adsense-account" content="ca-pub-6730561722094443" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Preload subset Material Symbols (~23 KiB) tanpa memblokir FCP/LCP */}
        <link rel="preload" as="style" href={MATERIAL_SYMBOLS_HREF} />
        <noscript>
          {/* eslint-disable-next-line @next/next/no-page-custom-font */}
          <link href={MATERIAL_SYMBOLS_HREF} rel="stylesheet" />
        </noscript>
        <link rel="preconnect" href="https://autgrnrqeqdpqwkbolyh.supabase.co" crossOrigin="" />
        <link rel="dns-prefetch" href="https://autgrnrqeqdpqwkbolyh.supabase.co" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <script dangerouslySetInnerHTML={{ __html: `
          (function() {
            try {
              var d = document.documentElement;
              var c = localStorage.getItem('theme');
              // Default PERTAMA adalah TERANG (Light Mode).
              // Hanya aktif gelap jika pengguna secara eksplisit memilih 'dark' atau 'gelap'.
              var gelap = c === 'dark' || c === 'gelap';
              d.classList.toggle('dark', !!gelap);

              var skala = { kecil: 0.92, normal: 1, besar: 1.12, jumbo: 1.24 }[
                localStorage.getItem('text-scale')
              ];
              if (skala && skala !== 1) d.style.fontSize = 16 * skala + 'px';
            } catch (e) {}
          })();
        ` }} />
      </head>
      <body className={cn(jakartaSans.className, "min-h-screen flex flex-col font-sans antialiased overflow-x-clip")}>
        <DeferredStylesheet href={MATERIAL_SYMBOLS_HREF} />
        <AdSenseScript />
        <Script
          strategy="lazyOnload"
          src="https://www.googletagmanager.com/gtag/js?id=G-SQFZJPXSW2"
        />
        <Script
          id="gtag-init"
          strategy="lazyOnload"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-SQFZJPXSW2');
            `,
          }}
        />
        <Script
          id="chunk-error-recovery"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.addEventListener('error', function(e) {
                if (e && e.message && e.message.toLowerCase().includes('loading chunk')) {
                  var key = 'chunk_reload_at';
                  var last = parseInt(sessionStorage.getItem(key) || '0', 10);
                  if (Date.now() - last > 10000) {
                    sessionStorage.setItem(key, Date.now());
                    window.location.reload(true);
                  }
                }
              });
              window.addEventListener('unhandledrejection', function(e) {
                var msg = e && e.reason && (e.reason.message || e.reason.name || '');
                if (msg && (msg.includes('ChunkLoadError') || msg.includes('Loading chunk'))) {
                  var key = 'chunk_reload_at';
                  var last = parseInt(sessionStorage.getItem(key) || '0', 10);
                  if (Date.now() - last > 10000) {
                    sessionStorage.setItem(key, Date.now());
                    window.location.reload(true);
                  }
                }
              });
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: skripJsonLd(siteJsonLd) }}
        />
        <Script
          id="sw-register"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                var isDev = window.location.hostname === 'localhost' ||
                            window.location.hostname === '127.0.0.1' ||
                            window.location.port === '3000' ||
                            /^(\\d{1,3}\\.){3}\\d{1,3}$/.test(window.location.hostname) ||
                            window.location.hostname.endsWith('.local');
                if (isDev) {
                  navigator.serviceWorker.getRegistrations().then(function(regs) {
                    for (var r of regs) { r.unregister(); }
                  });
                  if ('caches' in window) {
                    caches.keys().then(function(keys) {
                      for (var k of keys) { caches.delete(k); }
                    });
                  }
                } else {
                  window.addEventListener('load', function() {
                    navigator.serviceWorker.register('/sw.js').catch(function(err) {
                      console.warn('SW reg failed: ', err);
                    });
                  });
                }
              }
            `,
          }}
        />
        <LayoutWrapper>{children}</LayoutWrapper>
        <BackToTop />
        <Toaster position="top-center" theme="system" richColors closeButton />
      </body>
    </html>
  );
}
