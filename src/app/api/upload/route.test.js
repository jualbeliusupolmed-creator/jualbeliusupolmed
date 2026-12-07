import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSellerSessionAsync: vi.fn(),
  getClientIp: vi.fn(),
  rateLimit: vi.fn(),
  uploadMedia: vi.fn(),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: vi.fn(),
}));
vi.mock("@/lib/rateLimit", () => ({
  getClientIp: mocks.getClientIp,
  rateLimit: mocks.rateLimit,
}));
vi.mock("@/lib/auth", () => ({
  getSellerSessionAsync: mocks.getSellerSessionAsync,
}));
vi.mock("@/lib/mediaStorage", () => ({
  uploadMedia: mocks.uploadMedia,
}));
vi.mock("@/lib/jawabGalat", () => ({
  jawabGalat: vi.fn(() => Response.json({ error: "Internal server error" }, { status: 500 })),
}));

import { POST } from "./route";

describe("POST /api/upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fails closed for Oprec attachments instead of uploading them to public storage", async () => {
    const response = await POST({
      formData: async () => ({
        get: (name) => (name === "bucket" ? "oprec" : null),
      }),
    });
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.error).toContain("penyimpanan privat belum aktif");
    expect(mocks.uploadMedia).not.toHaveBeenCalled();
    expect(mocks.getSellerSessionAsync).not.toHaveBeenCalled();
  });
});
