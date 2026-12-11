import { formatWa } from "@/lib/constants";
import { registerBackgroundTask } from "@/lib/backgroundTasks";
import { notifyReceiptActivation } from "@/lib/receiptActivationNotifications";

const rejectionMessages = {
  receipt_duplicate: "Struk ini sudah pernah dipakai untuk transaksi lain.",
  receipt_invalid: "Data struk tidak valid.",
  receipt_amount_invalid: "Nominal struk tidak sesuai tagihan.",
  payment_not_pending: "Transaksi tidak lagi menunggu pembayaran.",
  payment_target_invalid: "Layanan terkait tidak lagi dapat diaktifkan.",
  payment_target_missing: "Layanan terkait tidak ditemukan.",
  payment_missing: "Tagihan tidak ditemukan.",
  payment_type_unsupported: "Jenis tagihan belum didukung untuk aktivasi otomatis.",
};

export async function settleReceiptPayment(supa, payment, extracted, imageHash, options = {}) {
  const amount = Number(payment.meta?.final_amount ?? payment.amount);
  const nominal = Number(extracted.nominal);
  if (extracted.is_struk_valid !== true || !Number.isSafeInteger(amount) || amount <= 0 || !Number.isFinite(nominal) || nominal < amount) {
    return { ok: false, status: 400, error: "Nominal tagihan atau struk tidak valid." };
  }
  const { data, error } = await supa.rpc("settle_ai_receipt_payment", {
    p_payment_id: payment.id,
    p_receipt_hash: imageHash,
    p_receipt_nominal: nominal,
    p_receipt_ref: String(extracted.ref_id || "").trim() || null,
  });
  if (error) {
    const message = rejectionMessages[error.message];
    return { ok: false, status: message ? 409 : 503,
      error: message || "Aktivasi pembayaran belum tersedia. Coba lagi nanti." };
  }
  if (data?.ok !== true || typeof data.already_paid !== "boolean") return { ok: false, status: 503, error: "Aktivasi pembayaran belum dapat dikonfirmasi." };

  let unlock;
  if (payment.meta?.unlock_wanted_id) {
    unlock = { pending: true };
    try {
      const { data: wanted } = await supa.from("wanted_listings")
        .select("buyer_wa,buyer_name,title").eq("id", payment.meta.unlock_wanted_id).maybeSingle();
      const buyerWa = formatWa(wanted?.buyer_wa);
      if (buyerWa) unlock = { buyer_wa: buyerWa, buyer_name: wanted.buyer_name, title: wanted.title };
    } catch {
      console.warn("[receipt-activation] Contact lookup unavailable after settlement.");
    }
  }
  if (!data.already_paid) {
    try {
      await registerBackgroundTask(notifyReceiptActivation(supa, payment, { ...options, unlock }).catch(() => {
        console.warn("[receipt-activation] Notification processing failed.");
      }));
    } catch {
      console.warn("[receipt-activation] Background registration failed.");
    }
  }
  return { ok: true, alreadyPaid: Boolean(data.already_paid), ...(unlock ? { unlock } : {}) };
}
