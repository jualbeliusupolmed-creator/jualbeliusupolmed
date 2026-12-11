import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ actor: vi.fn(), client: vi.fn(), set: vi.fn() }));
vi.mock("@/lib/admin-access", () => ({ getAdminActor: mocks.actor }));
vi.mock("@/lib/supabaseAdmin", () => ({ getAdminClient: mocks.client }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "campus:usu" }), set: mocks.set }) }));
import { GET, POST } from "./route";

beforeEach(() => { vi.clearAllMocks(); mocks.actor.mockResolvedValue({ role: "superadmin" }); });
describe("national superadmin scope context", () => {
  it("always reports full national scope without requiring an active campus catalog", async () => {
    const response = await GET();
    expect(await response.json()).toMatchObject({ activeScope: "all", isSuperadmin: true, availableScopes: [{ id: "all" }] });
    expect(mocks.client).not.toHaveBeenCalled();
  });
  it("clears stale regional selections instead of restricting the superadmin", async () => {
    const response = await POST({ json: async () => ({ scope: "province:sumatera-utara" }) });
    expect(await response.json()).toMatchObject({ ok: true, activeScope: "all" });
    expect(mocks.set).toHaveBeenCalledWith("kk_admin_active_scope", "all", expect.anything());
  });
  it("requires a verified admin session", async () => {
    mocks.actor.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    expect((await POST({ json: async () => ({ scope: "all" }) })).status).toBe(401);
    expect(mocks.set).not.toHaveBeenCalled();
  });
});
