import { notFound, redirect } from "next/navigation";
import { getSettings } from "@/lib/settings";
import { findMatchingShortLink } from "@/lib/shortLinks";
import { buildOgImageUrl } from "@/lib/og";
import {
  getPortfolioByUsername,
  getPortfolioStorefrontByWa,
} from "@/lib/studentPortfolioStore";
import PortfolioWebsiteClient from "./PortfolioWebsiteClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const resolved = await params;
  const username = resolved?.username;
  const settings = await getSettings().catch(() => null);
  const shortLink = findMatchingShortLink(settings?.shortLinks, username);
  if (shortLink) {
    return {
      title: shortLink.label || "Mengalihkan…",
    };
  }
  const portfolio = await getPortfolioByUsername(username);
  if (!portfolio) {
    return {
      title: "Halaman Tidak Ditemukan",
    };
  }
  const ogImageUrl = buildOgImageUrl({
    title: portfolio.full_name || "Portofolio Mahasiswa",
    subtitle: [portfolio.headline, portfolio.university].filter(Boolean).join(" · "),
    category: "Portofolio Mahasiswa",
    type: "profil",
    image: portfolio.avatar_url || "",
  });

  return {
    title: `${portfolio.headline} | ${portfolio.full_name}`,
    description:
      portfolio.bio ||
      `Portofolio resmi ${portfolio.full_name} (${portfolio.university}) — ${portfolio.headline}.`,
    openGraph: {
      title: `${portfolio.headline} | ${portfolio.full_name}`,
      description: portfolio.bio || `Portofolio ${portfolio.full_name}`,
      type: "profile",
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: portfolio.full_name || "Portofolio" }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${portfolio.headline} | ${portfolio.full_name}`,
      description: portfolio.bio || `Portofolio ${portfolio.full_name}`,
      images: [ogImageUrl],
    },
  };
}

export default async function StudentPortfolioPage({ params }) {
  const resolved = await params;
  const username = resolved?.username;
  const settings = await getSettings().catch(() => null);
  const shortLink = findMatchingShortLink(settings?.shortLinks, username);
  if (shortLink) {
    redirect(shortLink.url);
  }
  const portfolio = await getPortfolioByUsername(username);

  if (!portfolio) {
    notFound();
  }

  const ownerWa = portfolio.owner_wa || portfolio.socials?.whatsapp || "";
  const storefront = await getPortfolioStorefrontByWa(ownerWa);

  return <PortfolioWebsiteClient portfolio={portfolio} initialStorefront={storefront} />;
}
