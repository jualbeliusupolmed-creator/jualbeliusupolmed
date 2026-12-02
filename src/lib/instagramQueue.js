import { getAdminClient } from "@/lib/supabaseAdmin";
import { postToInstagram } from "@/lib/meta";
import {
  getInstagramRoutingConfig,
  isWithinQuietHours,
  nextActiveWindowIso,
} from "@/lib/instagramRouting";
import { nomorAdmin, sendWa } from "@/lib/fonnte";

const MAX_ATTEMPTS = 3;
const STALE_PROCESSING_MS = 2 * 60_000;

export function siteOriginFromRequest(request) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_BASE_URL;
  if (configured) return configured.replace(/\/$/, "").trim();

  const host = request?.headers?.get?.("x-forwarded-host") || request?.headers?.get?.("host");
  const proto = request?.headers?.get?.("x-forwarded-proto") || "https";
  return host ? `${proto}://${host}` : "https://www.kampuskita.my.id";
}

function retryAt(attempts) {
  const minutes = Math.min(30, 2 * 2 ** Math.max(0, attempts - 1));
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

export async function processInstagramQueue({
  table,
  targetColumn,
  targetId = null,
  limit = 3,
  origin,
  credentials,
  resolveTargets = null,
  ignoreQuietHours = false,
  loadTarget,
  imagePath,
  captionFor,
  afterStatus,
}) {
  const cleanUserId = String(credentials?.userId || "").trim();
  const cleanToken = String(credentials?.accessToken || "").trim();
  if (!origin || (!resolveTargets && (!cleanUserId || !cleanToken))) {
    throw new Error("Konfigurasi Instagram belum lengkap.");
  }

  const supa = getAdminClient();
  const routingConfig = resolveTargets ? await getInstagramRoutingConfig(supa) : null;
  const now = new Date().toISOString();
  const staleBefore = new Date(Date.now() - STALE_PROCESSING_MS).toISOString();

  // Memulihkan worker yang berhenti setelah lock. Container lama tetap dipakai.
  await supa
    .from(table)
    .update({ status: "queued", next_attempt_at: null, updated_at: now })
    .eq("status", "processing")
    .lt("updated_at", staleBefore);

  let query = supa
    .from(table)
    .select(`id, ${targetColumn}, attempts, instagram_container_id, instagram_media_id`)
    .eq("status", "queued")
    .or(`next_attempt_at.is.null,next_attempt_at.lte.${now}`)
    .order("queued_at", { ascending: true })
    .limit(Math.max(1, Math.min(10, Number(limit) || 3)));
  if (targetId) query = query.eq(targetColumn, targetId);

  const { data: queued, error } = await query;
  if (error) throw new Error("Antrean Instagram belum tersedia.");

  const results = [];
  for (const item of queued || []) {
    if (
      resolveTargets &&
      routingConfig?.quietHours?.enabled &&
      isWithinQuietHours(routingConfig.quietHours) &&
      !ignoreQuietHours &&
      !targetId
    ) {
      await supa
        .from(table)
        .update({
          status: "queued",
          next_attempt_at: nextActiveWindowIso(routingConfig.quietHours),
          updated_at: new Date().toISOString(),
        })
        .eq("id", item.id)
        .eq("status", "queued");
      results.push({ targetId: item[targetColumn], status: "deferred_quiet_hours" });
      continue;
    }

    const attempts = (item.attempts || 0) + 1;
    const { data: locked } = await supa
      .from(table)
      .update({ status: "processing", attempts, updated_at: new Date().toISOString() })
      .eq("id", item.id)
      .eq("status", "queued")
      .select("id")
      .maybeSingle();
    if (!locked) continue;

    if (afterStatus) await afterStatus(supa, item[targetColumn], "processing");

    try {
      const target = await loadTarget(supa, item[targetColumn]);
      if (!target) throw new Error("Konten tidak aktif atau tidak ditemukan.");

      const rawImagePath = imagePath(target);
      const absoluteImageUrl = Array.isArray(rawImagePath)
        ? rawImagePath.map(p => `${origin}${p}`)
        : `${origin}${rawImagePath}`;

      const resolved = resolveTargets ? await resolveTargets(supa, target) : null;
      if (resolved?.disabled) {
        throw new Error(resolved.reason || "Auto-publish feed Instagram ini sedang dinonaktifkan di pengaturan.");
      }
      const targetCredsList = resolved?.targets?.length
        ? resolved.targets
        : (cleanUserId && cleanToken ? [{ userId: cleanUserId, accessToken: cleanToken, apiBase: credentials?.apiBase }] : []);
      if (!targetCredsList.length) {
        throw new Error("Belum ada akun Instagram terhubung untuk tujuan feed ini.");
      }

      const captionText = captionFor(target, origin, resolved?.feed || null);
      let result = null;
      for (const acct of targetCredsList) {
        result = await postToInstagram(
          acct.userId,
          acct.accessToken,
          absoluteImageUrl,
          captionText,
          {
            creationId: targetCredsList.length === 1 ? item.instagram_container_id : null,
            apiBase: acct.apiBase,
            onContainerCreated: targetCredsList.length === 1
              ? async (containerId) => {
                  const { error: containerError } = await supa
                    .from(table)
                    .update({ instagram_container_id: containerId, updated_at: new Date().toISOString() })
                    .eq("id", item.id);
                  if (containerError) throw new Error("Gagal menyimpan status media Instagram.");
                }
              : undefined,
          },
        );
      }

      const publishedAt = new Date().toISOString();
      const mediaId = result.id || item.instagram_media_id || null;
      const { error: updateError } = await supa
        .from(table)
        .update({
          status: "published",
          instagram_container_id: result.creation_id || item.instagram_container_id || null,
          instagram_media_id: mediaId,
          published_at: publishedAt,
          updated_at: publishedAt,
          next_attempt_at: null,
          last_error: null,
        })
        .eq("id", item.id);
      if (updateError) throw new Error("Gagal menyimpan hasil publikasi Instagram.");

      if (afterStatus) {
        await afterStatus(supa, item[targetColumn], "published", {
          mediaId,
          publishedAt,
        });
      }
      results.push({ targetId: item[targetColumn], status: "published" });
    } catch (publishError) {
      const finalFailure = attempts >= MAX_ATTEMPTS;
      const message = String(publishError?.message || "Publikasi Instagram gagal")
        .replace(/[\r\n]+/g, " ")
        .slice(0, 500);
      const failedAt = new Date().toISOString();
      await supa
        .from(table)
        .update({
          status: finalFailure ? "failed" : "queued",
          last_error: message,
          next_attempt_at: finalFailure ? null : retryAt(attempts),
          updated_at: failedAt,
        })
        .eq("id", item.id);
      if (afterStatus) {
        await afterStatus(
          supa,
          item[targetColumn],
          finalFailure ? "failed" : "queued",
        );
      }
      if (finalFailure && resolveTargets && routingConfig?.alertOnFailure !== false) {
        try {
          const adminWa = nomorAdmin();
          if (adminWa) {
            await sendWa(
              adminWa,
              `⚠️ *Auto-Post Instagram Gagal*\nAntrean: ${table}\nID: ${item[targetColumn]}\nPercobaan: ${attempts}/${MAX_ATTEMPTS}\nError: ${message.slice(0, 200)}`,
            );
          }
        } catch {
          // Jangan pernah gagalkan queue karena alert WA gagal
        }
      }
      results.push({
        targetId: item[targetColumn],
        status: finalFailure ? "failed" : "queued",
        error: message,
      });
    }
  }
  return results;
}
