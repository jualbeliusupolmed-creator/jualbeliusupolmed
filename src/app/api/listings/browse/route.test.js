import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getAdminClient: vi.fn(),
  getSellerSessionAsync: vi.fn(),
  loadMarketplaceRegion: vi.fn(),
  loadProvinceMarketplaceScope: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: mocks.getAdminClient,
}));

vi.mock("@/lib/auth", () => ({
  getSellerSessionAsync: mocks.getSellerSessionAsync,
}));

vi.mock("@/lib/rateLimit", () => ({
  getClientIp: vi.fn(() => "127.0.0.1"),
  rateLimit: mocks.rateLimit,
}));

vi.mock("@/lib/marketplaceRegion", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    loadMarketplaceRegion: mocks.loadMarketplaceRegion,
    loadProvinceMarketplaceScope: mocks.loadProvinceMarketplaceScope,
  };
});

import { GET } from "./route";

function makeListingQuery() {
  const result = { data: [], count: 0, error: null };
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    in: vi.fn(() => query),
    gte: vi.fn(() => query),
    lte: vi.fn(() => query),
    ilike: vi.fn(() => query),
    or: vi.fn(() => query),
    order: vi.fn(() => query),
    range: vi.fn(() => query),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return query;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.rateLimit.mockReturnValue({ ok: true });
  mocks.getSellerSessionAsync.mockResolvedValue("081234567890");
  mocks.loadMarketplaceRegion.mockResolvedValue({ province: "sumatera-utara" });
  mocks.loadProvinceMarketplaceScope.mockResolvedValue({
    provinceId: "sumatera-utara",
    universities: [
      { id: "usu-id", code: "USU" },
      { id: "polmed-id", code: "POLMED" },
    ],
    universityIds: ["usu-id", "polmed-id"],
    campusCodes: ["USU", "POLMED"],
  });
});

describe("GET /api/listings/browse custom FYP scope", () => {
  it("applies only selected universities inside the session province", async () => {
    const query = makeListingQuery();
    mocks.getAdminClient.mockReturnValue({ from: vi.fn(() => query) });

    const response = await GET(new NextRequest(
      "http://localhost/api/listings/browse?universities=USU&universities=polmed-id"
    ));

    expect(response.status).toBe(200);
    expect(query.eq).toHaveBeenCalledWith("seller_province_id", "sumatera-utara");
    expect(query.in).toHaveBeenCalledWith("seller_university_id", ["usu-id", "polmed-id"]);
  });

  it("rejects campus values outside the session province", async () => {
    const query = makeListingQuery();
    mocks.getAdminClient.mockReturnValue({ from: vi.fn(() => query) });

    const response = await GET(new NextRequest(
      "http://localhost/api/listings/browse?universities=UGM"
    ));

    expect(response.status).toBe(400);
    expect(query.in).not.toHaveBeenCalledWith("seller_university_id", expect.any(Array));
    expect(query.range).not.toHaveBeenCalled();
  });

  it("requires a session for custom university filters", async () => {
    mocks.getSellerSessionAsync.mockResolvedValue(null);
    const query = makeListingQuery();
    mocks.getAdminClient.mockReturnValue({ from: vi.fn(() => query) });

    const response = await GET(new NextRequest(
      "http://localhost/api/listings/browse?universities=USU"
    ));

    expect(response.status).toBe(401);
    expect(query.range).not.toHaveBeenCalled();
  });

  it("reports true total and hasMore=true when more pages exist in database", async () => {
    mocks.getSellerSessionAsync.mockResolvedValue(null);
    const items = Array.from({ length: 20 }, (_, i) => ({
      id: `item-${i}`,
      title: `Barang ${i}`,
      seller_wa: `0812000000${i}`,
    }));
    const query = {
      select: vi.fn(() => query),
      eq: vi.fn(() => query),
      in: vi.fn(() => query),
      gte: vi.fn(() => query),
      lte: vi.fn(() => query),
      ilike: vi.fn(() => query),
      or: vi.fn(() => query),
      order: vi.fn(() => query),
      range: vi.fn(() => query),
      then: (resolve, reject) => Promise.resolve({ data: items, count: 120, error: null }).then(resolve, reject),
    };
    const profileQuery = {
      select: vi.fn(() => profileQuery),
      in: vi.fn(() => Promise.resolve({ data: [] })),
    };
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn((table) => (table === "seller_profiles" ? profileQuery : query)),
    });

    const response = await GET(new NextRequest("http://localhost/api/listings/browse?page=1&limit=20"));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.listings).toHaveLength(20);
    expect(json.total).toBe(120);
    expect(json.hasMore).toBe(true);
  });
});
