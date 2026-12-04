"use client";

import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { generatePromoPosterPng } from "@/lib/posterGenerator";

export default function DownloadPosterButton({
  badge = "KAMPUS KITA",
  title = "",
  priceText = "",
  metaLine = "",
  sellerName = "",
  imageUrl = "",
  linkPath = "/",
  filename = "poster-kampuskita.png",
  label = "Poster",
  className = "",
}) {
  const [busy, setBusy] = useState(false);

  async function handleDownload(event) {
    event?.preventDefault?.();
    event?.stopPropagation?.();
    if (busy) return;
    setBusy(true);
    try {
      const origin =
        typeof window !== "undefined"
          ? window.location.host
          : "kampuskita.my.id";
      const cleanPath = String(linkPath || "/").startsWith("/")
        ? linkPath
        : `/${linkPath}`;
      const blob = await generatePromoPosterPng({
        badge,
        title,
        priceText,
        metaLine,
        sellerName,
        imageUrl,
        linkText: `${origin}${cleanPath}`.slice(0, 56),
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Poster PNG siap dibagikan ke Story / Status WA!");
    } catch (cause) {
      toast.error(cause?.message || "Gagal membuat poster.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={busy}
      title="Unduh Poster Story / Status WA"
      aria-label="Unduh Poster"
      className={
        className ||
        "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-700/25 bg-emerald-50/70 px-3 py-2 text-xs font-bold text-[#134e35] hover:bg-emerald-100/80 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-[#34d399]"
      }
    >
      {busy ? (
        <LoaderCircle className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      {label ? <span>{busy ? "Membuat…" : label}</span> : null}
    </button>
  );
}
