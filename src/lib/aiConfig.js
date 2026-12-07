import crypto from "node:crypto";

export function normalizeApiKeyList(input) {
  const rawList = Array.isArray(input)
    ? input
    : String(input || "").split(/[\n,]+/);
  const seen = new Set();
  const result = [];
  for (const item of rawList) {
    const cleaned = String(item || "")
      .replace(/^\uFEFF/, "")
      .trim();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    result.push(cleaned);
    if (result.length >= 20) break;
  }
  return result;
}

export function maskApiKey(key) {
  const value = String(key || "").trim();
  if (!value) return "";
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}

export function keyFingerprint(key) {
  return crypto
    .createHash("sha256")
    .update(String(key || "").trim())
    .digest("hex")
    .slice(0, 12);
}

export function sanitizeAiConfigForClient(aiConfig = {}) {
  const safe = aiConfig && typeof aiConfig === "object" ? { ...aiConfig } : {};
  const geminiKeys = normalizeApiKeyList(safe.gemini_api_keys);
  const openaiKeys = normalizeApiKeyList(safe.openai_api_keys);

  delete safe.gemini_api_keys;
  delete safe.openai_api_keys;

  const envGeminiCount = normalizeApiKeyList([
    ...String(process.env.GEMINI_API_KEYS || "").split(/[\n,]+/),
    process.env.GEMINI_API_KEY || "",
  ]).length;
  const envOpenaiCount = normalizeApiKeyList([
    ...String(process.env.OPENAI_API_KEYS || "").split(/[\n,]+/),
    process.env.OPENAI_API_KEY || "",
  ]).length;

  return {
    ...safe,
    gemini_key_entries: geminiKeys.map((key) => ({
      id: keyFingerprint(key),
      mask: maskApiKey(key),
    })),
    openai_key_entries: openaiKeys.map((key) => ({
      id: keyFingerprint(key),
      mask: maskApiKey(key),
    })),
    env_gemini_count: envGeminiCount,
    env_openai_count: envOpenaiCount,
  };
}

export function mergeSavedAiKeys(existingAiConfig = {}, incomingAiConfig = {}) {
  const existingGemini = normalizeApiKeyList(existingAiConfig?.gemini_api_keys);
  const existingOpenai = normalizeApiKeyList(existingAiConfig?.openai_api_keys);

  const retainedGeminiIds = Array.isArray(incomingAiConfig?.retained_gemini_ids)
    ? new Set(incomingAiConfig.retained_gemini_ids.map((v) => String(v || "")))
    : null;
  const retainedOpenaiIds = Array.isArray(incomingAiConfig?.retained_openai_ids)
    ? new Set(incomingAiConfig.retained_openai_ids.map((v) => String(v || "")))
    : null;

  const keptGemini = retainedGeminiIds
    ? existingGemini.filter((key) => retainedGeminiIds.has(keyFingerprint(key)))
    : existingGemini;
  const keptOpenai = retainedOpenaiIds
    ? existingOpenai.filter((key) => retainedOpenaiIds.has(keyFingerprint(key)))
    : existingOpenai;

  const addedGemini = normalizeApiKeyList(incomingAiConfig?.new_gemini_keys);
  const addedOpenai = normalizeApiKeyList(incomingAiConfig?.new_openai_keys);

  const next = { ...(incomingAiConfig && typeof incomingAiConfig === "object" ? incomingAiConfig : {}) };
  delete next.retained_gemini_ids;
  delete next.retained_openai_ids;
  delete next.new_gemini_keys;
  delete next.new_openai_keys;
  delete next.gemini_key_entries;
  delete next.openai_key_entries;
  delete next.env_gemini_count;
  delete next.env_openai_count;

  next.gemini_api_keys = normalizeApiKeyList([...keptGemini, ...addedGemini]);
  next.openai_api_keys = normalizeApiKeyList([...keptOpenai, ...addedOpenai]);
  return next;
}
