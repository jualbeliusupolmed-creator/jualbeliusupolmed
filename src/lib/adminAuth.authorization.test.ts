import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks = vi.hoisted(() => ({ actor: vi.fn(), getUser: vi.fn(), from: vi.fn() }));
vi.mock("@/lib/admin-access", () => ({ getAdminActor: mocks.actor }));
vi.mock("@/lib/linuskuSupabaseServer", () => ({ isSupabaseAdminConfigured: true, getSupabaseAdminClient: () => ({ auth: { getUser: mocks.getUser }, from: mocks.from }) }));
import { requireAdmin } from "./adminAuth";

beforeEach(() => { vi.clearAllMocks(); mocks.actor.mockResolvedValue(null); });
describe("LINUSKU platform superadmin authorization", () => {
  it("accepts a verified platform superadmin cookie without a separate LINUSKU login", async () => {
    mocks.actor.mockResolvedValue({ role: "superadmin", userId: "root-test", email: "root@example.test" });
    const result = await requireAdmin(new NextRequest("https://example.test/linusku/api/admin"));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.user.id).toBe("root-test");
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.getUser).not.toHaveBeenCalled();
  });
  it("does not grant LINUSKU access from a non-superadmin platform cookie", async () => {
    mocks.actor.mockResolvedValue({ role: "province_admin", userId: "province-test" });
    const result = await requireAdmin(new NextRequest("https://example.test/linusku/api/admin"));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(401);
  });
  it("rejects forged bearer tokens even if they claim a superadmin identity", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: "invalid" } });
    const result = await requireAdmin(new NextRequest("https://example.test/linusku/api/admin", { headers: { Authorization: "Bearer invalid" } }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(401);
  });
  it("does not restrict a verified superadmin bearer to the local LINUSKU allowlist", async () => {
    vi.stubEnv("SUPERADMIN_AUTH_USER_ID", "root-test");
    try {
      mocks.getUser.mockResolvedValue({ data: { user: { id: "root-test", email: "root@example.test", email_confirmed_at: "2026-01-01" } } });
      const result = await requireAdmin(new NextRequest("https://example.test/linusku/api/admin", { headers: { Authorization: "Bearer test-token" } }));
      expect(result.ok).toBe(true);
      expect(mocks.from).not.toHaveBeenCalled();
    } finally { vi.unstubAllEnvs(); }
  });
  it("keeps ordinary verified users outside the local admin allowlist blocked", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "ordinary-test", email: "ordinary@example.test", email_confirmed_at: "2026-01-01" } } });
    mocks.from.mockReturnValue({ select: () => ({ eq: async () => ({ data: [{ email: "local-admin@example.test" }] }) }) });
    const result = await requireAdmin(new NextRequest("https://example.test/linusku/api/admin", { headers: { Authorization: "Bearer test-token" } }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(403);
  });
  it("keeps an explicitly assigned LINUSKU admin working", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "local-admin-test", email: "local-admin@example.test", email_confirmed_at: "2026-01-01" } } });
    mocks.from.mockReturnValue({ select: () => ({ eq: async () => ({ data: [{ email: "local-admin@example.test" }] }) }) });
    expect((await requireAdmin(new NextRequest("https://example.test/linusku/api/admin", { headers: { Authorization: "Bearer test-token" } }))).ok).toBe(true);
  });

});
