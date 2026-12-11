import crypto from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

const cookieJar = vi.hoisted(() => ({ value: undefined, options: undefined }));
const headerJar = vi.hoisted(() => ({ authorization: "" }));

vi.mock("next/headers", () => ({
  cookies: () => ({
    get: () => (cookieJar.value ? { value: cookieJar.value } : undefined),
    set: (_name, value, options) => {
      cookieJar.value = value;
      cookieJar.options = options;
    },
  }),
  headers: () => ({
    get: (name) => (name.toLowerCase() === "authorization" ? headerJar.authorization : null),
  }),
}));

import { getSellerSession, getSellerSessionAsync, setSellerCookie } from "./auth";

const envKeys = ["SESSION_SECRET", "SESSION_SECRET_PREVIOUS", "ADMIN_PASSWORD"];
const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));

function tokenFor(wa, signingKey) {
  const payload = Buffer.from(
    JSON.stringify({ wa, exp: Date.now() + 60 * 60 * 1000 })
  ).toString("base64url");
  const signature = crypto.createHmac("sha256", signingKey).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

afterEach(() => {
  for (const key of envKeys) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
  vi.unstubAllEnvs();
  cookieJar.value = undefined;
  cookieJar.options = undefined;
  headerJar.authorization = "";
});

describe("seller session cookie", () => {
  it("accepts legacy cookies after SESSION_SECRET is configured and can migrate them", async () => {
    process.env.SESSION_SECRET = "new-dedicated-session-secret";
    process.env.ADMIN_PASSWORD = "legacy-admin-password";
    cookieJar.value = tokenFor("seller-id", process.env.ADMIN_PASSWORD);

    expect(getSellerSession()).toBe("seller-id");

    await setSellerCookie("seller-id");
    const [payload, signature] = cookieJar.value.split(".");
    const expectedSignature = crypto
      .createHmac("sha256", process.env.SESSION_SECRET)
      .update(payload)
      .digest("base64url");

    expect(signature).toBe(expectedSignature);
    expect(cookieJar.options.maxAge).toBe(60 * 60 * 24 * 30);
  });

  it("accepts the explicitly configured previous key during rotation", () => {
    process.env.SESSION_SECRET = "current-session-secret";
    process.env.SESSION_SECRET_PREVIOUS = "previous-session-secret";
    cookieJar.value = tokenFor("seller-id", process.env.SESSION_SECRET_PREVIOUS);

    expect(getSellerSession()).toBe("seller-id");
  });

  it("rejects malformed, tampered, and expired tokens", () => {
    process.env.SESSION_SECRET = "current-session-secret";
    cookieJar.value = "not-a-token";
    expect(getSellerSession()).toBeNull();

    cookieJar.value = tokenFor("seller-id", "different-secret");
    expect(getSellerSession()).toBeNull();

    const payload = Buffer.from(JSON.stringify({ wa: "seller-id", exp: Date.now() - 1 })).toString(
      "base64url"
    );
    const signature = crypto
      .createHmac("sha256", process.env.SESSION_SECRET)
      .update(payload)
      .digest("base64url");
    cookieJar.value = `${payload}.${signature}`;
    expect(getSellerSession()).toBeNull();
  });

  it("returns the signed token from setSellerCookie and accepts Authorization Bearer tokens", async () => {
    process.env.SESSION_SECRET = "current-session-secret";
    const token = await setSellerCookie("6281234567890");
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(2);

    cookieJar.value = undefined;
    headerJar.authorization = `Bearer ${token}`;
    await expect(getSellerSessionAsync()).resolves.toBe("6281234567890");

    headerJar.authorization = "Bearer invalid.token";
    await expect(getSellerSessionAsync()).resolves.toBeNull();
  });
});


describe("production seller sessions across hosting platforms", () => {
  it("cannot sign sessions without secrets on Cloudflare or plain Node", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL", "");
    for (const key of envKeys) delete process.env[key];
    await expect(setSellerCookie("seller-id")).rejects.toThrow("ADMIN_PASSWORD");
    cookieJar.value = tokenFor("seller-id", "unconfigured-key");
    expect(getSellerSession()).toBeNull();
  });

  it("rejects a short production signing key", async () => {
    vi.stubEnv("NODE_ENV", "production");
    process.env.SESSION_SECRET = "short";
    await expect(setSellerCookie("seller-id")).rejects.toThrow("SESSION_SECRET");
    delete process.env.SESSION_SECRET;
    process.env.ADMIN_PASSWORD = "short";
    await expect(setSellerCookie("seller-id")).rejects.toThrow("16");
    cookieJar.value = tokenFor("seller-id", "short");
    expect(getSellerSession()).toBeNull();
  });

  it("uses a dedicated key and secure cookies without a legacy password", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL", "");
    process.env.SESSION_SECRET = "test-only-dedicated-session-key-long-enough";
    delete process.env.ADMIN_PASSWORD;
    await setSellerCookie("seller-id");
    expect(getSellerSession()).toBe("seller-id");
    expect(cookieJar.options).toMatchObject({ secure: true, httpOnly: true, sameSite: "lax" });
  });
});
