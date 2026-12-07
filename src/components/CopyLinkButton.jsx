"use client";

import { useState } from "react";
import { Icon } from "@/components/Icons";

export default function CopyLinkButton({ listing, className = "", compact = false }) {
  const [copied, setCopied] = useState(false);

  const url =
    typeof window !== "undefined"
      ? window.location.href
      : `${process.env.NEXT_PUBLIC_BASE_URL || ""}/produk/${listing.id}`;

  async function handleCopy() {
    try {
      if (navigator.share) {
        // Native share (mobile)
        await navigator.share({
          title: listing.title,
          text: `Cek barang ini di Kampus Kita: ${listing.title} — ${
            listing.price
              ? `Rp${Number(listing.price).toLocaleString("id-ID")}`
              : ""
          }`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // fallback: copy saja
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {}
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Salin link produk"
      className={
        className ||
        "btn-outline flex items-center justify-center gap-1.5 text-xs font-medium"
      }
    >
      {compact ? (
        <>
          <Icon.Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{copied ? "Tersalin!" : "Salin"}</span>
        </>
      ) : (
        <>{copied ? "Tersalin!" : "Salin Link"}</>
      )}
    </button>
  );
}
