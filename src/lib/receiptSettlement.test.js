import { beforeEach, describe, expect, it, vi } from "vitest";
const notify = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("@/lib/receiptActivationNotifications", () => ({ notifyReceiptActivation: notify }));
import { settleReceiptPayment } from "./receiptSettlement";

const payment = { id: "bill-test", amount: 1000 };
const extracted = { is_struk_valid: true, nominal: 1000 };
beforeEach(() => vi.clearAllMocks());

describe("shared automatic receipt approval", () => {
  it("uses atomic settlement and only notifies the winning request", async () => {
    const rpc = vi.fn(async () => ({ data: { ok: true, already_paid: false } }));
    expect(await settleReceiptPayment({ rpc }, payment, extracted, "a".repeat(64))).toMatchObject({ ok: true, alreadyPaid: false });
    expect(rpc).toHaveBeenCalledWith("settle_ai_receipt_payment", expect.objectContaining({ p_payment_id: payment.id }));
    expect(notify).toHaveBeenCalledOnce();
    rpc.mockResolvedValue({ data: { ok: true, already_paid: true } });
    expect((await settleReceiptPayment({ rpc }, payment, extracted, "a".repeat(64))).alreadyPaid).toBe(true);
    expect(notify).toHaveBeenCalledOnce();
  });
  it.each([0, -1, "invalid"])("rejects an invalid stored amount %s before settlement", async (amount) => {
    const rpc = vi.fn();
    expect((await settleReceiptPayment({ rpc }, { ...payment, amount }, extracted, "hash")).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("does not settle a rejected AI result", async () => {
    const rpc = vi.fn();
    expect((await settleReceiptPayment({ rpc }, payment, { ...extracted, is_struk_valid: false }, "hash")).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("does not activate or notify on duplicate receipts", async () => {
    const rpc = vi.fn(async () => ({ error: { message: "receipt_duplicate" } }));
    expect(await settleReceiptPayment({ rpc }, payment, extracted, "hash")).toMatchObject({ ok: false, status: 409 });
    expect(notify).not.toHaveBeenCalled();
  });
  it("does not fall back to non-atomic approval if the migration is missing", async () => {
    const rpc = vi.fn(async () => ({ error: { code: "PGRST202" } }));
    expect(await settleReceiptPayment({ rpc }, payment, extracted, "hash")).toMatchObject({ ok: false, status: 503 });
    expect(notify).not.toHaveBeenCalled();
  });
});
