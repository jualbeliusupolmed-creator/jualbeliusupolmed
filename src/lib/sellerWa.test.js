import { describe, expect, it } from "vitest";
import { isValidSellerWa, normalizeSellerWa, resolveSellerWaFromRecord } from "./sellerWa";
import { toPublicListing } from "./dbHelpers";

describe("sellerWa helpers", () => {
  it("normalizes valid Indonesian phone numbers and rejects non-phone account IDs", () => {
    expect(normalizeSellerWa("081234567890")).toBe("6281234567890");
    expect(normalizeSellerWa("81234567890")).toBe("6281234567890");
    expect(normalizeSellerWa("+62 812-3456-7890")).toBe("6281234567890");

    expect(normalizeSellerWa("google_123456789012")).toBeNull();
    expect(normalizeSellerWa("usr_123456789012")).toBeNull();
    expect(normalizeSellerWa("123456789012@lid")).toBeNull();
    expect(normalizeSellerWa("08123")).toBeNull();
    expect(isValidSellerWa("google_123456789012")).toBe(false);
    expect(isValidSellerWa("081234567890")).toBe(true);
  });

  it("falls back to seller_profiles.phone_wa when listing.seller_wa is an account ID", () => {
    expect(
      resolveSellerWaFromRecord(
        { seller_wa: "google_1092837465", seller_profiles: { phone_wa: "081234567890" } },
        null
      )
    ).toBe("6281234567890");

    expect(
      resolveSellerWaFromRecord({ seller_wa: "google_1092837465" }, null)
    ).toBeNull();
  });

  it("computes has_seller_wa in toPublicListing while stripping seller_wa and phone_wa", () => {
    const withWa = toPublicListing({
      id: "1",
      title: "Helm",
      seller_wa: "google_1234567890",
      seller_profiles: { wa: "google_1234567890", phone_wa: "081234567890", wa_verified: true, slug: "penjual" },
    });
    expect(withWa.has_seller_wa).toBe(true);
    expect(withWa.seller_wa).toBeUndefined();
    expect(withWa.seller_profiles.phone_wa).toBeUndefined();

    const validPhoneUnverified = toPublicListing({
      id: "2",
      title: "Motor",
      seller_wa: "081234567890",
      seller_profiles: { wa: "081234567890", phone_wa: "081234567890", wa_verified: false, slug: "penjual" },
    });
    expect(validPhoneUnverified.has_seller_wa).toBe(true);

    const withoutWa = toPublicListing({
      id: "3",
      title: "Vixion",
      seller_wa: "google_1234567890",
      seller_profiles: { wa: "google_1234567890", phone_wa: null, wa_verified: false, slug: "penjual" },
    });
    expect(withoutWa.has_seller_wa).toBe(false);
  });
});
