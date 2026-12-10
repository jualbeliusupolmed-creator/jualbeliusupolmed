import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { verifyReceiptImage, checkReceiverName } from "@/lib/gemini";
import { sendWa, notifyAdminNewListing, postToGroup, postWantedToGroup, notifySellerProActivated } from "@/lib/fonnte";
import { pushListingBaru } from "@/lib/webpush";
import { buildSlug } from "@/lib/slug";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { formatWa } from "@/lib/constants";
import { getSellerSessionAsync } from "@/lib/auth";
import { loadLidPhoneMap, migrateLidToPhone } from "@/lib/lidMigrate";
import { computeImageHash, checkReceiptHashDuplicate, saveReceiptHash } from "@/lib/receiptHash";
import { notifyKeywordSubscribers } from "@/lib/keywordSubs";
import { notifyWantedListingMatches } from "@/lib/wantedMatcher";
import { autoPublishListingInstagram } from "@/lib/listingInstagram";
import { siteOriginFromRequest } from "@/lib/instagramQueue";
import { registerBackgroundTask } from "@/lib/backgroundTasks";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req) {
  try {
    const rl = rateLimit(getClientIp(req), { limit: 5, windowMs: 60_000 });
    if (!rl.ok) return NextResponse.json({ error: "Terlalu banyak permintaan. Coba lagi sebentar." }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });

    const formData = await req.formData();
    const receiptFile = formData.get("receipt");
    const transactionId = formData.get("transactionId"); // = midtrans_order_id
    // CATATAN: nominal tagihan TIDAK diambil dari client — selalu dari DB (server).

    if (!receiptFile || typeof receiptFile === "string" || typeof receiptFile.arrayBuffer !== "function") {
      return NextResponse.json({ success: false, error: "Gambar struk tidak ditemukan." }, { status: 400 });
    }
    if (!transactionId) {
      return NextResponse.json({ success: false, error: "Transaksi tidak valid." }, { status: 400 });
    }

    const supa = getAdminClient();

    // Ambil tagihan dari SERVER. Idempoten: kalau sudah paid, jangan proses ulang.
    const { data: payment0 } = await supa
      .from("payments")
      .select("id, amount, status, meta")
      .eq("midtrans_order_id", transactionId)
      .single();
    if (!payment0) {
      return NextResponse.json({ success: false, error: "Transaksi tidak ditemukan." }, { status: 404 });
    }

    if (payment0.meta?.wanted_id) {
      const sessionWa = formatWa(await getSellerSessionAsync() || "");
      if (!sessionWa) {
        return NextResponse.json({ success: false, error: "Masuk kembali untuk memverifikasi pembayaran WTB." }, { status: 401 });
      }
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

    if (payment0.status === "paid") {
      return NextResponse.json({ success: true, alreadyPaid: true });
    }
    const serverAmount = Number(payment0.meta?.final_amount || payment0.amount) || 0;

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

    // Aktivasi ATOMIK — hanya kalau masih pending (cegah double-fulfill saat retry).
    const { data: payment } = await supa
      .from("payments")
      .update({ status: "paid", meta: { ...(payment0.meta || {}), receipt_ref: refId || null, receipt_nominal: nominal, paid_at: new Date().toISOString() } })
      .eq("midtrans_order_id", transactionId)
      .eq("status", "pending")
      .select("*, listings(id, title, price, category, condition, seller_name, seller_wa, listing_code, image_url, expires_at)")
      .single();

    if (!payment) {
      // Sudah diproses paralel — anggap sukses (idempoten).
      return NextResponse.json({ success: true, alreadyPaid: true });
    }

    // Simpan image hash agar tidak bisa dipakai ulang
    await saveReceiptHash(supa, imageHash, {
      payment_id: payment.id,
      wa: payment.listings?.seller_wa || payment.meta?.wa || payment.meta?.requester_wa,
      amount: serverAmount,
    });

    // === Fulfillment (logika sama seperti webhook pembayaran) ===
    let unlockContact = null;
    if (payment.type === "subscribe") {
      const until = new Date(Date.now() + 30 * 864e5).toISOString(); // 30 Hari
      const waPro = payment.meta?.wa;
      const { data: profilPro } = await supa
        .from("seller_profiles")
        .update({ subscription_tier: "pro", subscription_expires_at: until })
        .eq("wa", waPro)
        .select("name")
        .maybeSingle();

      // Sampai 26 Agustus 2026 alurnya berhenti di baris update: tier naik jadi
      // "pro" dan pelanggannya tidak diberi tahu apa pun. Pesannya sendiri sudah
      // lama ditulis di lib/fonnte.js, hanya tidak pernah dipanggil — orang
      // membayar Rp49.000 lalu disambut kesunyian. Gagal kirim sengaja tidak
      // membatalkan apa pun: langganannya sudah sah, notifikasi cuma kabar.
      if (waPro) {
        await notifySellerProActivated(waPro, profilPro?.name, until).catch(() => { });
      }
    } else if (payment.meta?.unlock_wanted_id) {
      await supa.from("wanted_unlocks").insert({
        wanted_id: payment.meta.unlock_wanted_id,
        unlocked_by_wa: payment.meta.requester_wa || null
      });

      // Kirim kontak pembeli ke pemohon + balikan ke UI (pengganti approve admin)
      const { data: wanted } = await supa
        .from("wanted_listings")
        .select("*")
        .eq("id", payment.meta.unlock_wanted_id)
        .single();
      if (wanted) {
        // Guard LID: JANGAN pernah tampilkan LID (ID internal WA) ke user.
        let buyerWa = formatWa(wanted.buyer_wa) ? wanted.buyer_wa : null;
        if (!buyerWa) {
          const digits = String(wanted.buyer_wa || "").split("@")[0].replace(/:\d+$/, "");
          const lidMap = await loadLidPhoneMap(supa);
          const phone = lidMap.get(digits);
          if (phone) {
            await migrateLidToPhone(supa, digits, phone).catch(console.error);
            buyerWa = phone;
          }
        }

        if (buyerWa) {
          unlockContact = { buyer_name: wanted.buyer_name, buyer_wa: buyerWa, title: wanted.title };
          const buyerWaIntl = buyerWa.startsWith("0") ? "62" + buyerWa.slice(1) : buyerWa;
          if (payment.meta?.requester_wa) {
            const msg =
              ` *PEMBAYARAN TERVERIFIKASI OTOMATIS*\n\n` +
              `Halo, struk transfer Anda sudah diverifikasi AI untuk pencarian barang berikut:\n` +
              ` *Cari Barang:* ${wanted.title}\n\n` +
              `Berikut adalah kontak pembeli yang mengajukan pencarian:\n` +
              ` *Nama:* ${wanted.buyer_name}\n` +
              ` *No. WhatsApp:* ${buyerWa}\n\n` +
              `Silakan langsung hubungi pembeli di atas melalui link berikut:\n` +
              ` https://wa.me/${buyerWaIntl}?text=${encodeURIComponent(`Halo ${wanted.buyer_name}, saya melihat postingan Anda di Kampus Kita mencari "${wanted.title}". Saya ada barangnya.`)}\n\n` +
              `Terima kasih telah menggunakan Kampus Kita!`;
            sendWa(payment.meta.requester_wa, msg).catch(console.error);
            await registerBackgroundTask(sendWa(payment.meta.requester_wa, msg).catch(console.error));
          }
        } else {
          // Nomor pembeli belum diketahui (LID tanpa resolusi) — serahkan ke admin,
          // jangan bocorkan LID ke pembayar.
          unlockContact = { pending: true, title: wanted.title };
          const adminWa = process.env.ADMIN_WA || process.env.SUPER_ADMIN_WA;
          if (adminWa) {
            sendWa(adminWa,
              ` *UNLOCK KONTAK TERTAHAN (LID)*\n\n` +
              `Pembayaran Rp ${serverAmount.toLocaleString("id-ID")} sudah lunas untuk buka kontak "${wanted.title}", ` +
              `tapi buyer_wa postingan masih LID (${wanted.buyer_wa}) dan belum ada nomornya di wa_state.\n` +
              `Pemohon: ${payment.meta?.requester_wa || (payment.meta?.requester_wa_diklaim ? payment.meta.requester_wa_diklaim + " (diketik sendiri, belum terverifikasi)" : "(tanpa WA)")} — order ${transactionId}.\n` +
              `Tolong tindak lanjuti manual (cari nomornya / refund).`
            ).catch(console.error);
            await registerBackgroundTask(
              sendWa(adminWa,
                ` *UNLOCK KONTAK TERTAHAN (LID)*\n\n` +
                `Pembayaran Rp ${serverAmount.toLocaleString("id-ID")} sudah lunas untuk buka kontak "${wanted.title}", ` +
                `tapi buyer_wa postingan masih LID (${wanted.buyer_wa}) dan belum ada nomornya di wa_state.\n` +
                `Pemohon: ${payment.meta?.requester_wa || (payment.meta?.requester_wa_diklaim ? payment.meta.requester_wa_diklaim + " (diketik sendiri, belum terverifikasi)" : "(tanpa WA)")} — order ${transactionId}.\n` +
                `Tolong tindak lanjuti manual (cari nomornya / refund).`
              ).catch(console.error)
            );
          }
        }
      }
    } else if (payment.meta?.wanted_id) {
      const { data: wanted } = await supa
        .from("wanted_listings")
        .update({ status: "active" })
        .eq("id", payment.meta.wanted_id)
        .select()
        .single();
      if (wanted) postWantedToGroup(wanted).catch(console.error);
      if (wanted) await registerBackgroundTask(postWantedToGroup(wanted).catch(console.error));
    } else if (payment.listing_id) {
      if (payment.type === "iklan" || payment.type === "bump") {
        const { data: listing } = await supa
          .from("listings")
          .update({ status: "active", bumped_at: new Date().toISOString() })
          .eq("id", payment.listing_id)
          .select()
          .single();
        if (listing && payment.type === "iklan") {
          const settings = await getSettings().catch(() => null);
          await registerBackgroundTask(
            Promise.allSettled([
              notifyAdminNewListing(listing),
              postToGroup(listing, settings?.admin),
              // Notifikasi peramban ke semua pelanggan. Jalur ini yang dilewati
              // iklan berbayar biasa, dan sebelum ini ia satu-satunya jalur
              // "iklan tayang" yang tidak mengirim push sama sekali.
              pushListingBaru(supa, listing),
              // Notifikasi subscriber kata kunci (Keyword Subscriptions) & auto-match WTB
              notifyKeywordSubscribers(supa, listing),
              notifyWantedListingMatches(supa, listing),
            ])
          );
          await autoPublishListingInstagram({
            origin: siteOriginFromRequest(req),
            listingId: listing.id,
          });
        }
      } else if (payment.type === "featured") {
        const days = payment.meta?.days || 1;
        const until = new Date(Date.now() + days * 864e5).toISOString();
        await supa
          .from("listings")
          .update({ featured: true, featured_until: until, bumped_at: new Date().toISOString() })
          .eq("id", payment.listing_id);
      } else if (payment.type === "renewal") {
        const until = new Date(Date.now() + 30 * 864e5).toISOString(); // 30 Hari
        await supa
          .from("listings")
          .update({ status: "active", expires_at: until, bumped_at: new Date().toISOString() })
          .eq("id", payment.listing_id);
      } else if (payment.type === "autobump") {
        const until = new Date(Date.now() + 7 * 864e5).toISOString(); // 7 Hari
        await supa
          .from("listings")
          .update({ auto_bump_until: until, bumped_at: new Date().toISOString() })
          .eq("id", payment.listing_id);
      } else if (payment.type === "sold_fee") {
        await supa
          .from("listings")
          .update({ status: "sold", stock: 0 })
          .eq("id", payment.listing_id);
      }

      // Notifikasi sukses ke penjual
      if (payment.listings?.seller_wa) {
        const ls = payment.listings;
        const productUrl = ls.id && ls.title
          ? `${process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id"}/produk/${buildSlug(ls.title, ls.id)}`
          : null;
        const expDate = ls.expires_at
          ? new Date(ls.expires_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
          : null;

        const typeMessages = {
          iklan: ` *Iklan Kamu Sudah Tayang!* \n\n *${ls.title}*\n${expDate ? ` Aktif hingga: *${expDate}*\n` : ""} Kode: *${ls.listing_code || "-"}*\n\nIklan sudah disebarkan ke grup WA marketplace!\n\n${productUrl ? ` ${productUrl}` : ""}`,
          bump: ` *Iklan Berhasil Disundul!*\n\n *${ls.title}* sudah naik ke atas.\n\n${productUrl ? ` ${productUrl}` : ""}`,
          renewal: ` *Iklan Diperpanjang!*\n\n *${ls.title}*\n${expDate ? ` Aktif hingga: *${expDate}*` : ""}`,
          featured: `⭐ *Featured Aktif!*\n\n *${ls.title}* sekarang tampil sebagai Featured.\n\n${productUrl ? ` ${productUrl}` : ""}`,
          autobump: ` *AutoBump Aktif!*\n\n *${ls.title}* akan otomatis disundul setiap hari.`,
        };
        const message = typeMessages[payment.type]
          || ` *Pembayaran Sukses*\n\nLayanan untuk *"${ls.title}"* sudah diaktifkan! `;

        sendWa(ls.seller_wa, message).catch(console.error);
      }
    }

    return NextResponse.json({ success: true, data: extractedData, unlock: unlockContact });

  } catch (e) {
    console.error("verify-receipt error:", e);
    console.error("[verify-receipt]", e?.stack || e);
    return NextResponse.json({ success: false, error: "Gagal memproses struk. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
