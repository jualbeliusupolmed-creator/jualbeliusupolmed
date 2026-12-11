import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getSupabaseAdminClient: vi.fn(),
  getClientIp: vi.fn(() => "test-ip"),
  rateLimitDistributed: vi.fn(),
}));

vi.mock("@/lib/rateLimit", () => ({
  getClientIp: mocks.getClientIp,
  rateLimitDistributed: mocks.rateLimitDistributed,
}));

vi.mock("@/lib/linuskuSupabaseServer", () => ({
  getSupabaseAdminClient: mocks.getSupabaseAdminClient,
}));

import { GET, PATCH, POST } from "./route";

const POST_ID = "067e6162-3b6f-4ae7-9e3b-2647d2223d12";

function request(method: string, body?: unknown, search = "") {
  return new NextRequest(`https://test.com/linusku/api/feed${search}`, {
    method,
    ...(body === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: typeof body === "string" ? body : JSON.stringify(body),
        }),
  });
}

function readQuery(result: unknown) {
  const query = {
    order: vi.fn(),
    limit: vi.fn(),
    lt: vi.fn(),
    then: (resolve: (value: unknown) => unknown, reject: (error: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
  };
  query.order.mockReturnValue(query);
  query.limit.mockReturnValue(query);
  query.lt.mockReturnValue(query);
  const select = vi.fn(() => query);
  const from = vi.fn(() => ({ select }));
  mocks.getSupabaseAdminClient.mockReturnValue({ from });
  return { query, select, from };
}

describe("LINUS feed API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rateLimitDistributed.mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads public feed posts through the server-side client with pagination", async () => {
    const records = Array.from({ length: 6 }, (_, index) => ({
      id: `post-${index}`,
      created_at: `2026-12-05T00:0${index}:00.000Z`,
    }));
    const { query, select } = readQuery({ data: records, error: null });

    const response = await GET(request("GET", undefined, "?limit=5"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.posts).toHaveLength(5);
    expect(body.nextCursor).toBe(records[4].created_at);
    expect(body.source).toBe("supabase");
    expect(select).toHaveBeenCalledWith("id, author_label, tag, content, stop_id, stop_name, likes_count, created_at");
    expect(query.limit).toHaveBeenCalledWith(6);
  });

  it("returns an explicit unavailable response instead of a memory feed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    readQuery({ data: null, error: { message: "permission denied" } });

    const response = await GET(request("GET"));
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.posts).toBeUndefined();
    expect(body.error).toBe("Feed kampus sementara tidak tersedia.");
  });

  it("returns unavailable when the server-side database client is not configured", async () => {
    mocks.getSupabaseAdminClient.mockReturnValue(null);

    const response = await GET(request("GET"));

    expect(response.status).toBe(503);
    expect(mocks.getSupabaseAdminClient).toHaveBeenCalledOnce();
  });

  it("rejects malformed pagination before accessing the database", async () => {
    const response = await GET(request("GET", undefined, "?limit=abc"));

    expect(response.status).toBe(400);
    expect(mocks.getSupabaseAdminClient).not.toHaveBeenCalled();
  });

  it("stores reports in Supabase and returns the persisted record", async () => {
    const post = {
      id: POST_ID,
      author_label: "Mahasiswa USU",
      tag: "Macet",
      content: "Jalan padat",
      stop_id: null,
      stop_name: null,
      likes_count: 0,
      created_at: "2026-12-05T00:00:00.000Z",
    };
    const single = vi.fn(async () => ({ data: post, error: null }));
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));
    mocks.getSupabaseAdminClient.mockReturnValue({
      from: vi.fn(() => ({ insert })),
    });

    const response = await POST(request("POST", { tag: "Macet", content: "Jalan padat" }));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body).toEqual({ post, source: "supabase" });
    expect(insert).toHaveBeenCalledWith({
      author_label: "Mahasiswa USU",
      tag: "Macet",
      content: "Jalan padat",
      stop_id: null,
      stop_name: null,
    });
  });

  it("returns an explicit failure when saving a report fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const single = vi.fn(async () => ({
      data: null,
      error: { message: "database unavailable" },
    }));
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));
    mocks.getSupabaseAdminClient.mockReturnValue({
      from: vi.fn(() => ({ insert })),
    });

    const response = await POST(request("POST", { tag: "Macet", content: "Jalan padat" }));
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.post).toBeUndefined();
    expect(body.error).toBe("Feed kampus sementara tidak tersedia.");
  });

  it("rejects invalid report payloads before accessing the database", async () => {
    const response = await POST(request("POST", "{invalid"));

    expect(response.status).toBe(400);
    expect(mocks.getSupabaseAdminClient).not.toHaveBeenCalled();
  });

  it("rate-limits report submissions before accessing the database", async () => {
    mocks.rateLimitDistributed.mockResolvedValue({ ok: false, retryAfter: 30 });

    const response = await POST(request("POST", { tag: "Macet", content: "Jalan padat" }));
    const body = await response.json();

    expect(response.status).toBe(429);
    expect(body.error).toContain("30 detik");
    expect(mocks.getSupabaseAdminClient).not.toHaveBeenCalled();
  });

  it("increments persisted likes and returns the stored count", async () => {
    const lookup = {
      eq: vi.fn(),
      maybeSingle: vi.fn(async () => ({
        data: { likes_count: 3 },
        error: null,
      })),
    };
    lookup.eq.mockReturnValue(lookup);
    const updateQuery = {
      eq: vi.fn(),
      select: vi.fn(),
      maybeSingle: vi.fn(async () => ({
        data: { id: POST_ID, likes_count: 4 },
        error: null,
      })),
    };
    updateQuery.eq.mockReturnValue(updateQuery);
    updateQuery.select.mockReturnValue(updateQuery);
    const from = vi
      .fn()
      .mockReturnValueOnce({ select: vi.fn(() => lookup) })
      .mockReturnValueOnce({ update: vi.fn(() => updateQuery) });
    mocks.getSupabaseAdminClient.mockReturnValue({ from });

    const response = await PATCH(request("PATCH", { id: POST_ID }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ id: POST_ID, likes_count: 4 });
    expect(from).toHaveBeenCalledTimes(2);
    expect(updateQuery.eq).toHaveBeenCalledWith("likes_count", 3);
  });

  it("does not claim a like succeeded when the lookup fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const lookup = {
      eq: vi.fn(),
      maybeSingle: vi.fn(async () => ({
        data: null,
        error: { message: "database unavailable" },
      })),
    };
    lookup.eq.mockReturnValue(lookup);
    const from = vi.fn(() => ({ select: vi.fn(() => lookup) }));
    mocks.getSupabaseAdminClient.mockReturnValue({ from });

    const response = await PATCH(request("PATCH", { id: POST_ID }));

    expect(response.status).toBe(503);
    expect(from).toHaveBeenCalledOnce();
  });

  it("rate-limits like requests before accessing the database", async () => {
    mocks.rateLimitDistributed.mockResolvedValue({ ok: false, retryAfter: 10 });

    const response = await PATCH(request("PATCH", { id: POST_ID }));

    expect(response.status).toBe(429);
    expect(mocks.getSupabaseAdminClient).not.toHaveBeenCalled();
  });
});


it("returns a conflict when another request changed the like count", async () => {
  mocks.rateLimitDistributed.mockResolvedValue({ ok: true });
  const lookup = { eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn(async () => ({ data: { likes_count: 3 } })) };
  const write = { eq: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(), maybeSingle: vi.fn(async () => ({ data: null, error: null })) };
  mocks.getSupabaseAdminClient.mockReturnValue({ from: vi.fn()
    .mockReturnValueOnce({ select: () => lookup })
    .mockReturnValueOnce({ update: () => write }) });
  const response = await PATCH(request("PATCH", { id: POST_ID }));
  expect(response.status).toBe(409);
});
