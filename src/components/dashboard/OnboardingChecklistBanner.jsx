"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { formatWa } from "@/lib/constants";
import { useSesi } from "@/components/SesiProvider";

/**
 * Banner Checklist 1-Menit di /dashboard untuk memandu pengguna Google/Email
 * yang belum melengkapi kampus acuan atau nomor WhatsApp sebelum terkena
 * error di halaman lain (pasang iklan, open PO, dll).
 */
export default function OnboardingChecklistBanner({
  profil,
  wa,
  campuses = [],
  onOpenProfil,
  onCampusSaved,
}) {
  const { segarkan: segarkanSesi } = useSesi();
  const [dismissed, setDismissed] = useState(false);
  const [selectedCampus, setSelectedCampus] = useState("");
  const [savingCampus, setSavingCampus] = useState(false);

  const campusRaw = String(
    profil?.campus ||
      profil?.marketplace_campus ||
      profil?.student_campus ||
      profil?.home_university_id ||
      profil?.verified_university_id ||
      ""
  ).trim();
  const hasCampus = Boolean(
    campusRaw &&
      campusRaw.toLowerCase() !== "semua" &&
      campusRaw.toLowerCase() !== "umum"
  );
  const hasWa = Boolean(formatWa(wa) || formatWa(profil?.phone_wa));

  const campusOptions = useMemo(() => {
    if (!Array.isArray(campuses)) return [];
    return campuses.filter((c) => c && c.active !== false && String(c.shortName || "").trim());
  }, [campuses]);

  useEffect(() => {
    if (!selectedCampus && campusOptions.length > 0) {
      setSelectedCampus(campusOptions[0].shortName);
    }
  }, [campusOptions, selectedCampus]);

  if (dismissed || (hasCampus && hasWa)) {
    return null;
  }

  const completedCount = (hasCampus ? 1 : 0) + (hasWa ? 1 : 0);

  async function handleSaveCampus(e) {
    e.preventDefault();
    const targetCampus = String(selectedCampus || "").trim();
    if (!targetCampus) {
      toast.error("Pilih kampus terlebih dahulu.");
      return;
    }

    setSavingCampus(true);
    try {
      const res = await fetch("/api/profil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campus: targetCampus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Gagal menyimpan kampus acuan.");
      }

      try {
        localStorage.setItem("preferred_campus", targetCampus);
        window.dispatchEvent(
          new CustomEvent("campus:change", {
            detail: { campus: targetCampus, scope: profil?.fyp_scope || "campus" },
          })
        );
      } catch {
        // Abaikan jika storage/event tidak tersedia
      }

      toast.success(`Kampus acuan disimpan: ${targetCampus}`);
      void segarkanSesi?.();
      onCampusSaved?.(targetCampus, data?.profil);
    } catch (err) {
      toast.error(err?.message || "Gagal menyimpan kampus acuan.");
    } finally {
      setSavingCampus(false);
    }
  }

  return (
    <section
      aria-label="Checklist lengkapi akun"
      className="relative mb-5 rounded-[18px] border border-emerald-200/90 bg-gradient-to-br from-emerald-50/90 via-[var(--bg-surface-1)] to-[var(--bg-surface-1)] p-4 sm:p-5 shadow-xs dark:border-emerald-800/60 dark:from-emerald-950/40 dark:via-[var(--bg-surface-1)] dark:to-[var(--bg-surface-1)]"
    >
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Tutup sementara checklist"
        className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-subtle)] transition-colors hover:bg-black/5 hover:text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:hover:bg-white/10 dark:focus-visible:ring-[#34d399]"
      >
        <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
          close
        </span>
      </button>

      <div className="pr-9">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#134e35] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white dark:bg-emerald-500/20 dark:text-emerald-300">
            <span aria-hidden="true" className="material-symbols-outlined text-[12px]">
              bolt
            </span>
            Checklist 1-Menit
          </span>
          <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
            {completedCount}/2 selesai
          </span>
        </div>
        <h3 className="mt-1.5 text-sm sm:text-base font-bold tracking-tight text-[var(--text-ink)]">
          Lengkapi Kampus &amp; WhatsApp sebelum mulai transaksi
        </h3>
        <p className="mt-0.5 text-xs text-[var(--text-subtle)]">
          Biar iklan, Open PO, dan tombol chat pembeli langsung aktif tanpa hambatan.
        </p>
      </div>

      <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
        {/* Item 1: Pilih Kampus Acuan */}
        <div
          className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-colors ${
            hasCampus
              ? "border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-800/50 dark:bg-emerald-950/25"
              : "border-[var(--border-hairline)] bg-[var(--bg-surface-1)]"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <span
              aria-hidden="true"
              className={`material-symbols-outlined mt-0.5 text-[18px] ${
                hasCampus
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-[#134e35] dark:text-[#34d399]"
              }`}
            >
              {hasCampus ? "check_circle" : "school"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[var(--text-ink)]">
                1. Pilih Kampus Acuan
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--text-subtle)]">
                {hasCampus
                  ? `Kampus aktif: ${campusRaw}`
                  : "Menentukan feed barang & jangkauan COD kampusmu."}
              </p>
            </div>
          </div>

          {!hasCampus && (
            <form onSubmit={handleSaveCampus} className="mt-3 flex items-center gap-2">
              <select
                aria-label="Pilih kampus acuan"
                value={selectedCampus}
                onChange={(e) => setSelectedCampus(e.target.value)}
                disabled={savingCampus || campusOptions.length === 0}
                className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-ink)] focus:border-[#134e35] focus:outline-none dark:focus:border-[#34d399] disabled:opacity-60"
              >
                {campusOptions.length === 0 ? (
                  <option value="">Memuat daftar kampus…</option>
                ) : (
                  campusOptions.map((c) => (
                    <option key={c.id || c.shortName} value={c.shortName}>
                      {c.shortName} — {c.name}
                    </option>
                  ))
                )}
              </select>
              <button
                type="submit"
                disabled={savingCampus || !selectedCampus}
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-[#134e35] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#0b3826] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                {savingCampus ? "Menyimpan…" : "Simpan"}
              </button>
            </form>
          )}
        </div>

        {/* Item 2: Hubungkan Nomor WhatsApp */}
        <div
          className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-colors ${
            hasWa
              ? "border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-800/50 dark:bg-emerald-950/25"
              : "border-[var(--border-hairline)] bg-[var(--bg-surface-1)]"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <span
              aria-hidden="true"
              className={`material-symbols-outlined mt-0.5 text-[18px] ${
                hasWa
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              {hasWa ? "check_circle" : "chat"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[var(--text-ink)]">
                2. Hubungkan Nomor WhatsApp
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--text-subtle)]">
                {hasWa
                  ? `Terhubung (${formatWa(wa) || formatWa(profil?.phone_wa)})`
                  : "Wajib agar pembeli bisa chat & menerima notifikasi WA."}
              </p>
            </div>
          </div>

          {!hasWa && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => onOpenProfil?.("tautkan-wa")}
                className="inline-flex min-h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-[#134e35]/30 bg-emerald-50 px-3.5 text-xs font-bold text-[#134e35] transition-colors hover:bg-[#134e35] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[15px]">
                  link
                </span>
                <span>Hubungkan WA</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
