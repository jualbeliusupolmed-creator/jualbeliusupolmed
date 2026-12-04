import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSellerSessionAsync: vi.fn(),
  getAdminClient: vi.fn(),
  findSellerProfileBySession: vi.fn(),
  getPortfolioByOwnerWa: vi.fn(),
  getPortfolioByUsername: vi.fn(),
  upsertStudentPortfolio: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  getSellerSessionAsync: mocks.getSellerSessionAsync,
}));
vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: mocks.getAdminClient,
}));
vi.mock("@/lib/seller-profile-identity", () => ({
  findSellerProfileBySession: mocks.findSellerProfileBySession,
}));
vi.mock("@/lib/studentPortfolioStore", () => ({
  getPortfolioByOwnerWa: mocks.getPortfolioByOwnerWa,
  getPortfolioByUsername: mocks.getPortfolioByUsername,
  getPortfolioStorefrontByWa: vi.fn(),
  isReservedUsername: (username) => !username || username.length < 3,
  listPublishedPortfolios: vi.fn(),
  normalizeUsername: (username) => String(username || "").trim().toLowerCase(),
  upsertStudentPortfolio: mocks.upsertStudentPortfolio,
}));
vi.mock("@/lib/rateLimit", () => ({
  getClientIp: vi.fn(() => "127.0.0.1"),
  rateLimit: mocks.rateLimit,
}));

import { GET, POST } from "./route";

function request(url, body) {
  return new Request(url, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

afterEach(() => {
  vi.clearAllMocks();
  mocks.rateLimit.mockReturnValue({ ok: true });
  mocks.getAdminClient.mockReturnValue({});
});

describe("/api/portofolio owner access", () => {
  it("rejects owner lookup without a signed-in session", async () => {
    mocks.getSellerSessionAsync.mockResolvedValue(null);

    const response = await GET(request("http://localhost/api/portofolio?wa=628111111111"));

    expect(response.status).toBe(401);
    expect(mocks.getPortfolioByOwnerWa).not.toHaveBeenCalled();
  });

  it("uses the signed-in owner instead of the requested WhatsApp number", async () => {
    mocks.getSellerSessionAsync.mockResolvedValue("session-identity");
    mocks.findSellerProfileBySession.mockResolvedValue({
      data: { phone_wa: "081234567890" },
      error: null,
    });
    mocks.getPortfolioByOwnerWa.mockResolvedValue({ username: "owner" });

    const response = await GET(request("http://localhost/api/portofolio?wa=628999999999"));

    expect(response.status).toBe(200);
    expect(mocks.getPortfolioByOwnerWa).toHaveBeenCalledWith("081234567890");
  });

  it("rejects saving without a signed-in session", async () => {
    mocks.getSellerSessionAsync.mockResolvedValue(null);

    const response = await POST(
      request("http://localhost/api/portofolio", { username: "my-profile", is_published: false })
    );

    expect(response.status).toBe(401);
    expect(mocks.upsertStudentPortfolio).not.toHaveBeenCalled();
  });

  it("prevents claiming another owner's username", async () => {
    mocks.getSellerSessionAsync.mockResolvedValue("session-identity");
    mocks.findSellerProfileBySession.mockResolvedValue({
      data: { phone_wa: "081234567890" },
      error: null,
    });
    mocks.getPortfolioByUsername.mockResolvedValue({ owner_wa: "089999999999" });

    const response = await POST(
      request("http://localhost/api/portofolio", { username: "taken", is_published: false })
    );

    expect(response.status).toBe(409);
    expect(mocks.upsertStudentPortfolio).not.toHaveBeenCalled();
  });

  it("persists the requested private visibility for the signed-in owner", async () => {
    mocks.getSellerSessionAsync.mockResolvedValue("session-identity");
    mocks.findSellerProfileBySession.mockResolvedValue({
      data: { phone_wa: "081234567890" },
      error: null,
    });
    mocks.getPortfolioByUsername.mockResolvedValue(null);
    mocks.upsertStudentPortfolio.mockResolvedValue({
      portfolio: { username: "my-profile", is_published: false },
      source: "supabase",
    });

    const response = await POST(
      request("http://localhost/api/portofolio", { username: "my-profile", is_published: false })
    );

    expect(response.status).toBe(201);
    expect(mocks.upsertStudentPortfolio).toHaveBeenCalledWith(
      expect.objectContaining({
        username: "my-profile",
        owner_wa: "081234567890",
        is_published: false,
      })
    );
    await expect(response.json()).resolves.toMatchObject({
      portfolio: { is_published: false },
    });
  });
});
