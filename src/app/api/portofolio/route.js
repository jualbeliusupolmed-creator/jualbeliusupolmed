import { NextResponse } from "next/server";
import {
  getPortfolioByOwnerWa,
  getPortfolioByUsername,
  upsertStudentPortfolio,
} from "@/lib/studentPortfolioStore";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");
  const wa = searchParams.get("wa");

  if (username) {
    const portfolio = await getPortfolioByUsername(username);
    if (!portfolio) {
      return NextResponse.json({ error: "Portofolio tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ portfolio });
  }

  if (wa) {
    const portfolio = await getPortfolioByOwnerWa(wa);
    return NextResponse.json({ portfolio: portfolio || null });
  }

  const demo = await getPortfolioByUsername("budi");
  return NextResponse.json({ portfolio: demo });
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
