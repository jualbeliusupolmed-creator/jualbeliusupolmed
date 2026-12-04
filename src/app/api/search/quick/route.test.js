import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getAdminClient: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: mocks.getAdminClient,
}));

vi.mock("@/lib/rateLimit", () => ({
  getClientIp: vi.fn(() => "127.0.0.1"),
  rateLimit: mocks.rateLimit,
}));

import { GET } from "./route";

function makeChain(result) {
  const chain = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    in: vi.fn(() => chain),
    gt: vi.fn(() => chain),
    ilike: vi.fn(() => chain),
    or: vi.fn(() => chain),
    order: vi.fn(() => chain),
    limit: vi.fn(() => Promise.resolve(result)),
  };
  return chain;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.rateLimit.mockReturnValue({ ok: true });
});

describe("GET /api/search/quick", () => {
  it("returns empty arrays when query is shorter than 2 characters", async () => {
    const res = await GET(new NextRequest("http://localhost/api/search/quick?q=a"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ listings: [], openPo: [], mading: [] });
    expect(mocks.getAdminClient).not.toHaveBeenCalled();
  });

  it("returns 429 when rate limited", async () => {
    mocks.rateLimit.mockReturnValue({ ok: false, retryAfter: 30 });
    const res = await GET(new NextRequest("http://localhost/api/search/quick?q=laptop"));
    expect(res.status).toBe(429);
  });

  it("returns grouped listings, active openPo, and mading without PII", async () => {
    const listingsChain = makeChain({
      data: [
        {
          id: "11111111-1111-1111-1111-111111111111",
          listing_code: "L001",
          title: "Laptop Bekas",
          price: 3500000,
          campus: "USU",
          image_url: "https://example.com/laptop.jpg",
        },
      ],
    });
    const poProductsChain = makeChain({
      data: [{ id: "22222222-2222-2222-2222-222222222222" }],
    });
    const poBatchesChain = makeChain({
      data: [
        {
          id: "batch-1",
          title: "PO Risoles Batch 2",
          price_idr: 15000,
          quota: 20,
          reserved_count: 5,
          product: { name: "Risoles Mayo", campus: "USU", active: true },
        },
        {
          id: "batch-full",
          title: "PO Penuh",
          price_idr: 10000,
          quota: 10,
          reserved_count: 10,
          product: { name: "Risoles", campus: "USU", active: true },
        },
      ],
    });
    const madingChain = makeChain({
      data: [
        {
          id: "mading-1",
          title: "Info Seminar",
          type: "info",
          faculty: "Fasilkom-TI",
        },
      ],
    });

    mocks.getAdminClient.mockReturnValue({
      from: vi.fn((table) => {
        if (table === "listings") return listingsChain;
        if (table === "open_po_products") return poProductsChain;
        if (table === "open_po_batches") return poBatchesChain;
        if (table === "mading_posts") return madingChain;
        throw new Error(`Unexpected table: ${table}`);
      }),
    });

    const res = await GET(new NextRequest("http://localhost/api/search/quick?q=la%2C_"));
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.listings).toEqual([
      {
        id: "11111111-1111-1111-1111-111111111111",
        listing_code: "L001",
        title: "Laptop Bekas",
        price: 3500000,
        campus: "USU",
        image_url: "https://example.com/laptop.jpg",
      },
    ]);
    expect(body.openPo).toEqual([
      {
        id: "batch-1",
        title: "PO Risoles Batch 2",
        price_idr: 15000,
        campus: "USU",
        product_name: "Risoles Mayo",
      },
    ]);
    expect(body.mading).toEqual([
      {
        id: "mading-1",
        title: "Info Seminar",
        type: "info",
        faculty: "Fasilkom-TI",
      },
    ]);
    expect(listingsChain.ilike).toHaveBeenCalledWith("title", "%la%");
  });
});
