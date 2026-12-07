import { describe, expect, it } from "vitest";
import {
  mergeSavedAiKeys,
  normalizeApiKeyList,
  sanitizeAiConfigForClient,
} from "./aiConfig";
import { fallbackParseListingFromText } from "./gemini";

describe("aiConfig multi-key helpers", () => {
  it("normalizes and deduplicates comma/newline/array API keys", () => {
    expect(normalizeApiKeyList([" AIzaKey1 ", "AIzaKey2", "AIzaKey1", ""])).toEqual([
      "AIzaKey1",
      "AIzaKey2",
    ]);
    expect(normalizeApiKeyList("sk-1,\nsk-2\n\nsk-1")).toEqual(["sk-1", "sk-2"]);
  });

  it("masks raw keys for client props while preserving counts", () => {
    const safe = sanitizeAiConfigForClient({
      provider_mode: "hybrid_gemini_first",
      gemini_api_keys: ["AIzaSyTestKey1234", "AIzaSyTestKey5678"],
      openai_api_keys: ["sk-proj-secret-9999"],
    });

    expect(safe.gemini_api_keys).toBeUndefined();
    expect(safe.openai_api_keys).toBeUndefined();
    expect(safe.gemini_key_entries).toHaveLength(2);
    expect(safe.gemini_key_entries[0].mask).toBe("AIza••••1234");
    expect(safe.openai_key_entries[0].mask).toBe("sk-p••••9999");
  });

  it("retains selected existing keys, removes deleted ones, and appends new keys", () => {
    const existing = {
      gemini_api_keys: ["AIzaKeyAlpha1111", "AIzaKeyBeta2222"],
      openai_api_keys: ["sk-old-1111"],
    };
    const safe = sanitizeAiConfigForClient(existing);
    const merged = mergeSavedAiKeys(existing, {
      provider_mode: "hybrid_gemini_first",
      retained_gemini_ids: [safe.gemini_key_entries[1].id],
      new_gemini_keys: ["AIzaKeyGamma3333"],
      retained_openai_ids: safe.openai_key_entries.map((entry) => entry.id),
      new_openai_keys: ["sk-new-2222"],
    });

    expect(merged.gemini_api_keys).toEqual(["AIzaKeyBeta2222", "AIzaKeyGamma3333"]);
    expect(merged.openai_api_keys).toEqual(["sk-old-1111", "sk-new-2222"]);
  });
});

describe("fallbackParseListingFromText", () => {
  it("extracts title, price, category, condition, and campus without AI", () => {
    const parsed = fallbackParseListingFromText("Min tolong jual helm bogo hitam 150rb bekas USU");
    expect(parsed.fallback_used).toBe(true);
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0]).toMatchObject({
      title: "helm bogo hitam bekas USU",
      price: 150000,
      category: "Kendaraan",
      condition: "used",
      campus: "USU",
    });
  });

  it("parses million-rupiah formats and new condition", () => {
    const parsed = fallbackParseListingFromText("Laptop Asus Vivobook baru segel 4.5jt POLMED");
    expect(parsed.items[0]).toMatchObject({
      price: 4500000,
      category: "Elektronik",
      condition: "new",
      campus: "POLMED",
    });
  });
});
