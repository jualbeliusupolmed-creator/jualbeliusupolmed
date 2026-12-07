import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  isAdmin: vi.fn(),
  getAdminActor: vi.fn(),
  hasAdminPermission: vi.fn(),
  getAdminScopeFilter: vi.fn(),
  getAdminClient: vi.fn(),
  getSettings: vi.fn(),
  postToGroup: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ isAdmin: mocks.isAdmin }));
vi.mock("@/lib/admin-access", () => ({
  getAdminActor: mocks.getAdminActor,
  hasAdminPermission: mocks.hasAdminPermission,
  getAdminScopeFilter: mocks.getAdminScopeFilter,
}));
vi.mock("@/lib/supabaseAdmin", () => ({ getAdminClient: mocks.getAdminClient }));
vi.mock("@/lib/settings", () => ({ getSettings: mocks.getSettings }));
vi.mock("@/lib/fonnte", () => ({
  postToGroup: mocks.postToGroup,
  notifyAdminNewListing: vi.fn(),
  notifySellerListingLive: vi.fn(),
  pesanGrupIklan: vi.fn(() => "pesan"),
  pesanPenjualTayang: vi.fn(() => "pesan"),
  pesanAdminIklan: vi.fn(() => "pesan"),
  daftarGrup: vi.fn(() => []),
  nomorAdmin: vi.fn(() => ""),
  urlProduk: vi.fn(() => "https://www.kampuskita.my.id/produk/x"),
}));
vi.mock("@/lib/webpush", () => ({ pushListingBaru: vi.fn() }));

import { POST } from "../src/app/api/admin/notify-listing/route";

describe("POST /api/admin/notify-listing mode regional_wa", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdmin.mockResolvedValue(false);
    mocks.getSettings.mockResolvedValue({ admin: { channelJid: "120363@newsletter" } });
  });

  it("blocks scoped admin outside listing province/campus with 403", async () => {
    mocks.getAdminActor.mockResolvedValue({ role: "province_admin" });
    mocks.hasAdminPermission.mockReturnValue(true);
    mocks.getAdminScopeFilter.mockResolvedValue({
      isAll: false,
      provinceId: "sumatera-utara",
      campusCodes: ["USU"],
      universityIds: ["usu"],
    });
    mocks.getAdminClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: { id: "l-1", title: "Kamera", campus: "UGM", seller_province_id: "di-yogyakarta" },
              error: null,
            }),
          }),
        }),
      }),
    });

    const res = await POST(
      new Request("http://localhost/api/admin/notify-listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "l-1", mode: "regional_wa" }),
      })
    );
    expect(res.status).toBe(403);
    expect(mocks.postToGroup).not.toHaveBeenCalled();
  });

  it("sends listing to regional WA groups & channels and returns counts", async () => {
    mocks.getAdminActor.mockResolvedValue({ role: "province_admin" });
    mocks.hasAdminPermission.mockReturnValue(true);
    mocks.getAdminScopeFilter.mockResolvedValue({
      isAll: false,
      provinceId: "sumatera-utara",
      campusCodes: ["USU"],
      universityIds: ["usu"],
    });
    const listingRow = {
      id: "l-2",
      title: "Sepeda Lipat",
      campus: "USU",
      university_id: "usu",
      seller_province_id: "sumatera-utara",
    };
    mocks.getAdminClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: listingRow, error: null }),
          }),
        }),
      }),
    });
    mocks.postToGroup.mockResolvedValue({
      ok: true,
      rincian: [{ target: "120363111@g.us", ok: true }],
      saluran: [{ jid: "120363222@newsletter", ok: true }],
    });

    const res = await POST(
      new Request("http://localhost/api/admin/notify-listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "l-2", mode: "regional_wa" }),
      })
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.saluranTerkirim).toBe(1);
    expect(json.grupTerkirim).toBe(1);
    expect(json.ringkas).toContain("1 saluran & 1 grup WA (USU)");
    expect(mocks.postToGroup).toHaveBeenCalledWith(listingRow, { channelJid: "120363@newsletter" });
  });
});
