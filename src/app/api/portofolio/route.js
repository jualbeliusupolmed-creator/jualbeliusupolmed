import { NextResponse } from "next/server";
import { getSellerSessionAsync } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { findSellerProfileBySession } from "@/lib/seller-profile-identity";
import { formatWa } from "@/lib/constants";
import { getClientIp, rateLimit } from "@/lib/rateLimit";
import {
  getPortfolioByOwnerWa,
  getPortfolioByUsername,
  getPortfolioStorefrontByWa,
  isReservedUsername,
  listPublishedPortfolios,
  normalizeUsername,
  upsertStudentPortfolio,
} from "@/lib/studentPortfolioStore";

async function getPortfolioOwner() {
  const identity = await getSellerSessionAsync();
  if (!identity) {
    return {
      error: NextResponse.json({ error: "Sesi pengguna diperlukan." }, { status: 401 }),
    };
  }

  const supabase = getAdminClient();
  if (!supabase) {
    return {
      error: NextResponse.json({ error: "Layanan portofolio belum tersedia." }, { status: 503 }),
    };
  }

  try {
    const { data: seller, error } = await findSellerProfileBySession(
      supabase,
      identity,
      "wa, phone_wa"
    );
    if (error) {
      console.error("[api/portofolio] Failed to resolve signed-in seller.");
      return {
        error: NextResponse.json({ error: "Gagal memverifikasi pemilik portofolio." }, { status: 500 }),
      };
    }

    return { identity, ownerWa: seller?.phone_wa || seller?.wa || identity };
  } catch {
    console.error("[api/portofolio] Failed to resolve signed-in seller.");
    return {
      error: NextResponse.json({ error: "Gagal memverifikasi pemilik portofolio." }, { status: 500 }),
    };
  }
}

function sameOwner(left, right) {
  const leftWa = formatWa(left);
  const rightWa = formatWa(right);
  if (leftWa && rightWa) return leftWa === rightWa;
  return String(left || "").trim() === String(right || "").trim();
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");
  const wa = searchParams.get("wa");
  const listMode = searchParams.get("list");
  const includeStorefront = searchParams.get("storefront") === "1";
  const includeDraft = searchParams.get("include_draft") === "1";

  if (listMode === "1" || listMode === "true") {
    const portfolios = await listPublishedPortfolios();
    return NextResponse.json({ portfolios });
  }

  if (username) {
    const portfolio = await getPortfolioByUsername(username, { includeUnpublished: includeDraft });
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
    const owner = await getPortfolioOwner();
    if (owner.error) return owner.error;

    // Resolve by the signed-in identity, never by the caller-supplied number.
    const portfolio = await getPortfolioByOwnerWa(owner.ownerWa);
    if (includeStorefront && portfolio) {
      const storefront = await getPortfolioStorefrontByWa(owner.ownerWa);
      return NextResponse.json({ portfolio, storefront });
    }
    return NextResponse.json({ portfolio: portfolio || null });
  }

  const portfolios = await listPublishedPortfolios();
  return NextResponse.json({ portfolios });
}

export async function POST(request) {
  const owner = await getPortfolioOwner();
  if (owner.error) return owner.error;

  const limit = rateLimit(`portfolio-save:${owner.identity || getClientIp(request)}`, {
    limit: 20,
    windowMs: 300_000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Terlalu sering menyimpan. Coba lagi sebentar lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Data portofolio tidak valid." }, { status: 400 });
    }

    const username = normalizeUsername(body.username);
    if (isReservedUsername(username)) {
      return NextResponse.json({ error: "Username URL tidak valid." }, { status: 400 });
    }

    const existing = await getPortfolioByUsername(username, { includeUnpublished: true });
    if (existing && !sameOwner(existing.owner_wa, owner.ownerWa)) {
      return NextResponse.json(
        { error: "Username ini sudah digunakan oleh pemilik lain." },
        { status: 409 }
      );
    }

    const result = await upsertStudentPortfolio({
      ...body,
      username,
      owner_wa: owner.ownerWa,
    });
    if (result.source === "memory") {
      return NextResponse.json(
        { error: "Portofolio belum tersimpan ke server. Coba lagi sebentar." },
        { status: 503 }
      );
    }
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan portofolio." },
      { status: 400 }
    );
  }
}
