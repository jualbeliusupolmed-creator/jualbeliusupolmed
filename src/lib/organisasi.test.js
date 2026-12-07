import { describe, expect, it } from "vitest";
import { isVerifiedOrganisasiInvite, LEGACY_PUBLIC_INVITE_CODES, validateOrganisasiCredentials } from "./organisasi.js";

describe("validateOrganisasiCredentials", () => {
  it("allows credentials to remain unset", () => {
    expect(validateOrganisasiCredentials(undefined, undefined)).toBeNull();
  });

  it("rejects malformed email addresses and non-string values", () => {
    expect(validateOrganisasiCredentials("not-an-email", undefined)).toBe("Format email organisasi tidak valid.");
    expect(validateOrganisasiCredentials(42, undefined)).toBe("Format email organisasi tidak valid.");
  });

  it("requires a non-empty password to contain at least six characters", () => {
    expect(validateOrganisasiCredentials(undefined, " 123 ")).toBe("Password akun minimal 6 karakter.");
    expect(validateOrganisasiCredentials("org@example.com", "secret1")).toBeNull();
  });
});

describe("isVerifiedOrganisasiInvite", () => {
  it("verifies only an exact match to a configured, non-public code", () => {
    expect(isVerifiedOrganisasiInvite(" private-123 ", "PRIVATE-123")).toBe(true);
    expect(isVerifiedOrganisasiInvite("wrong-code", "PRIVATE-123")).toBe(false);
    expect(isVerifiedOrganisasiInvite("PRIVATE-123", "")).toBe(false);
  });

  it("never accepts previously published default invite codes", () => {
    for (const code of LEGACY_PUBLIC_INVITE_CODES) {
      expect(isVerifiedOrganisasiInvite(code, code)).toBe(false);
    }
  });
});
