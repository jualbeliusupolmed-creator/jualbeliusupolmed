import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { rateLimit, rateLimitDistributed, getClientIp } from "@/lib/rateLimit";
import { hashOtp } from "@/lib/otp";
import { formatWa } from "@/lib/constants";
import { sendWa as send } from "@/lib/fonnte";
import { jawabGalat } from "@/lib/jawabGalat";

export const dynamic = "force-dynamic";

/**
 * Kirim OTP via WhatsApp — mendukung login/daftar dengan OTP maupun reset sandi.
 */
export async function POST(req) {
  try {
    const ip = getClientIp(req);
    const ipRl = await rateLimitDistributed(`otp_send:ip:${ip}`, { limit: 5, windowMs: 900_000 });
    if (!ipRl.ok) {
      return NextResponse.json(
        { error: `Terlalu banyak permintaan OTP dari jaringan ini. Coba lagi dalam ${ipRl.retryAfter} detik.` },
        { status: 429 }
      );
    }

    const { wa } = await req.json();
    const normalizedWa = formatWa(wa);
    if (!normalizedWa) {
      return NextResponse.json({ error: "Nomor WA tidak valid" }, { status: 400 });
    }

    // Cooldown 60 detik per nomor WA
    const cooldownRl = await rateLimitDistributed(`otp_cooldown:${normalizedWa}`, { limit: 1, windowMs: 60_000 });
    if (!cooldownRl.ok) {
      return NextResponse.json(
        { error: `Mohon tunggu ${cooldownRl.retryAfter} detik sebelum meminta kode OTP kembali.` },
        { status: 429 }
      );
    }

    // Batas 3 OTP per nomor per jam
    const hourlyRl = await rateLimitDistributed(`otp_hourly:${normalizedWa}`, { limit: 3, windowMs: 3600_000 });
    if (!hourlyRl.ok) {
      return NextResponse.json(
        { error: "Batas pengiriman OTP tercapai (maksimal 3 kali per nomor per jam). Silakan coba lagi nanti." },
        { status: 429 }
      );
    }

    // Akun Testing — hanya aktif jika TEST_ACCOUNT_ENABLED=true di env
    if (process.env.TEST_ACCOUNT_ENABLED === "true") {
      const testWa = process.env.TEST_ACCOUNT_WA || "";
      if (testWa && normalizedWa === testWa) {
        return NextResponse.json({ success: true, message: "OTP terkirim ke WhatsApp." });
      }
    }

    const supa = getAdminClient();

    // Generate 6 digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Yang dikirim ke WhatsApp adalah `otp`; yang disimpan cuma hash-nya.
    const { error } = await supa.from("otps").upsert(
      { wa: normalizedWa, otp: hashOtp(otp), expires_at: expiresAt.toISOString(), attempts: 0 },
      { onConflict: "wa" }
    );

    if (error) {
      throw new Error(error.message);
    }

    // Send via Fonnte
    const msg = `*Kampus Kita*\n\nKode verifikasi WhatsApp kamu: *${otp}*\n\n`
      + `Berlaku 5 menit. Jangan berikan kode ini kepada siapa pun.`;
    // 300 detik: kode ini kedaluwarsa sendiri di sisi kita, jadi tidak ada gunanya
    // bot menyimpannya lebih lama. Umur pendek juga yang membuat bot menolak cepat
    // saat sesinya terkunci — dan penolakan cepat itulah yang membuka jalur Fonnte,
    // alih-alih membiarkan pemilik akun menunggu kode yang tidak akan pernah datang.
    const fonnteRes = await send(normalizedWa, msg, null, 300);

    if (!fonnteRes || !fonnteRes.ok) {
      return NextResponse.json({ error: "Gagal mengirim pesan WA. Pastikan nomor aktif / token dikonfigurasi." }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "OTP terkirim ke WhatsApp." });
  } catch (e) {
    return jawabGalat(e);
  }
}
