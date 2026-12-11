import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/listingInstagram", () => ({ autoPublishListingInstagram: vi.fn() }));
vi.mock("@/lib/instagramQueue", () => ({ siteOriginFromRequest: vi.fn() }));
vi.mock("@/lib/settings", () => ({ getSettings: vi.fn() }));
vi.mock("@/lib/fonnte", () => ({ postToGroup: vi.fn(), postWantedToGroup: vi.fn(async () => ({ ok: true })), sendWa: vi.fn() }));
vi.mock("@/lib/webpush", () => ({ pushListingBaru: vi.fn() }));
vi.mock("@/lib/backgroundTasks", () => ({ registerBackgroundTask: vi.fn() }));
import { updateAdminPayment } from "./admin-finance-actions";

describe("manual payment reconciliation", () => {
  it("does not reopen a settled payment for another activation", async () => {
    const query = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: async () => ({ data: { status: "paid", type: "iklan" } }) };
    const from = vi.fn(() => query);
    const result = await updateAdminPayment({ supa: { from }, paymentId: "payment-1", status: "pending" });
    expect(result).toMatchObject({ ok: false, status: 409 });
    expect(from).toHaveBeenCalledTimes(1);
  });

  it("activates the WTB request after an admin reconciles its receipt", async () => {
    const current = { status: "pending", type: "iklan", meta: { wanted_id: "wanted-1", receipt_review: "pending", verification_source: "ai_receipt" } };
    const paid = { ...current, id: "payment-1", status: "paid" };
    let writes = 0;
    const paymentQuery = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
      update: vi.fn().mockImplementation(() => { writes += 1; return paymentQuery; }),
      maybeSingle: async () => ({ data: writes ? paid : current }) };
    const wantedQuery = { update: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(), maybeSingle: async () => ({ data: { id: "wanted-1", title: "Buku" } }) };
    const insert = vi.fn(async () => ({ error: null }));
    const from = vi.fn((table) => table === "payments" ? paymentQuery : table === "wanted_listings" ? wantedQuery : { insert });
    const result = await updateAdminPayment({ supa: { from }, paymentId: "payment-1", status: "paid", actorId: "admin-test" });
    expect(result.ok).toBe(true);
    expect(paymentQuery.update).toHaveBeenCalledWith({ status: "paid", meta: expect.objectContaining({ verification_source: "manual_admin", receipt_review: "approved", reconciled_by: "admin-test" }) });
    expect(wantedQuery.update).toHaveBeenCalledWith({ status: "active" });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ action: "payment_status_changed" }));
  });
});
