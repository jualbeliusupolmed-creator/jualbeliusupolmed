"use client";

import { useState } from "react";
import { rupiah } from "@/lib/fees";
import { buildSlug } from "@/lib/slug";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useTransactionMode } from "@/lib/useTransactionMode";
import { openWhatsAppContact } from "@/lib/openWhatsAppContact";

function canUseVerifiedWa(listing, isWaMode) {
  if (!isWaMode || !listing || listing.has_seller_wa === false) return false;
  const prof = listing.seller_profiles;
  if (prof && Object.hasOwn(prof, "wa_verified") && prof.wa_verified !== true) return false;
  return true;
}

export default function OfferButton({ listing, className, children }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { isWaMode, loading: modeLoading } = useTransactionMode();

  async function handleClick() {
    if (!listing?.id || busy) return;
    setBusy(true);

    let effectiveWaMode = isWaMode;
    if (modeLoading) {
      try {
        const modeRes = await fetch("/api/settings/transaction-mode");
        const modeData = await modeRes.json().catch(() => ({}));
        if (modeData?.mode) effectiveWaMode = modeData.mode === "whatsapp";
      } catch {}
    }

    const slug = buildSlug(listing.title, listing.id);
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://www.kampuskita.my.id";
    const productLink = `${baseUrl}/produk/${slug}`;

    if (canUseVerifiedWa(listing, effectiveWaMode)) {
      try {
        fetch("/api/minat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listing_id: listing.id }),
        }).catch(() => {});

        const finalMessage = `Halo ${listing.seller_name || "Kak"}, saya tertarik dan ingin menawar "${listing.title}" (${rupiah(listing.price)}) di Kampus Kita.\n${productLink}\n\nApakah masih tersedia?`;
        if (!openWhatsAppContact(listing.id, finalMessage)) {
          toast.error("Izinkan pop-up browser untuk membuka WhatsApp penjual.");
          return;
        }
        toast.success("Membuka WhatsApp penjual...");
      } catch {
        toast.error("Gagal membuka WhatsApp.");
      } finally {
        setBusy(false);
      }
      return;
    }

    try {
      const res = await fetch("/api/chat/marketplace/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          message: `Halo, saya tertarik dengan "${listing.title || "barang ini"}" (${rupiah(listing.price)}). Apakah masih tersedia dan bisa nego?`,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status === 401) {
          toast.error("Silakan masuk terlebih dahulu untuk menghubungi penjual.");
          router.push("/dashboard/login");
          return;
        }
        if (res.status === 409 && /universitas|profil|kampus|provinsi/i.test(data.error || "")) {
          toast.error(data.error || "Pilih universitas acuan di profil sebelum menghubungi penjual.", {
            duration: 6000,
            action: {
              label: "Atur Kampus",
              onClick: () => router.push("/dashboard?tab=profil"),
            },
          });
          return;
        }
        throw new Error(data.error || "Gagal memulai obrolan.");
      }

      router.push(`/chat?room=${data.roomId}`);
    } catch (err) {
      toast.error(err?.message || "Gagal memulai obrolan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleClick}
      className={className || "w-full flex items-center justify-center gap-2 rounded-full border border-[#e2f0e6] bg-white px-4 py-2.5 text-xs font-bold text-[#003622] hover:bg-[var(--bg-surface-2)] dark:border-white/15 dark:bg-[var(--bg-surface-1)] dark:text-[var(--text-ink)] dark:hover:bg-white/5 transition-colors disabled:opacity-60"}
    >
      {busy ? "Menghubungkan..." : children || "Hubungi Penjual"}
    </button>
  );
}
