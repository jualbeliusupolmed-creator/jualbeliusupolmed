import { describe, expect, it } from "vitest";
import { isValidSellerWa, normalizeSellerWa, resolveSellerWaFromRecord } from "./sellerWa";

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
});
