"use client";
import { rupiah } from "@/lib/fees";
import { useState, useRef, useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icons";

export default function QRISModal({ qrisUrl, fee, onClose, transactionId, onSuccess }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef(null);
  const dialogRef = useRef(null);
  const inputId = useId();
  const titleId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!qrisUrl || !mounted) return;
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [qrisUrl, mounted]);

  useEffect(() => {
    if (!qrisUrl || !mounted) return;
    function handleKeyDown(event) {
      if (event.key === "Escape" && !loading && !successMsg) onClose?.();
      if (event.key !== "Tab") return;
      const controls = [...dialogRef.current.querySelectorAll("*")].filter((element) =>
        element.matches('button, input, a[href], [tabindex="0"]') && !element.disabled
        && !element.closest('[hidden], [inert], [aria-hidden="true"]')
      );
      const first = controls[0];
      const last = controls.at(-1);
      if (!first) { event.preventDefault(); dialogRef.current.focus(); return; }
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialogRef.current)) {
        event.preventDefault(); first.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [qrisUrl, mounted, loading, successMsg, onClose]);

  const handleFileChange = (e) => {
    if (e.target.files?.[0]) {
      const selected = e.target.files[0];
      if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type) || selected.size > 8 * 1024 * 1024) {
        setFile(null);
        setError("Pilih struk JPG, PNG, atau WebP maksimal 8 MB.");
        return;
      }
      setFile(selected);
      setError("");
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Mohon pilih gambar struk transfer Anda terlebih dahulu.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("receipt", file);
      if (transactionId) formData.append("transactionId", transactionId);

      const res = await fetch("/api/payments/verify-receipt", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Gagal memverifikasi struk.");

      setSuccessMsg(data.pendingReview
        ? "Struk diterima. Menunggu admin memeriksa dana masuk."
        : "Struk lolos pemeriksaan AI. Pembayaran disetujui dan layanan sudah aktif.");
      setTimeout(() => {
        if (data.pendingReview) onClose?.();
        else if (onSuccess) onSuccess(data);
        else onClose();
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!qrisUrl || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto overscroll-contain" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="card w-full max-w-md bg-white p-6 shadow-2xl dark:bg-slate-900/95 dark:border-slate-800 animate-fade-in relative my-8">
        <button
          onClick={onClose}
          disabled={loading || !!successMsg}
          aria-label="Tutup pembayaran"
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 disabled:opacity-50 p-1 rounded-lg"
        >
          <Icon.X className="w-5 h-5" />
        </button>

        <div className="text-center mt-2">
          <h2 id={titleId} className="text-xl font-extrabold text-gray-900 dark:text-white flex items-center justify-center gap-2">
             Bayar via QRIS
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Scan kode QRIS di bawah dengan m-Banking / e-Wallet Anda
          </p>

          <div className="mt-4 bg-white p-3 rounded-2xl inline-block border border-gray-100 shadow-sm mx-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrisUrl} alt="QRIS" className="w-[250px] h-[250px] object-contain" />
          </div>

          {fee ? (
            <div className="mt-3 p-3 rounded-xl bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800">
              <p className="text-xs text-gray-500 dark:text-slate-400 font-semibold">Nominal Transfer:</p>
              <p className="text-3xl font-black text-primary dark:text-white mt-0.5">{rupiah(fee)}</p>
            </div>
          ) : null}

          {error && (
            <div role="alert" className="mt-3 p-3 rounded-lg bg-red-50 text-red-600 text-xs text-left border border-red-100 dark:bg-red-900/20 dark:border-red-800/50">
               {error}
            </div>
          )}

          {successMsg ? (
            <div role="status" className="mt-3 p-3 rounded-lg bg-green-50 text-green-700 text-sm font-bold text-center border border-green-200 dark:bg-green-900/20 dark:border-green-800/50 animate-pulse">
              {successMsg}
            </div>
          ) : (
            <div className="mt-4 border-t border-gray-100 dark:border-slate-800 pt-4 text-left">
              <label htmlFor={inputId} className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">
                 Sudah transfer? Upload struk untuk verifikasi
              </label>
              <p className="text-xs text-gray-500 dark:text-slate-400 mb-3">
                Setelah transfer, kirim foto struk. Jika lolos pemeriksaan AI, pembayaran disetujui dan layanan langsung diaktifkan.
              </p>
              <input
                ref={fileInputRef}
                id={inputId}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={loading}
                className="block w-full text-sm text-slate-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-full file:border-0
                  file:text-sm file:font-semibold
                  file:bg-primary/10 file:text-primary
                  hover:file:bg-primary/20
                  dark:file:bg-primary/20 dark:file:text-primary-light
                  cursor-pointer"
              />
              <button
                type="button"
                onClick={handleUpload}
                disabled={!file || loading}
                className="btn-primary w-full text-center py-3 mt-3 shadow-md transition active:translate-y-px flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                {loading ? (
                  <>
                    <svg className="motion-safe:animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="whitespace-nowrap">AI Sedang Membaca Struk…</span>
                  </>
                ) : "Kirim & Verifikasi Struk"}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="mt-2 w-full text-center py-2 text-sm text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200 disabled:opacity-50"
              >
                Nanti Saja
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
