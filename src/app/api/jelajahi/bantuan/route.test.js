import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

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

function postRequest(body) {
  return new Request("https://test.com/api/jelajahi/bantuan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("Helpdesk API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rateLimitDistributed.mockResolvedValue({ ok: true });
    mocks.getClientIp.mockReturnValue("test-ip");
  });

  it("requires a session to read personal ticket history", async () => {
    mocks.getSellerSessionAsync.mockResolvedValue(null);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(mocks.getAdminClient).not.toHaveBeenCalled();
  });

  it("filters ticket history by the authenticated phone number", async () => {
    const query = {
      eq: vi.fn(function () { return this; }),
      order: vi.fn(function () { return this; }),
      limit: vi.fn(async () => ({
        data: [{ id: "ticket-1", ticket_code: "KK-123", subject: "Pertanyaan" }],
        error: null,
      })),
    };
    mocks.getSellerSessionAsync.mockResolvedValue("6281234567890");
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn(() => ({ select: vi.fn(() => query) })),
    });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(query.eq).toHaveBeenCalledWith("reporter_wa", "081234567890");
    expect(body.tickets).toHaveLength(1);
  });

  it("stores the server-verified owner identity with a new ticket", async () => {
    const savedTicket = { id: "ticket-1", ticket_code: "KK-123", subject: "Pertanyaan" };
    const single = vi.fn(async () => ({ data: savedTicket, error: null }));
    const insert = vi.fn(() => ({ select: vi.fn(() => ({ single })) }));
    mocks.getSellerSessionAsync.mockResolvedValue("081234567890");
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn(() => ({ insert })),
    });

    const response = await POST(postRequest({
      category: "LINUSKU",
      subject: "Bus tidak terlihat",
      message: "Tolong cek posisi bus.",
      reporter_name: "Mahasiswa",
      reporter_contact: "081234567890",
    }));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
      reporter_wa: "081234567890",
      reporter_contact: "081234567890",
    }));
    expect(body.ticket).toEqual(savedTicket);
  });

  it("does not return success when the database insert fails", async () => {
    const single = vi.fn(async () => ({ data: null, error: { message: "database unavailable" } }));
    const insert = vi.fn(() => ({ select: vi.fn(() => ({ single })) }));
    mocks.getSellerSessionAsync.mockResolvedValue("081234567890");
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn(() => ({ insert })),
    });

    const response = await POST(postRequest({
      category: "Lainnya",
      subject: "Akun bermasalah",
      message: "Saya tidak bisa masuk.",
      reporter_contact: "081234567890",
    }));

    expect(response.status).toBe(503);
    expect(mocks.getAdminClient).toHaveBeenCalledOnce();
  });
});
