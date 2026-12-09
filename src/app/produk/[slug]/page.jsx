import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { rupiah } from "@/lib/fees";
import { formatWa } from "@/lib/constants";
import { buildSlug, getShortIdFromSlug, isUUID } from "@/lib/slug";
import { fetchSingleListingWithProfile, fetchListingsWithProfiles } from "@/lib/dbHelpers";
import MinatButton from "@/components/MinatButton";
import OfferButton from "@/components/OfferButton";
import ShareModal from "@/components/ShareModal";
import ShareWAButton from "@/components/ShareWAButton";
import QRButton from "@/components/QRButton";
import CopyLinkButton from "@/components/CopyLinkButton";
import NativeShareButton from "@/components/NativeShareButton";
import ProductGallery from "@/components/ProductGallery";
import ProductCard from "@/components/ProductCard";
import RatingWidget from "@/components/RatingWidget";
import ReportButton from "@/components/ReportButton";
import ViewTracker from "@/components/ViewTracker";
import RecentlyViewedSaver from "@/components/RecentlyViewedSaver";
import OwnerFastActions from "@/components/OwnerFastActions";
import { Icon } from "@/components/Icons";
import { skripJsonLd } from "@/lib/jsonLd";
import { buildListingShortPath, looksLikeListingCode, normalizeListingCode } from "@/lib/listingCode";
import { formatListingSpecs } from "@/lib/listingSpecs";
import ProductDetailInteractive from "@/components/ProductDetailInteractive";
import { isListingAvailable } from "@/lib/listingAvailability";
import { selectProductRecommendations } from "@/lib/productRecommendations";
import { getSellerSessionAsync } from "@/lib/auth";
import {
  applyMarketplaceProvinceScope,
  loadMarketplaceRegion,
  loadListingSellerProvince,
  loadProvinceMarketplaceScope,
} from "@/lib/marketplaceRegion";

export const revalidate = 300; // ISR 5 menit

/**
 * Resolve a slug or legacy UUID → listing row.
 * Supports:
 *   - New format:  "laptop-asus-vivobook-3f2a8c1e"  (extracts 8-char prefix)
 *   - Legacy:      "3f2a8c1e-d9b4-4e7f-8b23-a1b2c3d4e5f6"  (full UUID)
 */
async function getData(slug, sessionIdentity = null) {
  try {
    const supa = getAdminClient();
    let listing = null;

    if (isUUID(slug)) {
      const query = supa
        .from("listings")
        .select("*, seller_wa")
        .eq("id", slug)
        .single();
      const { data } = await fetchSingleListingWithProfile(query);
      listing = data;
    } else if (looksLikeListingCode(slug)) {
      const code = normalizeListingCode(slug);
      const query = supa
        .from("listings")
        .select("*, seller_wa")
        .eq("listing_code", code)
        .maybeSingle();
      const { data } = await fetchSingleListingWithProfile(query);
      listing = data;
    } else {
      // New slug format — extract the 8-char short ID suffix
      const shortId = getShortIdFromSlug(slug);
      if (!shortId || shortId.length < 4) return { listing: null, related: [] };

      // LIKE/ILIKE tidak bisa langsung di kolom uuid (PostgREST cast error),
      // jadi kita gunakan pencarian range (gte & lte) pada UUID.
      const minId = `${shortId.padEnd(8, '0')}-0000-0000-0000-000000000000`;
      const maxId = `${shortId.padEnd(8, 'f')}-ffff-ffff-ffff-ffffffffffff`;

      const { data: rows } = await supa
        .from("listings")
        .select("id")
        .gte("id", minId)
        .lte("id", maxId)
        .limit(10);

      const matchedId = rows?.find((r) =>
        r.id.replace(/-/g, "").startsWith(shortId.replace(/-/g, ""))
      )?.id;

      if (!matchedId) return { listing: null, related: [] };

      const query = supa
        .from("listings")
        .select("*, seller_wa")
        .eq("id", matchedId)
        .maybeSingle();
      const { data } = await fetchSingleListingWithProfile(query);
      listing = data;
    }

    if (!listing) return { listing: null, related: [] };

    let provinceScope = null;
    if (sessionIdentity) {
      const region = await loadMarketplaceRegion(supa, sessionIdentity);
      if (!region.province) return { listing: null, related: [] };
      const sellerProvince = await loadListingSellerProvince(supa, listing);
      if (!sellerProvince || sellerProvince !== region.province) {
        return { listing: null, related: [] };
      }
      provinceScope = await loadProvinceMarketplaceScope(supa, region.province);
    }

    const minPrice = listing.price ? Math.floor(listing.price * 0.5) : 0;
    const maxPrice = listing.price ? Math.ceil(listing.price * 2.0) : 0;

    let queryRelated = supa
      .from("listings")
      .select("*, seller_wa")
      .eq("status", "active")
      .eq("category", listing.category)
      .neq("id", listing.id)
      .limit(10);

    if (listing.price > 0) {
      queryRelated = queryRelated.gte("price", minPrice).lte("price", maxPrice);
    } else {
      queryRelated = queryRelated.eq("price", 0);
    }
    if (provinceScope) queryRelated = applyMarketplaceProvinceScope(queryRelated, provinceScope);
    
    const { data: rawRelated } = provinceScope && !queryRelated
      ? { data: [] }
      : await fetchListingsWithProfiles(queryRelated);
    let related = selectProductRecommendations(listing, rawRelated || []);

    if (related.length < 4) {
      try {
        let queryFallback = supa
          .from("listings")
          .select("*, seller_wa")
          .eq("status", "active")
          .eq("type", listing.type || "barang")
          .neq("id", listing.id)
          .order("created_at", { ascending: false, nullsFirst: false })
          .limit(24);
        if (provinceScope) queryFallback = applyMarketplaceProvinceScope(queryFallback, provinceScope);
        const { data: fallbackListings } = provinceScope && !queryFallback
          ? { data: [] }
          : await fetchListingsWithProfiles(queryFallback);
        related = selectProductRecommendations(
          listing,
          [...(rawRelated || []), ...(fallbackListings || [])]
        );
      } catch (error) {
        console.error("Gagal memuat fallback rekomendasi produk:", error);
      }
    }

    return { listing, related };
  } catch (err) {
    console.error("getData error:", err);
    return { listing: null, related: [] };
  }
}

