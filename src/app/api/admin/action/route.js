import { jawabGalat } from "@/lib/jawabGalat";
import { iklanKadaluarsa, turunkanKadaluarsa } from "@/lib/kadaluarsa";
import { NextResponse } from "next/server";
import { getAdminSession, isAdmin } from "@/lib/auth";
import { getAdminActor } from "@/lib/admin-access";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { formatWa } from "@/lib/constants";
import { getSettings, invalidateSettingsCache } from "@/lib/settings";
import { normalizeShortLinks } from "@/lib/shortLinks";
import { normalizePromoSlides } from "@/lib/bannerSlides";
import { approveWantedContactUnlock, updateAdminPayment } from "@/lib/admin-finance-actions";
import { notifyAdminNewListing, notifySellerListingLive, postToGroup, resolveWhatsAppChannelJid, sendWa } from "@/lib/fonnte";
import { pushListingBaru } from "@/lib/webpush";
import { logError } from "@/lib/logError";
import { registerBackgroundTask } from "@/lib/backgroundTasks";
import {
  autoPublishMadingInstagram,
  publishQueuedMadingInstagram,
  queueMadingInstagram,
  siteOriginFromRequest,
} from "@/lib/madingInstagram";
import {
  autoPublishListingInstagram,
  publishQueuedListingInstagram,
  queueListingInstagram,
} from "@/lib/listingInstagram";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Field listing yang boleh diubah admin lewat update_listing
const LISTING_FIELDS = [
  "seller_name",
  "seller_wa",
  "title",
  "description",
  "price",
  "stock",
  "category",
  "type",
  "image_url",
  "status",
  "featured",
  "featured_until",
  "bumped_at",
  "expires_at",
  "views",
  "campus",
  "area",
];

// PERIOD_MS: fallback untuk bulk activate (single activate membaca dari settings secara langsung)
const PERIOD_MS = 14 * 864e5;

const LISTING_STATUSES = ["pending", "active", "expired", "sold", "suspended"];

