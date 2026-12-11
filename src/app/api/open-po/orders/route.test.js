import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ session: vi.fn(), client: vi.fn(), rate: vi.fn(), region: vi.fn(), university: vi.fn() }));
vi.mock("@/lib/openPoSession", () => ({ getOpenPoSession: mocks.session }));
vi.mock("@/lib/supabaseAdmin", () => ({ getAdminClient: mocks.client }));
vi.mock("@/lib/rateLimit", () => ({ rateLimitDistributed: mocks.rate }));
vi.mock("@/lib/marketplaceRegion", () => ({ loadMarketplaceRegion: mocks.region, loadUniversityProvince: mocks.university }));
vi.mock("@/lib/fonnte", () => ({ sendWa: vi.fn() }));
vi.mock("@/lib/webpush", () => ({ pushToWa: vi.fn() }));
import { POST, PATCH } from "./route";

const request = (body) => ({ json: async () => body });
beforeEach(() => {
  vi.clearAllMocks();
  mocks.session.mockResolvedValue({ wa: "6281234567890" });
  mocks.rate.mockResolvedValue({ ok: true });
});

describe("Open PO order boundaries", () => {
  it("rejects an unsigned reservation before touching the database", async () => {
    mocks.session.mockResolvedValue({ wa: "", error: "Masuk kembali", status: 401 });
    expect((await POST(request({}))).status).toBe(401);
    expect(mocks.client).not.toHaveBeenCalled();
  });

  it.each([0, -1, 1.5, 1001])("rejects invalid quantity %s", async (quantity) => {
    expect((await POST(request({ batchId: "batch-1", buyerName: "Pembeli", quantity, contactConsent: true }))).status).toBe(400);
    expect(mocks.client).not.toHaveBeenCalled();
  });

  it("requires consent before sharing contact details", async () => {
    expect((await POST(request({ batchId: "batch-1", buyerName: "Pembeli", quantity: 1 }))).status).toBe(400);
    expect(mocks.client).not.toHaveBeenCalled();
  });

  it("does not confirm an empty RPC response", async () => {
    mocks.region.mockResolvedValue({ province: "sumatera-utara" });
    mocks.university.mockResolvedValue({ province_id: "sumatera-utara" });
    const query = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn(async () => ({ data: { product: { university_id: "usu" } } })) };
    mocks.client.mockReturnValue({ from: () => query, rpc: async () => ({ data: null, error: null }) });
    expect((await POST(request({ batchId: "batch-1", buyerName: "Pembeli", quantity: 1, contactConsent: true }))).status).toBe(503);
  });

  it("does not claim an empty status transition succeeded", async () => {
    const rpc = vi.fn(async () => ({ data: null, error: null }));
    mocks.client.mockReturnValue({ rpc });
    expect((await PATCH(request({ orderId: "order-1", status: "fulfilled" }))).status).toBe(409);
    expect(rpc).toHaveBeenCalledWith("update_open_po_order_status", expect.objectContaining({ p_actor_wa: "6281234567890" }));
  });
});
