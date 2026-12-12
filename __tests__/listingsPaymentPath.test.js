import { describe, it, expect, vi, beforeEach } from "vitest";
import * as settingsLib from "@/lib/settings";
import * as authLib from "@/lib/auth";
import * as fonnteLib from "@/lib/fonnte";

vi.mock("@/lib/settings", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getSettings: vi.fn(),
  };
});

import { POST as listingsPost } from "@/app/api/listings/route";

const mockListing = {
  id: "listing-pay-12345678",
  title: "Laptop ASUS Zenbook",
  price: 5000000,
  seller_wa: "081234567890",
  seller_name: "Ahmad Dani",
  status: "active",
};

const mockPayments = [];

let mockSettingsPricing = null;
let mockProfileOverride = null;
let mockProfileOrError = null;
let mockUniversityOverride = undefined;
let mockListingInsertOverride = null;
const mockSellerProfileSelectCalls = [];

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: vi.fn(() => ({
    from: (table) => {
      if (table === "settings") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn(() => Promise.resolve({ data: mockSettingsPricing ? { value: mockSettingsPricing } : null, error: null })),
            })),
          })),
        };
      }
      if (table === "payments") {
        return {
          insert: vi.fn((data) => {
            mockPayments.push(data);
            return Promise.resolve({ data, error: null });
          }),
        };
      }
      if (table === "listings") {
        return {
          insert: vi.fn((data) => ({
            select: vi.fn(() => ({
              single: vi.fn(() => {
                if (typeof mockListingInsertOverride === "function") {
                  return Promise.resolve(mockListingInsertOverride(data));
                }
                return Promise.resolve({ data: { ...mockListing, ...data }, error: null });
              }),
            })),
          })),
          update: vi.fn(() => ({
            eq: vi.fn(() => Promise.resolve({ data: null, error: null })),
          })),
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
              in: vi.fn(() => Promise.resolve({ count: 1, error: null })),
            })),
          })),
        };
      }
      if (table === "seller_profiles") {
        const profile = mockProfileOverride !== undefined && mockProfileOverride !== null
          ? mockProfileOverride
          : mockProfileOverride === null
            ? { wa: "081234567890", name: "Ahmad Dani", store_status: "draf", home_university_id: "ui" }
            : null;
        return {
          select: vi.fn((columns) => {
            if (columns) mockSellerProfileSelectCalls.push(columns);
            return {
              eq: vi.fn(() => ({
                maybeSingle: vi.fn(() => Promise.resolve({ data: profile, error: null })),
              })),
              or: vi.fn(() => ({
                maybeSingle: vi.fn(() =>
                  Promise.resolve(
                    mockProfileOrError
                      ? { data: null, error: mockProfileOrError }
                      : { data: profile, error: null }
                  )
                ),
              })),
            };
          }),
          upsert: vi.fn(() => Promise.resolve({ data: null, error: null })),
        };
      }
      if (table === "universities") {
        const defaultUni = { id: "ui", code: "UI", name: "Universitas Indonesia", province_id: "dki-jakarta", status: "active" };
        const university = mockUniversityOverride === undefined ? defaultUni : mockUniversityOverride;
        return {
          select: vi.fn(() => ({
            eq: vi.fn((column) => column === "id"
              ? { maybeSingle: vi.fn(() => Promise.resolve({ data: university, error: null })) }
              : {
                  maybeSingle: vi.fn(() => Promise.resolve({ data: university, error: null })),
                  eq: vi.fn(() => ({ limit: vi.fn(() => Promise.resolve({ data: university ? [university] : [], error: null })) })),
                }),
          })),
        };
      }
      return {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
          })),
        })),
      };
    },
  })),
}));

vi.mock("@/lib/rateLimit", () => ({
  rateLimit: vi.fn(() => ({ ok: true })),
  rateLimitDistributed: vi.fn(() => ({ ok: true })),
  getClientIp: vi.fn(() => "127.0.0.1"),
}));

vi.mock("@/lib/moderationRules", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    moderateListing: vi.fn(() => Promise.resolve({ status: "approved", moderation_reason: "Lolos" })),
  };
});

vi.mock("@/lib/fonnte", () => ({
  postToGroup: vi.fn(() => Promise.resolve({ ok: true })),
  notifyCategorySubscribers: vi.fn(() => Promise.resolve({ ok: true })),
}));

vi.mock("@/lib/listingInstagram", () => ({
  autoPublishListingInstagram: vi.fn(() => Promise.resolve({ ok: true })),
}));

