import { describe, expect, it, vi } from "vitest";
import { loadMarketplaceRegion } from "./marketplaceRegion";
import {
  applyMarketplaceUniversityScope,
  applyMarketplaceProvinceScope,
  isCampusInMarketplaceScope,
  loadListingSellerProvince,
  resolveMarketplaceUniversityIds,
} from "./marketplaceRegion";

vi.mock("@/lib/settings", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, getSettings: vi.fn() };
});

import { getSettings } from "@/lib/settings";

describe("marketplace province scope", () => {
  it("resolves a legacy profile campus when its canonical university ID is missing", async () => {
    vi.mocked(getSettings).mockResolvedValue({ campuses: [
      { id: "usu", shortName: "USU", provinceId: "sumatera-utara", active: true },
    ] });
    const university = { id: "usu", code: "USU", name: "Universitas Sumatera Utara", province_id: "sumatera-utara", status: "active" };
    const supa = {
      from: vi.fn((table) => table === "seller_profiles"
        ? { select: vi.fn(() => ({ or: vi.fn(() => ({ maybeSingle: vi.fn().mockResolvedValue({ data: { campus: "USU" }, error: null }) })) })) }
        : { select: vi.fn(() => ({ eq: vi.fn(() => ({ maybeSingle: vi.fn().mockResolvedValue({ data: university, error: null }) })) })) }),
    };

    await expect(loadMarketplaceRegion(supa, "081234567890")).resolves.toMatchObject({
      province: "sumatera-utara",
      university: { id: "usu" },
    });
  });

  it("limits listings by the seller's province snapshot, never by target campus", () => {
    const query = { eq: vi.fn(() => "scoped-query") };

    expect(applyMarketplaceProvinceScope(query, {
      provinceId: "sumatera-utara",
      universityIds: ["usu", "polmed"],
      campusCodes: ["USU", "POLMED"],
    })).toBe("scoped-query");
    expect(query.eq).toHaveBeenCalledWith("seller_province_id", "sumatera-utara");
  });

  it("does not accept missing, national, or outside-province campus values", () => {
    const scope = { universityIds: ["usu"], campusCodes: ["USU"] };
    expect(isCampusInMarketplaceScope("USU", scope)).toBe(true);
    expect(isCampusInMarketplaceScope("usu", scope)).toBe(true);
    expect(isCampusInMarketplaceScope("Semua", scope)).toBe(false);
    expect(isCampusInMarketplaceScope("UGM", scope)).toBe(false);
    expect(applyMarketplaceProvinceScope({ eq: vi.fn() }, {})).toBeNull();
  });

  it("resolves custom university filters only inside the authorized province", () => {
    const scope = {
      universities: [
        { id: "usu-id", code: "USU" },
        { id: "polmed-id", code: "POLMED" },
      ],
    };

    expect(resolveMarketplaceUniversityIds(["POLMED", "usu-id", "USU"], scope))
      .toEqual({ valid: true, ids: ["polmed-id", "usu-id"] });
    expect(resolveMarketplaceUniversityIds(["UGM"], scope))
      .toEqual({ valid: false, ids: [] });
    expect(resolveMarketplaceUniversityIds(Array(51).fill("USU"), scope))
      .toEqual({ valid: false, ids: [] });
  });

  it("applies validated custom university IDs to the listing query", () => {
    const query = { in: vi.fn(() => "filtered-query") };
    const scope = { universities: [{ id: "usu-id", code: "USU" }] };

    expect(applyMarketplaceUniversityScope(query, ["USU"], scope))
      .toEqual({ valid: true, empty: false, query: "filtered-query" });
    expect(query.in).toHaveBeenCalledWith("seller_university_id", ["usu-id"]);
    expect(applyMarketplaceUniversityScope(query, [], scope))
      .toEqual({ valid: true, empty: true, query: null });
  });

  it("uses the listing's stored seller province for transaction checks", async () => {
    await expect(loadListingSellerProvince({}, { seller_province_id: "sumatera-utara" }))
      .resolves.toBe("sumatera-utara");
  });
});
