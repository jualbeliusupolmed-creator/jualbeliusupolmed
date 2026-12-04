"use client";

import { useState } from "react";
import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { compressImage, validateImageFile } from "@/lib/image";
import { uploadMedia } from "@/lib/upload";

/**
 * Direct image file uploader that validates, converts to WebP in-browser,
 * uploads via /api/upload, and returns the hosted WebP URL.
 */
export default function WebpImageField({
  label = "Foto (otomatis WebP)",
  value = "",
  onChange,
  disabled = false,
  alt = "Preview gambar",
  className = "",
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setUploading(true);
    try {
      const webpFile = await compressImage(file);
      const [url] = await uploadMedia([{ file: webpFile }]);
      if (!url) throw new Error("Upload gambar gagal.");
      onChange?.(url);
    } catch (cause) {
      setError(cause?.message || "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={className}>
      {label ? (
        <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          {label}
        </span>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {value ? (
          <div className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt={alt} className="h-full w-full object-cover" />
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => onChange?.("")}
              aria-label="Hapus gambar"
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-emerald-700/40 bg-emerald-50/50 px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200">
          {uploading ? (
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{uploading ? "Mengonversi ke WebP…" : value ? "Ganti foto" : "Pilih foto dari perangkat"}</span>
          <input
            type="file"
            accept="image/*"
            disabled={disabled || uploading}
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
      </div>
      {error ? (
        <p className="mt-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>
      ) : null}
    </div>
  );
}