vi.mock("@/lib/webpush", () => ({
  pushListingBaru: vi.fn(() => Promise.resolve({ ok: true })),
}));

describe("Tahap 4 - Listing Route Paid vs Free Path Integrity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPayments.length = 0;
    mockSellerProfileSelectCalls.length = 0;
    mockProfileOverride = null;
    mockUniversityOverride = undefined;
    vi.spyOn(authLib, "getSellerSessionAsync").mockResolvedValue("081234567890");
  });

  it("handles paid mode correctly without dead code: creates payment record and returns paymentUrl", async () => {
    mockSettingsPricing = { freeMode: false, adFee: 5000, listingDays: 14 };
    vi.mocked(settingsLib.getSettings).mockResolvedValue({
      pricing: { freeMode: false, adFee: 5000, listingDays: 14 },
      campuses: [{ id: "ui", shortName: "UI", name: "Universitas Indonesia", provinceId: "dki-jakarta", active: true }],
    });

    const payload = {
      seller_name: "Ahmad Dani",
      seller_wa: "081234567890",
      title: "Buku Kalkulus Purcell Edisi 9",
      description: "Buku kuliah mulus untuk semester 1",
      price: "150.000",
      stock: 1,
      category: "Buku Kuliah",
      type: "barang",
    };

    const req = new Request("https://test.com/api/listings", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    const res = await listingsPost(req);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.isFreeMode).toBe(false);
    expect(json.paymentUrl).toBe("/qris.png");
    expect(json.amount).toBe(5000);
    expect(json.orderId).toBeDefined();

    // Pastikan record payments terbuat
    expect(mockPayments.length).toBe(1);
    expect(mockPayments[0].type).toBe("iklan");
    expect(mockPayments[0].amount).toBe(5000);
    expect(mockPayments[0].status).toBe("pending");

    // Pastikan belum disebarkan ke grup WA sebelum dibayar
    expect(fonnteLib.postToGroup).not.toHaveBeenCalled();
  });

  it("handles free mode correctly: activates listing and broadcasts immediately", async () => {
    // Mode gratis aktif
    mockSettingsPricing = { freeMode: true, adFee: 0, listingDays: 14 };
    vi.mocked(settingsLib.getSettings).mockResolvedValue({
      pricing: { freeMode: true, adFee: 0, listingDays: 14 },
      campuses: [{ id: "ui", shortName: "UI", name: "Universitas Indonesia", provinceId: "dki-jakarta", active: true }],
    });

    const payload = {
      seller_name: "Ahmad Dani",
      seller_wa: "081234567890",
      title: "Buku Kalkulus Purcell Edisi 9",
      description: "Buku kuliah mulus untuk semester 1",
      price: "150.000",
      stock: 1,
      category: "Elektronik",
      type: "barang",
    };

    const req = new Request("https://test.com/api/listings", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    const res = await listingsPost(req);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.isFreeMode).toBe(true);
    expect(json.paymentUrl).toBeNull();
    expect(mockPayments.length).toBe(0);

    // Di mode gratis langsung disiarkan
    expect(fonnteLib.postToGroup).toHaveBeenCalled();
  });

  it("handles missing seller profile university via loadUniversityProvince fallback without ReferenceError", async () => {
    mockProfileOverride = false;
    mockUniversityOverride = null;
    mockSettingsPricing = { freeMode: true, adFee: 0, listingDays: 14 };
    vi.mocked(settingsLib.getSettings).mockResolvedValue({
      pricing: { freeMode: true, adFee: 0, listingDays: 14 },
      campuses: [{ id: "usu", shortName: "USU", name: "Universitas Sumatera Utara", provinceId: "sumatera-utara", active: true }],
    });

    const payload = {
      seller_name: "Budi USU",
      seller_wa: "081234567890",
      title: "Kalkulus Purcell Edisi 9 Mulus",
      description: "COD di Pendopo USU",
      price: "75000",
      stock: 1,
      category: "Buku Kuliah",
      type: "barang",
      campus: "USU",
      image_url: null,
      images: [],
    };

    const req = new Request("https://test.com/api/listings", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    const res = await listingsPost(req);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.listing).toBeDefined();
    expect(json.isFreeMode).toBe(true);
  });

  it("retries insert without university FK columns when Postgres raises 23503 foreign key constraint", async () => {
    let attempts = 0;
    mockListingInsertOverride = (data) => {
      attempts += 1;
      if (attempts === 1) {
        return {
          data: null,
          error: {
            code: "23503",
            message: 'insert or update on table "listings" violates foreign key constraint "listings_university_id_fkey"',
          },
        };
      }
      return { data: { ...mockListing, ...data }, error: null };
    };
    mockSettingsPricing = { freeMode: true, adFee: 0, listingDays: 14 };
    vi.mocked(settingsLib.getSettings).mockResolvedValue({
      pricing: { freeMode: true, adFee: 0, listingDays: 14 },
    });

    const req = new Request("https://test.com/api/listings", {
      method: "POST",
      body: JSON.stringify({
        seller_name: "Ahmad Dani",
        seller_wa: "081234567890",
        title: "iPad Air M2 Garansi Resmi",
        description: "Mulus fullset COD USU",
        price: "7500000",
        stock: 1,
        category: "Elektronik",
        type: "barang",
      }),
    });

    const res = await listingsPost(req);
    const json = await res.json();
    mockListingInsertOverride = null;

    expect(res.status).toBe(200);
    expect(attempts).toBe(2);
    expect(json.listing?.university_id).toBeNull();
    expect(json.listing?.campus).toBeDefined();
  });

  it("retries with campus=null when legacy listings_campus_check (23514) rejects the campus value", async () => {
    let attempts = 0;
    mockListingInsertOverride = (data) => {
      attempts += 1;
      if (data.campus) {
        return {
          data: null,
          error: {
            code: "23514",
            message: 'new row for relation "listings" violates check constraint "listings_campus_check"',
          },
        };
      }
      return { data: { ...mockListing, ...data }, error: null };
    };
    mockSettingsPricing = { freeMode: true, adFee: 0, listingDays: 14 };
    vi.mocked(settingsLib.getSettings).mockResolvedValue({ pricing: { freeMode: true, adFee: 0, listingDays: 14 } });

    const req = new Request("https://test.com/api/listings", {
      method: "POST",
      body: JSON.stringify({
        seller_name: "Ahmad Dani",
        seller_wa: "081234567890",
        title: "Sepatu Futsal Specs Ukuran 42",
        description: "Baru dipakai dua kali",
        price: "150000",
        stock: 1,
        category: "Fashion",
        type: "barang",
      }),
    });

    const res = await listingsPost(req);
    const json = await res.json();
    mockListingInsertOverride = null;

    expect(res.status).toBe(200);
    expect(attempts).toBe(2);
    expect(json.listing?.campus).toBeNull();
  });

  it("reports the rejected constraint name when a 23514 cannot be recovered", async () => {
    mockListingInsertOverride = () => ({
      data: null,
      error: { code: "23514", message: 'new row for relation "listings" violates check constraint "listings_price_check"' },
    });
    mockSettingsPricing = { freeMode: true, adFee: 0, listingDays: 14 };
    vi.mocked(settingsLib.getSettings).mockResolvedValue({ pricing: { freeMode: true, adFee: 0, listingDays: 14 } });

    const req = new Request("https://test.com/api/listings", {
      method: "POST",
      body: JSON.stringify({
        seller_name: "Ahmad Dani",
        seller_wa: "081234567890",
        title: "Monitor LG 24 Inch IPS",
        description: "Normal tanpa dead pixel",
        price: "900000",
        stock: 1,
        category: "Elektronik",
        type: "barang",
      }),
    });

    const res = await listingsPost(req);
    const json = await res.json();
    mockListingInsertOverride = null;

    expect(res.status).toBe(400);
    expect(json.constraint).toBe("listings_price_check");
    expect(json.error).toContain("listings_price_check");
  });

  it("recovers when seller_profiles or-lookup errors (e.g. PGRST116 duplicate rows) and uses direct/body fallback", async () => {
    mockProfileOrError = { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" };
    mockProfileOverride = { wa: "081234567890", name: "Ahmad Dani", store_status: "draf", campus: "POLMED" };
    mockUniversityOverride = null;
    mockSettingsPricing = { freeMode: true, adFee: 0, listingDays: 14 };
    vi.mocked(settingsLib.getSettings).mockResolvedValue({
      pricing: { freeMode: true, adFee: 0, listingDays: 14 },
      campuses: [{ id: "polmed", shortName: "POLMED", name: "Politeknik Negeri Medan", provinceId: "sumatera-utara", active: true }],
    });

    const req = new Request("https://test.com/api/listings", {
      method: "POST",
      body: JSON.stringify({
        seller_name: "Ahmad Dani",
        seller_wa: "081234567890",
        title: "Kalkulator Ilmiah Casio FX-991EX",
        description: "Masih mulus jarang pakai",
        price: "250000",
        stock: 1,
        category: "Elektronik",
        type: "barang",
        campus: "POLMED",
      }),
    });

    const res = await listingsPost(req);
    const json = await res.json();
    mockProfileOrError = null;

    expect(res.status).toBe(200);
    expect(json.listing?.campus).toBe("POLMED");
  });

  it("uses canonical profile.wa for listings.seller_wa FK when session is Google/Email and recovers on listings_seller_wa_fkey", async () => {
    vi.mocked(authLib.getSellerSessionAsync).mockResolvedValue("google_user_999");
    mockProfileOverride = { wa: "google_user_999", name: "Penjual Google", store_status: "draf", home_university_id: "usu" };
    let attempts = 0;
    mockListingInsertOverride = (data) => {
      attempts += 1;
      if (attempts === 1) {
        expect(data.seller_wa).toBe("google_user_999");
        return {
          data: null,
          error: {
            code: "23503",
            message: 'insert or update on table "listings" violates foreign key constraint "listings_seller_wa_fkey"',
          },
        };
      }
      return { data: { ...mockListing, ...data }, error: null };
    };
    mockSettingsPricing = { freeMode: true, adFee: 0, listingDays: 14 };
    vi.mocked(settingsLib.getSettings).mockResolvedValue({ pricing: { freeMode: true, adFee: 0, listingDays: 14 } });

    const req = new Request("https://test.com/api/listings", {
      method: "POST",
      body: JSON.stringify({
        seller_name: "Penjual Google",
        seller_wa: "081234567890",
        title: "Charger MacBook Air Original",
        description: "Masih mulus COD USU",
        price: "350000",
        stock: 1,
        category: "Elektronik",
        type: "barang",
      }),
    });

    const res = await listingsPost(req);
    const json = await res.json();
    mockListingInsertOverride = null;

    expect(res.status).toBe(200);
    expect(attempts).toBe(2);
    expect(json.listing?.seller_wa).toBe("google_user_999");
  });

  it("allows posting when requireSellerWaForListing is enabled and seller profile has wa_verified=true (queries wa_verified)", async () => {
    mockProfileOverride = {
      wa: "082274348630",
      phone_wa: "082274348630",
      wa_verified: true,
      name: "Penjual Terverifikasi",
      store_status: "draf",
      home_university_id: "ui",
    };
    vi.spyOn(authLib, "getSellerSessionAsync").mockResolvedValue("082274348630");
    mockSettingsPricing = { freeMode: true, adFee: 0, listingDays: 14 };
    vi.mocked(settingsLib.getSettings).mockResolvedValue({
      pricing: { freeMode: true, adFee: 0, listingDays: 14 },
      admin: { requireSellerWaForListing: true },
    });

    const req = new Request("https://test.com/api/listings", {
      method: "POST",
      body: JSON.stringify({
        seller_name: "Penjual Terverifikasi",
        seller_wa: "082274348630",
        title: "Kamera Mirrorless Sony A6000",
        description: "Fungsi normal lengkap box",
        price: "4200000",
        stock: 1,
        category: "Elektronik",
        type: "barang",
      }),
    });

    const res = await listingsPost(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.listing?.title).toBe("Kamera Mirrorless Sony A6000");
    expect(mockSellerProfileSelectCalls.some((cols) => String(cols).includes("wa_verified"))).toBe(true);
  });

  it("rejects posting with SELLER_WA_REQUIRED when requireSellerWaForListing is enabled and wa_verified=false", async () => {
    mockProfileOverride = {
      wa: "082274348630",
      phone_wa: "082274348630",
      wa_verified: false,
      name: "Penjual Belum OTP",
      store_status: "draf",
      home_university_id: "ui",
    };
    vi.spyOn(authLib, "getSellerSessionAsync").mockResolvedValue("082274348630");
    mockSettingsPricing = { freeMode: true, adFee: 0, listingDays: 14 };
    vi.mocked(settingsLib.getSettings).mockResolvedValue({
      pricing: { freeMode: true, adFee: 0, listingDays: 14 },
      admin: { requireSellerWaForListing: true },
    });

    const req = new Request("https://test.com/api/listings", {
      method: "POST",
      body: JSON.stringify({
        seller_name: "Penjual Belum OTP",
        seller_wa: "082274348630",
        title: "Kamera Mirrorless Sony A6000",
        description: "Fungsi normal lengkap box",
        price: "4200000",
        stock: 1,
        category: "Elektronik",
        type: "barang",
      }),
    });

    const res = await listingsPost(req);
    const json = await res.json();

    expect(res.status).toBe(409);
    expect(json.code).toBe("SELLER_WA_REQUIRED");
  });
});
