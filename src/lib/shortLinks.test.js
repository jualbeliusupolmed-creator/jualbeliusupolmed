import { describe, expect, it } from "vitest";
import { findMatchingShortLink, normalizeShortLinks } from "./shortLinks";

describe("shortLinks", () => {
  it("normalizes valid custom short links and strips leading slashes", () => {
    const result = normalizeShortLinks([
      {
        slug: "/SaluranWA",
        url: "https://whatsapp.com/channel/0029VbTest",
        label: "Saluran WA Resmi",
        active: true,
      },
    ]);

    expect(result).toEqual([
      {
        slug: "saluranwa",
        url: "https://whatsapp.com/channel/0029VbTest",
        label: "Saluran WA Resmi",
        active: true,
      },
    ]);
  });

  it("rejects reserved system routes and duplicate slugs", () => {
    expect(() =>
      normalizeShortLinks([{ slug: "admin", url: "https://example.com" }])
    ).toThrow(/rute bawaan/i);

    expect(() =>
      normalizeShortLinks([
        { slug: "promo", url: "https://example.com/1" },
        { slug: "promo", url: "https://example.com/2" },
      ])
    ).toThrow(/duplikat/i);
  });

  it("matches only active short links case-insensitively", () => {
    const list = [
      { slug: "saluranwa", url: "https://whatsapp.com/channel/1", active: true },
      { slug: "nonaktif", url: "https://whatsapp.com/channel/2", active: false },
    ];

    expect(findMatchingShortLink(list, "SaluranWA")?.url).toBe(
      "https://whatsapp.com/channel/1"
    );
    expect(findMatchingShortLink(list, "nonaktif")).toBeNull();
  });
});
