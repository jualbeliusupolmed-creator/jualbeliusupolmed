import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, PATCH, POST } from "./route";

const mocks = vi.hoisted(() => ({
  getAdminClient: vi.fn(),
  getSellerSessionAsync: vi.fn(),
  rateLimitDistributed: vi.fn(),
  getClientIp: vi.fn(() => "test-ip"),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: mocks.getAdminClient,
}));

vi.mock("@/lib/auth", () => ({
  getSellerSessionAsync: mocks.getSellerSessionAsync,
}));

vi.mock("@/lib/rateLimit", () => ({
  rateLimitDistributed: mocks.rateLimitDistributed,
  getClientIp: mocks.getClientIp,
}));

const REPORT_ID = "067e6162-3b6f-4ae7-9e3b-2647d2223d12";

function jsonRequest(method, body) {
  return new Request("https://test.com/api/jelajahi/lost-found", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("Lost & Found API ownership", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rateLimitDistributed.mockResolvedValue({ ok: true });
    mocks.getClientIp.mockReturnValue("test-ip");
  });

  it("returns an explicit owner flag without exposing the private owner number", async () => {
    const reportQuery = {
      order: vi.fn(function () { return this; }),
      limit: vi.fn(async () => ({
        data: [{ id: REPORT_ID, title: "Kunci motor", status: "aktif" }],
        error: null,
      })),
    };
    const ownerQuery = {
      eq: vi.fn(function () { return this; }),
      in: vi.fn(async () => ({ data: [{ report_id: REPORT_ID }], error: null })),
    };
    mocks.getSellerSessionAsync.mockResolvedValue("081234567890");
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn((table) =>
        table === "campus_lost_found_reports"
          ? { select: vi.fn(() => reportQuery) }
          : { select: vi.fn(() => ownerQuery) }
      ),
    });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.reports[0].is_owner).toBe(true);
    expect(body.reports[0].reporter_wa).toBeUndefined();
    expect(ownerQuery.eq).toHaveBeenCalledWith("reporter_wa", "081234567890");
  });

  it("associates authenticated new reports with a private owner record", async () => {
    const report = { id: REPORT_ID, type: "HILANG", title: "Kunci motor", status: "aktif" };
    const reportInsert = vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn(async () => ({ data: report, error: null })),
      })),
    }));
    const ownerInsert = vi.fn(async () => ({ error: null }));
    mocks.getSellerSessionAsync.mockResolvedValue("081234567890");
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn((table) =>
        table === "campus_lost_found_reports"
          ? { insert: reportInsert }
          : { insert: ownerInsert }
      ),
    });

    const response = await POST(jsonRequest("POST", {
      type: "HILANG",
      title: "Kunci motor",
      description: "Kunci dengan gantungan biru.",
      location: "Perpustakaan USU",
      reporter_name: "Mahasiswa",
      contact_info: "Hubungi lewat WA.",
    }));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(ownerInsert).toHaveBeenCalledWith({
      report_id: REPORT_ID,
      reporter_wa: "081234567890",
    });
    expect(body.report.is_owner).toBe(true);
  });

  it("rejects status changes from a different account", async () => {
    const ownerQuery = {
      eq: vi.fn(function () { return this; }),
      maybeSingle: vi.fn(async () => ({ data: null, error: null })),
    };
    const update = vi.fn();
    mocks.getSellerSessionAsync.mockResolvedValue("081999999999");
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn((table) =>
        table === "campus_lost_found_report_owners"
          ? { select: vi.fn(() => ownerQuery) }
          : { update }
      ),
    });

    const response = await PATCH(jsonRequest("PATCH", {
      id: REPORT_ID,
      status: "selesai",
    }));
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error).toContain("pelapor");
    expect(update).not.toHaveBeenCalled();
  });

  it("allows the verified report owner to change status", async () => {
    const ownerQuery = {
      eq: vi.fn(function () { return this; }),
      maybeSingle: vi.fn(async () => ({ data: { report_id: REPORT_ID }, error: null })),
    };
    const updateQuery = {
      eq: vi.fn(function () { return this; }),
      select: vi.fn(function () { return this; }),
      maybeSingle: vi.fn(async () => ({
        data: { id: REPORT_ID, status: "selesai" },
        error: null,
      })),
    };
    const update = vi.fn(() => updateQuery);
    mocks.getSellerSessionAsync.mockResolvedValue("081234567890");
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn((table) =>
        table === "campus_lost_found_report_owners"
          ? { select: vi.fn(() => ownerQuery) }
          : { update }
      ),
    });

    const response = await PATCH(jsonRequest("PATCH", {
      id: REPORT_ID,
      status: "selesai",
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(update).toHaveBeenCalledWith({ status: "selesai" });
    expect(body.report).toEqual({ id: REPORT_ID, status: "selesai", is_owner: true });
  });
});
