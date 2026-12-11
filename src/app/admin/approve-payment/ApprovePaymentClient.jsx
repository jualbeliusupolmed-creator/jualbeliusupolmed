"use client";

import { useState } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import { rupiah } from "@/lib/fees";

export default function ApprovePaymentClient({ payment: initialPayment, listing, wanted }) {
  const [payment, setPayment] = useState(initialPayment);
  const [submitting, setSubmitting] = useState(false);
  const [fundsChecked, setFundsChecked] = useState(false);

  if (!payment) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <Icon.Package className="mx-auto h-12 w-12 text-gray-300 dark:text-slate-650 mb-3" />
        <h1 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Transaksi Tidak Ditemukan</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 mb-6">Pembayaran tidak valid atau telah dihapus.</p>
        <Link href="/admin/overview" className="btn-primary px-4 py-2 text-xs">
          Kembali ke Dashboard Admin
        </Link>
      </div>
    );
  }

  const handleApprove = async () => {
    if (!fundsChecked) return;
    setSubmitting(true);
    try {
      // Tentukan action berdasarkan tipe pembayaran
      const isWantedUnlock = payment.meta?.unlock_wanted_id && payment.meta?.requester_wa;
      
      const payload = isWantedUnlock 
        ? { action: "approve_unlock_manual", payment_id: payment.id }
        : { action: "update_payment", id: payment.id, status: "paid" };

      const res = await fetch("/api/admin/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memproses persetujuan");
      
      toast.success("Pembayaran berhasil disetujui!");
      setPayment((p) => ({ ...p, status: "paid" }));
      if (data.warning) {
        toast.warning(data.warning);
      }
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Label tipe pembayaran
  const getTypeLabel = (type) => {
    const isWantedUnlock = payment.meta?.unlock_wanted_id && payment.meta?.requester_wa;
    if (isWantedUnlock) return "Buka Kontak (Dicari)";
    
    const map = {
      iklan: "Pendaftaran Iklan/Jasa Baru",
      bump: "Sundulan Iklan (Bump)",
      featured: "Iklan Unggulan (Featured)",
      renewal: "Perpanjangan Iklan",
      subscribe: "Langganan Paket Pro",
    };
    return map[type] || type;
  };

  return (
    <div className="mx-auto max-w-lg">
      <div className="card bg-white p-6 shadow-xl dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800">
        <div className="flex items-center gap-2 pb-4 border-b border-gray-100 dark:border-slate-800">
          <Link href="/admin/overview" className="text-gray-400 hover:text-gray-650 p-1 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800">
            ←
          </Link>
          <h1 className="text-base font-extrabold text-gray-900 dark:text-white">
            Persetujuan Transaksi QRIS Manual
          </h1>
        </div>

        <div className="mt-6 space-y-4 text-xs">
          {/* Status Badge */}
          <div className="flex justify-between items-center py-2.5 px-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
            <span className="font-semibold text-gray-500 dark:text-slate-400">Status Pembayaran</span>
            <span className={`badge px-2.5 py-1 text-[10px] font-bold uppercase rounded-full ${
              payment.status === "paid" 
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400" 
                : "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
            }`}>
              {payment.status === "paid" ? "Paid (Lunas)" : "Pending (Menunggu Persetujuan)"}
            </span>
          </div>

          {/* Details */}
          <div className="border border-gray-100 dark:border-slate-800/80 rounded-xl divide-y divide-gray-100 dark:divide-slate-800">
            <div className="p-3 flex justify-between gap-4">
              <span className="text-gray-400 dark:text-slate-500">Tipe Layanan</span>
              <span className="font-bold text-gray-700 dark:text-slate-300">{getTypeLabel(payment.type)}</span>
            </div>
            <div className="p-3 flex justify-between gap-4">
              <span className="text-gray-400 dark:text-slate-500">Order ID</span>
              <span className="font-semibold text-gray-700 dark:text-slate-300 font-mono select-all">{payment.midtrans_order_id}</span>
            </div>
            <div className="p-3 flex justify-between gap-4">
              <span className="text-gray-400 dark:text-slate-500">Nominal Transfer</span>
              <span className="font-extrabold text-emerald-600 dark:text-emerald-400">{rupiah(payment.amount)}</span>
            </div>
          </div>

          {/* Listing Details */}
          {listing && (
            <div className="mt-4 p-4 bg-blue-50/20 dark:bg-blue-950/10 border border-blue-100 dark:border-blue-900/30 rounded-xl space-y-2">
              <h3 className="font-bold text-blue-800 dark:text-blue-400 text-xs">Detail Iklan:</h3>
              <p className="text-gray-700 dark:text-slate-300"><span className="font-medium text-gray-400">Judul Barang:</span> {listing.title}</p>
              <p className="text-gray-700 dark:text-slate-300"><span className="font-medium text-gray-400">Penjual:</span> {listing.seller_name}</p>
              <p className="text-gray-700 dark:text-slate-300"><span className="font-medium text-gray-400">WhatsApp Penjual:</span> {listing.seller_wa}</p>
            </div>
          )}

          {/* Wanted (Buka Kontak) Details */}
          {wanted && (
            <div className="mt-4 p-4 bg-indigo-50/20 dark:bg-indigo-950/10 border border-indigo-100 dark:border-indigo-900/30 rounded-xl space-y-2">
              <h3 className="font-bold text-indigo-800 dark:text-indigo-400 text-xs">Detail Buka Kontak:</h3>
              <p className="text-gray-700 dark:text-slate-300"><span className="font-medium text-gray-400">Pencarian Barang:</span> {wanted.title}</p>
              <p className="text-gray-700 dark:text-slate-300"><span className="font-medium text-gray-400">Pembeli (Target):</span> {wanted.buyer_name} ({wanted.buyer_wa})</p>
              <p className="text-gray-700 dark:text-slate-300"><span className="font-medium text-gray-400">WhatsApp Penerima:</span> {payment.meta?.requester_wa}</p>
            </div>
          )}

          {payment.meta?.receipt_review === "pending" && (
            <div className="rounded-xl border border-amber-200 p-3 text-sm dark:border-amber-800">
              <p className="font-semibold">Struk menunggu rekonsiliasi</p>
              <p>Nominal terbaca: {rupiah(payment.meta.receipt_nominal || 0)}</p>
              <p>Referensi terbaca: {payment.meta.receipt_ref || "Tidak tersedia"}</p>
              <p>Hasil pembacaan AI belum membuktikan dana masuk. Cocokkan dengan mutasi rekening penerima.</p>
            </div>
          )}
          {payment.status !== "paid" && (
            <label className="flex gap-2 items-start text-sm">
              <input type="checkbox" checked={fundsChecked} onChange={(event) => setFundsChecked(event.target.checked)} />
              Saya sudah mencocokkan nominal dan referensi dengan dana masuk di rekening penerima.
            </label>
          )}

          {/* Action buttons */}
          <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-col gap-2">
            {payment.status !== "paid" ? (
              <button
                onClick={handleApprove}
                disabled={submitting || !fundsChecked}
                className="btn-primary w-full py-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg flex items-center justify-center gap-1.5"
              >
                {submitting ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <span> Setujui &amp; Aktifkan Layanan</span>
                )}
              </button>
            ) : (
              <div className="w-full py-2.5 text-center text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 rounded-lg select-none">
                 Pembayaran Ini Sudah Disetujui (Lunas)
              </div>
            )}
            <Link
              href="/admin/overview"
              className="btn-outline w-full py-2.5 text-center text-xs font-bold bg-white hover:bg-gray-50 dark:bg-slate-950 dark:hover:bg-slate-900 rounded-lg"
            >
              Kembali ke Dashboard Admin
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
