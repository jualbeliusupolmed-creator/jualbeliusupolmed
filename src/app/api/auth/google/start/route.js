import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ADMIN_GOOGLE_FLOW_COOKIE, canonicalizeUrlOrigin } from "@/lib/admin-google-oauth";
import { SELLER_GOOGLE_LINK_COOKIE } from "@/lib/seller-google-link";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/google/start
 * Initiates Supabase Google OAuth for the native mobile app and directs callback
 * back to /auth/callback?mobile=1 so Custom Tabs receives `kampuskita://akun#token=...`.
 */
export async function GET(request) {
  try {
    const origin = canonicalizeUrlOrigin(request.url) || new URL(request.url).origin;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: "Konfigurasi Google Login belum lengkap di server." },
        { status: 503 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { flowType: "implicit", persistSession: false },
    });

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback?mobile=1`,
        skipBrowserRedirect: true,
        queryParams: { access_type: "offline", prompt: "consent" },
      },
    });

    if (error || !data?.url) {
      return NextResponse.json(
        { error: error?.message || "Gagal memulai login Google." },
        { status: 502 }
      );
    }

    const response = NextResponse.redirect(data.url);
    response.headers.set("Cache-Control", "no-store, max-age=0");
    response.cookies.set(ADMIN_GOOGLE_FLOW_COOKIE, "", { path: "/auth/callback", maxAge: 0 });
    response.cookies.set(SELLER_GOOGLE_LINK_COOKIE, "", { path: "/auth/callback", maxAge: 0 });
    response.cookies.set("kk_mobile_oauth", "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/auth/callback",
      maxAge: 600,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Gagal memulai login Google." },
      { status: 500 }
    );
  }
}
