import { notFound } from "next/navigation";
import {
  getPortfolioByUsername,
  getPortfolioStorefrontByWa,
} from "@/lib/studentPortfolioStore";
import PortfolioWebsiteClient from "./PortfolioWebsiteClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const resolved = await params;
  const username = resolved?.username;
  const portfolio = await getPortfolioByUsername(username);
  if (!portfolio) {
    return {
      title: "Halaman Tidak Ditemukan",
    };
  }
  return {
    title: `${portfolio.headline} | ${portfolio.full_name}`,
    description:
      portfolio.bio ||
      `Portofolio resmi ${portfolio.full_name} (${portfolio.university}) — ${portfolio.headline}.`,
    openGraph: {
      title: `${portfolio.headline} | ${portfolio.full_name}`,
      description: portfolio.bio || `Portofolio ${portfolio.full_name}`,
      type: "profile",
    },
  };
}

export default async function StudentPortfolioPage({ params }) {
  const resolved = await params;
  const username = resolved?.username;
  const portfolio = await getPortfolioByUsername(username);

  if (!portfolio) {
    notFound();
  }

  const ownerWa = portfolio.owner_wa || portfolio.socials?.whatsapp || "";
  const storefront = await getPortfolioStorefrontByWa(ownerWa);

  return <PortfolioWebsiteClient portfolio={portfolio} initialStorefront={storefront} />;
}
