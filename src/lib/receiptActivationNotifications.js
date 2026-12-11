import { postToGroup, postWantedToGroup, sendWa, notifySellerProActivated, notifyCategorySubscribers } from "@/lib/fonnte";
import { notifyKeywordSubscribers } from "@/lib/keywordSubs";
import { notifyWantedListingMatches } from "@/lib/wantedMatcher";
import { getSettings } from "@/lib/settings";
import { pushListingBaru } from "@/lib/webpush";
import { autoPublishListingInstagram } from "@/lib/listingInstagram";

// Called only by the winning settlement. Notification failures never undo paid
// status or release a receipt for reuse. They do not trigger a second activation.
export async function notifyReceiptActivation(supa, payment, { origin, unlock } = {}) {
  origin ||= process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id";
  const tasks = [];
  if (payment.meta?.unlock_wanted_id && payment.meta?.requester_wa && unlock?.buyer_wa) {
    tasks.push(sendWa(payment.meta.requester_wa,
      `Pembayaran disetujui otomatis. Kontak untuk ${unlock.title}: ${unlock.buyer_name}\nhttps://wa.me/${unlock.buyer_wa}`));
  } else if (payment.meta?.wanted_id) {
    const { data: wanted } = await supa.from("wanted_listings").select("*").eq("id", payment.meta.wanted_id).maybeSingle();
    if (wanted) tasks.push(postWantedToGroup(wanted));
  } else if (payment.type === "subscribe" && payment.meta?.wa) {
    const { data: profile } = await supa.from("seller_profiles").select("name,subscription_expires_at").eq("wa", payment.meta.wa).maybeSingle();
    if (profile) tasks.push(notifySellerProActivated(payment.meta.wa, profile.name, profile.subscription_expires_at));
  } else if (payment.type === "iklan" && payment.listing_id) {
    const { data: listing } = await supa.from("listings").select("*").eq("id", payment.listing_id).maybeSingle();
    if (listing) {
      const settings = await getSettings().catch(() => null);
      tasks.push(postToGroup(listing, settings?.admin), pushListingBaru(supa, listing),
        notifyCategorySubscribers(supa, listing), notifyKeywordSubscribers(supa, listing),
        notifyWantedListingMatches(supa, listing),
        autoPublishListingInstagram({ origin, listingId: listing.id }));
    }
  }
  const results = await Promise.allSettled(tasks);
  if (results.some((result) => result.status === "rejected" || result.value?.ok === false)) {
    console.warn("[receipt-activation] Some notifications were not delivered.");
  }
}
