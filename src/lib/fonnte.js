// Integrasi gateway WhatsApp Baileys. Pengiriman gagal dikembalikan sebagai
// hasil terstruktur; pemanggil memutuskan cara menampilkan kegagalannya.

import { AsyncLocalStorage } from "async_hooks";
import { buildSlug } from "@/lib/slug";
import { formatWaForBaileys, formatWa } from "@/lib/constants";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { tokenBotUtama } from "@/lib/botTokens";

// ── Balasan lewat perangkat yang menerima ────────────────────────────────────
// Situs cuma menembak SATU alamat bot (bot pertama), tapi pesan pelanggan bisa
// masuk lewat NOMOR bot kedua. Webhook menandai asal perangkatnya di konteks
// async ini; send() di bawah membaca tandanya dan menitipkan `perangkat` pada
// /send bot pertama — yang meneruskannya ke perangkat kedua (gerbang failover
// 24749b5). Hasilnya balasan keluar dari nomor yang SAMA dengan yang di-chat
// pelanggan, tanpa satu pun pemanggil sendWa perlu tahu-menahu.
export const perangkatBalasan = new AsyncLocalStorage();

// Catat kiriman bot ke chat pribadi di wa_conversations (role 'bot'), kecuali
// isi pesan berumur pendek yang dirahasiakan sebelum fungsi ini dipanggil.
// Webhook memakai catatan untuk membedakan echo bot vs balasan manual owner.
// Fire-and-forget: gagal insert tidak boleh mengganggu pengiriman.
function logBotSend(target, message, hasMedia) {
  try {
    const t = String(target || "");
    if (!t || t === "status@broadcast" || t.includes("@g.us") || t.includes("@newsletter")) return;
    const wa = formatWa(t) || t.split("@")[0];
    if (!wa) return;
    getAdminClient()
      .from("wa_conversations")
      .insert({
        wa,
        jid: t,
        role: "bot",
        message: String(message || "").slice(0, 2000),
        has_media: !!hasMedia,
      })
      .then(() => {}, () => {});
  } catch (_) {}
}

// Batas "masih berguna kalau terlambat". Pesan dengan masa berlaku di bawah
// ini (OTP: 300 detik) TIDAK pernah ditampung — kode lima menit yang dikirim
// ulang tiga jam kemudian bukan pertolongan, melainkan kebingungan.
const AMBANG_TAMPUNG_DETIK = 15 * 60;

/**
 * Simpan pesan yang gagal dikirim ke public.wa_outbox supaya bisa dikirim
 * ulang dari panel begitu bot tersambung lagi.
 *
 * Sebelum ini, kegagalan cuma mendarat di console.error milik pemanggil —
 * yaitu log Vercel, yang tidak dibaca siapa pun dan tidak punya tombol.
 * Iklannya tetap tayang, penjualnya tidak pernah tahu.
 *
 * Sengaja tidak pernah melempar: ini jaring pengaman, dan jaring pengaman
 * yang bisa menjatuhkan pemanggilnya lebih buruk daripada tidak ada.
 */
