import { NextResponse } from "next/server";
import {
  getPortfolioByOwnerWa,
  getPortfolioByUsername,
  getPortfolioStorefrontByWa,
  listPublishedPortfolios,
  upsertStudentPortfolio,
} from "@/lib/studentPortfolioStore";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");
  const wa = searchParams.get("wa");
  const listMode = searchParams.get("list");
  const includeStorefront = searchParams.get("storefront") === "1";

  if (listMode === "1" || listMode === "true") {
    const portfolios = await listPublishedPortfolios();
    return NextResponse.json({ portfolios });
  }

  if (username) {
    const portfolio = await getPortfolioByUsername(username);
    if (!portfolio) {
      return NextResponse.json({ error: "Portofolio tidak ditemukan." }, { status: 404 });
    }
    if (includeStorefront) {
      const ownerWa = portfolio.owner_wa || portfolio.socials?.whatsapp || "";
      const storefront = await getPortfolioStorefrontByWa(ownerWa);
      return NextResponse.json({ portfolio, storefront });
    }
    return NextResponse.json({ portfolio });
  }

  if (wa) {
    const portfolio = await getPortfolioByOwnerWa(wa);
    if (includeStorefront && portfolio) {
      const storefront = await getPortfolioStorefrontByWa(wa);
      return NextResponse.json({ portfolio, storefront });
    }
    return NextResponse.json({ portfolio: portfolio || null });
  }

  const portfolios = await listPublishedPortfolios();
  return NextResponse.json({ portfolios });
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const result = await upsertStudentPortfolio(body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan portofolio." },
      { status: 400 }
    );
  }
}
