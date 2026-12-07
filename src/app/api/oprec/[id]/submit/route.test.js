import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAdminClient: vi.fn(),
  getClientIp: vi.fn(() => "test-ip"),
  rateLimit: vi.fn(() => ({ ok: true })),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: mocks.getAdminClient,
}));
vi.mock("@/lib/rateLimit", () => ({
  getClientIp: mocks.getClientIp,
  rateLimit: mocks.rateLimit,
}));

import { POST } from "./route";

function createEventQuery(result) {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    maybeSingle: vi.fn(async () => result),
  };
  return query;
}

describe("POST /api/oprec/[id]/submit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not claim success or drop custom answers when submission storage fails", async () => {
    const eventQuery = createEventQuery({
      data: {
        id: "event-1",
        deadline: "2099-01-01T00:00:00.000Z",
        status: "active",
        wa_group_link: null,
        ukm_name: "Organisasi",
      },
      error: null,
    });
    const single = vi.fn(async () => ({
      data: null,
      error: { message: "Could not find custom_answers column" },
    }));
    const select = vi.fn(() => ({ single }));
    const upsert = vi.fn(() => ({ select }));
    const from = vi.fn((table) =>
      table === "oprec_events"
        ? { select: vi.fn(() => eventQuery) }
        : { upsert }
    );
    mocks.getAdminClient.mockReturnValue({ from });

    const response = await POST(
      new Request("https://test.com/api/oprec/event-1/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicant_name: "Mahasiswa",
          applicant_wa: "08123456789",
          division_1: "Acara",
          custom_answers: { motivation: "Ingin berkontribusi" },
        }),
      }),
      { params: Promise.resolve({ id: "event-1" }) }
    );
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.success).toBeUndefined();
    expect(upsert).toHaveBeenCalledOnce();
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        custom_answers: { motivation: "Ingin berkontribusi" },
      }),
      { onConflict: "oprec_id,applicant_wa" }
    );
  });
});