function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// POST /api/admin/action  { action, ... }
export async function POST(req) {
  const actor = await getAdminActor();
  if (!(await isAdmin()) && !actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { action, id, wa } = body;
    const supa = getAdminClient();
    const adminSession = await getAdminSession();
    const adminActorId = actor?.userId || adminSession?.sub || process.env.SUPERADMIN_AUTH_USER_ID || null;
    // Info tambahan (mis. peringatan broadcast gagal) yang ikut dikirim ke UI admin
    let warning = null;

    switch (action) {
      case "post_meta": {
        const { listing } = body;
        if (!listing || !listing.id) throw new Error("Iklan tidak ditemukan");
        await queueListingInstagram(listing.id, { supa });
        const [result] = await publishQueuedListingInstagram({
          origin: siteOriginFromRequest(req),
          listingId: listing.id,
          limit: 1,
        });
        if (!result || result.status !== "published") {
          return NextResponse.json(
            { error: result?.error || "Instagram katalog belum menerima iklan." },
            { status: 502 },
          );
        }
        warning = "Iklan berhasil diterbitkan ke @katalogusupolmed.";
        break;
      }
      // ── Listing: aksi cepat ────────────────────────────────────────────
      case "activate": {
        // Fetch listing info before updating for WA notification
        const { data: listingInfo } = await supa
          .from("listings")
          .select("seller_wa, seller_name, title, id, price, stock, category, description")
          .eq("id", id)
          .maybeSingle();

        // Aktifkan + perpanjang masa tayang + catat audit moderasi
        const settings = await getSettings().catch(() => null);
        const days = Math.max(1, Number(settings?.pricing?.listingDays) || 14);
        await supa
          .from("listings")
          .update({
            status: "active",
            moderation_reason: "Disetujui manual oleh admin/moderator",
            moderated_at: new Date().toISOString(),
            moderated_by: "admin",
            expires_at: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString(),
          })
          .eq("id", id);

        // Broadcast to WA Group / Channel & Notifikasi saat admin aktifkan manual
        if (listingInfo) {
          const activateSettings = await getSettings().catch(() => null);
          // Push peramban ke semua pelanggan (bukan cuma pelanggan kategori).
          await registerBackgroundTask(pushListingBaru(supa, { ...listingInfo, id }).catch(() => {}));

          if (activateSettings?.admin?.broadcastToWa !== false) {
            const [groupRes] = await Promise.allSettled([
              postToGroup(listingInfo, activateSettings?.admin),
            ]);
            const broadcast =
              groupRes.status === "fulfilled"
                ? groupRes.value
                : { ok: false, error: groupRes.reason?.message };
            if (!broadcast?.ok) {
              console.error("[activate] Broadcast grup gagal:", JSON.stringify(broadcast));
              warning = broadcast?.skipped
                ? "Iklan aktif, tetapi tujuan katalog belum dikonfigurasi. Atur grup atau saluran di Pengaturan Admin."
                : `Iklan aktif, tapi pengiriman katalog ke grup/saluran gagal: ${broadcast?.error || broadcast?.data?.reason || "cek log server"}.`;
            }
          }

          if (activateSettings?.admin?.broadcastToInstagram !== false) {
            await autoPublishListingInstagram({
              origin: siteOriginFromRequest(req),
              listingId: id,
            }).catch((e) => console.error("[activate] autoPublishListingInstagram error:", e?.message || e));
          }

          if (activateSettings?.admin?.notifySellerOnPublish !== false && listingInfo.seller_wa) {
            await notifySellerListingLive(listingInfo).catch((e) =>
              console.error("[activate] notifySellerListingLive error:", e?.message || e)
            );
          }
        }
        break;
      }
      case "reject": {
        const rejectReason = body.reason?.trim() || "Iklan tidak memenuhi pedoman komunitas kampus.";
        await supa
          .from("listings")
          .update({
            status: "rejected",
            moderation_reason: rejectReason,
            moderated_at: new Date().toISOString(),
            moderated_by: "admin",
          })
          .eq("id", id);
        break;
      }
      case "suspend":
        await supa
          .from("listings")
          .update({
            status: "suspended",
            moderation_reason: body.reason?.trim() || "Ditangguhkan oleh admin",
            moderated_at: new Date().toISOString(),
            moderated_by: "admin",
          })
          .eq("id", id);
        break;
      case "delete":
        // Soft-hide: Jangan menghapus data pengguna secara permanen
        await supa
          .from("listings")
          .update({
            status: "hidden",
            moderation_reason: body.reason?.trim() || "Dihapus/disembunyikan oleh admin",
            moderated_at: new Date().toISOString(),
            moderated_by: "admin",
          })
          .eq("id", id);
        break;

      // ── Listing: aksi massal (bulk) ─────────────────────────────────────
      case "bulk": {
        const ids = Array.isArray(body.ids) ? body.ids : [];
        if (ids.length === 0) {
          return NextResponse.json({ error: "Tidak ada item dipilih" }, { status: 400 });
        }
        if (body.op === "activate") {
          const bulkSettings = await getSettings().catch(() => null);
          const bulkDays = Math.max(1, Number(bulkSettings?.pricing?.listingDays) || 14);
          await supa
            .from("listings")
            .update({
              status: "active",
              expires_at: new Date(Date.now() + bulkDays * 864e5).toISOString(),
            })
            .in("id", ids);
          await Promise.allSettled(ids.map((listingId) =>
            queueListingInstagram(listingId, { supa })
          ));
          await publishQueuedListingInstagram({
            origin: siteOriginFromRequest(req),
            limit: 3,
          }).catch(() => []);
        } else if (body.op === "suspend") {
          await supa.from("listings").update({ status: "suspended" }).in("id", ids);
        } else if (body.op === "delete") {
          await supa.from("listings").delete().in("id", ids);
        } else {
          return NextResponse.json({ error: "Operasi bulk tidak dikenal" }, { status: 400 });
        }
        break;
      }
      case "feature": {
        const days = Math.max(1, Number(body.days) || 7);
        await supa
          .from("listings")
          .update({
            featured: true,
            featured_until: new Date(Date.now() + days * 864e5).toISOString(),
          })
          .eq("id", id);
        break;
      }
      case "unfeature":
        await supa
          .from("listings")
          .update({ featured: false, featured_until: null })
          .eq("id", id);
        break;
      // ── Iklan kadaluarsa ───────────────────────────────────────────────
      // Dua aksi, sengaja dipisah: yang pertama hanya MELIHAT, yang kedua
      // mengubah. Penurunan pertama menyangkut dua bulan tunggakan sekaligus,
      // dan tombol yang langsung mengeksekusi tanpa memperlihatkan dulu apa
      // yang akan hilang adalah tombol yang ditekan orang tanpa tahu.
      case "peek_expired": {
        const { iklan, error } = await iklanKadaluarsa(supa);
        if (error) throw error;
        return NextResponse.json({
          ok: true,
          jumlah: iklan.length,
          iklan: iklan.slice(0, 10).map((l) => ({
            id: l.id, title: l.title, seller_name: l.seller_name,
            expires_at: l.expires_at,
            hari: Math.floor((Date.now() - new Date(l.expires_at)) / 864e5),
          })),
        });
      }
      case "expire_now": {
        const { diturunkan, iklan, error } = await turunkanKadaluarsa(supa, {
          batas: Number(body.batas) > 0 ? Number(body.batas) : 200,
        });
        if (error) throw error;
        // Dicatat di sini, bukan menumpang pencatatan umum di ujung rute:
        // cabang ini keluar lebih awal karena jawabannya perlu membawa daftar
        // id yang benar-benar diturunkan.
        await supa.from("admin_logs").insert({
          action: "expire_now",
          target_id: null,
          details: { diturunkan, ids: iklan.map((l) => l.id).slice(0, 50) },
        }).then(() => {}, () => {});
        warning = diturunkan
          ? `${diturunkan} iklan diturunkan ke status kadaluarsa.`
          : "Tidak ada iklan yang perlu diturunkan.";
        return NextResponse.json({ ok: true, diturunkan, iklan: iklan.map((l) => l.id), warning });
      }

      case "unexpire_now": {
        // Pembatalan yang benar-benar membatalkan.
        //
        // Aksi `activate` TIDAK bisa dipakai untuk ini. Ia menyetel ulang
        // expires_at jadi +14 hari DAN menyiarkan iklannya ke grup WhatsApp
        // sekaligus push ke seluruh pelanggan, seolah iklan baru. Membatalkan
        // dua puluh penurunan lewat jalur itu berarti dua puluh pengumuman
        // palsu dan dua puluh perpanjangan gratis yang tidak seorang pun minta.
        //
        // Yang dikembalikan di sini hanya `status`, persis kolom yang diubah
        // `expire_now`. `expires_at` tidak disentuh, jadi iklannya kembali ke
        // keadaan sebelum tombol ditekan — termasuk fakta bahwa tenggatnya
        // memang sudah lewat.
        const { data: jejak } = await supa
          .from("admin_logs")
          .select("details, created_at")
          .eq("action", "expire_now")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        const ids = jejak?.details?.ids || [];
        if (!ids.length) {
          return NextResponse.json(
            { error: "Tidak ada penurunan yang bisa dibatalkan." },
            { status: 400 }
          );
        }

        // Hanya yang MASIH `expired` yang dikembalikan: kalau penjualnya sudah
        // memperpanjang sendiri sesudahnya, pembatalan ini tidak boleh menimpa
        // keputusan itu.
        const { data: pulih, error: galatPulih } = await supa
          .from("listings")
          .update({ status: "active" })
          .in("id", ids)
          .eq("status", "expired")
          .select("id");
        if (galatPulih) throw galatPulih;

        await supa.from("admin_logs").insert({
          action: "unexpire_now",
          target_id: null,
          details: { dipulihkan: pulih?.length || 0, dari: jejak.created_at },
        }).then(() => {}, () => {});

        return NextResponse.json({
          ok: true,
          dipulihkan: pulih?.length || 0,
          warning: `${pulih?.length || 0} iklan dikembalikan ke aktif. Tenggatnya tidak diubah.`,
        });
      }

      case "bump_now":
        await supa
          .from("listings")
          .update({ bumped_at: new Date().toISOString() })
          .eq("id", id);
        break;

      // ── Listing: edit penuh ────────────────────────────────────────────
      case "update_listing": {
        const updates = {};
        for (const key of LISTING_FIELDS) {
          if (body[key] === undefined) continue;
          if (key === "price" || key === "views")
            updates[key] = Math.max(0, Math.round(Number(body[key]) || 0));
          else if (key === "stock")
            updates[key] = Math.max(0, Number(body[key]) || 0);
          else if (key === "featured") updates[key] = !!body[key];
          else if (key === "status") {
            if (LISTING_STATUSES.includes(body[key])) updates[key] = body[key];
          } else updates[key] = body[key] === "" ? null : body[key];
        }
        if (Object.keys(updates).length === 0 && !Array.isArray(body.images)) {
          return NextResponse.json({ error: "Tidak ada perubahan" }, { status: 400 });
        }
        if (Object.keys(updates).length > 0) {
          const { error } = await supa.from("listings").update(updates).eq("id", id);
          if (error) throw new Error(error.message);
        }
        // Galeri (kolom `images`) — non-fatal bila kolom belum ada
        if (Array.isArray(body.images)) {
          await supa.from("listings").update({ images: body.images }).eq("id", id);
        }
        break;
      }

      // ── Blacklist ──────────────────────────────────────────────────────
      case "blacklist": {
        const normalizedWa = formatWa(wa);
        await supa.from("blacklist").upsert(
          { wa: normalizedWa, reason: body.reason || null },
          { onConflict: "wa" }
        );
        // Suspend semua listing dari nomor ini (kedua format)
        await supa.from("listings").update({ status: "suspended" }).eq("seller_wa", normalizedWa);
        break;
      }
      case "unblacklist":
        await supa.from("blacklist").delete().eq("id", id);
        break;

      // ── Verifikasi Mahasiswa (Centang Biru) ─────────────────────────────
      case "approve_student": {
        const normalizedWa = formatWa(wa) || wa;
        await supa.from("seller_profiles").update({
          student_verified: true,
          student_verification_status: "verified",
          student_verified_at: new Date().toISOString(),
        }).eq("wa", normalizedWa);
        break;
      }
      case "reject_student": {
        const normalizedWa = formatWa(wa) || wa;
        await supa.from("seller_profiles").update({
          student_verified: false,
          student_verification_status: "rejected",
        }).eq("wa", normalizedWa);
        break;
      }

      // ── Laporan ────────────────────────────────────────────────────────
      case "resolve_report":
        await supa.from("reports").update({ status: "resolved" }).eq("id", id);
        break;
      case "delete_report":
        await supa.from("reports").delete().eq("id", id);
        break;

      // ── Rating ─────────────────────────────────────────────────────────
      case "delete_rating":
        await supa.from("seller_ratings").delete().eq("id", id);
        break;

      // ── wanted_listings ────────────────────────────────────────────────
      case "resolve_wanted":
        await supa.from("wanted_listings").update({ status: "resolved" }).eq("id", id);
        break;
      case "delete_wanted":
        await supa.from("wanted_listings").delete().eq("id", id);
        break;

      // ── Transaksi / payment ────────────────────────────────────────────
      case "update_payment": {
        const result = await updateAdminPayment({
          supa,
          paymentId: id,
          status: body.status,
          actorId: adminActorId,
          request: req,
        });
        if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status || 400 });
        warning = result.warning || warning;
        break;
      }
      case "delete_payment":
        await supa.from("payments").delete().eq("id", id);
        break;

      case "approve_unlock_manual": {
        const result = await approveWantedContactUnlock({
          supa,
          paymentId: body.payment_id,
          actorId: adminActorId,
        });
        if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status || 400 });
        warning = result.warning || warning;
        break;
      }

      // ── Kategori ───────────────────────────────────────────────────────
      case "category_upsert": {
        const name = String(body.name || "").trim();
        if (!name) return NextResponse.json({ error: "Nama wajib" }, { status: 400 });
        const row = {
          name,
          slug: slugify(body.slug || name),
          icon: body.icon || "Box",
          sort_order: Number(body.sort_order) || 0,
        };
        if (id) {
          await supa.from("categories").update(row).eq("id", id);
        } else {
          const { error } = await supa
            .from("categories")
            .upsert(row, { onConflict: "slug" });
          if (error) throw new Error(error.message);
        }
        break;
      }
      case "category_delete":
        await supa.from("categories").delete().eq("id", id);
        break;

      // ── Pengaturan situs ───────────────────────────────────────────────
      case "save_settings": {
        const { key } = body;
        let { value } = body;
        if (!key || value == null || typeof value !== "object") {
          return NextResponse.json({ error: "key/value tidak valid" }, { status: 400 });
        }
        if (key === "mading") {
          const triggers = (Array.isArray(value.instagramDmTriggers)
            ? value.instagramDmTriggers
            : String(value.instagramDmTriggers || "").split(/[\n,]+/))
            .map((item) => String(item).trim().toLowerCase())
            .filter(Boolean);
          const blockedWords = (Array.isArray(value.instagramDmBlockedWords)
            ? value.instagramDmBlockedWords
            : String(value.instagramDmBlockedWords || "").split(/[\n,]+/))
            .map((item) => String(item).trim().toLowerCase())
            .filter(Boolean);
          const minChars = Number(value.instagramDmMinChars ?? 5);
          const maxChars = Number(value.instagramDmMaxChars ?? 1000);
          const quotaPerHour = Number(value.instagramDmQuotaPerHour ?? 5);
          if (triggers.length < 1 || triggers.length > 5 ||
              triggers.some((trigger) => !/^[a-z0-9_-]{2,24}$/.test(trigger))) {
            return NextResponse.json({ error: "Gunakan 1–5 trigger Menfess, masing-masing 2–24 karakter alfanumerik." }, { status: 400 });
          }
          if (new Set(triggers).size !== triggers.length) {
            return NextResponse.json({ error: "Trigger Menfess tidak boleh duplikat." }, { status: 400 });
          }
          if (!Number.isInteger(minChars) || minChars < 5 || minChars > 200 ||
              !Number.isInteger(maxChars) || maxChars < minChars || maxChars > 1000 ||
              !Number.isInteger(quotaPerHour) || quotaPerHour < 1 || quotaPerHour > 20) {
            return NextResponse.json({ error: "Batas panjang atau kuota Menfess tidak valid." }, { status: 400 });
          }
          if (blockedWords.length > 50 || blockedWords.some((word) => word.length < 2 || word.length > 60)) {
            return NextResponse.json({ error: "Filter kata maksimal 50 kata; setiap kata harus 2–60 karakter." }, { status: 400 });
          }
          value = {
            ...value,
            instagramDmEnabled: value.instagramDmEnabled === true,
            instagramDmTriggers: [...new Set(triggers)],
            instagramDmMinChars: minChars,
            instagramDmMaxChars: maxChars,
            instagramDmQuotaPerHour: quotaPerHour,
            instagramDmBlockedWords: [...new Set(blockedWords)],
            instagramDmWelcomeMessage: String(value.instagramDmWelcomeMessage || "").trim().slice(0, 900),
            instagramDmSuccessMessage: String(value.instagramDmSuccessMessage || "").trim().slice(0, 900),
          };
        }
        if (key === "shortLinks") {
          try {
            value = normalizeShortLinks(value);
          } catch (err) {
            return NextResponse.json({ error: err.message || "Direct link tidak valid." }, { status: 400 });
          }
        }
        if (key === "promoSlides") {
          try {
            value = normalizePromoSlides(value);
          } catch (err) {
            return NextResponse.json({ error: err.message || "Slide banner tidak valid." }, { status: 400 });
          }
        }
        if (key === "admin" && Object.hasOwn(value, "channelJid")) {
          value = { ...value, channelJid: await resolveWhatsAppChannelJid(value.channelJid) };
        }
        if (key === "ai_config") {
          const { mergeSavedAiKeys } = await import("@/lib/aiConfig");
          const currentSettings = await getSettings().catch(() => ({}));
          value = mergeSavedAiKeys(currentSettings?.ai_config || {}, value);
        }
        const { error } = await supa
          .from("settings")
          .upsert(
            { key, value, updated_at: new Date().toISOString() },
            { onConflict: "key" }
          );
        if (error) throw new Error(error.message);
        invalidateSettingsCache();
        break;
      }

      case "notify_group_pricing": {
        const { pricing: np } = body;
        const pricingSettings = await getSettings().catch(() => null);
        const groupJid = pricingSettings?.admin?.groupJid;
        if (!groupJid) return NextResponse.json({ error: "groupJid belum dikonfigurasi di Pengaturan Admin" }, { status: 400 });
        const fmtRp = (n) => Number(n) > 0 ? `Rp ${Number(n).toLocaleString("id-ID")}` : "Gratis";
        const modeLabel = (() => {
          const ad = Number(np?.adBarang || 0);
          const bump = Number(np?.bump || 0);
          const ft = Number(np?.featuredPerDay || 0);
          const hasSold = (np?.soldTiers || []).some(t => t.pct > 0 || t.flat > 0);
          if (ad === 0 && bump === 0 && ft === 0 && !hasSold) return "Gratis Semua";
          if (ad === 0 && hasSold) return "Jual Dulu (Komisi)";
          if (ad === 0 && !hasSold && (bump > 0 || ft > 0)) return "Freemium";
          return "Sewa Lapak";
        })();
        const msg =
          ` *Pembaruan Tarif Marketplace*\n\n` +
          `Mode: *${modeLabel}*\n\n` +
          ` Pasang iklan: *${fmtRp(np?.adBarang)}*\n` +
          ` Bump/sundul: *${fmtRp(np?.bump)}*\n` +
          `⭐ Featured/hari: *${fmtRp(np?.featuredPerDay)}*\n` +
          `⏳ Durasi iklan: *${np?.listingDays || 14} hari*\n\n` +
          `_Tarif berlaku sekarang. Ketik MENU untuk info lanjut._`;
        await sendWa(groupJid, msg);
        break;
      }

      case "pause_bot": {
        const normalizedWa = formatWa(wa);
        if (!normalizedWa) return NextResponse.json({ error: "WA wajib" }, { status: 400 });
        const settings = await getSettings().catch(() => null);
        let currentPaused = settings?.bot?.paused_users || [];
        if (!currentPaused.includes(normalizedWa)) {
          currentPaused = [...currentPaused, normalizedWa];
          await supa.from("settings").update({ value: { paused_users: currentPaused } }).eq("key", "bot");
          await sendWa(normalizedWa, "⏸ Bot Anda telah di-pause sementara oleh Admin. Hubungi admin jika ada pertanyaan.");
        }
        break;
      }

      case "unpause_bot": {
        const normalizedWa = formatWa(wa);
        if (!normalizedWa) return NextResponse.json({ error: "WA wajib" }, { status: 400 });
        const settings = await getSettings().catch(() => null);
        let currentPaused = settings?.bot?.paused_users || [];
        if (currentPaused.includes(normalizedWa)) {
          currentPaused = currentPaused.filter((p) => p !== normalizedWa);
          await supa.from("settings").update({ value: { paused_users: currentPaused } }).eq("key", "bot");
          await sendWa(normalizedWa, " Bot telah diaktifkan kembali oleh Admin. Anda sekarang dapat menggunakan fitur otomatis bot lagi!");
        }
        break;
      }

      // ── Profil Penjual ──────────────────────────────────────────────────
      case "update_seller_profile": {
        const normalizedWa = formatWa(wa);
        if (!normalizedWa) return NextResponse.json({ error: "WA wajib" }, { status: 400 });
        const payload = { wa: normalizedWa, name: body.name || "Penjual", bio: body.bio || null };
        if (body.trusted_seller !== undefined) {
          payload.trusted_seller = !!body.trusted_seller;
        }

        const { error } = await supa.from("seller_profiles").upsert(
          payload,
          { onConflict: "wa" }
        );
        if (error) throw new Error(error.message);

        // update nama di seluruh iklan berjalan milik penjual ini
        if (body.name) {
          await supa.from("listings").update({ seller_name: body.name }).eq("seller_wa", normalizedWa);
        }
        break;
      }

      case "set_distributor": {
        const normalizedWa = formatWa(wa);
        if (!normalizedWa) return NextResponse.json({ error: "WA wajib" }, { status: 400 });
        const { error } = await supa.from("seller_profiles").upsert(
          { wa: normalizedWa, distributor: !!body.distributor },
          { onConflict: "wa" }
        );
        if (error) throw new Error(error.message);
        break;
      }

      case "set_distributor_categories": {
        const normalizedWa = formatWa(wa);
        if (!normalizedWa) return NextResponse.json({ error: "WA wajib" }, { status: 400 });
        
        await supa.from("distributor_categories").delete().eq("seller_wa", normalizedWa);
        
        if (body.categories && body.categories.length > 0) {
          const insertData = body.categories.map(c => ({ seller_wa: normalizedWa, category: c }));
          const { error } = await supa.from("distributor_categories").insert(insertData);
          if (error) throw new Error(error.message);
        }
        break;
      }

      // ── Toko penjual (/toko/[slug]) ────────────────────────────────────
      // Buka/tutup toko. "Tutup" tidak menghapus apa pun — halamannya tetap ada
      // dan tetap bisa dibuka, hanya menyatakan tokonya sedang tidak melayani.
      case "set_store_open": {
        const normalizedWa = formatWa(wa);
        if (!normalizedWa) return NextResponse.json({ error: "WA wajib" }, { status: 400 });
        const { error } = await supa
          .from("seller_profiles")
          .update({ store_open: !!body.open, store_updated_at: new Date().toISOString() })
          .eq("wa", normalizedWa);
        // Kolom store_* datang dari migration_storefront.sql yang dijalankan
        // manual. Kalau belum, katakan itu — bukan "gagal menyimpan" yang bikin
        // admin mengira datanya rusak.
        if (error) throw new Error(`${error.message} — jalankan supabase/migration_storefront.sql dulu bila kolom toko belum ada.`);
        break;
      }

      // Cabut alamat publik toko. Isinya (nama, logo, iklan) tidak disentuh:
      // yang dicabut cuma slug-nya, jadi penjual bisa memilih alamat lain dan
      // tidak ada satu pun iklannya yang ikut hilang.
      case "clear_store_slug": {
        const normalizedWa = formatWa(wa);
        if (!normalizedWa) return NextResponse.json({ error: "WA wajib" }, { status: 400 });
        const { error } = await supa
          .from("seller_profiles")
          .update({ slug: null, store_updated_at: new Date().toISOString() })
          .eq("wa", normalizedWa);
        if (error) throw new Error(`${error.message} — jalankan supabase/migration_storefront.sql dulu bila kolom toko belum ada.`);
        break;
      }

      /*
       * Aktifkan / tolak toko.
       *
       * Sejak "punya toko = iklan gratis", mengaktifkan toko bukan urusan
       * tampilan — ia memberi penjual iklan tanpa biaya. Karena itu keputusan
       * ini punya tombolnya sendiri, bukan efek samping dari menyunting profil.
       *
       * Penjualnya dikabari lewat WhatsApp pada dua-duanya. Ditolak tanpa alasan
       * membuat orang mengajukan lagi hal yang sama persis; alasannya ikut
       * dikirim supaya ada yang bisa diperbaiki.
       */
      case "toko_setujui":
      case "toko_tolak": {
        const normalizedWa = formatWa(wa);
        if (!normalizedWa) return NextResponse.json({ error: "WA wajib" }, { status: 400 });

        const setuju = action === "toko_setujui";
        const catatan = String(body.catatan || "").trim().slice(0, 300);

        const { data: profil } = await supa
          .from("seller_profiles")
          .select("wa, name, slug, store_name")
          .eq("wa", normalizedWa)
          .maybeSingle();
        if (!profil) return NextResponse.json({ error: "Penjual tidak ditemukan" }, { status: 404 });
        if (setuju && !profil.slug) {
          return NextResponse.json({ error: "Toko ini belum punya alamat (slug), belum bisa diaktifkan." }, { status: 400 });
        }

        const { error } = await supa
          .from("seller_profiles")
          .update(
            setuju
              ? { store_status: "aktif", store_approved_at: new Date().toISOString(), store_reject_note: null }
              : { store_status: "ditolak", store_reject_note: catatan || null }
          )
          .eq("wa", normalizedWa);
        if (error) {
          const belumMigrasi = /store_status|column .* does not exist|schema cache/i.test(error.message || "");
          throw new Error(belumMigrasi
            ? "Kolom persetujuan toko belum ada — jalankan migrasi BAGIAN 26 dulu."
            : error.message);
        }

        const nama = profil.store_name || profil.name || "Tokomu";
        const alamat = `${(process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim()}/toko/${profil.slug}`;
        await registerBackgroundTask(
          sendWa(
            normalizedWa,
            setuju
              ? ` *Toko kamu sudah aktif!*\n\n` +
                `*${nama}* sekarang bisa dibuka siapa saja di:\n${alamat}\n\n` +
                `Mulai sekarang semua iklan yang kamu pasang *tayang gratis*, tanpa biaya tayang. ` +
                `Bagikan alamat tokomu ke pembeli ya! `
              : ` *Pengajuan toko belum bisa disetujui*\n\n` +
                `Toko *${nama}* belum kami aktifkan.\n` +
                (catatan ? `\nAlasannya: _${catatan}_\n` : "") +
                `\nPerbaiki dulu di ${(process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim()}/dashboard/toko, ` +
                `lalu ajukan lagi. Kami akan meninjaunya kembali.`,
            null,
            null,
            { jenis: setuju ? "toko_aktif" : "toko_ditolak" }
          ).catch(() => {})
        );

        break;
      }

      // ── Blogs ───────────────────────────────────────────────────────────
      case "delete_blog":
        await supa.from("blogs").delete().eq("id", id);
        break;

      // Artikel tulisan penjual: setujui / tolak.
      //
      // Bentuknya sengaja dibuat kembar dengan toko_setujui / toko_tolak di
      // atas — dua alur persetujuan yang berperilaku berbeda hanya karena
      // ditulis pada hari yang berbeda adalah cara paling mudah membuat admin
      // salah menebak apa yang akan terjadi saat menekan tombol.
      case "blog_setujui":
      case "blog_tolak": {
        const setuju = action === "blog_setujui";
        const catatan = String(body.catatan || "").trim().slice(0, 300);

        const { data: artikel } = await supa
          .from("blogs")
          .select("id, title, slug, status, author, author_wa")
          .eq("id", id)
          .maybeSingle();
        if (!artikel) return NextResponse.json({ error: "Artikel tidak ditemukan" }, { status: 404 });

        const { error } = await supa
          .from("blogs")
          .update(
            setuju
              ? { status: "published", reviewed_at: new Date().toISOString(), reject_note: null }
              : { status: "ditolak", reviewed_at: new Date().toISOString(), reject_note: catatan || null }
          )
          .eq("id", id);
        if (error) {
          const belumMigrasi = /reject_note|reviewed_at|blogs_status_check|column .* does not exist|schema cache/i.test(error.message || "");
          throw new Error(belumMigrasi
            ? "Kolom persetujuan artikel belum ada — jalankan migrasi BAGIAN 29 dulu."
            : error.message);
        }

        // Penulis admin (author_wa NULL) tidak punya siapa pun untuk dikabari.
        if (artikel.author_wa) {
          const dasar = (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim();
          await registerBackgroundTask(
            sendWa(
              artikel.author_wa,
              setuju
                ? ` *Artikelmu sudah terbit!*\n\n` +
                  `*${artikel.title}*\n\n` +
                  `Sudah bisa dibaca siapa saja di:\n${dasar}/blog/${artikel.slug}\n\n` +
                  `Terima kasih sudah menulis `
                : ` *Artikelmu belum bisa diterbitkan*\n\n` +
                  `*${artikel.title}*\n` +
                  (catatan ? `\nCatatan admin: _${catatan}_\n` : "") +
                  `\nPerbaiki lewat ${dasar}/dashboard (tab Blog), lalu kirim lagi. ` +
                  `Tulisannya tidak hilang, masih tersimpan sebagai draf.`,
              null,
              null,
              { jenis: setuju ? "blog_terbit" : "blog_ditolak" }
            ).catch(() => {})
          );
        }
        break;
      }

      // Badge penulis: pemisah antara "langsung terbit" dan "antre dulu".
      //
      // Bukan lencana kosmetik. Memberikannya berarti tulisan orang itu tayang
      // di situs ini tanpa dibaca siapa pun lebih dulu, jadi ia dicatat dengan
      // waktunya dan dikabarkan ke penerimanya — supaya tidak ada yang punya
      // hak terbit-langsung tanpa tahu ia memilikinya.
      case "set_blog_badge": {
        const normalizedWa = formatWa(wa);
        if (!normalizedWa) return NextResponse.json({ error: "WA wajib" }, { status: 400 });
        const beri = body.value === true || body.value === "true";

        const { data: profil } = await supa
          .from("seller_profiles")
          .select("wa, name, blog_badge")
          .eq("wa", normalizedWa)
          .maybeSingle();

        const nowIso = new Date().toISOString();
        let error;
        if (!profil) {
          if (!beri) return NextResponse.json({ error: "Penjual tidak ditemukan" }, { status: 404 });
          ({ error } = await supa.from("seller_profiles").insert({
            wa: normalizedWa,
            name: (typeof body.name === "string" && body.name.trim()) ? body.name.trim().slice(0, 60) : "Penulis Terverifikasi",
            blog_badge: true,
            blog_badge_at: nowIso,
          }));
        } else {
          ({ error } = await supa
            .from("seller_profiles")
            .update({ blog_badge: beri, blog_badge_at: beri ? nowIso : null })
            .eq("wa", normalizedWa));
        }
        if (error) {
          const belumMigrasi = /blog_badge|column .* does not exist|schema cache/i.test(error.message || "");
          throw new Error(belumMigrasi
            ? "Kolom badge penulis belum ada — jalankan migrasi BAGIAN 29 dulu."
            : error.message);
        }

        // Hanya kabari kalau nilainya benar-benar berubah — menekan tombol dua
        // kali tidak boleh mengirim dua pesan yang sama ke orangnya.
        if (profil?.blog_badge !== beri) {
          const dasar = (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim();
          await registerBackgroundTask(
            sendWa(
              normalizedWa,
              beri
                ? ` *Kamu dapat badge Penulis!*\n\n` +
                  `Mulai sekarang artikel yang kamu kirim *langsung terbit* di ${dasar}/blog, tanpa antre persetujuan.\n\n` +
                  `Tulis lewat ${dasar}/dashboard, tab *Blog*. Dipercaya bukan berarti bebas: tulisan yang menyesatkan atau menyalin punya orang tetap bisa diturunkan.`
                : ` *Badge Penulis dinonaktifkan*\n\n` +
                  `Artikel yang kamu kirim setelah ini akan ditinjau admin dulu sebelum terbit, seperti sedia kala. ` +
                  `Artikel yang sudah tayang tidak diturunkan.`,
              null,
              null,
              { jenis: beri ? "blog_badge_diberi" : "blog_badge_dicabut" }
            ).catch(() => {})
          );
        }
        break;
      }

      // ── Sponsored listing ──────────────────────────────────────────────
      case "set_sponsored": {
        const days = Number(body.days) || 0;
        await supa
          .from("listings")
          .update({ sponsored_until: days > 0 ? new Date(Date.now() + days * 864e5).toISOString() : null })
          .eq("id", id);
        break;
      }

      // ── Reset PIN / OTP penjual ────────────────────────────────────────
      case "reset_pin": {
        const normalizedWa = formatWa(wa);
        if (!normalizedWa) return NextResponse.json({ error: "WA wajib" }, { status: 400 });
        await supa.from("otps").delete().eq("wa", normalizedWa);
        break;
      }

      // ── Award free bumps ke penjual ────────────────────────────────────
      case "award_bumps": {
        const normalizedWa = formatWa(wa);
        const bumpsToAdd = Math.max(1, Number(body.count) || 1);
        if (!normalizedWa) return NextResponse.json({ error: "WA wajib" }, { status: 400 });
        const { data: sp } = await supa.from("seller_profiles").select("free_bumps").eq("wa", normalizedWa).maybeSingle();
        const current = sp?.free_bumps || 0;
        await supa.from("seller_profiles").upsert(
          { wa: normalizedWa, free_bumps: current + bumpsToAdd },
          { onConflict: "wa" }
        );
        break;
      }

      // ── Hapus group post ───────────────────────────────────────────────
      case "delete_group_post":
        await supa.from("group_posts").delete().eq("id", id);
        break;

      // ── Hapus subscription ─────────────────────────────────────────────
      case "delete_subscription": {
        const tbl = body.type === "push" ? "push_subscriptions" : "category_subscriptions";
        await supa.from(tbl).delete().eq("id", id);
        break;
      }

      // ── Hide/unhide rating ─────────────────────────────────────────────
      case "hide_rating":
        await supa.from("seller_ratings").update({ hidden: true }).eq("id", id);
        break;
      case "show_rating":
        await supa.from("seller_ratings").update({ hidden: false }).eq("id", id);
        break;

      // ── Referral: award bumps manual via referrals table ──────────────
      case "resolve_referral":
        await supa.from("referrals").update({ status: "rewarded" }).eq("id", id);
        break;

      // ── Permintaan Ubah Profil ─────────────────────────────────────────
      case "approve_profile_change": {
        const { data: req, error: reqErr } = await supa
          .from("profile_change_requests")
          .select("*")
          .eq("id", id)
          .single();
        if (reqErr || !req) return NextResponse.json({ error: "Request tidak ditemukan" }, { status: 404 });
        if (req.status !== "pending") return NextResponse.json({ error: "Request sudah diproses" }, { status: 400 });

        // Update profil penjual
        await supa
          .from("seller_profiles")
          .upsert({ wa: req.seller_wa, [req.field]: req.requested_value }, { onConflict: "wa" });

        // Jika nama berubah, update semua iklan aktif
        if (req.field === "name") {
          await supa
            .from("listings")
            .update({ seller_name: req.requested_value })
            .eq("seller_wa", req.seller_wa)
            .in("status", ["active", "pending"]);
        }

        // Tandai request sebagai approved
        await supa
          .from("profile_change_requests")
          .update({ status: "approved", reviewed_at: new Date().toISOString(), review_note: body.note || null })
          .eq("id", id);

        // Notifikasi penjual via WA
        const fieldLabel = req.field === "name" ? "nama" : "bio";
        await sendWa(req.seller_wa, ` *Permintaan perubahan ${fieldLabel} profil Anda disetujui!*\n\n${req.field === "name" ? ` Nama baru: *${req.requested_value}*` : ` Bio baru telah diperbarui.`}\n\nPerubahan sudah berlaku di profil publik Anda.`).catch(() => {});
        break;
      }

      case "reject_profile_change": {
        const { data: reqR, error: reqRErr } = await supa
          .from("profile_change_requests")
          .select("*")
          .eq("id", id)
          .single();
        if (reqRErr || !reqR) return NextResponse.json({ error: "Request tidak ditemukan" }, { status: 404 });
        if (reqR.status !== "pending") return NextResponse.json({ error: "Request sudah diproses" }, { status: 400 });

        await supa
          .from("profile_change_requests")
          .update({ status: "rejected", reviewed_at: new Date().toISOString(), review_note: body.note || null })
          .eq("id", id);

        const fieldLabelR = reqR.field === "name" ? "nama" : "bio";
        const noteMsg = body.note ? `\n\nAlasan: _${body.note}_` : "";
        await sendWa(reqR.seller_wa, ` *Permintaan perubahan ${fieldLabelR} profil Anda ditolak.*${noteMsg}\n\nHubungi admin jika ada pertanyaan.`).catch(() => {});
        break;
      }

      // ── Distributor ────────────────────────────────────────────────────────
      // `set_distributor` dan `set_distributor_categories` DULU ditulis dua kali
      // dalam switch yang sama — salinan di sini tidak pernah dijalankan, karena
      // JavaScript berhenti di case pertama yang cocok (keduanya ada di atas,
      // sebelum bagian Blogs). Salinan mati itu dihapus; yang berlaku tetap yang
      // pertama, dan kebetulan justru yang lebih ketat: ia melempar galat kalau
      // penyimpanan gagal, sementara salinan ini menelannya diam-diam.

      // ── Tawaran Biaya Iklan ────────────────────────────────────────────────
      case "approve_fee_offer": {
        const { data: fl } = await supa.from("listings").select("id, title, seller_wa, fee_offer").eq("id", id).single();
        if (!fl) return NextResponse.json({ error: "Listing tidak ditemukan" }, { status: 404 });
        const newFee = Number(fl.fee_offer || 0);
        await supa.from("listings").update({ fee_offer_status: "approved" }).eq("id", id);
        await supa.from("payments").update({ amount: newFee }).eq("listing_id", id).eq("status", "pending");
        if (newFee === 0) {
          const expiresAt = new Date(Date.now() + 14 * 864e5).toISOString();
          await supa.from("listings").update({ status: "active", expires_at: expiresAt }).eq("id", id);
          await supa.from("payments").update({ status: "paid" }).eq("listing_id", id).eq("status", "pending");
          await sendWa(fl.seller_wa, ` *Admin menyetujui tawaranmu!*\n\n *${fl.title}*\n Biaya digratiskan. Iklanmu langsung aktif! `).catch(() => {});
          await autoPublishListingInstagram({
            origin: siteOriginFromRequest(req),
            listingId: id,
          });
        } else {
          const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id";
          await sendWa(fl.seller_wa,
            ` *Admin menyetujui tawaranmu!*\n\n *${fl.title}*\n Biaya baru: *Rp ${newFee.toLocaleString("id-ID")}*\n\nKirim struk setelah transfer ke sini.`,
            `${baseUrl}/qris.png`
          ).catch(() => {});
        }
        break;
      }

      case "reject_fee_offer": {
        const { data: flr } = await supa.from("listings").select("id, title, seller_wa").eq("id", id).single();
        if (!flr) return NextResponse.json({ error: "Listing tidak ditemukan" }, { status: 404 });
        const { data: pmtR } = await supa.from("payments").select("amount").eq("listing_id", id).eq("status", "pending").maybeSingle();
        await supa.from("listings").update({ fee_offer: null, fee_offer_status: "rejected" }).eq("id", id);
        const noteMsg = body.note ? `\n\nAlasan: _${body.note}_` : "";
        await sendWa(flr.seller_wa,
          ` *Tawaran biaya tidak disetujui.*${noteMsg}\n\n *${flr.title}*\n Biaya tetap: *Rp ${Number(pmtR?.amount || 0).toLocaleString("id-ID")}*\n\nSilakan bayar sesuai tagihan awal.`
        ).catch(() => {});
        break;
      }

      // ── Moderasi Menfess (Mading) ───────────────────────────────────────────
      case "queue_listing_instagram": {
        const queued = await queueListingInstagram(id, { supa });
        warning = queued.alreadyPublished
          ? "Iklan ini sudah terbit di @katalogusupolmed."
          : "Iklan masuk antrean @katalogusupolmed.";
        break;
      }

      case "publish_listing_instagram": {
        await queueListingInstagram(id, { supa });
        const [result] = await publishQueuedListingInstagram({
          origin: siteOriginFromRequest(req),
          listingId: id,
          limit: 1,
        });
        if (!result || result.status !== "published") {
          return NextResponse.json(
            { error: result?.error || "Instagram katalog belum menerima iklan." },
            { status: 502 },
          );
        }
        warning = "Iklan berhasil diterbitkan ke @katalogusupolmed.";
        break;
      }

      case "queue_mading_instagram": {
        const queued = await queueMadingInstagram(id, { supa });
        warning = queued.alreadyPublished
          ? "Menfess ini sudah terbit di @usupolmedmenfess."
          : "Menfess masuk antrean @usupolmedmenfess.";
        break;
      }

      case "publish_mading_instagram": {
        const { data: post } = await supa
          .from("mading_posts")
          .select("id, status, instagram_status")
          .eq("id", id)
          .maybeSingle();
        if (!post) return NextResponse.json({ error: "Postingan Menfess tidak ditemukan" }, { status: 404 });
        if (post.status !== "active") return NextResponse.json({ error: "Aktifkan Menfess sebelum menerbitkannya ke Instagram." }, { status: 400 });
        if (post.instagram_status === "published") return NextResponse.json({ error: "Menfess ini sudah terbit di Instagram." }, { status: 400 });

        await queueMadingInstagram(id, { supa });

        const [result] = await publishQueuedMadingInstagram({
          origin: siteOriginFromRequest(req),
          postId: id,
          limit: 1,
        });
        if (!result || result.status !== "published") {
          return NextResponse.json({ error: result?.error || "Instagram belum menerima postingan. Cek konfigurasi Meta lalu coba lagi." }, { status: 502 });
        }
        warning = "Menfess berhasil diterbitkan ke Instagram.";
        break;
      }

      case "toggle_mading_status": {
        const { data: currentPost } = await supa
          .from("mading_posts")
          .select("id, status")
          .eq("id", id)
          .single();
        if (!currentPost) return NextResponse.json({ error: "Postingan Menfess tidak ditemukan" }, { status: 404 });
        const nextStatus = body.status || (currentPost.status === "active" ? "hidden" : "active");
        const { error: upErr } = await supa
          .from("mading_posts")
          .update({ status: nextStatus })
          .eq("id", id);
        if (upErr) return jawabGalat(upErr);
        if (nextStatus === "active") {
          await autoPublishMadingInstagram({
            origin: siteOriginFromRequest(req),
            postId: id,
          });
        }
        break;
      }

      case "delete_mading_post": {
        const { error: delErr } = await supa
          .from("mading_posts")
          .delete()
          .eq("id", id);
        if (delErr) return jawabGalat(delErr);
        break;
      }

      // ── Moderasi Cari Teman (Chat Room) ────────────────────────────────────
      case "close_chat_room": {
        const { error: closeErr } = await supa
          .from("chat_rooms")
          .update({ status: "closed", updated_at: new Date().toISOString() })
          .eq("id", id);
        if (closeErr) return jawabGalat(closeErr);
        break;
      }

      default:
        return NextResponse.json({ error: "Aksi tidak dikenal" }, { status: 400 });
    }

    // Audit trail — non-blocking
    await registerBackgroundTask(
      (async () => {
        try {
          await supa.from("admin_logs").insert({
            action,
            target_id: id ? String(id) : (wa ? String(wa) : null),
            details: Object.fromEntries(
              Object.entries(body).filter(([k]) => !["action", "id", "wa", "password"].includes(k))
            ),
          });
        } catch (_) {}
      })()
    );

    return NextResponse.json(warning ? { ok: true, warning } : { ok: true });
  } catch (e) {
    await registerBackgroundTask(logError("/api/admin/action", e).catch(() => {}));
    return jawabGalat(e);
  }
}
