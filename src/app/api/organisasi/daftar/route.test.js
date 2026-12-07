import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getClientIp: vi.fn(() => "test-ip"),
  rateLimit: vi.fn(() => ({ ok: true })),
  getSettings: vi.fn(),
  getSellerSessionAsync: vi.fn(),
  getAdminClient: vi.fn(),
  setSellerCookie: vi.fn(),
  hashPin: vi.fn(() => "hashed-password"),
  simpanProfil: vi.fn(),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: mocks.getAdminClient,
}));
vi.mock("@/lib/rateLimit", () => ({
  getClientIp: mocks.getClientIp,
  rateLimit: mocks.rateLimit,
}));
vi.mock("@/lib/settings", () => ({
  getSettings: mocks.getSettings,
}));
vi.mock("@/lib/auth", () => ({
  getSellerSessionAsync: mocks.getSellerSessionAsync,
  setSellerCookie: mocks.setSellerCookie,
}));
vi.mock("@/lib/pin", () => ({
  hashPin: mocks.hashPin,
}));
vi.mock("@/lib/simpanProfil", () => ({
  simpanProfil: mocks.simpanProfil,
}));

import { POST } from "./route";

describe("POST /api/organisasi/daftar credentials", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSellerSessionAsync.mockResolvedValue("628123456789");
  });

  it("requires a signed-in WhatsApp session before reading registration settings", async () => {
    mocks.getSellerSessionAsync.mockResolvedValue(null);
    const response = await POST(
      new Request("https://test.com/api/organisasi/daftar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ukm_name: "UKM Test" }),
      })
    );
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toContain("Masuk dengan WhatsApp");
    expect(mocks.getSettings).not.toHaveBeenCalled();
    expect(mocks.simpanProfil).not.toHaveBeenCalled();
  });

  it("rejects a contact number that does not match the signed-in account", async () => {
    const response = await POST(
      new Request("https://test.com/api/organisasi/daftar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact_wa: "081299999999",
        }),
      })
    );
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error).toContain("harus sama dengan akun");
    expect(mocks.getSettings).not.toHaveBeenCalled();
    expect(mocks.simpanProfil).not.toHaveBeenCalled();
  });

  it("rejects malformed optional credentials before loading registration settings", async () => {
    const response = await POST(
      new Request("https://test.com/api/organisasi/daftar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "not-an-email" }),
      })
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("Format email organisasi tidak valid.");
    expect(mocks.getSettings).not.toHaveBeenCalled();
  });

  it("rejects short passwords before writing profile data", async () => {
    const response = await POST(
      new Request("https://test.com/api/organisasi/daftar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: "12345" }),
      })
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("Password akun minimal 6 karakter.");
    expect(mocks.getSettings).not.toHaveBeenCalled();
  });

  it("normalizes the optional email and hashes a trimmed password", async () => {
    const update = vi.fn(() => ({
      eq: vi.fn(async () => ({ error: null })),
    }));
    mocks.getSettings.mockResolvedValue({
      campuses: [{ shortName: "USU", active: true }],
      ukmInviteCode: "INVITE",
    });
    mocks.getAdminClient.mockReturnValue({
      from: vi.fn(() => ({ update })),
    });
    mocks.simpanProfil.mockResolvedValue({});
    mocks.setSellerCookie.mockResolvedValue("session-token");

    const response = await POST(
      new Request("https://test.com/api/organisasi/daftar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ukm_name: "UKM Test",
          ukm_category: "bem_hima",
          campus: "USU",
          contact_name: "Admin UKM",
          contact_wa: "08123456789",
          email: "Admin.UKM@Example.com",
          password: " secret ",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(mocks.hashPin).toHaveBeenCalledWith("secret");
    expect(update).toHaveBeenCalledWith({
      account_type: "ukm",
      ukm_verified: false,
      email: "admin.ukm@example.com",
      pin: "hashed-password",
    });
  });
});
