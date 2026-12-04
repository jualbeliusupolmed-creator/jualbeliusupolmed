"use client";

import { useState } from "react";
import { buildSlug } from "@/lib/slug";
import { useRouter } from "next/navigation";
import { useTransactionMode } from "@/lib/useTransactionMode";
import { openWhatsAppContact } from "@/lib/openWhatsAppContact";
import { toast } from "sonner";

const TEMPLATES = [
  (title) => `Halo, apakah "${title}" masih tersedia?`,
  (title) => `Berapa harga final untuk "${title}"? Boleh nego?`,
  (title) => `Bisa COD di mana untuk "${title}"?`,
];

// Tombol "Minat": Mengikuti mode transaksi global (Mode 1: WA langsung vs Mode 2: In-App DM)
export default function MinatButton({ listing, className, children }) {
  const [busy, setBusy] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [customMsg, setCustomMsg] = useState("");

  const router = useRouter();
  const { isWaMode } = useTransactionMode();

  async function sendMinat(text) {
    setShowPicker(false);
    setBusy(true);

    // MODE 1: DIRECT WHATSAPP
    if (isWaMode) {
      try {
        // Catat interaksi minat ke backend (fire-and-forget)
        fetch("/api/minat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            listing_id: listing.id,
            notes: text || undefined,
          }),
        }).catch(() => {});

        const slug = buildSlug(listing.title, listing.id);
        const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://www.kampuskita.my.id";
        const productLink = `${baseUrl}/produk/${slug}`;

        const fullMsg = `Halo ${listing.seller_name || "Penjual"},\n\n${text}\n\n*${listing.title}*\n${productLink}`;
        if (!openWhatsAppContact(listing.id, fullMsg)) throw new Error("Izinkan pop-up untuk membuka WhatsApp penjual.");
        toast.success("Membuka WhatsApp penjual...");
      } catch (err) {
        toast.error("Gagal membuka WhatsApp.");
      } finally {
        setBusy(false);
      }
      return;
    }

    // MODE 2: IN-APP DIRECT MESSAGE
    try {
      const res = await fetch("/api/chat/marketplace/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId: listing.id, message: text }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          toast.error("Silakan masuk/login terlebih dahulu untuk chat penjual.");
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
          setBusy(false);
          return;
        }
        throw new Error(data.error || "Gagal memulai chat");
      }

      router.push(`/chat?room=${data.roomId}`);
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setShowPicker(true)}
        disabled={busy}
        className={className || "btn-wa w-full"}
      >
        {children || (busy
          ? "Memproses…"
          : isWaMode
          ? " Chat Penjual via WhatsApp"
          : " Minat / Chat Penjual")}
      </button>

      {/* Template Picker Modal */}
      {showPicker && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowPicker(false)}
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#e2f0e6] dark:border-white/10 bg-white dark:bg-[var(--bg-surface-1)] shadow-xl overflow-hidden motion-safe:animate-fade-in motion-reduce:animate-none">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e2f0e6] dark:border-white/10">
              <p className="font-extrabold text-sm text-[#101f15] dark:text-[var(--text-ink)] flex items-center gap-1.5">
                {isWaMode ? "Chat WhatsApp Penjual" : "Pilih Pesan ke Penjual"}
              </p>
              <button
                type="button"
                onClick={() => setShowPicker(false)}
                aria-label="Tutup pilihan pesan"
                className="text-[#59645c] hover:text-[#101f15] text-lg leading-none transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-[#003622] disabled:opacity-50"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="inline-block h-[1em] w-[1em] shrink-0 align-[-0.125em] fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            </div>

            {/* Templates */}
            <div className="p-4 space-y-2">
              {TEMPLATES.map((tpl, i) => {
                const msg = tpl(listing.title);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => sendMinat(msg)}
                    className="w-full text-left rounded-2xl border border-[#e2f0e6] dark:border-white/10 bg-[var(--bg-canvas)] dark:bg-white/5 px-4 py-3 text-sm text-[#101f15] dark:text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] hover:border-[#134e35] dark:hover:bg-[#134e35]/30 transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-[#003622] disabled:opacity-50"
                  >
                    {msg}
                  </button>
                );
              })}

              {/* Custom message */}
              <div className="pt-1">
                <p className="text-xs text-slate-400 dark:text-slate-500 mb-1.5 px-1">
                  Atau ketik pesan sendiri:
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customMsg}
                    onChange={(e) => setCustomMsg(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && customMsg.trim() && sendMinat(customMsg.trim())
                    }
                    placeholder="Tulis pesan…"
                    className="input flex-1 text-sm py-2"
                  />
                  <button
                    type="button"
                    onClick={() => customMsg.trim() && sendMinat(customMsg.trim())}
                    disabled={!customMsg.trim()}
                    className="btn-wa px-3 text-sm disabled:opacity-40 transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600"
                  >
                    Kirim
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
