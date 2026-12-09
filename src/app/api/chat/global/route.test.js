import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUserSessionAsync: vi.fn(),
  fromMock: vi.fn(),
  siarkanPesanBaru: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  getUserSessionAsync: mocks.getUserSessionAsync,
}));

vi.mock("@/lib/admin-access", () => ({
  getAdminActor: vi.fn().mockResolvedValue(null),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: () => ({
    from: mocks.fromMock,
  }),
}));

vi.mock("@/lib/rateLimit", () => ({
  rateLimit: () => ({ ok: true, retryAfter: 0 }),
  getClientIp: () => "127.0.0.1",
}));

vi.mock("@/lib/chatRealtime", () => ({
  siarkanPesanBaru: mocks.siarkanPesanBaru,
}));

import { GET, POST } from "./route";

describe("/api/chat/global", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.siarkanPesanBaru.mockResolvedValue(undefined);
  });

  it("rejects unauthenticated POST requests with 401", async () => {
    mocks.getUserSessionAsync.mockResolvedValueOnce(null);
    const req = new NextRequest("http://localhost:3000/api/chat/global", {
      method: "POST",
      body: JSON.stringify({ message: "Halo" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns sanitized global messages without exposing raw sender_id", async () => {
    mocks.getUserSessionAsync.mockResolvedValueOnce("6281234567890");
    mocks.fromMock.mockImplementation((table) => {
      if (table === "chat_rooms") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                eq: () => ({
                  order: () => ({
                    limit: () => ({
                      maybeSingle: vi.fn().mockResolvedValue({
                        data: { id: "global-room-1", status: "active" },
                        error: null,
                      }),
                    }),
                  }),
                }),
              }),
            }),
          }),
        };
      }
      if (table === "chat_messages") {
        return {
          select: () => ({
            eq: () => ({
              order: () => ({
                limit: vi.fn().mockResolvedValue({
                  data: [
                    {
                      id: "msg-2",
                      room_id: "global-room-1",
                      sender_id: "6281234567890",
                      sender_alias: "Budi (USU)",
                      message: "Halo semua!",
                      created_at: "2026-12-09T10:01:00Z",
                    },
                    {
                      id: "msg-1",
                      room_id: "global-room-1",
                      sender_id: "6289876543210",
                      sender_alias: "Sari (POLMED)",
                      message: "Pagi!",
                      created_at: "2026-12-09T10:00:00Z",
                    },
                  ],
                  error: null,
                }),
              }),
            }),
          }),
        };
      }
      return {};
    });

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.roomId).toBe("global-room-1");
    expect(json.messages).toHaveLength(2);
    expect(json.messages[0]).toMatchObject({
      id: "msg-1",
      sender_alias: "Sari (POLMED)",
      isMine: false,
      message: "Pagi!",
    });
    expect(json.messages[0].sender_id).toBeUndefined();
    expect(json.messages[1].isMine).toBe(true);
  });

  it("posts a global message and broadcasts realtime knock", async () => {
    mocks.getUserSessionAsync.mockResolvedValueOnce("6281234567890");
    mocks.fromMock.mockImplementation((table) => {
      if (table === "chat_bans") {
        return {
          select: () => ({
            eq: () => ({
              gt: () => ({
                maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
              }),
            }),
          }),
        };
      }
      if (table === "chat_rooms") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                eq: () => ({
                  order: () => ({
                    limit: () => ({
                      maybeSingle: vi.fn().mockResolvedValue({
                        data: { id: "global-room-1", status: "active" },
                        error: null,
                      }),
                    }),
                  }),
                }),
              }),
            }),
          }),
          update: () => ({
            eq: vi.fn().mockResolvedValue({ error: null }),
          }),
        };
      }
      if (table === "seller_profiles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { name: "Budi", campus: "USU" },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "chat_messages") {
        return {
          insert: () => ({
            select: () => ({
              single: vi.fn().mockResolvedValue({
                data: {
                  id: "msg-3",
                  room_id: "global-room-1",
                  sender_id: "6281234567890",
                  sender_alias: "Budi (USU)",
                  message: "Halo!",
                  created_at: "2026-12-09T10:02:00Z",
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    });

    const req = new NextRequest("http://localhost:3000/api/chat/global", {
      method: "POST",
      body: JSON.stringify({ message: "Halo!" }),
    });
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.message.sender_alias).toBe("Budi (USU)");
    expect(json.message.sender_id).toBeUndefined();
    expect(mocks.siarkanPesanBaru).toHaveBeenCalledWith(expect.anything(), "global-room-1");
  });
});