async function tampungGagal(target, message, fileUrl, ttlDetik, sebab, meta) {
  try {
    // Kiriman ulang dari panel sudah PUNYA barisnya sendiri di wa_outbox.
    // Tanpa penjaga ini, tiap kali tombol Kirim ditekan saat bot masih mati,
    // antreannya beranak — satu baris baru per penekanan, untuk pesan yang sama.
    if (meta?.jangan_tampung) return;
    if (ttlDetik && Number(ttlDetik) <= AMBANG_TAMPUNG_DETIK) {
      console.warn(`[wa_outbox] tidak ditampung (masa berlaku ${ttlDetik}s terlalu pendek)`);
      return;
    }
    const t = String(target || "");
    if (!t) return;
    // WA Status tetap TIDAK ditampung. Status berumur 24 jam dan sifatnya bonus
    // (postToGroup pun tidak menghitungnya sebagai keberhasilan); mengirim ulang
    // Status basi tidak menolong siapa pun.
    if (t === "status@broadcast") return;

    // Grup dan saluran DULU ikut ditolak di sini, dengan alasan "pengumuman basi
    // ke grup lebih merugikan daripada tidak terkirim". Alasan itu benar untuk
    // pengiriman OTOMATIS, tapi akibatnya kegagalan grup tidak meninggalkan
    // jejak sama sekali: kalau VPS mati saat iklan aktif, pengumumannya hilang
    // dan tidak ada satu layar pun yang bisa memberi tahu bahwa ia hilang.
    //
    // Sekarang ditampung, TAPI ditandai: /api/admin/outbox mengeluarkannya dari
    // "Kirim semua", jadi tidak ada pengumuman basi yang berangkat sendiri —
    // yang ada cuma baris yang kelihatan, lengkap dengan umurnya, dan seorang
    // manusia yang memutuskan masih pantas dikirim atau tidak.
    const grup = t.includes("@g.us");
    const saluran = t.includes("@newsletter");

    const { data, error } = await getAdminClient().from("wa_outbox").insert({
      target: t,
      message: String(message || ""),
      image_url: fileUrl || null,
      ttl_detik: ttlDetik ? Number(ttlDetik) : null,
      jenis: meta?.jenis || (grup ? "grup" : saluran ? "saluran" : null),
      listing_id: meta?.listingId || null,
      galat_terakhir: String(sebab || "").slice(0, 500),
    }).select("id").maybeSingle();
    if (error) throw error;
    console.warn(`[wa_outbox] ditampung untuk ${t} — ${sebab}`);
    return data?.id || null;
  } catch (e) {
    // Tabelnya belum ada (migrasi belum jalan) juga mendarat di sini. Berisik
    // di log, tapi tidak mematikan pengiriman apa pun.
    console.error("[wa_outbox] gagal menampung:", e?.message);
  }
}

