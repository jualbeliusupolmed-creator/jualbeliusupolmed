import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ cookie: "province:sumatera-utara", client: vi.fn(), session: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: mocks.cookie }) }) }));
vi.mock("@/lib/auth", () => ({ getAdminSession: mocks.session }));
vi.mock("@/lib/supabaseAdmin", () => ({ getAdminClient: mocks.client }));
import { getAdminActor, getAdminScopeFilter, getAdminCampusScope, hasAdminPermission } from "./admin-access";
import { canManageSocialScope } from "./socialAccountAccess";

beforeEach(() => { vi.clearAllMocks(); mocks.cookie = "province:sumatera-utara"; });
describe("unrestricted national superadmin access", () => {
  it.each(["all", "province:sumatera-utara", "campus:usu", "invalid-stale-cookie"])("does not narrow a superadmin using %s", async (cookie) => {
    mocks.cookie = cookie;
    const actor = { role: "superadmin", scopes: [{ scope_type: "campus", scope_id: "usu" }] };
    expect(await getAdminScopeFilter(actor)).toMatchObject({ isAll: true, scopeType: "all" });
    expect(await getAdminCampusScope(actor)).toBeNull();
    expect(mocks.client).not.toHaveBeenCalled();
  });
  it("honors an active superadmin role assignment even if another role is primary", async () => {
    const actor = { role: "owner", roles: [{ role_code: "superadmin" }], permissions: {} };
    expect((await getAdminScopeFilter(actor)).isAll).toBe(true);
    for (const adminModule of ["marketplace", "users", "finance", "po", "social", "organization", "settings", "audit", "owners", "linusku"]) {
      expect(hasAdminPermission(actor, adminModule, "manage")).toBe(true);
    }
    expect(canManageSocialScope(actor, null)).toBe(true);
    expect(canManageSocialScope({ role: "owner" }, null)).toBe(false);
  });
  it("never grants an anonymous actor national scope", async () => {
    expect((await getAdminScopeFilter(null)).isAll).toBe(false);
    expect(await getAdminCampusScope(null)).toEqual(["__NONE__"]);
  });
  it("resolves the authenticated superadmin to a national assignment", async () => {
    mocks.session.mockResolvedValue({ sub: "synthetic-user-id" });
    const query = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), then: (resolve, reject) => Promise.resolve({ data: [{ role_code: "superadmin", status: "active" }] }).then(resolve, reject) };
    mocks.client.mockReturnValue({ auth: { admin: { getUserById: async () => ({ data: { user: { id: "synthetic-user-id", email: "root@example.test" } } }) } }, from: () => query });
    expect((await getAdminActor()).scopes).toEqual([{ scope_type: "national", scope_id: "all" }]);
  });
  it("does not let an ordinary admin select a province outside their assignment", async () => {
    mocks.cookie = "province:jawa-barat";
    const provinces = [{ id: "sumatera-utara", name: "Sumatera Utara" }, { id: "jawa-barat", name: "Jawa Barat" }];
    const universities = [{ id: "usu", code: "USU", province_id: "sumatera-utara" }, { id: "itb", code: "ITB", province_id: "jawa-barat" }];
    mocks.client.mockReturnValue({ from: (table) => ({ select: () => ({ eq: async () => ({ data: table === "provinces" ? provinces : universities }) }) }) });
    const filter = await getAdminScopeFilter({ role: "province_admin", scopes: [{ scope_type: "province", scope_id: "sumatera-utara" }] });
    expect(filter.isAll).toBe(false);
    expect(filter.campusCodes).toEqual(["USU"]);
  });
});
