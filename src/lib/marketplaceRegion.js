import { findSellerProfileBySession } from "@/lib/seller-profile-identity";
import { getActiveCampuses, getCampusProvinceId, getSettings } from "@/lib/settings";

const FILTER_VALUE = /^[a-zA-Z0-9_-]+$/;

export async function loadMarketplaceRegion(supa, sessionIdentity) {
  if (!sessionIdentity) return { profile: null, province: null, university: null };

  let { data: profile, error: profileError } = await findSellerProfileBySession(
    supa,
    sessionIdentity,
    "wa, user_id, home_university_id, verified_university_id, affiliation_status, student_verified, campus, student_campus, fyp_province_id"
  );
  if (profileError) {
    // Fallback jika kolom opsional (mis. student_campus) belum ada atau ada >1 baris (PGRST116)
    try {
      const cleanId = String(sessionIdentity || "").trim();
      const query = supa
        .from("seller_profiles")
        .select("wa, user_id, home_university_id, verified_university_id, affiliation_status, student_verified, campus, fyp_province_id")
        .eq("wa", cleanId);
      const retry = typeof query?.limit === "function" ? await query.limit(1).maybeSingle() : await query.maybeSingle();
      if (!retry?.error) {
        profile = retry?.data || null;
        profileError = null;
      }
    } catch {}
  }
  if (profileError) throw new Error("Acuan kampus akun belum dapat diperiksa.");

  return loadProfileMarketplaceRegion(supa, profile);
}

export async function loadSellerMarketplaceRegion(supa, sellerIdentity) {
  if (!sellerIdentity) return { profile: null, province: null, university: null };
  const { data: profile, error } = await findSellerProfileBySession(
    supa,
    sellerIdentity,
    "wa, phone_wa, user_id, home_university_id, verified_university_id, affiliation_status, student_verified, campus, student_campus"
  );
  if (error) throw new Error("Acuan kampus penjual belum dapat diperiksa.");
  return loadProfileMarketplaceRegion(supa, profile);
}

export async function loadListingSellerProvince(supa, listing) {
  if (listing?.seller_province_id) return listing.seller_province_id;
  if (listing?.seller_profiles) {
    const region = await loadProfileMarketplaceRegion(supa, listing.seller_profiles);
    if (region.province) return region.province;
  }
  if (!listing?.seller_wa) return null;
  const region = await loadSellerMarketplaceRegion(supa, listing.seller_wa);
  return region.province;
}

export async function loadProfileMarketplaceRegion(supa, profile) {
  let universityId = (profile?.affiliation_status === "verified_student" || profile?.student_verified) && profile?.verified_university_id
    ? profile.verified_university_id
    : profile?.home_university_id;
  const legacyCampusValue = profile?.campus || profile?.student_campus;
  if (!universityId && legacyCampusValue) {
    const settings = await getSettings();
    const legacyCampus = getActiveCampuses(settings).find((item) =>
      item.shortName.toLowerCase() === String(legacyCampusValue).trim().toLowerCase() ||
      String(item.id || "").trim().toLowerCase() === String(legacyCampusValue).trim().toLowerCase()
    );
    universityId = legacyCampus?.id || String(legacyCampusValue).trim().toLowerCase();
  }

  const profileProvince = profile?.marketplace_province_id || profile?.fyp_province_id;

  if (!universityId) {
    if (profileProvince) {
      return { profile, province: profileProvince, university: null };
    }
    return { profile, province: null, university: null };
  }

  const university = await loadUniversityProvince(supa, universityId);
  if (!university || !university.province_id) {
    if (profileProvince) {
      return { profile, province: profileProvince, university: university || null };
    }
    return { profile, province: null, university: null };
  }

  return { profile, province: university.province_id, university };
}

