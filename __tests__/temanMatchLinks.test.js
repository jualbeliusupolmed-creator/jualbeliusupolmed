import { describe, expect, it } from "vitest";
import { matchInstagramUrl, matchWhatsAppUrl } from "../mobile/src/lib/temanMatchLinks.ts";

describe("Teman Kampus match contact links", () => {
  it("normalizes Indonesian WhatsApp numbers and rejects invalid lengths", () => {
    expect(matchWhatsAppUrl("0812 3456 7890")).toBe("https://wa.me/6281234567890");
    expect(matchWhatsAppUrl("+62 812-3456-7890")).toBe("https://wa.me/6281234567890");
    expect(matchWhatsAppUrl("12345")).toBeNull();
    expect(matchWhatsAppUrl(null)).toBeNull();
  });

  it("accepts Instagram handles but rejects arbitrary URLs", () => {
    expect(matchInstagramUrl("@kampus.kita_usu")).toBe("https://www.instagram.com/kampus.kita_usu");
    expect(matchInstagramUrl("https://example.com")).toBeNull();
    expect(matchInstagramUrl("@@handle")).toBeNull();
  });
});
