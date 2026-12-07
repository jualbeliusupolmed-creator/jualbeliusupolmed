import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const mocks = vi.hoisted(() => ({
  getAdminClient: vi.fn(),
  rateLimitDistributed: vi.fn(),
  getClientIp: vi.fn(() => "test-ip"),
}));
const EVENT_ID = "067e6162-3b6f-4ae7-9e3b-2647d2223d12";

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: mocks.getAdminClient,
}));

vi.mock("@/lib/rateLimit", () => ({
  rateLimitDistributed: mocks.rateLimitDistributed,
  getClientIp: mocks.getClientIp,
}));

function request(method, body) {
  return new Request("https://test.com/api/jelajahi/agenda", {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

describe("Agenda registration API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rateLimitDistributed.mockResolvedValue({ ok: true });
    mocks.getClientIp.mockReturnValue("test-ip");
  });

  it("filters stored registrations by event id", async () => {
    const query = {
      eq: vi.fn(function () { return this; }),
      then: vi.fn((resolve) =>
        resolve({ count: 3, error: null })
      ),
    };
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn(() => ({ select: vi.fn(() => query) })),
    });

    const response = await GET(
      new Request(`https://test.com/api/jelajahi/agenda?eventId=${EVENT_ID}`)
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(query.eq).toHaveBeenCalledWith("event_id", EVENT_ID);
    expect(body.count).toBe(3);
    expect(body.registrations).toBeUndefined();
  });

  it("returns an explicit failure when registration data is unavailable", async () => {
    const query = {
      order: vi.fn(function () { return this; }),
      limit: vi.fn(function () { return this; }),
      then: vi.fn((resolve) =>
        resolve({ data: null, error: { message: "database unavailable" } })
      ),
    };
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn(() => ({ select: vi.fn(() => query) })),
    });

    const response = await GET(new Request("https://test.com/api/jelajahi/agenda"));

    expect(response.status).toBe(503);
  });

  it("validates required fields before touching the database", async () => {
    const response = await POST(request("POST", {
      event_id: "event-1",
      participant_name: "",
      participant_contact: "student@example.edu",
    }));

    expect(response.status).toBe(400);
    expect(mocks.getAdminClient).not.toHaveBeenCalled();
  });

  it("stores a validated registration and omits the private contact from its response", async () => {
    const savedRegistration = {
      id: "registration-1",
      event_id: EVENT_ID,
      event_title: "Seminar Kampus",
      participant_name: "Mahasiswa",
      faculty_or_unit: "Fasilkom-TI",
      created_at: "2026-12-05T00:00:00.000Z",
    };
    const eventQuery = {
      eq: vi.fn(function () { return this; }),
      maybeSingle: vi.fn(async () => ({
        data: { id: EVENT_ID, title: "Seminar Kampus", content: "Isi seminar." },
        error: null,
      })),
    };
    const single = vi.fn(async () => ({ data: savedRegistration, error: null }));
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn((table) =>
        table === "mading_posts"
          ? { select: vi.fn(() => eventQuery) }
          : { insert }
      ),
    });

    const response = await POST(request("POST", {
      event_id: EVENT_ID,
      event_title: "Client-supplied title must not be trusted",
      participant_name: "Mahasiswa",
      participant_contact: "student@example.edu",
      faculty_or_unit: "Fasilkom-TI",
    }));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
      event_id: EVENT_ID,
      event_title: "Seminar Kampus",
      participant_contact: "student@example.edu",
    }));
    expect(body.registration).toEqual(savedRegistration);
    expect(body.registration.participant_contact).toBeUndefined();
  });

  it("does not claim success or fall back to memory when storage fails", async () => {
    const eventQuery = {
      eq: vi.fn(function () { return this; }),
      maybeSingle: vi.fn(async () => ({
        data: { id: EVENT_ID, title: "Seminar Kampus" },
        error: null,
      })),
    };
    const single = vi.fn(async () => ({
      data: null,
      error: { message: "database unavailable" },
    }));
    const insert = vi.fn(() => ({ select: vi.fn(() => ({ single })) }));
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn((table) =>
        table === "mading_posts"
          ? { select: vi.fn(() => eventQuery) }
          : { insert }
      ),
    });

    const response = await POST(request("POST", {
      event_id: EVENT_ID,
      participant_name: "Mahasiswa",
      participant_contact: "student@example.edu",
    }));

    expect(response.status).toBe(503);
    expect(mocks.getAdminClient).toHaveBeenCalledOnce();
  });

  it("applies a distributed rate limit before processing an RSVP", async () => {
    mocks.rateLimitDistributed.mockResolvedValue({ ok: false, retryAfter: 30 });

    const response = await POST(request("POST", {
      event_id: "event-1",
      participant_name: "Mahasiswa",
      participant_contact: "student@example.edu",
    }));

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("30");
    expect(mocks.getAdminClient).not.toHaveBeenCalled();
  });

  it("rejects registrations for events that are missing or inactive", async () => {
    const eventQuery = {
      eq: vi.fn(function () { return this; }),
      maybeSingle: vi.fn(async () => ({ data: null, error: null })),
    };
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn(() => ({ select: vi.fn(() => eventQuery) })),
    });

    const response = await POST(request("POST", {
      event_id: EVENT_ID,
      participant_name: "Mahasiswa",
      participant_contact: "student@example.edu",
    }));

    expect(response.status).toBe(404);
  });
});
