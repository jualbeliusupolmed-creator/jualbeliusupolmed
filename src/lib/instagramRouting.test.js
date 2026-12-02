import { describe, it, expect } from "vitest";
import { normalizeInstagramRouting, accountMatchesScope } from "./instagramRouting";

describe("instagramRouting", () => {
  it("supports single-function, combined multi-function, and legacy mading fallback", () => {
    const normalized = normalizeInstagramRouting(
      {
        accounts: {
          "acc-1": { roles: ["jualan", "menfess", "unknown_role"], scopeMode: "all", enabled: true },
          "acc-2": { roles: ["kabar_kampus"], scopeMode: "matched_campus", enabled: true },
        },
        feeds: {
          jualan: { headerLabel: "[KATALOG]", hashtags: "#USU" },
        },
      },
      "acc-legacy"
    );

    expect(normalized.accounts["acc-1"].roles).toEqual(["jualan", "menfess"]);
    expect(normalized.accounts["acc-1"].scopeMode).toBe("all");
    expect(normalized.accounts["acc-2"].roles).toEqual(["kabar_kampus"]);
    expect(normalized.accounts["acc-legacy"].roles).toEqual(["menfess", "kabar_kampus"]);
    expect(normalized.feeds.jualan.headerLabel).toBe("[KATALOG]");
    expect(normalized.feeds.jualan.hashtags).toBe("#USU");
  });

  it("matches campus/province scope when scopeMode is matched_campus and allows all when scopeMode is all", () => {
    const usuAcc = {
      scope_type: "university",
      university_id: "usu",
      universities: { code: "USU" },
    };

    expect(accountMatchesScope(usuAcc, "matched_campus", { campus: "USU" })).toBe(true);
    expect(accountMatchesScope(usuAcc, "matched_campus", { campus: "POLMED" })).toBe(false);
    expect(accountMatchesScope(usuAcc, "all", { campus: "POLMED" })).toBe(true);
  });
});
