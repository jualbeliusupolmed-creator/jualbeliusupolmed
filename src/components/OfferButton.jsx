"use client";

import { useState } from "react";
import Link from "next/link";
import { rupiah } from "@/lib/fees";
import { buildSlug } from "@/lib/slug";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useTransactionMode } from "@/lib/useTransactionMode";
import { openWhatsAppContact } from "@/lib/openWhatsAppContact";

export default function OfferButton({ listing, className, children }) {
  const [open, setOpen] = useState(false);
  const [offerPrice, setOfferPrice] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [campusError, setCampusError] = useState("");
  const router = useRouter();
  const { isWaMode } = useTransactionMode();

  async function submit(e) {
    e.preventDefault();
    if (!offerPrice) {
      toast.error("Masukkan harga tawaran.");
      return;
    }
    const priceNum = Number(offerPrice.replace(/\D/g, ""));
    if (!Number.isSafeInteger(priceNum) || priceNum <= 0) {
      toast.error("Harga tawaran harus lebih dari Rp0.");
      return;
    }
    setBusy(true);
    setCampusError("");

    // MODE 1: DIRECT WHATSAPP (hanya bila penjual punya WA terverifikasi OTP)
    if (isWaMode && listing?.has_seller_wa !== false) {
      try {
        // Catat interaksi ke backend
        fetch("/api/minat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            listing_id: listing.id,
            offer_price: priceNum,
            notes: message || undefined,
          }),
        }).catch(() => {});

        const slug = buildSlug(listing.title, listing.id);
        const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://www.kampuskita.my.id";
        const productLink = `${baseUrl}/produk/${slug}`;

        const finalMessage = `Halo ${listing.seller_name || "Penjual"},\n\nSaya ingin mengajukan penawaran harga sebesar *${rupiah(priceNum)}* (harga yang tercantum: ${rupiah(listing.price)}) untuk barang:\n*${listing.title}*\n${message ? `Catatan: "${message}"\n` : ""}${productLink}\n\nApakah harganya bisa disetujui? Terima kasih!`;
        if (!openWhatsAppContact(listing.id, finalMessage)) throw new Error("Izinkan pop-up untuk membuka WhatsApp penjual.");
        toast.success("Membuka WhatsApp untuk mengirim tawaran...");
        setOpen(false);
      } catch (err) {
        toast.error("Gagal membuka WhatsApp.");
      } finally {
        setBusy(false);
      }
      return;
    }

    // MODE 2: IN-APP DIRECT MESSAGE
    try {
      const finalMessage = `Halo, saya ingin mengajukan tawaran sebesar ${rupiah(priceNum)} untuk barang ini.${message ? " " + message : ""}`;

      const res = await fetch("/api/chat/marketplace/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          message: finalMessage,
          offerPrice: priceNum,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          toast.error("Silakan masuk/login terlebih dahulu untuk menawar harga.");
          router.push("/dashboard/login");
          return;
        }
        if (res.status === 409 && /universitas|profil|kampus|provinsi/i.test(data.error || "")) {
          const errMsg = data.error || "Pilih universitas acuan di profil sebelum menghubungi penjual.";
          setCampusError(errMsg);
          toast.error(errMsg, {
            duration: 6000,
            action: {
              label: "Atur Kampus",
              onClick: () => router.push("/dashboard?tab=profil"),
            },
          });
          return;
        }
        throw new Error(data.error || "Gagal memulai chat");
      }

      toast.success("Tawaran terkirim!");
      setOpen(false);
      router.push(`/chat?room=${data.roomId}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={className || "w-full flex items-center justify-center gap-2 rounded-full border border-[#e2f0e6] bg-white px-4 py-2.5 text-xs font-bold text-[#003622] hover:bg-[var(--bg-surface-2)] dark:border-white/15 dark:bg-[var(--bg-surface-1)] dark:text-[var(--text-ink)] dark:hover:bg-white/5 transition-colors"}
      >
        {children || "Ajukan Tawaran Harga"}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#e2f0e6] dark:border-white/10 bg-white dark:bg-[var(--bg-surface-1)] shadow-2xl overflow-hidden animate-fade-in">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e2f0e6] dark:border-white/10">
              <p className="font-extrabold text-sm text-[#101f15] dark:text-[var(--text-ink)]">Tawaran Harga</p>
              <button onClick={() => setOpen(false)} className="text-[#59645c] hover:text-[#101f15] text-lg leading-none">×</button>
            </div>

            <form onSubmit={submit} className="p-5 space-y-3.5">
              {campusError && (
                <div role="alert" className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200 space-y-2">
                  <p className="font-semibold">{campusError}</p>
                  <Link
                    href="/dashboard?tab=profil"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center justify-center rounded-full bg-[#134e35] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#0b3826] transition-colors"
                  >
                    Atur Kampus di Profil
                  </Link>
                </div>
              )}
              <p className="text-xs text-[#404943] dark:text-[#9db8a2]">
                Harga listing: <strong className="text-[#003622] dark:text-[#ceeb7a]">{rupiah(listing.price)}</strong>
              </p>

              <div>
                <label className="label text-xs">Harga Tawaranmu (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={offerPrice ? Number(offerPrice.replace(/\D/g, "")).toLocaleString("id-ID") : ""}
                  onChange={(e) => setOfferPrice(e.target.value.replace(/\D/g, ""))}
                  placeholder="Contoh: 500.000"
                  className="input text-sm"
                  required
                />
              </div>
              <div>
                <label className="label text-xs">Pesan (opsional)</label>
                <input type="text" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Misal: bisa COD hari ini?" className="input text-sm" />
              </div>

              <button type="submit" disabled={busy} className="w-full rounded-full bg-[#134e35] hover:bg-[#134e35] text-white font-extrabold text-xs py-3 px-5 transition-colors disabled:opacity-50">
                {busy
                  ? "Memproses…"
                  : isWaMode
                  ? "Kirim Tawaran via WhatsApp"
                  : "Chat Penjual & Ajukan Tawaran"}
              </button>
              <p className="text-[10px] text-center text-[#59645c] dark:text-[#9db8a2]">
                {isWaMode
                  ? "Tawaran akan dikirimkan langsung ke nomor WhatsApp penjual."
                  : "Kamu akan diarahkan ke ruang Obrolan Transaksi."}
              </p>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