// ── SEO: generateMetadata ────────────────────────────────────────────────────
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { listing } = await getData(slug, await getSellerSessionAsync());
  if (!listing) {
    return { title: "Produk tidak ditemukan" };
  }

  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim();
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Kampus Kita";
  const condLabel = listing.condition === "new" ? "Baru" : listing.condition === "used" ? "Bekas" : null;
  const isRental = listing.type === "sewa";
  const priceLabel = isRental && listing.rental_period
    ? `${rupiah(listing.price)}/${listing.rental_period}`
    : rupiah(listing.price);
  const title = `${listing.title} — ${priceLabel}${condLabel ? ` (${condLabel})` : ""}`;
  const descBase = listing.description ? listing.description.slice(0, 120).replace(/[\s—\-–]+$/, "").trim() : null;
  const description = descBase
    ? `${descBase} — ${priceLabel}. COD di sekitar kampus.`
    : `${listing.title}${condLabel ? ` kondisi ${condLabel}` : ""} dijual ${priceLabel} oleh ${listing.seller_name || "Mahasiswa"} di ${siteName}. COD kampus, transaksi aman dibantu admin.`;
  const canonicalSlug = buildSlug(listing.title, listing.id);
  const url = `${baseUrl}/produk/${canonicalSlug}`;

  const ogParams = new URLSearchParams({
    title: listing.title,
    price: String(listing.price || ""),
    seller: listing.seller_name || "",
    category: listing.category || "",
    type: listing.type || "jual",
    ...(listing.image_url ? { image: listing.image_url } : {}),
  });
  const ogImageUrl = `${baseUrl}/api/og?${ogParams.toString()}`;

  const keywords = [
    listing.title, listing.category, listing.seller_name,
    condLabel, listing.listing_code ? `kode ${listing.listing_code}` : null,
    "jual beli kampus", "marketplace mahasiswa", "COD kampus", "preloved mahasiswa",
  ].filter(Boolean);

  return {
    title,
    description,
    keywords,
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName,
      locale: "id_ID",
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: listing.title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [ogImageUrl] },
    alternates: { canonical: url },
  };
}
// ────────────────────────────────────────────────────────────────────────────

