"use client";

import { useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { rupiah } from "@/lib/fees";
import { buildSlug } from "@/lib/slug";
import { buildListingShortPath } from "@/lib/listingCode";
import { Icon } from "@/components/Icons";

// Membuat poster QR untuk satu iklan. Cocok dicetak & ditempel di area yang disepakati —
// orang scan langsung ke halaman produk (offline → online).
export default function QRButton({ listing, className = "", compact = false }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  function productUrl() {
    const base = typeof window !== "undefined" ? window.location.origin : "https://www.kampuskita.my.id";
    const shortPath = buildListingShortPath(listing.listing_code);
    return shortPath ? `${base}${shortPath}` : `${base}/produk/${buildSlug(listing.title, listing.id)}`;
  }

  async function openModal() {
    setOpen(true);
    if (qr) return;
    try {
      const QR = (await import("qrcode")).default;
      const png = await QR.toDataURL(productUrl(), {
        width: 480,
        margin: 1,
        color: { dark: "#003622", light: "#ffffff" },
      });
      setQr(png);
    } catch (e) {
      console.error("qr:", e?.message);
    }
  }

  async function downloadPoster() {
    if (!ref.current) return;
    setBusy(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(ref.current, {
        scale: 2,
        backgroundColor: "#ffffff",
      });
      const link = document.createElement("a");
      link.download = `qr-${listing.id}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (e) {
      alert("Gagal membuat poster: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        title="Buat QR Poster"
        className={
          className ||
          "btn-outline transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:opacity-50"
        }
      >
        {compact ? (
          <>
            <Icon.QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>QR</span>
          </>
        ) : (
          <span className="inline-flex items-center gap-2">
            <Icon.QrCode className="h-4 w-4" aria-hidden="true" />
            QR Poster
          </span>
        )}
      </button>

      {open && mounted && createPortal(
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/70 p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="max-h-[90vh] overflow-auto rounded-3xl border border-[#e2f0e6] dark:border-white/10 bg-white dark:bg-[var(--bg-surface-1)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Poster yang akan diunduh */}
            <div
              ref={ref}
              style={{ width: 300 }}
              className="rounded-2xl border border-[#e2f0e6] bg-white p-5 text-center"
            >
              <p className="text-sm font-extrabold tracking-wide text-[#003622]">
                Kampus Kita
              </p>
              {listing.listing_code && (
                <p className="mt-0.5 text-xs font-medium text-[#59645c]">
                  Kode: {listing.listing_code}
                </p>
              )}
              <p className="mt-3 line-clamp-2 text-base font-bold text-[#101f15]">
                {listing.title}
              </p>
              <p className="text-lg font-extrabold text-[#003622]">
                {rupiah(listing.price)}
              </p>
              <div className="mt-3 grid place-items-center">
                {qr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qr} alt="QR" width={220} height={220} />
                ) : (
                  <div className="grid h-[220px] w-[220px] place-items-center text-gray-300">
                    Membuat QR…
                  </div>
                )}
              </div>
              <p className="mt-2 text-xs font-medium text-gray-500">
                <span className="inline-flex items-center gap-1">
                  <Icon.Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  Scan untuk lihat &amp; beli
                </span>
              </p>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={downloadPoster}
                disabled={busy || !qr}
                className="btn-primary flex-1 transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:opacity-50"
              >
                <span className="inline-flex items-center justify-center gap-2">
                  {busy ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />
                      Membuat…
                    </>
                  ) : (
                    <>
                      <Icon.Download className="h-4 w-4" aria-hidden="true" />
                      Download Poster
                    </>
                  )}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-outline transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:opacity-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
