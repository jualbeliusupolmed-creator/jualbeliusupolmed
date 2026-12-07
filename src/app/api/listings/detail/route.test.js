import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { maybeSingleMock, limitMock, fromMock } = vi.hoisted(() => ({
  maybeSingleMock: vi.fn(),
  limitMock: vi.fn(),
  fromMock: vi.fn(),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: () => ({
    from: fromMock,
  }),
}));

vi.mock("@/lib/rateLimit", () => ({
  rateLimit: () => ({ ok: true, retryAfter: 0 }),
  getClientIp: () => "127.0.0.1",
}));

import { GET } from "./route";

describe("GET /api/listings/detail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fromMock.mockImplementation((table) => {
      if (table === "listings") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: maybeSingleMock,
              eq: () => ({
                neq: () => ({
                  order: () => ({
                    limit: async () => ({ data: [], error: null }),
                  }),
                }),
              }),
            }),
            gte: () => ({
              lte: () => ({
                limit: limitMock,
              }),
            }),
          }),
        };
      }
      if (table === "seller_profiles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  wa: "6281234567890",
                  slug: "toko-budi",
                  trusted_seller: true,
                  student_verified: true,
                },
              }),
            }),
          }),
        };
      }
      if (table === "seller_ratings") {
        return {
          select: () => ({
            eq: () => ({
              order: () => ({
                limit: async () => ({
                  data: [{ id: "r1", rating: 5, comment: "Mantap!", buyer_name: "Siti", created_at: "2026-12-01" }],
                }),
              }),
            }),
          }),
        };
      }
      return {};
    });
  });

  it("returns 400 when both slug and id are missing", async () => {
    const req = new NextRequest("http://localhost:3000/api/listings/detail");
    const res = await GET(req);
    expect(res.status).toBe(400);
  });

  it("resolves a slug, formats specs, returns ratingSummary, and strips private seller_wa", async () => {
    const listingId = "3f2a8c1e-d9b4-4e7f-8b23-a1b2c3d4e5f6";
    limitMock.mockResolvedValueOnce({ data: [{ id: listingId }] });
    maybeSingleMock.mockResolvedValueOnce({
      data: {
        id: listingId,
        listing_code: "KK-1024",
        title: "MacBook Air M1",
        price: 9500000,
        category: "Elektronik",
        condition: "used",
        campus: "USU",
        seller_name: "Budi",
        seller_wa: "6281234567890",
        status: "active",
        specs: { brand: "Apple", storage: "8 GB / 256 GB SSD" },
      },
      error: null,
    });

    const req = new NextRequest("http://localhost:3000/api/listings/detail?slug=macbook-air-m1-3f2a8c1e");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.listing.id).toBe(listingId);
    expect(json.listing.seller_wa).toBeUndefined();
    expect(json.listing.seller_profiles.wa).toBeUndefined();
    expect(json.listing.seller_profiles.trusted_seller).toBe(true);
    expect(json.ratingSummary.avg).toBe(5);
    expect(json.ratingSummary.count).toBe(1);
    expect(json.listing.formattedSpecs).toEqual([
      { key: "brand", label: "Brand", value: "Apple" },
      { key: "storage", label: "RAM / Storage", value: "8 GB / 256 GB SSD" },
    ]);
  });

  it("returns 404 when listing is inactive or not found", async () => {
    maybeSingleMock.mockResolvedValueOnce({
      data: {
        id: "3f2a8c1e-d9b4-4e7f-8b23-a1b2c3d4e5f6",
        status: "pending",
        seller_wa: "6281234567890",
      },
      error: null,
    });

    const req = new NextRequest(
      "http://localhost:3000/api/listings/detail?id=3f2a8c1e-d9b4-4e7f-8b23-a1b2c3d4e5f6"
    );
    const res = await GET(req);
    expect(res.status).toBe(404);
  });
});
