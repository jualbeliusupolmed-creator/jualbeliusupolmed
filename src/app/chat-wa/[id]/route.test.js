import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { maybeSingleMock, insertMock, fromMock } = vi.hoisted(() => ({
  maybeSingleMock: vi.fn(),
  insertMock: vi.fn(),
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

vi.mock("@/lib/auth", () => ({
  getSellerSessionAsync: vi.fn().mockResolvedValue(null),
}));

import { GET } from "./route";

describe("GET /chat-wa/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    insertMock.mockResolvedValue({ error: null });
    fromMock.mockImplementation((table) => {
      if (table === "listings") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: maybeSingleMock,
            }),
          }),
        };
      }
      if (table === "buyer_contacts") {
        return { insert: insertMock };
      }
      return {};
    });
  });

  it("returns structured JSON with whatsappUrl when format=json is requested", async () => {
    const id = "3f2a8c1e-d9b4-4e7f-8b23-a1b2c3d4e5f6";
    maybeSingleMock.mockResolvedValueOnce({
      data: {
        id,
        title: "Kalkulator Ilmiah",
        seller_wa: "081234567890",
        seller_name: "Andi",
        status: "active",
        stock: 1,
        listing_code: "KK-8899",
      },
      error: null,
    });

    const req = new NextRequest(`http://localhost:3000/chat-wa/${id}?format=json`);
    const res = await GET(req, { params: Promise.resolve({ id }) });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.whatsappUrl).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
  });

  it("returns 410 JSON error instead of HTML when listing is sold and format=json is requested", async () => {
    const id = "3f2a8c1e-d9b4-4e7f-8b23-a1b2c3d4e5f6";
    maybeSingleMock.mockResolvedValueOnce({
      data: {
        id,
        title: "Buku Bekas",
        seller_wa: "081234567890",
        status: "sold",
        stock: 0,
      },
      error: null,
    });

    const req = new NextRequest(`http://localhost:3000/chat-wa/${id}?format=json`);
    const res = await GET(req, { params: Promise.resolve({ id }) });
    const json = await res.json();

    expect(res.status).toBe(410);
    expect(json.ok).toBe(false);
    expect(json.error).toContain("Tidak Tersedia");
  });
});
