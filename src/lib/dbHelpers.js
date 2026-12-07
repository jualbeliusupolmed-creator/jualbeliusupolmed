import { getAdminClient } from "@/lib/supabaseAdmin";
import { encodeSellerSlug } from "@/lib/sellerSlug";
import { resolveSellerWaFromRecord } from "@/lib/sellerWa";

export function toPublicListing(listing) {
  if (!listing || typeof listing !== "object") return listing;
  const hasSellerWa = Boolean(
    resolveSellerWaFromRecord(listing, listing?.seller_profiles, {
      requireOtp: Boolean(listing?.seller_profiles),
    })
  );
  const { seller_wa: sellerWa, ...publicListing } = listing;
  publicListing.has_seller_wa = hasSellerWa;
  if (publicListing.seller_profiles && typeof publicListing.seller_profiles === "object") {
    const { wa: _profileWa, phone_wa: _profilePhoneWa, ...publicProfile } = publicListing.seller_profiles;
    publicListing.seller_profiles = {
      ...publicProfile,
      slug: publicProfile.slug || encodeSellerSlug(_profileWa || sellerWa),
    };
  }
  return publicListing;
}

/**
 * Fetches listings and manually joins seller_profiles to avoid PostgREST foreign key errors.
 */
export async function fetchListingsWithProfiles(queryPromise) {
  const { data, error, count } = await queryPromise;
  if (error) throw error;
  
  const listings = data || [];
  const sellerWas = [...new Set(listings.map(l => l.seller_wa).filter(Boolean))];
  
  if (sellerWas.length > 0) {
    const supa = getAdminClient();
    const { data: profiles } = await supa
      .from("seller_profiles")
      .select("wa, phone_wa, wa_verified, slug, trusted_seller, distributor, subscription_tier, subscription_expires_at, student_verified, student_campus, home_university_id, verified_university_id, affiliation_status")
      .in("wa", sellerWas);
      
    const profileMap = new Map((profiles || []).map(p => [p.wa, p]));
    listings.forEach(l => {
      l.seller_profiles = profileMap.get(l.seller_wa) || null;
    });
  }
  
  return { data: listings.map(toPublicListing), count };
}

export async function fetchSingleListingWithProfile(queryPromise) {
  const { data, error } = await queryPromise;
  if (error) throw error;
  if (!data) return { data: null };
  
  if (data.seller_wa) {
    const supa = getAdminClient();
    const { data: profile } = await supa
      .from("seller_profiles")
      .select("wa, phone_wa, wa_verified, slug, trusted_seller, distributor, subscription_tier, subscription_expires_at, student_verified, student_campus, home_university_id, verified_university_id, affiliation_status")
      .eq("wa", data.seller_wa)
      .maybeSingle();
      
    data.seller_profiles = profile || null;
  }
  
  return { data: toPublicListing(data) };
}
