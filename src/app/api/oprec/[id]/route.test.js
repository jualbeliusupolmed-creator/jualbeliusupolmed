import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAdminClient: vi.fn(),
  getUserSessionAsync: vi.fn(),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: mocks.getAdminClient,
}));
vi.mock("@/lib/auth", () => ({
  getUserSessionAsync: mocks.getUserSessionAsync,
}));

import { DELETE, GET } from "./route";

function request(withSubmissions = false) {
  const query = withSubmissions ? "?submissions=true" : "";
  return new Request(`https://test.com/api/oprec/event-1${query}`);
}

function createOprecQuery(result) {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    maybeSingle: vi.fn(async () => result),
  };
  return query;
}

function createSubmissionsQuery(result) {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    order: vi.fn(() => query),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return query;
}

describe("GET /api/oprec/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("distinguishes unavailable storage from a missing Oprec", async () => {
    const oprecQuery = createOprecQuery({
      data: null,
      error: { message: "database unavailable" },
    });
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn(() => oprecQuery),
    });

    const response = await GET(request(), { params: Promise.resolve({ id: "event-1" }) });
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({ error: "Data Oprec sementara tidak tersedia." });
  });

  it("does not report missing submissions as an empty successful list", async () => {
    const oprecQuery = createOprecQuery({
      data: { id: "event-1", ukm_wa: "08123456789" },
      error: null,
    });
    const submissionsQuery = createSubmissionsQuery({
      data: null,
      error: { message: "relation oprec_submissions does not exist" },
    });
    mocks.getUserSessionAsync.mockResolvedValue("08123456789");
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn((table) =>
        table === "oprec_events" ? oprecQuery : submissionsQuery
      ),
    });

    const response = await GET(request(true), {
      params: Promise.resolve({ id: "event-1" }),
    });
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({ error: "Data pendaftar Oprec sementara tidak tersedia." });
    expect(body.submissions).toBeUndefined();
  });

  it("deletes only an Oprec owned by the signed-in organization", async () => {
    const deleteQuery = {
      eq: vi.fn(() => deleteQuery),
      select: vi.fn(() => deleteQuery),
      maybeSingle: vi.fn(async () => ({
        data: { id: "event-1" },
        error: null,
      })),
    };
    const remove = vi.fn(() => deleteQuery);
    mocks.getUserSessionAsync.mockResolvedValue("08123456789");
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn(() => ({ delete: remove })),
    });

    const response = await DELETE(
      new Request("https://test.com/api/oprec/event-1", { method: "DELETE" }),
      { params: Promise.resolve({ id: "event-1" }) }
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ success: true });
    expect(deleteQuery.eq).toHaveBeenNthCalledWith(1, "id", "event-1");
    expect(deleteQuery.eq).toHaveBeenNthCalledWith(2, "ukm_wa", "08123456789");
  });

  it("does not claim a delete succeeded when no owned Oprec was found", async () => {
    const deleteQuery = {
      eq: vi.fn(() => deleteQuery),
      select: vi.fn(() => deleteQuery),
      maybeSingle: vi.fn(async () => ({ data: null, error: null })),
    };
    mocks.getUserSessionAsync.mockResolvedValue("08123456789");
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn(() => ({ delete: vi.fn(() => deleteQuery) })),
    });

    const response = await DELETE(
      new Request("https://test.com/api/oprec/event-1", { method: "DELETE" }),
      { params: Promise.resolve({ id: "event-1" }) }
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.success).toBeUndefined();
  });
});