export default async function ProdukPage({ params }) {
  const { slug } = await params;
  const { listing, related } = await getData(slug, await getSellerSessionAsync());
  if (!listing) notFound();

  // If someone visits old UUID link or numeric listing code, redirect to clean canonical slug URL
  if (isUUID(slug) || looksLikeListingCode(slug)) {
    redirect(`/produk/${buildSlug(listing.title, listing.id)}`);
  }

  const available = isListingAvailable(listing);
  const sellerProf = listing.seller_profiles;
  const otpUnverified = Boolean(sellerProf && Object.hasOwn(sellerProf, "wa_verified") && sellerProf.wa_verified !== true);
  const hasSellerWa = listing.has_seller_wa !== false && !otpUnverified;
  const shortPath = buildListingShortPath(listing.listing_code);
  const listingSpecs = formatListingSpecs(listing.category, listing.specs);
  // URL profil penjual: utamakan username/slug resmi penjual
  const sellerUsername = listing.seller_profiles?.slug || "";

  // JSON-LD Product + BreadcrumbList — agar listing bisa muncul sebagai
  // rich result (harga, ketersediaan) di Google.
  const baseUrl =
    (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim();
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Kampus Kita";
  const productUrl = `${baseUrl}/produk/${buildSlug(listing.title, listing.id)}`;
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    description: listing.description || listing.title,
    image: listing.images?.length
      ? listing.images
      : listing.image_url
      ? [listing.image_url]
      : undefined,
    category: listing.category,
    sku: listing.listing_code ? String(listing.listing_code) : listing.id?.slice(0, 8),
    brand: { "@type": "Organization", name: siteName },
    offers: {
      "@type": "Offer",
      url: productUrl,
      price: listing.price,
      priceCurrency: "IDR",
      itemCondition: listing.condition === "new"
        ? "https://schema.org/NewCondition"
        : "https://schema.org/UsedCondition",
      availability: available
        ? "https://schema.org/InStock"
        : "https://schema.org/SoldOut",
      priceValidUntil: listing.expires_at
        ? new Date(listing.expires_at).toISOString().split("T")[0]
        : new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0],
      seller: {
        "@type": "Person",
        name: listing.seller_name,
      },
    },
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Beranda", item: baseUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: listing.category,
        item: `${baseUrl}/?cat=${encodeURIComponent(listing.category)}`,
      },
      { "@type": "ListItem", position: 3, name: listing.title, item: productUrl },
    ],
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-24 md:pb-10 font-sans">
      <div className="mx-auto max-w-[1440px] px-3 sm:px-5 py-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: skripJsonLd(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: skripJsonLd(breadcrumbJsonLd) }}
      />
      <ViewTracker listingId={listing.id} />
      <RecentlyViewedSaver listing={listing} slug={slug} />
      {/* Breadcrumb & Back Button */}
      <div className="flex items-center gap-2.5 min-w-0">
        <Link
          href={listing.type === "jasa" ? "/jasa" : "/jual-beli"}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-[#e2f0e6] bg-white px-3 py-1.5 text-xs font-bold text-[#101f15] hover:bg-[var(--bg-surface-2)] dark:border-white/15 dark:bg-[var(--bg-surface-1)] dark:text-[var(--text-ink)] dark:hover:bg-white/5 transition-colors"
        >
          <Icon.ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Kembali</span>
        </Link>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0 text-xs font-semibold text-[var(--text-muted)] dark:text-slate-400">
          <Link href="/" className="hover:text-[var(--text-ink)] dark:hover:text-white shrink-0">Beranda</Link>
          <span className="shrink-0">/</span>
          <Link href={`/?cat=${listing.category}`} className="hover:text-[var(--text-ink)] dark:hover:text-white shrink-0">
            {listing.category}
          </Link>
          <span className="shrink-0">/</span>
          <span className="truncate text-[var(--text-ink)]">{listing.title}</span>
        </nav>
      </div>

      {/* 12-Column Grid */}
      <div className="mt-3.5 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        <ProductDetailInteractive
          listing={listing}
          listingSpecs={listingSpecs}
          sellerUsername={sellerUsername}
          available={available}
          hasSellerWa={hasSellerWa}
          gallery={
            <ProductGallery
              images={
                listing.images?.length
                  ? listing.images
                  : listing.image_url
                  ? [listing.image_url]
                  : []
              }
              title={listing.title}
            />
          }
        />
      </div>

      <section className="mt-12 mb-20 md:mb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--text-ink)]">
              {listing.type === "jasa"
                ? "Jasa Serupa & Rekomendasi"
                : "Produk Serupa & Rekomendasi"}
            </h2>
          </div>
          <Link
            href={listing.type === "jasa" ? "/jasa" : "/jual-beli"}
            className="text-xs font-extrabold text-[var(--text-ink)] hover:underline dark:text-[#34d399]"
          >
            Lihat lainnya →
          </Link>
        </div>
        {related.length > 0 ? (
          <div className="mt-3 grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {related.map((r) => (
              <ProductCard key={r.id} listing={r} />
            ))}
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-[#c0c9c1] bg-white px-4 py-6 text-center dark:border-white/15 dark:bg-[var(--bg-surface-1)]">
            <p className="text-sm font-bold text-[var(--text-ink)]">
              Belum ada rekomendasi lain untuk saat ini.
            </p>
            <p className="mt-1 text-xs text-[var(--text-subtle)] dark:text-slate-400">
              Coba lihat pilihan lainnya di {listing.type === "jasa" ? "halaman jasa" : "marketplace"}.
            </p>
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
