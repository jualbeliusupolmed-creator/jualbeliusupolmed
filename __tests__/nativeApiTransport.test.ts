import { afterEach, describe, expect, it, vi } from "vitest";
import { requestJson } from "../mobile/src/lib/apiTransport";

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("native API transport", () => {
  it("preserves authorization and the request body", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true })));
    vi.stubGlobal("fetch", fetchMock);
    await expect(requestJson("https://example.test/api/orders", {
      method: "POST", body: "{}", headers: { Authorization: "Bearer test-token" },
    })).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      method: "POST", body: "{}", headers: { Authorization: "Bearer test-token" },
    }));
  });

  it("does not present an HTML error response as a successful empty object", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>error</html>", { status: 502 })));
    await expect(requestJson("https://example.test")).rejects.toThrow("tidak dapat dibaca");
  });

  it("preserves actionable server errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "Kuota habis" }), { status: 409 })));
    await expect(requestJson("https://example.test")).rejects.toThrow("Kuota habis");
  });

  it("times out a stalled mutation without retrying it", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(new Error("aborted")));
    }));
    vi.stubGlobal("fetch", fetchMock);
    const assertion = expect(requestJson("https://example.test", { method: "POST" }, 100)).rejects.toThrow("Periksa status terakhir");
    await vi.advanceTimersByTimeAsync(100);
    await assertion;
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("respects cancellation by the caller", async () => {
    const controller = new AbortController();
    vi.stubGlobal("fetch", vi.fn((_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(new Error("aborted")));
    })));
    const assertion = expect(requestJson("https://example.test", { signal: controller.signal })).rejects.toThrow("Permintaan terhenti");
    controller.abort();
    await assertion;
  });
});