export async function loadUniversityProvince(supa, universityId) {
  if (!universityId) return null;
  const cleanId = String(universityId).trim();
  const lowerId = cleanId.toLowerCase();

  // 1. Coba pencarian langsung berdasarkan ID huruf kecil di tabel universities
  try {
    const { data } = await supa
      .from("universities")
      .select("id, code, name, province_id, status")
      .eq("id", lowerId)
      .maybeSingle();
    if (data?.province_id) return data;
  } catch {}

  // 2. Coba pencarian berdasarkan code (misal "USU", "POLMED")
  try {
    const { data: byCode } = await supa
      .from("universities")
      .select("id, code, name, province_id, status")
      .eq("code", cleanId.toUpperCase())
      .maybeSingle();
    if (byCode?.province_id) return byCode;
  } catch {}

  // 3. Fallback ke settings.campuses jika di database belum tersinkron
  try {
    const settings = await getSettings();
    const activeCampuses = getActiveCampuses(settings);
    const matched = activeCampuses.find(
      (c) =>
        c.id?.toLowerCase() === lowerId ||
        c.shortName?.toLowerCase() === lowerId ||
        c.name?.toLowerCase() === lowerId
    );
    const provId = matched ? (matched.provinceId || matched.province_id || getCampusProvinceId(matched)) : "";
    if (provId) {
      return {
        id: matched.id?.toLowerCase() || lowerId,
        code: matched.shortName || cleanId.toUpperCase(),
        name: matched.name,
        province_id: provId,
        status: "active",
      };
    }
  } catch {}

  // 4. Fallback aman kampus bawaan (Sumatera Utara)
  if (lowerId === "usu" || cleanId.toUpperCase() === "USU") {
    return { id: "usu", code: "USU", name: "Universitas Sumatera Utara", province_id: "sumatera-utara", status: "active" };
  }
  if (lowerId === "polmed" || cleanId.toUpperCase() === "POLMED") {
    return { id: "polmed", code: "POLMED", name: "Politeknik Negeri Medan", province_id: "sumatera-utara", status: "active" };
  }

  return null;
}

export async function loadProvinceMarketplaceScope(supa, provinceId) {
  if (!provinceId) return { provinceId: null, universityIds: [], campusCodes: [] };

  const [{ data: universities, error }, settings] = await Promise.all([
    supa.from("universities")
      .select("id, code")
      .eq("province_id", provinceId)
      .eq("status", "active")
      .limit(1000),
    getSettings(),
  ]);
  if (error) throw new Error("Daftar kampus untuk provinsi akun belum dapat dimuat.");

  const universityIds = [...new Set((universities || []).map((item) => item.id).filter(Boolean))];
  const campusCodes = new Set((universities || []).map((item) => item.code));
  for (const campus of getActiveCampuses(settings)) {
    if (getCampusProvinceId(campus) === provinceId) campusCodes.add(campus.shortName);
  }

  return {
    provinceId,
    universities: (universities || []).map(({ id, code }) => ({ id, code })),
    universityIds,
    campusCodes: [...campusCodes].filter((value) => FILTER_VALUE.test(String(value || ""))),
  };
}

export async function loadSessionMarketplaceScope(supa, sessionIdentity) {
  if (!sessionIdentity) return { authenticated: false, profile: null, region: null, scope: null };
  const region = await loadMarketplaceRegion(supa, sessionIdentity);
  if (!region.province) return { authenticated: true, profile: region.profile, region, scope: null };
  const scope = await loadProvinceMarketplaceScope(supa, region.province);
  return { authenticated: true, profile: region.profile, region, scope };
}

export function isCampusInMarketplaceScope(campus, scope) {
  const value = String(campus || "").trim().toLowerCase();
  if (!value || value === "semua" || value === "all") return false;
  const keys = new Set([
    ...(scope?.campusCodes || []),
    ...(scope?.universityIds || []),
  ].map((key) => String(key || "").trim().toLowerCase()));
  return keys.has(value);
}

export function resolveMarketplaceUniversityIds(values, scope) {
  const requested = Array.isArray(values) ? values : [];
  if (requested.length > 50) return { valid: false, ids: [] };

  const universitiesByKey = new Map();
  for (const university of scope?.universities || []) {
    const id = String(university?.id || "").trim();
    if (!id) continue;
    universitiesByKey.set(id.toLowerCase(), id);
    const code = String(university?.code || "").trim();
    if (code) universitiesByKey.set(code.toLowerCase(), id);
  }

  const ids = [];
  for (const value of requested) {
    const id = universitiesByKey.get(String(value || "").trim().toLowerCase());
    if (!id) return { valid: false, ids: [] };
    if (!ids.includes(id)) ids.push(id);
  }

  return { valid: true, ids };
}

export function applyMarketplaceUniversityScope(query, values, scope) {
  const selected = resolveMarketplaceUniversityIds(values, scope);
  if (!selected.valid) return { valid: false, empty: false, query: null };
  if (selected.ids.length === 0) return { valid: true, empty: true, query: null };
  return {
    valid: true,
    empty: false,
    query: query.in("seller_university_id", selected.ids),
  };
}

export function applyMarketplaceProvinceScope(query, scope) {
  if (scope?.provinceId) return query.eq("seller_province_id", scope.provinceId);
  return null;
}
