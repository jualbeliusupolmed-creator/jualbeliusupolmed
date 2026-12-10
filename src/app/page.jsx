import { preload } from "react-dom";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getSettings } from "@/lib/settings";
import { fetchListingsWithProfiles } from "@/lib/dbHelpers";
import { buildSlug } from "@/lib/slug";
import { optimizeSupabaseImageUrl } from "@/lib/imageUrl";
import SuperAppHome from "./SuperAppHome";
import { skripJsonLd } from "@/lib/jsonLd";
import { getSellerSessionAsync } from "@/lib/auth";
import { applyMarketplaceProvinceScope, loadSessionMarketplaceScope } from "@/lib/marketplaceRegion";
import { buildOgImageUrl } from "@/lib/og";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const homeOgImage = buildOgImageUrl({
  title: "Kampus Kita: Ekosistem Digital Mahasiswa",
  subtitle: "Marketplace preloved, Open PO kampus, Mading & LINUSKU.",
  category: "Marketplace Mahasiswa",
});

export const metadata = {
  title: "Kampus Kita: Ekosistem Digital Mahasiswa",
  description:
    "Ekosistem digital mahasiswa lintas kampus: marketplace preloved, open PO, suara menfess anonim, dan janjian COD aman.",
  keywords: [
    "Kampus Kita",
    "marketplace mahasiswa",
    "jual beli usu",
    "jual beli polmed",
    "jual beli kampus",
    "open PO mahasiswa",
    "menfess mahasiswa",
    "preloved mahasiswa",
    "barang bekas kampus",
    "wtb mahasiswa",
    "COD kampus"
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "Kampus Kita: Ekosistem Digital Mahasiswa",
    description: "Ekosistem digital mahasiswa lintas kampus: marketplace preloved, open PO, suara menfess anonim, dan janjian COD aman.",
    url: "/",
    siteName: "Kampus Kita",
    locale: "id_ID",
    type: "website",
    images: [{ url: homeOgImage, width: 1200, height: 630, alt: "Kampus Kita: Ekosistem Digital Mahasiswa" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kampus Kita: Ekosistem Digital Mahasiswa",
    description: "Ekosistem digital mahasiswa lintas kampus dengan marketplace, open PO, mading, dan chat.",
    images: [homeOgImage],
  },
};

const PAGE_SIZE = 16;

async function getInitialData(sessionIdentity) {
  try {
    const supa = getAdminClient();
    let query = supa
      .from("listings")
      .select("id, listing_code, title, description, price, image_url, images, campus, area, category, type, status, featured, bumped_at, created_at, condition, seller_name, seller_wa, views, stock, rental_period", { count: "exact" })
      .eq("status", "active")
      .in("type", ["barang", "poster"])
      .order("featured", { ascending: false, nullsFirst: false })
      .order("bumped_at", { ascending: false, nullsFirst: false })
      .range(0, PAGE_SIZE - 1);

    if (sessionIdentity) {
      const { scope } = await loadSessionMarketplaceScope(supa, sessionIdentity);
      if (!scope) return { listings: [], totalCount: 0 };
      query = applyMarketplaceProvinceScope(query, scope);
      if (!query) return { listings: [], totalCount: 0 };
    }

    const listingsResult = await fetchListingsWithProfiles(query);

    // Deduplikasi: database masih berisi iklan ganda (satu penjual mengiklankan
    // barang yang sama berulang). Hapus dulu sebelum dikirim ke client.
    const dedupedSellerTitle = new Set();
    const dedupedListings = (listingsResult?.data || []).filter((l) => {
      const seller = String(l.seller_wa || "").toLowerCase();
      const title = String(l.title || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!seller || !title) return true;
      const key = `${seller}:${title}`;
      if (dedupedSellerTitle.has(key)) return false;
      dedupedSellerTitle.add(key);
      return true;
    });

    return {
      listings: dedupedListings,
      totalCount: typeof listingsResult?.count === "number" ? listingsResult.count : dedupedListings.length,
    };
  } catch (e) {
    return { listings: [], totalCount: 0 };
  }
}

export default async function HomePage() {
  const sessionIdentity = await getSellerSessionAsync();
  const [{ listings, totalCount }, settings] = await Promise.all([
    getInitialData(sessionIdentity),
    getSettings(),
  ]);

  // Preload 2 gambar produk teratas agar LCP dimulai sejak byte pertama HTML
  for (const item of listings.slice(0, 2)) {
    const rawImg =
      (Array.isArray(item?.images) && item.images.length > 0 && item.images[0]) ||
      item?.image_url ||
      null;
    if (rawImg) {
      preload(optimizeSupabaseImageUrl(rawImg, { width: 360, quality: 70 }), {
        as: "image",
        fetchPriority: "high",
      });
    }
  }

  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim();
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "numberOfItems": listings.length,
    "itemListElement": listings.map((l, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": l.title,
      "url": `${baseUrl}/produk/${buildSlug(l.title, l.id)}`,
      ...(l.image_url ? { "image": l.image_url } : {}),
    }))
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: skripJsonLd(itemListJsonLd) }}
      />
      <SuperAppHome
        latestListings={listings}
        initialTotalCount={totalCount}
        initialPageSize={PAGE_SIZE}
        heroTitle={settings.site?.heroTitle}
        heroSubtitle={settings.site?.heroSubtitle?.includes("dibantu admin") ? "" : settings.site?.heroSubtitle}
        promoBanner={{
          enabled: settings.site?.promoBannerEnabled !== false,
          badge: settings.site?.promoBannerBadge || "Open PO",
          title: settings.site?.promoBannerTitle || "Ikuti Open PO Terbaru!",
          subtitle: settings.site?.promoBannerSubtitle || "Pesan bareng teman sejurusan, lebih hemat ongkir, praktis, dan terpercaya.",
          cta: settings.site?.promoBannerCta || "Lihat Open PO",
          href: settings.site?.promoBannerHref || "/open-po",
          imageUrl: settings.site?.promoBannerImageUrl || "",
        }}
        promoSlides={Array.isArray(settings.promoSlides) ? settings.promoSlides : null}
        communityLinks={{
          instagramUrl: (() => {
            const handle = (settings.campuses || []).find((c) => c?.instagramHandle)?.instagramHandle;
            if (!handle) return "https://www.instagram.com/jualbeliusupolmed";
            const clean = String(handle).trim().replace(/^@/, "");
            return clean.startsWith("http") ? clean : `https://www.instagram.com/${clean}`;
          })(),
          channelUrl: "/saluran",
          groupUrl: settings.contact?.waGroupLink || "https://chat.whatsapp.com/DQMZK2qSgq2D0WvH7BlBSA",
          globalChatUrl: "/chat?global=1",
        }}
      />
    </>
  );
}
