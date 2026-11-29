"use client";

import { Icon } from "@/components/Icons";
import { toast } from "sonner";

export default function NativeShareButton({ listing }) {
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: listing.title,
          text: `Cek ${listing.title} di Kampus Kita`,
          url: window.location.href,
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Error sharing:", err);
        }
      }
    } else {
      // Browser tanpa Web Share API (mis. desktop Firefox): salin link saja
      try {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Link disalin ke clipboard");
      } catch {
        toast.error("Gagal menyalin link. Salin manual dari address bar ya.");
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="flex w-full items-center justify-center gap-2 rounded-full border border-[#e2f0e6] bg-white px-4 py-2.5 text-xs font-bold text-[#003622] shadow-xs hover:bg-[var(--bg-surface-2)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-[#003622] disabled:opacity-50 dark:border-white/15 dark:bg-[var(--bg-surface-1)] dark:text-[var(--text-ink)] dark:hover:bg-white/5 transition-colors"
      aria-label="Bagikan informasi barang ini"
    >
      <Icon.Share className="h-4 w-4" aria-hidden="true" />
      <span>Bagikan</span>
    </button>
  );
}
