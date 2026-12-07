import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { signInWithOAuthMock } = vi.hoisted(() => ({
  signInWithOAuthMock: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: {
      signInWithOAuth: signInWithOAuthMock,
    },
  }),
}));

import { GET } from "./route";

describe("GET /api/auth/google/start", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
  });

  it("redirects directly to Supabase Google OAuth targeting /auth/callback?mobile=1", async () => {
    signInWithOAuthMock.mockResolvedValueOnce({
      data: { url: "https://example.supabase.co/auth/v1/authorize?provider=google" },
      error: null,
    });

    const req = new NextRequest("https://www.kampuskita.my.id/api/auth/google/start");
    const res = await GET(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://example.supabase.co/auth/v1/authorize?provider=google"
    );
    expect(signInWithOAuthMock).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: "google",
        options: expect.objectContaining({
          redirectTo: "https://www.kampuskita.my.id/auth/callback?mobile=1",
          skipBrowserRedirect: true,
        }),
      })
    );
  });
});
