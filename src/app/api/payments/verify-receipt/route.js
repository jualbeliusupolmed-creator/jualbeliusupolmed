import { settleReceiptPayment } from "@/lib/receiptSettlement";
import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { verifyReceiptImage, checkReceiverName } from "@/lib/gemini";
import { rateLimitDistributed, getClientIp } from "@/lib/rateLimit";
import { formatWa } from "@/lib/constants";
import { getSellerSessionAsync } from "@/lib/auth";
import { computeImageHash, checkReceiptHashDuplicate } from "@/lib/receiptHash";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req) {
  try {
    const rl = await rateLimitDistributed(`receipt:${getClientIp(req)}`, { limit: 5, windowMs: 60_000, failClosed: true });
    if (rl.unavailable) return NextResponse.json({ success: false, error: "Layanan verifikasi sementara tidak tersedia." }, { status: 503 });
    if (!rl.ok) return NextResponse.json({ error: "Terlalu banyak permintaan. Coba lagi sebentar." }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });

    const formData = await req.formData();
    const receiptFile = formData.get("receipt");
    const transactionId = formData.get("transactionId"); // = midtrans_order_id
    // CATATAN: nominal tagihan TIDAK diambil dari client — selalu dari DB (server).

    if (!receiptFile || typeof receiptFile === "string" || typeof receiptFile.arrayBuffer !== "function") {
      return NextResponse.json({ success: false, error: "Gambar struk tidak ditemukan." }, { status: 400 });
    }
    if (typeof transactionId !== "string" || !transactionId.trim() || transactionId.length > 200) {
      return NextResponse.json({ success: false, error: "Transaksi tidak valid." }, { status: 400 });
    }

    const sessionWa = formatWa(await getSellerSessionAsync() || "");
    if (!sessionWa) {
      return NextResponse.json({ success: false, error: "Masuk kembali untuk memverifikasi pembayaran." }, { status: 401 });
    }
    const supa = getAdminClient();

    // Ambil tagihan dari SERVER. Idempoten: kalau sudah paid, jangan proses ulang.
    const { data: payment0, error: lookupError } = await supa
      .from("payments")
      .select("id, amount, status, meta, listing_id, type, listings(seller_wa)")
      .eq("midtrans_order_id", transactionId)
      .single();
    if (lookupError) {
      return NextResponse.json({ success: false, error: "Tagihan belum dapat diperiksa. Coba lagi nanti." }, { status: 503 });
    }
    if (!payment0) {
      return NextResponse.json({ success: false, error: "Transaksi tidak ditemukan." }, { status: 404 });
    }

    if (payment0.meta?.wanted_id) {
      const { data: wanted, error: wantedError } = await supa
        .from("wanted_listings")
        .select("buyer_wa")
        .eq("id", payment0.meta.wanted_id)
        .maybeSingle();
      if (wantedError) throw new Error(wantedError.message);
      if (!wanted) {
        return NextResponse.json({ success: false, error: "Permintaan WTB tidak ditemukan." }, { status: 404 });
      }
      if (formatWa(wanted.buyer_wa) !== sessionWa) {
        return NextResponse.json({ success: false, error: "Pembayaran ini bukan milik akun yang sedang masuk." }, { status: 403 });
      }
    }

    if (!payment0.meta?.wanted_id) {
      const ownerWa = formatWa(payment0.meta?.requester_wa || payment0.meta?.wa || payment0.listings?.seller_wa || "");
      if (!ownerWa || ownerWa !== sessionWa) {
        return NextResponse.json({ success: false, error: "Pembayaran ini bukan milik akun yang sedang masuk." }, { status: 403 });
      }
    }

    if (payment0.status === "paid") {
      return NextResponse.json({ success: true, alreadyPaid: true });
    }
    if (payment0.status !== "pending") {
      return NextResponse.json({ success: false, error: "Transaksi tidak lagi menunggu pembayaran." }, { status: 409 });
    }
    const serverAmount = Number(payment0.meta?.final_amount ?? payment0.amount);
    if (!Number.isSafeInteger(serverAmount) || serverAmount <= 0) {
      return NextResponse.json({ success: false, error: "Nominal tagihan belum valid. Hubungi admin." }, { status: 409 });
    }

    // Baca & hash struk via AI Vision
    // Vercel menolak body > ~4,5 MB, tapi pagar sendiri tetap dipasang: foto
    // struk yang wajar < 2 MB, dan buffer sebesar ini tidak perlu sampai ke AI.
    if (receiptFile.size > 8 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: "Ukuran foto struk maksimal 8 MB." }, { status: 400 });
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(receiptFile.type)) {
      return NextResponse.json({ success: false, error: "Format foto struk harus JPG, PNG, atau WebP." }, { status: 400 });
    }
    const buffer = Buffer.from(await receiptFile.arrayBuffer());
    const imageHash = computeImageHash(buffer);

    // Anti-fraud: Periksa apakah foto struk yang persis sama pernah diverifikasi sebelumnya
    const hashCheck = await checkReceiptHashDuplicate(supa, imageHash);
    if (hashCheck.isDuplicate) {
      return NextResponse.json({
        success: false,
        error: "Struk transfer ini sudah pernah diverifikasi sebelumnya untuk transaksi lain. Harap kirimkan struk pembayaran yang sah dan baru."
      }, { status: 400 });
    }

    const extractedData = await verifyReceiptImage(buffer, receiptFile.type);

    if (!extractedData.is_struk_valid) {
      return NextResponse.json({ success: false, error: "Gambar ditolak: ini bukan struk transfer yang sah." }, { status: 400 });
    }

    // Cegah "bayar ke rekening sendiri": nama penerima wajib cocok rekening resmi
    // (aktif bila EXPECTED_RECEIVER_NAMES di-set).
    const recv = checkReceiverName(extractedData.penerima);
    if (!recv.ok) {
      return NextResponse.json({ success: false, error: recv.reason }, { status: 400 });
    }

    // Nominal WAJIB angka valid & >= tagihan server. Number.isFinite mencegah bug
    // lama: kalau nominal tak terbaca (NaN), dulu "NaN < tagihan" = false → lolos.
    const nominal = Number(extractedData.nominal);
    if (!Number.isFinite(nominal) || nominal < serverAmount) {
      return NextResponse.json({
        success: false,
        error: `Nominal struk (Rp ${Number.isFinite(nominal) ? nominal.toLocaleString("id-ID") : "?"}) kurang dari tagihan (Rp ${serverAmount.toLocaleString("id-ID")}) atau tidak terbaca. Kirim ulang struk yang jelas ya.`
      }, { status: 400 });
    }

    // Anti daur-ulang: tolak struk yang nomor referensinya sudah pernah dipakai.
    const refId = String(extractedData.ref_id || "").trim();
    if (refId) {
      const { data: dup } = await supa
        .from("payments")
        .select("id")
        .eq("status", "paid")
        .eq("meta->>receipt_ref", refId)
        .limit(1);
      if (dup && dup.length > 0) {
        return NextResponse.json({ success: false, error: "Struk ini sudah pernah dipakai untuk transaksi lain." }, { status: 400 });
      }
    }

    const review = await settleReceiptPayment(supa, payment0, extractedData, imageHash);
    if (!review.ok) return NextResponse.json({ success: false, error: review.error }, { status: review.status });
    return NextResponse.json({
      success: true,
      alreadyPaid: review.alreadyPaid,
      ...(review.unlock ? { unlock: review.unlock } : {}),
      message: "Struk lolos pemeriksaan AI. Pembayaran disetujui dan layanan sudah diaktifkan.",
    });
  } catch {
    console.error("[verify-receipt] Receipt review failed.");
    return NextResponse.json({ success: false, error: "Struk belum dapat diproses. Coba lagi nanti." }, { status: 503 });
  }
}
