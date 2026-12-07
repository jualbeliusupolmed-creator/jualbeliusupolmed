import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { maybeSingleMock, fromMock } = vi.hoisted(() => ({
  maybeSingleMock: vi.fn(),
  fromMock: vi.fn(),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: () => ({
    from: fromMock,
  }),
}));

vi.mock("@/lib/madingInstagram", () => ({
  autoPublishMadingInstagram: vi.fn(),
  publishQueuedMadingInstagram: vi.fn(async () => {}),
  siteOriginFromRequest: () => "https://www.kampuskita.my.id",
}));

vi.mock("@/lib/backgroundTasks", () => ({
  registerBackgroundTask: vi.fn(),
}));

vi.mock("@/lib/settings", () => ({
  getSettings: vi.fn(async () => ({ campuses: [], mading: {} })),
  isAllowedCampus: vi.fn(() => true),
  getCampusProvinceId: vi.fn(() => "sumatera-utara"),
}));

import { GET } from "./route";

describe("GET /api/mading?id=...", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fromMock.mockReturnValue({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: maybeSingleMock,
          }),
        }),
      }),
    });
  });

  it("returns 200 with single active post when id exists", async () => {
    maybeSingleMock.mockResolvedValueOnce({
      data: {
        id: "post-123",
        type: "menfess",
        sender_name: "Anonim",
        faculty: "USU",
        title: "Titip Salam",
        content: "Semangat ujian semuanya!",
        status: "active",
      },
      error: null,
    });

    const req = new NextRequest("http://localhost:3000/api/mading?id=post-123");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.post?.id).toBe("post-123");
    expect(json.post?.content).toBe("Semangat ujian semuanya!");
  });

  it("returns 404 when single post is not found", async () => {
    maybeSingleMock.mockResolvedValueOnce({ data: null, error: null });

    const req = new NextRequest("http://localhost:3000/api/mading?id=missing-id");
    const res = await GET(req);
    expect(res.status).toBe(404);
  });
});
