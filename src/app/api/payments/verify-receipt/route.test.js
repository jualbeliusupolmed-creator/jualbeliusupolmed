import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  getAdminClient: vi.fn(),
  getSellerSessionAsync: vi.fn(),
  verifyReceiptImage: vi.fn(),
  checkReceiverName: vi.fn(() => ({ ok: true })),
  rateLimit: vi.fn(() => ({ ok: true })),
  getClientIp: vi.fn(() => "test-ip"),
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: mocks.getAdminClient,
}));

vi.mock("@/lib/auth", () => ({
  getSellerSessionAsync: mocks.getSellerSessionAsync,
}));

vi.mock("@/lib/gemini", () => ({
  verifyReceiptImage: mocks.verifyReceiptImage,
  checkReceiverName: mocks.checkReceiverName,
}));

vi.mock("@/lib/receiptHash", () => ({
  computeImageHash: vi.fn(() => "redacted-receipt-hash"),
  checkReceiptHashDuplicate: vi.fn(async () => ({ isDuplicate: false })),
  saveReceiptHash: vi.fn(),
}));

vi.mock("@/lib/rateLimit", () => ({
  rateLimit: mocks.rateLimit,
  getClientIp: mocks.getClientIp,
}));

function createRequest() {
  const receipt = {
    size: 18,
    type: "image/jpeg",
    arrayBuffer: async () => new ArrayBuffer(18),
  };
  return {
    formData: async () => ({
      get: (name) =>
        name === "transactionId"
          ? "WNT-example-order"
          : name === "receipt"
            ? receipt
            : null,
    }),
  };
}

function mockPaymentLookup(status = "pending") {
  const supa = {
    from: vi.fn((table) => {
      if (table === "payments") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(async () => ({
                data: {
                  id: "payment-id",
                  amount: 1000,
                  status,
                  meta: { wanted_id: "wanted-id" },
                },
              })),
            })),
          })),
        };
      }

      return {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn(async () => ({
              data: { buyer_wa: "081234567890" },
              error: null,
            })),
          })),
        })),
      };
    }),
  };
  mocks.getAdminClient.mockReturnValue(supa);
  return supa;
}

describe("POST /api/payments/verify-receipt WTB authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rateLimit.mockReturnValue({ ok: true });
    mocks.getClientIp.mockReturnValue("test-ip");
  });

  it("requires a signed-in owner before verifying a WTB receipt", async () => {
    mockPaymentLookup();
    mocks.getSellerSessionAsync.mockResolvedValue(null);

    const response = await POST(createRequest());
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.success).toBe(false);
    expect(mocks.verifyReceiptImage).not.toHaveBeenCalled();
  });

  it("does not disclose paid status to another account with an order ID", async () => {
    mockPaymentLookup("paid");
    mocks.getSellerSessionAsync.mockResolvedValue("6289999999999");

    const response = await POST(createRequest());
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.success).toBe(false);
    expect(mocks.verifyReceiptImage).not.toHaveBeenCalled();
  });

  it("allows the WTB owner to reach receipt validation", async () => {
    mockPaymentLookup();
    mocks.getSellerSessionAsync.mockResolvedValue("6281234567890");
    mocks.verifyReceiptImage.mockResolvedValue({ is_struk_valid: false });

    const response = await POST(createRequest());
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toContain("bukan struk transfer");
    expect(mocks.verifyReceiptImage).toHaveBeenCalledOnce();
  });
});
