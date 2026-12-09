import { describe, expect, it } from "vitest";
import { createDirectChatTargetToken, verifyDirectChatTargetToken } from "./directChatToken";

describe("directChatToken", () => {
  it("signs and verifies a direct chat target token", () => {
    const token = createDirectChatTargetToken("google_1234567890");
    expect(token).toContain(".");
    expect(verifyDirectChatTargetToken(token)).toBe("google_1234567890");
  });

  it("rejects tampered or malformed tokens", () => {
    const token = createDirectChatTargetToken("6281234567890");
    expect(verifyDirectChatTargetToken(token + "x")).toBeNull();
    expect(verifyDirectChatTargetToken("invalid")).toBeNull();
    expect(verifyDirectChatTargetToken("")).toBeNull();
  });
});