// ttlDetik: berapa lama pesan ini masih berguna kalau terlambat. Bot memakainya
// untuk memutuskan antara menyimpan (notifikasi penjualan — terlambat masih jauh
// lebih baik daripada tidak sampai) dan menolak cepat (OTP — kode yang datang
// terlambat cuma membingungkan, jadi pemanggil harus meminta kode baru).
// Kosong = pesan boleh menunggu selama bot menyimpannya.
async function send(target, message, fileUrl = null, ttlDetik = null, meta = null) {
  // Jangan kirim pesan kosong (teks kosong tanpa lampiran) — pernah muncul
  // gelembung kosong ke pelanggan.
  if (!fileUrl && (!message || !String(message).trim())) {
    console.warn("[sendWa] pesan kosong — dilewati");
    return { ok: false, skipped: true, reason: "empty" };
  }

  const pesanLog = ttlDetik && Number(ttlDetik) <= 300
    ? "[konten pesan berumur pendek dirahasiakan]"
    : message;
  logBotSend(target, pesanLog, !!fileUrl);

  const baileysUrl = String(process.env.BAILEYS_API_URL || "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim();
  const baileysToken = tokenBotUtama();   // token bot yang ditunjuk BAILEYS_API_URL

  if (!baileysUrl || !baileysToken) {
    const missing = [
      !baileysUrl && "BAILEYS_API_URL",
      !baileysToken && "BAILEYS_API_TOKEN",
    ].filter(Boolean);
    const reason = `konfigurasi ${missing.join(" dan ")} belum diatur`;
    console.error(`[sendWa] Gateway WhatsApp belum dikonfigurasi (${missing.join(", ")}).`);
    const idTampungan = await tampungGagal(target, message, fileUrl, ttlDetik, reason, meta);
    return {
      ok: false,
      skipped: true,
      ditampung: !!idTampungan,
      code: "gateway_not_configured",
      galat: reason,
    };
  }

  {
    const baseUrl = baileysUrl.replace(/\/(send|story)\/?$/, '').replace(/\/$/, '');

    // status@broadcast harus pakai /story \u2014 endpoint khusus WA Status
    if (target === "status@broadcast") {
      const storyUrl = `${baseUrl}/story`;
      const payload = { text: message, url: fileUrl || undefined };
      console.log(`[sendWa] Posting story to: ${storyUrl}`);
      const res = await fetch(storyUrl, {
        method: "POST",
        headers: { "Authorization": baileysToken, "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      console.log(`[sendWa] Story response: ${res.status} | ${JSON.stringify(json)}`);
      return { ok: res.ok, data: json };
    }

    const finalUrl = `${baseUrl}/send`;
    const baileysTarget = target.includes('@') ? target : formatWaForBaileys(target);
    const payload = {
      target: baileysTarget,
      message: message,
      url: fileUrl || undefined,
      ttlDetik: ttlDetik || undefined,
      // 'lain' saat pesan aslinya masuk lewat nomor bot kedua — lihat
      // perangkatBalasan di atas.
      perangkat: perangkatBalasan.getStore() || undefined,
    };

    console.log(`[sendWa] Sending to: ${finalUrl} | Target: ${target}`);

    // fetch() melempar kalau VPS-nya tidak menjawab sama sekali — mati, nginx
    // tumbang, DNS gagal. Sebelum ini lemparan itu keluar dari sendWa() dan
    // mendarat di `.catch(console.error)` milik pemanggil, jadi pesannya lenyap
    // tepat pada keadaan terburuk. Sekarang ia keadaan biasa yang ditampung.
    let res = null, json = {}, galat = null;
    try {
      res = await fetch(finalUrl, {
        method: "POST",
        headers: { "Authorization": baileysToken, "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      // Bukan res.json() polos: kalau bot mati, yang balik bisa HTML 502 dari
      // nginx, dan melempar di sini akan melewati jalur cadangan di bawah —
      // tepat pada keadaan yang jalur itu dibuat untuk menanganinya.
      json = await res.json().catch(() => ({}));
      console.log(`[sendWa] Response: ${res.status} | Body: ${JSON.stringify(json)}`);
      if (res.ok) return { ok: true, data: json };
      galat = `bot menolak (HTTP ${res.status})${json?.error ? ": " + json.error : ""}`;
    } catch (err) {
      galat = `bot tidak menjawab: ${err?.message || "gagal menghubungi"}`;
      console.error(`[sendWa] ${galat}`);
    }

    // Sampai di sini berarti pesannya TIDAK diterima siapa pun. Bot mengantre
    // sendiri pesan yang berhasil masuk dan menjawab ok=true saat itu juga,
    // jadi yang jatuh ke sini benar-benar tidak punya rumah.
    await tampungGagal(target, message, fileUrl, ttlDetik, galat, meta);
    return {
      ok: false,
      data: json,
      ditampung: true,
      code: res ? "gateway_rejected" : "gateway_unreachable",
      galat,
    };
  }
}

const baseUrl = () =>
  (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim();

function rupiah(n) {
  return "Rp " + (Number(n) || 0).toLocaleString("id-ID");
}

// ============================================================================
// FITUR YANG AKTIF:
// 1. sendWa (digunakan oleh OTP)
// 2. postToGroup (broadcast jualan baru)
// 3. postWantedToGroup (broadcast pencarian baru)
// ============================================================================

// ── Kata-kata notifikasi iklan, di satu tempat ──────────────────────────────
// Teksnya dipakai DUA jalur sekarang: bot yang mengirim sendiri, dan tombol
// "Kirim manual" di panel admin yang menyiapkan teks untuk ditempel orang.
// Kalau tiap jalur menyusun kalimatnya sendiri, keduanya akan pelan-pelan
// berbeda — dan yang manual dipakai justru saat bot mati, yaitu saat tidak ada
// siapa pun yang membandingkan.

/** URL halaman produk. */
export function urlProduk(listing) {
  return `${baseUrl()}/produk/${buildSlug(listing.title, listing.id)}`;
}

/** Pesan iklan untuk grup / status WhatsApp. */
export function pesanGrupIklan(listing) {
  const isRental = listing.type === "sewa";
  const priceStr = isRental && listing.rental_period
    ? `${rupiah(listing.price)}/${listing.rental_period}`
    : rupiah(listing.price);
  return (
    `${isRental ? "[SEWA]" : "[JUAL]"} *${listing.title}* — ${priceStr}\n` +
    ` ${listing.category}\n` +
    ` ${urlProduk(listing)}`
  );
}

/** Pesan "iklanmu sudah tayang" untuk penjual. */
export function pesanPenjualTayang(listing) {
  const exp = listing.expires_at
    ? new Date(listing.expires_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
    : null;
  return (
    ` *Iklan Kamu Sudah Tayang!* \n\n` +
    ` *${listing.title}*\n` +
    (exp ? ` Aktif hingga: *${exp}*\n` : "") +
    ` Kode: *${listing.listing_code || "-"}*\n\n` +
    `Iklan sudah disebarkan ke grup WA marketplace!\n\n` +
    ` ${urlProduk(listing)}`
  );
}

/** Pesan pemberitahuan iklan baru untuk admin. */
export function pesanAdminIklan(listing) {
  return (
    ` *Iklan Baru Tayang!*\n\n` +
    ` *${listing.title}*\n` +
    ` ${rupiah(listing.price)}\n` +
    ` ${listing.category || "-"}\n` +
    ` ${listing.seller_name || "-"} (${listing.seller_wa})\n` +
    ` Kode: ${listing.listing_code || "-"}\n\n` +
    ` ${urlProduk(listing)}`
  );
}

/** Daftar tujuan grup: grup utama + grup tambahan, tanpa duplikat. */
export function daftarGrup(adminSettings) {
  const utama = adminSettings?.groupJid || process.env.FONNTE_WA_GROUP_ID || "";
  const extraStr = adminSettings?.extraGroups || process.env.BAILEYS_BROADCAST_GROUPS || "";
  const semua = [utama, ...extraStr.split(",")].map((g) => String(g || "").trim()).filter(Boolean);
  return [...new Set(semua)];
}

/** Terima JID saluran atau tautan undangan WhatsApp dan simpan metadata di bot. */
export async function resolveWhatsAppChannelJid(value) {
  const input = String(value || "").trim();
  if (!input) return "";
  if (input.length > 500) throw new Error("JID atau tautan saluran terlalu panjang.");
  if (/^[a-zA-Z0-9._-]{1,128}@newsletter$/.test(input)) return input;

  let invite;
  try {
    const url = new URL(input);
    const match = url.pathname.match(/^\/channel\/([a-zA-Z0-9_-]+)\/?$/);
    if (url.protocol !== "https:" || url.username || url.password || !["whatsapp.com", "www.whatsapp.com"].includes(url.hostname) || !match) {
      throw new Error("Gunakan JID yang berakhiran @newsletter atau tautan https://whatsapp.com/channel/….");
    }
    invite = url.toString();
  } catch (error) {
    if (error instanceof TypeError) throw new Error("Masukkan JID saluran atau tautan undangan WhatsApp yang valid.");
    throw error;
  }

  const baileysUrl = String(process.env.BAILEYS_API_URL || "").trim();
  const token = tokenBotUtama();
  if (!baileysUrl || !token) throw new Error("Bot WhatsApp belum terhubung untuk membaca tautan saluran. Masukkan JID @newsletter atau pastikan bot aktif.");
  const baseUrl = baileysUrl.replace(/\/(send|story)\/?$/, "").replace(/\/$/, "");
  let response;
  try {
    response = await fetch(`${baseUrl}/newsletters/add`, {
      method: "POST",
      headers: { Authorization: token, "Content-Type": "application/json" },
      body: JSON.stringify({ invite }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error("Bot tidak dapat membaca tautan saluran sekarang. Masukkan JID @newsletter atau coba lagi saat bot online.");
  }
  const body = await response.json().catch(() => ({}));
  const jid = String(body?.data?.jid || "").trim();
  if (!response.ok || !/^[a-zA-Z0-9._-]+@newsletter$/.test(jid)) {
    throw new Error(body?.error || "Tautan tidak dapat diubah menjadi JID. Pastikan bot dapat membuka tautan saluran.");
  }
  return jid;
}

/** Kirim katalog teks ke saluran lewat endpoint khusus Baileys (dengan 1 retry cepat). */
export async function sendChannelWa(jid, message, meta = null) {
  let target = String(jid || "").trim();
  if (/^https:\/\/(www\.)?whatsapp\.com\/channel\/[a-zA-Z0-9_-]+\/?$/i.test(target)) {
    try {
      target = await resolveWhatsAppChannelJid(target);
    } catch (err) {
      return { ok: false, error: err?.message || "Tautan saluran belum dapat diubah ke JID." };
    }
  }
  if (!/^[a-zA-Z0-9._-]{1,128}@newsletter$/.test(target)) {
    return { ok: false, error: "JID saluran harus berakhiran @newsletter." };
  }
  if (!String(message || "").trim()) return { ok: false, error: "Pesan saluran kosong." };

  const baileysUrl = String(process.env.BAILEYS_API_URL || "").trim();
  const token = tokenBotUtama();
  if (!baileysUrl || !token) {
    const error = "Gateway WhatsApp belum dikonfigurasi.";
    await tampungGagal(target, message, null, null, error, { ...meta, jenis: "saluran" });
    return { ok: false, error, ditampung: true };
  }
  const baseUrl = baileysUrl.replace(/\/(send|story)\/?$/, "").replace(/\/$/, "");
  let error = "";
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    let response = null;
    let body = {};
    try {
      response = await fetch(`${baseUrl}/channel/send`, {
        method: "POST",
        headers: { Authorization: token, "Content-Type": "application/json" },
        body: JSON.stringify({ jid: target, message: String(message).trim() }),
        signal: AbortSignal.timeout(20000),
      });
      body = await response.json().catch(() => ({}));
      if (response.ok && body?.ok) return { ok: true, id: body.id || null };
      error = body?.error || `Bot menolak pengiriman (HTTP ${response.status}).`;
      if (response.status >= 400 && response.status < 500) break;
    } catch (cause) {
      error = cause?.name === "TimeoutError" ? "Bot tidak menjawab dalam batas waktu." : "Bot tidak dapat dihubungi.";
    }
    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
  }
  await tampungGagal(target, message, null, null, error, { ...meta, jenis: "saluran" });
  return { ok: false, error, ditampung: true };
}

// Pengaturan tujuan katalog berasal dari panel bot. Kalau bot belum memiliki
// konfigurasi baru, tetap gunakan tujuan situs yang sudah ada agar penerbitan
// listing lama tidak terputus saat migrasi.
async function getBotCatalogDistribution() {
  const rawUrl = String(process.env.BAILEYS_API_URL || "").trim();
  const token = tokenBotUtama();
  if (!rawUrl || !token) return null;
  const baseUrl = rawUrl.replace(/\/(send|story)\/?$/, "").replace(/\/$/, "");
  try {
    const response = await fetch(`${baseUrl}/settings/catalog-distribution`, {
      headers: { Authorization: token, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const data = await response.json().catch(() => null);
    if (!data || data.configured !== true) return null;
    const channels = Array.isArray(data.channels)
      ? data.channels.map((item) => String(item?.jid || "").trim()).filter((jid) => /^[a-zA-Z0-9._-]{1,128}@newsletter$/.test(jid))
      : [];
    const groups = Array.isArray(data.groups)
      ? data.groups.map((item) => String(item?.jid || "").trim()).filter((jid) => /^[0-9-]{1,128}@g\.us$/.test(jid))
      : [];
    return { enabled: data.enabled !== false, groupsConfigured: data.groupsConfigured === true, groups: [...new Set(groups)], channels: [...new Set(channels)] };
  } catch {
    return null;
  }
}

/** Nomor admin yang dipakai untuk notifikasi internal. */
export function nomorAdmin(overrideAdminWa) {
  const bersih = (val) => (val || "").replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
  return bersih(process.env.ADMIN_WA) || bersih(process.env.SUPER_ADMIN_WA) || bersih(overrideAdminWa);
}

// Auto-post ke grup WA setelah bayar iklan jualan.
//
// Mengembalikan RINGKASAN, bukan undefined. Dulu fungsi ini tidak mengembalikan
// apa-apa sementara pemanggilnya di /api/admin/action memeriksa `broadcast?.ok` —
// jadi setiap kali admin menekan "Aktifkan", panel memajang "broadcast grup
// gagal, cek log server" walaupun pesannya sampai dengan selamat.
export async function postToGroup(listing, adminSettings) {
  const msg = pesanGrupIklan(listing);
  const gambar = listing.image_url || null;
  const botDistribution = await getBotCatalogDistribution();
  const siteGroups = daftarGrup(adminSettings);
  const siteChannel = String(adminSettings?.channelJid || "").trim();
  const tujuan = botDistribution
    ? (botDistribution.enabled
        ? [...new Set([...(botDistribution.groupsConfigured ? botDistribution.groups : []), ...siteGroups])]
        : [])
    : siteGroups;

  const channelJids = botDistribution
    ? (botDistribution.enabled
        ? [...new Set([...(botDistribution.channels || []), ...(siteChannel ? [siteChannel] : [])])]
        : [])
    : (siteChannel ? [siteChannel] : []);

  // Resolusi target multi-channel dinamis sesuai scope kampus/provinsi listing
  let finalTujuan = tujuan;
  let finalChannels = channelJids;
  try {
    const { resolveListingWhatsAppTargets } = await import("@/lib/whatsappDistribution");
    const scopedTargets = await resolveListingWhatsAppTargets(listing, adminSettings);
    if (scopedTargets?.groupJids?.length > 0) {
      finalTujuan = [...new Set([...tujuan, ...scopedTargets.groupJids])];
    }
    if (scopedTargets?.channelJids?.length > 0) {
      finalChannels = [...new Set([...channelJids, ...scopedTargets.channelJids])];
    }
  } catch {
    // Graceful fallback ke konfigurasi default
  }

  const hasil = await Promise.all(
    finalTujuan.map((jid) =>
      send(jid, msg, gambar)
        .then((r) => ({ target: jid, ok: !!r?.ok, error: r?.galat || r?.error || null }))
        .catch((e) => ({ target: jid, ok: false, error: e?.message || "gagal" }))
    )
  );

  const saluran = await Promise.all(finalChannels.map(async (jid) => ({
    jid,
    ...await sendChannelWa(jid, msg, { listingId: listing.id }).catch((e) => ({ ok: false, error: e?.message || "gagal" })),
  })));

  // Kirim WA Story (status@broadcast) lewat endpoint khusus Baileys.
  // Tidak ikut menentukan ok: Status itu bonus, bukan janji ke penjual.
  if (process.env.BAILEYS_API_URL) {
    await send("status@broadcast", msg, gambar).catch(() => {});
  }

  const terkirim = hasil.filter((h) => h.ok).length;
  const grupOk = tujuan.length > 0 && terkirim === tujuan.length;
  const semuaTujuan = hasil.length + saluran.length;
  const semuaTerkirim = terkirim + saluran.filter((item) => item.ok).length;
  const errors = [
    ...hasil.filter((h) => !h.ok).map((h) => `${h.target}: ${h.error || "gagal"}`),
    ...saluran.filter((item) => !item.ok).map((item) => `saluran ${item.jid}: ${item.error || "gagal"}`),
  ];
  if (errors.length > 0) {
    console.warn(`[postToGroup] Sebagian target gagal (${listing?.id || "unknown"}):`, errors.join("; "));
  }
  return {
    ok: semuaTujuan > 0 && semuaTerkirim === semuaTujuan,
    skipped: semuaTujuan === 0,
    grupOk,
    grupTerkirim: terkirim,
    grupGagal: hasil.length - terkirim,
    grupTujuan: tujuan.length,
    terkirim,
    gagal: hasil.length - terkirim,
    rincian: hasil,
    saluran: saluran.length ? saluran : null,
    error: semuaTujuan === 0 ? "Tidak ada grup atau saluran tujuan yang dikonfigurasi."
      : errors.join("; ") || null,
  };
}

/** Notifikasi ke penjual bahwa iklannya sudah tayang. */
export async function notifySellerListingLive(listing) {
  if (!listing?.seller_wa) return { ok: false, skipped: true, error: "penjual tanpa nomor WA" };
  return send(listing.seller_wa, pesanPenjualTayang(listing), null, null, {
    jenis: "iklan_tayang",
    listingId: listing.id,
  }).catch((e) => ({ ok: false, error: e?.message }));
}

// Auto-post ke grup WA ketika ada yang mencari barang (Papan Dicari) — ringkas
export async function postWantedToGroup(wanted) {
  const group = process.env.FONNTE_WA_GROUP_ID;
  const budgetStr = wanted.budget && wanted.budget > 0 ? `maks ${rupiah(wanted.budget)}` : "Budget nego";
  // Ajakan jual ditempel di sini, di sumbernya. Sebelumnya bot WhatsApp yang
  // menyisipkannya lewat pencocokan teks di pintu /send — rapuh, karena diam-diam
  // berhenti kalau kalimat di bawah berubah. Bot masih punya penambal itu sebagai
  // jaring pengaman dan ia mengecek suffix ini sebelum menambah, jadi JANGAN ubah
  // kata-katanya tanpa menyesuaikan DICARI_JUAL_SUFFIX di repo wa-bot-usu —
  // kalau tidak cocok, ajakannya tertulis dua kali.
  const msg =
    ` *Dicari:* ${wanted.title} (${budgetStr})\n` +
    `Punya barangnya?  ${baseUrl()}/dicari` +
    `, Atau kalau mau lebih cepat langsung jual di ${baseUrl()}/jual`;
  return send(group, msg);
}

export { send as sendWa };

// Notifikasi ke pembeli di wanted_listings bahwa ada iklan baru yang cocok
export async function notifyWantedMatch(buyer_wa, buyer_name, listing) {
  const url = `${baseUrl()}/produk/${buildSlug(listing.title, listing.id)}`;
  const msg =
    ` *Hei ${buyer_name}!*\n\n` +
    `Ada iklan baru yang mungkin cocok dengan yang kamu cari:\n\n` +
    ` *${listing.title}*\n` +
    ` ${rupiah(listing.price)}\n` +
    ` ${listing.category}\n\n` +
    ` Lihat sekarang: ${url}`;
  return send(buyer_wa, msg).catch(() => ({ ok: false }));
}

// Notifikasi ke penjual bahwa langganan PRO-nya aktif
export async function notifySellerProActivated(seller_wa, seller_name, expiresAt) {
  const expStr = new Date(expiresAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const msg =
    ` *Selamat! Paket Pro Aktif!*\n\n` +
    `Hei ${seller_name || "Penjual"},\n` +
    `Langganan *Penjual Pro* kamu sudah aktif hingga *${expStr}*.\n\n` +
    `Keuntungan Pro:\n` +
    ` Iklan standar GRATIS (0 Rp)\n` +
    ` Pasang iklan tanpa batas\n` +
    ` Badge ⭐ PRO di profil & kartu iklan\n\n` +
    `Selamat berjualan! `;
  return send(seller_wa, msg).catch(() => ({ ok: false }));
}

// Notifikasi ke penjual: ada tawaran harga baru
export async function notifySellerNewOffer(seller_wa, seller_name, listingWithOffer) {
  const { title, offer } = listingWithOffer;
  const url = `${baseUrl()}/dashboard`;
  const waLink = offer.buyer_wa.startsWith("0") ? "62" + offer.buyer_wa.slice(1) : offer.buyer_wa;
  const shortId = offer.id.split('-')[0]; // Ambil 8 karakter pertama UUID

  const msg =
    ` *Tawaran Harga Baru!*\n\n` +
    `Hei ${seller_name || "Penjual"},\n` +
    `*${offer.buyer_name}* menawar *${rupiah(offer.offer_price)}* untuk iklanmu:\n\n` +
    ` _${title}_\n` +
    (offer.message ? ` "${offer.message}"\n\n` : "\n") +
    ` Hubungi pembeli: wa.me/${waLink}\n\n` +
    `*CARA MENJAWAB:*\n` +
    `Balas pesan ini dengan perintah:\n` +
    ` *TERIMA ${shortId}*\n` +
    ` *TOLAK ${shortId}*`;
  return send(seller_wa, msg).catch(() => ({ ok: false }));
}

// Notifikasi ke pembeli: hasil tawaran (diterima/ditolak)
export async function notifyBuyerOfferResult(buyer_wa, buyer_name, { listing_title, offer_price, seller_wa, accepted }) {
  const sellerLink = seller_wa
    ? `wa.me/${seller_wa.startsWith("0") ? "62" + seller_wa.slice(1) : seller_wa}`
    : null;
  const msg = accepted
    ? ` *Tawaran Diterima!*\n\n` +
      `Hei ${buyer_name},\n` +
      `Tawaranmu *${rupiah(offer_price)}* untuk:\n _${listing_title}_\n\n` +
      `*DITERIMA* oleh penjual! \n\n` +
      (sellerLink ? `Hubungi penjual sekarang:\n${sellerLink}` : "")
    : ` *Tawaran Ditolak*\n\n` +
      `Hei ${buyer_name},\n` +
      `Sayang sekali, tawaranmu *${rupiah(offer_price)}* untuk:\n _${listing_title}_\n\n` +
      `tidak bisa diterima penjual. Coba cari barang lain di ${baseUrl()}`;
  return send(buyer_wa, msg).catch(() => ({ ok: false }));
}

// Notifikasi ke subscriber kategori: ada iklan baru
// Cooldown 6 jam per buyer per kategori — mencegah banjir notif
export async function notifyCategorySubscribers(supa, listing) {
  try {
    const cooldownMs = 6 * 60 * 60 * 1000;
    const cutoff = new Date(Date.now() - cooldownMs).toISOString();

    const { data: subs } = await supa
      .from("category_subscriptions")
      .select("id, buyer_wa, buyer_name, last_notified_at")
      .eq("category", listing.category)
      .or(`campus.eq.Semua,campus.eq.${listing.campus}`)
      .or(`last_notified_at.is.null,last_notified_at.lt.${cutoff}`);

    if (!subs?.length) return;

    const url = `${baseUrl()}/produk/${buildSlug(listing.title, listing.id)}`;

    for (const s of subs) {
      await send(
        s.buyer_wa,
        ` *Iklan baru di kategori ${listing.category}!*\n\n` +
        `Hei ${s.buyer_name || "kamu"},\n` +
        `Ada iklan baru yang mungkin menarik:\n\n` +
        ` *${listing.title}*\n` +
        ` ${rupiah(listing.price)}\n` +
        ` ${listing.campus === "Semua" ? "Medan" : listing.campus}\n\n` +
        ` ${url}\n\n` +
        `_Untuk berhenti notifikasi, hubungi admin._`
      ).catch(() => {});

      // Update timestamp cooldown
      try {
        await supa
          .from("category_subscriptions")
          .update({ last_notified_at: new Date().toISOString() })
          .eq("id", s.id);
      } catch {}

      // Jeda 2 detik antar pesan
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  } catch (err) {
    console.error("[category-notify] error:", err?.message);
  }
}

export async function notifyAdminNewListing(listing, overrideAdminWa) {
  const adminWa = nomorAdmin(overrideAdminWa);
  if (!adminWa) return { ok: false, skipped: true, error: "ADMIN_WA belum di-set" };
  return send(adminWa, pesanAdminIklan(listing), listing.image_url || null, null, {
    jenis: "admin_iklan_baru",
    listingId: listing.id,
  }).catch((e) => ({ ok: false, error: e?.message }));
}

// Catatan (26 Agustus 2026): `notifySellerExpiring()` dan `notifySellerExpired()`
// dulu ada di sini dan tidak pernah dipanggil siapa pun. Keduanya duplikat yang
// lebih miskin dari yang sudah hidup di /api/cron/expire — versi cron membawa
// kode iklan, tanggal berakhir yang pasti, dan pintasan `PERPANJANG <kode>`.
// Menyatukan ke arah helper ini berarti menurunkan mutu pesannya, jadi yang
// dibuang justru helper-nya. Teks reminder H-3/H-1 tinggal satu tempat.
