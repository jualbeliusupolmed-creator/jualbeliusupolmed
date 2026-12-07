import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAdminClient: vi.fn(),
  getClientIp: vi.fn(() => "test-ip"),
  getSettings: vi.fn(),
  getUserSessionAsync: vi.fn(),
  rateLimit: vi.fn(() => ({ ok: true })),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: mocks.getAdminClient,
}));
vi.mock("@/lib/auth", () => ({
  getUserSessionAsync: mocks.getUserSessionAsync,
}));
vi.mock("@/lib/rateLimit", () => ({
  getClientIp: mocks.getClientIp,
  rateLimit: mocks.rateLimit,
}));
vi.mock("@/lib/settings", () => ({
  getSettings: mocks.getSettings,
}));

import { GET } from "./route";

function createQuery(result) {
  const query = {
    select: vi.fn(() => query),
    order: vi.fn(() => query),
    eq: vi.fn(() => query),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return query;
}

describe("GET /api/oprec", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns an empty list when there are no persisted Oprec events", async () => {
    const query = createQuery({ data: [], error: null });
    mocks.getAdminClient.mockReturnValue({ from: vi.fn(() => query) });

    const response = await GET(new Request("https://test.com/api/oprec"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ oprecs: [], total: 0 });
  });

  it("returns stored events and applies requested filters", async () => {
    const oprec = { id: "event-1", campus: "USU", status: "closed" };
    const query = createQuery({ data: [oprec], error: null });
    mocks.getUserSessionAsync.mockResolvedValue("08123456789");
    mocks.getAdminClient.mockReturnValue({ from: vi.fn(() => query) });

    const response = await GET(
      new Request("https://test.com/api/oprec?status=closed&campus=USU&ukm_wa=08123456789")
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ oprecs: [oprec], total: 1 });
    expect(query.eq).toHaveBeenNthCalledWith(1, "status", "closed");
    expect(query.eq).toHaveBeenNthCalledWith(2, "campus", "USU");
    expect(query.eq).toHaveBeenNthCalledWith(3, "ukm_wa", "08123456789");
  });

  it("requires the signed-in account to match the requested Oprec owner", async () => {
    mocks.getUserSessionAsync.mockResolvedValue("08111111111");
    const response = await GET(
      new Request("https://test.com/api/oprec?ukm_wa=08123456789&status=all")
    );

    expect(response.status).toBe(403);
    expect(mocks.getAdminClient).not.toHaveBeenCalled();
  });

  it("requires a session when filtering Oprecs by owner", async () => {
    mocks.getUserSessionAsync.mockResolvedValue(null);
    const response = await GET(
      new Request("https://test.com/api/oprec?ukm_wa=08123456789&status=all")
    );

    expect(response.status).toBe(401);
    expect(mocks.getAdminClient).not.toHaveBeenCalled();
  });

  it("returns an explicit service error instead of demo data when storage fails", async () => {
    const query = createQuery({
      data: null,
      error: { message: "relation oprec_events does not exist" },
    });
    mocks.getAdminClient.mockReturnValue({ from: vi.fn(() => query) });

    const response = await GET(new Request("https://test.com/api/oprec"));
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({ error: "Data Oprec sementara tidak tersedia." });
  });

  it("does not claim an Oprec was created when its custom fields cannot be stored", async () => {
    const profileQuery = {
      eq: vi.fn(() => profileQuery),
      maybeSingle: vi.fn(async () => ({
        data: {
          name: "Organisasi",
          ukm_name: "Organisasi",
          account_type: "ukm",
          ukm_verified: true,
          campus: "USU",
        },
        error: null,
      })),
    };
    const single = vi.fn(async () => ({
      data: null,
      error: { message: "Could not find custom_fields column" },
    }));
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));
    const from = vi.fn((table) =>
      table === "seller_profiles"
        ? { select: vi.fn(() => profileQuery) }
        : { insert }
    );
    mocks.getAdminClient.mockReturnValue({ from });
    mocks.getUserSessionAsync.mockResolvedValue("08123456789");
    mocks.getSettings.mockResolvedValue({
      campuses: [{ shortName: "USU", active: true }],
    });

    const response = await (await import("./route")).POST(
      new Request("https://test.com/api/oprec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Open Recruitment",
          deadline: "2027-01-01T00:00:00.000Z",
          custom_fields: [{ id: "portfolio", label: "Portofolio", type: "url" }],
        }),
      })
    );
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.success).toBeUndefined();
    expect(insert).toHaveBeenCalledOnce();
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ custom_fields: [{ id: "portfolio", label: "Portofolio", type: "url" }] })
    );
  });
});
