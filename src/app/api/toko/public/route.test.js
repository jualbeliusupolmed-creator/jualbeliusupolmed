import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { sellerMaybeSingleMock, listingLimitMock, ratingLimitMock, fromMock } = vi.hoisted(() => ({
  sellerMaybeSingleMock: vi.fn(),
  listingLimitMock: vi.fn(),
  ratingLimitMock: vi.fn(),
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

describe("GET /api/toko/public", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fromMock.mockImplementation((table) => {
      if (table === "seller_profiles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: sellerMaybeSingleMock,
            }),
            in: async () => ({
              data: [
                {
                  wa: "6281234567890",
                  slug: "toko-budi",
                  trusted_seller: true,
                  student_verified: true,
                },
              ],
            }),
            limit: async () => ({ data: [] }),
          }),
        };
      }
      if (table === "listings") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                order: () => ({
                  limit: listingLimitMock,
                }),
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
                limit: ratingLimitMock,
              }),
            }),
          }),
        };
      }
      return {};
    });
  });

  it("returns 400 when slug is missing", async () => {
    const req = new NextRequest("http://localhost:3000/api/toko/public");
    const res = await GET(req);
    expect(res.status).toBe(400);
  });

  it("returns store profile, active listings, ratingSummary and strips wa", async () => {
    sellerMaybeSingleMock.mockResolvedValueOnce({
      data: {
        wa: "6281234567890",
        name: "Budi",
        slug: "toko-budi",
        store_name: "Toko Budi USU",
        tagline: "Elektronik & Buku Mahasiswa",
        campus: "USU",
        trusted_seller: true,
        student_verified: true,
        store_open: true,
      },
    });
    listingLimitMock.mockResolvedValueOnce({
      data: [
        {
          id: "list-1",
          title: "Kalkulus Purcell",
          price: 75000,
          seller_wa: "6281234567890",
          status: "active",
        },
      ],
      error: null,
    });
    ratingLimitMock.mockResolvedValueOnce({
      data: [
        { id: "r1", rating: 5, comment: "Cepat sampai", buyer_name: "Andi", created_at: "2026-12-01" },
        { id: "r2", rating: 4, comment: "Bagus", buyer_name: "Siti", created_at: "2026-12-02" },
      ],
    });

    const req = new NextRequest("http://localhost:3000/api/toko/public?slug=toko-budi");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.store.store_name).toBe("Toko Budi USU");
    expect(json.store.wa).toBeUndefined();
    expect(json.listings).toHaveLength(1);
    expect(json.listings[0].seller_wa).toBeUndefined();
    expect(json.ratingSummary).toEqual({
      avg: 4.5,
      count: 2,
      reviews: [
        { id: "r1", rating: 5, comment: "Cepat sampai", buyer_name: "Andi", created_at: "2026-12-01" },
        { id: "r2", rating: 4, comment: "Bagus", buyer_name: "Siti", created_at: "2026-12-02" },
      ],
    });
  });

  it("returns 404 when store does not exist", async () => {
    sellerMaybeSingleMock.mockResolvedValueOnce({ data: null });
    const req = new NextRequest("http://localhost:3000/api/toko/public?slug=tidak-ada");
    const res = await GET(req);
    expect(res.status).toBe(404);
  });
});
