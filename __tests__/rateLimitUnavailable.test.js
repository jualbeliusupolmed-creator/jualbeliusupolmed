import { afterEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabaseAdmin", () => ({ getAdminClient: () => ({ rpc }) }));
import { rateLimitDistributed } from "@/lib/rateLimit";

afterEach(() => vi.unstubAllEnvs());
describe("critical shared rate limits", () => {
  it("fails closed when the shared limiter cannot record a hit", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    rpc.mockResolvedValue({ data: null, error: { code: "unavailable" } });
    expect(await rateLimitDistributed("critical-test", { failClosed: true })).toMatchObject({ ok: false, unavailable: true });
  });

  it("permits requests when the shared limiter succeeds", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    rpc.mockResolvedValue({ data: 1, error: null });
    expect(await rateLimitDistributed("critical-test", { failClosed: true })).toEqual({ ok: true });
  });
});
