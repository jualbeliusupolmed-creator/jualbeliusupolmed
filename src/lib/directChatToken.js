import crypto from "node:crypto";

function getTokenSecret() {
  const secret = process.env.SESSION_SECRET || process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET harus dikonfigurasi untuk token chat.");
  }
  return crypto
    .createHmac("sha256", secret || "dev-only-direct-chat-secret")
    .update("kampus-kita-direct-chat-v1")
    .digest();
}

export function createDirectChatTargetToken(wa) {
  const value = String(wa || "").trim();
  if (!value) return "";
  const payload = Buffer.from(JSON.stringify({ wa: value })).toString("base64url");
  const sig = crypto.createHmac("sha256", getTokenSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyDirectChatTargetToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  try {
    const expected = crypto.createHmac("sha256", getTokenSecret()).update(payload).digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof decoded?.wa === "string" && decoded.wa.trim() ? decoded.wa.trim() : null;
  } catch {
    return null;
  }
}
