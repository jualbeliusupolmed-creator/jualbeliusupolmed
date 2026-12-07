import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { formatWa } from "@/lib/constants";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { setSellerCookie } from "@/lib/auth";
import { verifyPin } from "@/lib/pin";
import { jawabGalat } from "@/lib/jawabGalat";
import { findSellerProfileByPhone } from "@/lib/seller-profile-identity";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const rl = rateLimit(`pin_verify:${getClientIp(req)}`, { limit: 10, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: `Terlalu banyak permintaan. Coba lagi dalam ${rl.retryAfter} detik.` },
        { status: 429 }
      );
    }

    const { wa, pin } = await req.json();
    const normalizedWa = formatWa(wa);
    
    if (!normalizedWa || !pin) {
      return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
    }

    // Akun Testing — hanya aktif jika TEST_ACCOUNT_ENABLED=true di env
    if (process.env.TEST_ACCOUNT_ENABLED === "true") {
      const testWa = process.env.TEST_ACCOUNT_WA || "";
      const testPin = process.env.TEST_ACCOUNT_PIN || "";
      if (testWa && testPin && normalizedWa === testWa && pin === testPin) {
        const token = await setSellerCookie(normalizedWa);
        return NextResponse.json({ success: true, token, wa: normalizedWa, message: "Login berhasil (Test Account)!" });
      }
    }

    const supa = getAdminClient();
    const { data: profile, error: profileError } = await findSellerProfileByPhone(
      supa,
      normalizedWa,
      "wa,pin,phone_wa"
    );
    if (profileError) return jawabGalat(profileError, { pesan: "Akun belum dapat diperiksa." });

    if (!profile || !verifyPin(pin, profile.pin)) {
      return NextResponse.json({ error: "PIN salah." }, { status: 400 });
    }

    // Upgrade-saat-login sudah dicabut bersama jalur mundur plaintext di
    // src/lib/pin.js: verifyPin() menolak apa pun yang bukan hash, jadi PIN
    // plaintext tidak akan pernah sampai ke baris ini. Seluruh 41 PIN yang ada
    // di-bcrypt sekali jalan lewat BAGIAN 28 migrasi.

    const token = await setSellerCookie(normalizedWa);

    return NextResponse.json({ success: true, token, wa: normalizedWa, message: "Login berhasil!" });
  } catch (err) {
    return jawabGalat(err);
  }
}
