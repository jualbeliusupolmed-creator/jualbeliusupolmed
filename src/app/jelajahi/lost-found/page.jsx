"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useSesi } from "@/components/SesiProvider";

const LOCATIONS = [
  "Semua Lokasi Kampus",
  "Area FISIP USU",
  "Perpustakaan USU",
  "Kantin Pusat USU",
  "Pendopo Pancasila USU",
  "Fakultas Teknik USU",
  "Parkiran Gedung N Polmed",
];

function formatTimeAgo(iso) {
  if (!iso) return "Baru saja";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Baru saja";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} menit lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam lalu`;
  return `${Math.floor(hrs / 24)} hari lalu`;
}

export default function LostFoundPage() {
  const { wa: sesiWa } = useSesi();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState("Semua");
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("Semua Lokasi Kampus");
  const [selectedReport, setSelectedReport] = useState(null);

  // Create Report Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    type: "HILANG",
    title: "",
    description: "",
    location: "Perpustakaan USU",
    reporter_name: "",
    contact_info: "",
  });

  const loadReports = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/jelajahi/lost-found", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat daftar laporan Lost & Found.");
      }
      if (Array.isArray(data.reports)) {
        setReports(data.reports);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat daftar laporan Lost & Found.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useEffect(() => {
    if (!showCreateModal && !selectedReport) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowCreateModal(false);
        setSelectedReport(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showCreateModal, selectedReport]);

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.title.trim() || !form.description.trim() || !form.contact_info.trim()) {
      setFormError("Nama barang, deskripsi/ciri, dan kontak klaim wajib diisi.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/jelajahi/lost-found", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.report) {
        setFormError(data.error || "Gagal menyimpan laporan.");
        return;
      }
      setReports((prev) => [data.report, ...prev]);
      setShowCreateModal(false);
      setForm({
        type: "HILANG",
        title: "",
        description: "",
        location: "Perpustakaan USU",
        reporter_name: "",
        contact_info: "",
      });
    } catch {
      setFormError("Terjadi gangguan jaringan.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleResolved = async (report) => {
    if (!sesiWa) {
      toast.error("Silakan masuk terlebih dahulu untuk mengubah status laporan.");
      return;
    }
    if (
      report.is_owner === false ||
      (report.reporter_wa && report.reporter_wa !== sesiWa)
    ) {
      toast.error("Hanya pelapor yang dapat mengubah status laporan ini.");
      return;
    }

    const previousStatus = report.status;
    const nextStatus = report.status === "selesai" ? "aktif" : "selesai";
    setReports((prev) => prev.map((r) => (r.id === report.id ? { ...r, status: nextStatus } : r)));
    setSelectedReport((cur) => (cur?.id === report.id ? { ...cur, status: nextStatus } : cur));

    try {
      const res = await fetch("/api/jelajahi/lost-found", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: report.id, status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Gagal memperbarui status laporan.");
      }
      toast.success(
        nextStatus === "selesai"
          ? "Laporan ditandai selesai."
          : "Laporan ditandai masih aktif."
      );
    } catch (err) {
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, status: previousStatus } : r))
      );
      setSelectedReport((cur) =>
        cur?.id === report.id ? { ...cur, status: previousStatus } : cur
      );
      toast.error(err instanceof Error ? err.message : "Gagal memperbarui status laporan.");
    }
  };

  const filtered = reports.filter((r) => {
    if (tab === "Hilang" && r.type !== "HILANG") return false;
    if (tab === "Ditemukan" && r.type !== "DITEMUKAN") return false;
    if (tab === "Selesai" && r.status !== "selesai") return false;
    if (locationFilter !== "Semua Lokasi Kampus" && r.location !== locationFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        String(r.title || "").toLowerCase().includes(q) ||
        String(r.description || "").toLowerCase().includes(q) ||
        String(r.location || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-28 lg:pb-16 font-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3">
            <Link
              href="/jelajahi"
              aria-label="Kembali ke Jelajahi"
              className="w-11 h-11 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-ink)] flex items-center justify-center shrink-0 hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-[var(--text-ink)] tracking-[-0.02em]">
                Lost &amp; Found Kampus
              </h1>
              <p className="text-xs text-[var(--text-subtle)]">
                Laporkan barang hilang atau temuan barang di area kampus USU &amp; Polmed.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>
            <span>Buat Laporan</span>
          </button>
        </div>

        {/* Status Tabs + Counters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {["Semua", "Hilang", "Ditemukan", "Selesai"].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`shrink-0 min-h-11 px-4 py-1.5 rounded-full text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  tab === t
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:text-[var(--text-ink)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4 text-xs text-[var(--text-subtle)]">
            <span>
              <b className="text-[var(--text-ink)]">
                {reports.filter((r) => r.type === "HILANG" && r.status === "aktif").length}
              </b>{" "}
              Hilang Aktif
            </span>
            <span>
              <b className="text-[var(--text-ink)]">
                {reports.filter((r) => r.type === "DITEMUKAN" && r.status === "aktif").length}
              </b>{" "}
              Siap Diambil
            </span>
            <span>
              <b className="text-[var(--text-ink)]">
                {reports.filter((r) => r.status === "selesai").length}
              </b>{" "}
              Selesai
            </span>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Sidebar Filter */}
          <aside className="hidden lg:block lg:col-span-3 space-y-4">
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[var(--text-ink)] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">tune</span>
                  Filter Laporan
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setTab("Semua");
                    setLocationFilter("Semua Lokasi Kampus");
                    setSearch("");
                  }}
                  className="inline-flex min-h-11 items-center px-2 text-[11px] font-medium text-[#134e35] dark:text-[#34d399] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-lg"
                >
                  Reset
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="lf-filter-location" className="block text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Lokasi Kampus
                </label>
                <select
                  id="lf-filter-location"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-2.5 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#134e35] dark:text-[#34d399]">
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">verified_user</span>
                  Verifikasi Kepemilikan
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--text-subtle)]">
                  Pastikan membawa Kartu Tanda Mahasiswa (KTM) saat serah terima barang di posko atau titik klaim.
                </p>
              </div>
            </div>
          </aside>

          {/* Right List */}
          <div className="lg:col-span-9 space-y-3.5">
            {/* Mobile Location Filter & Reset */}
            <div className="lg:hidden flex items-center gap-2">
              <div className="flex-1">
                <label htmlFor="lf-filter-location-mobile" className="sr-only">
                  Lokasi Kampus
                </label>
                <select
                  id="lf-filter-location-mobile"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTab("Semua");
                  setLocationFilter("Semua Lokasi Kampus");
                  setSearch("");
                }}
                className="min-h-11 px-3.5 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-xs font-medium text-[#134e35] dark:text-[#34d399] hover:bg-[var(--bg-surface-2)] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                Reset
              </button>
            </div>

            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[18px]" aria-hidden="true">
                search
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Cari laporan barang hilang atau temuan"
                placeholder="Cari nama barang, ciri khusus, atau lokasi..."
                className="w-full min-h-11 pl-10 pr-4 py-2.5 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-xs text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
              />
            </div>

            {loading ? (
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-8 text-center text-xs text-[var(--text-subtle)]">
                Memuat daftar laporan Lost &amp; Found...
              </div>
            ) : loadError ? (
              <div role="alert" className="bg-[var(--bg-surface-1)] border border-rose-500/30 rounded-[18px] p-8 text-center space-y-3">
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">{loadError}</p>
                <button
                  type="button"
                  onClick={loadReports}
                  className="inline-flex min-h-11 items-center justify-center px-5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  Coba Lagi
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-8 text-center space-y-2">
                <span className="material-symbols-outlined text-[32px] text-[var(--text-subtle)]" aria-hidden="true">
                  search_off
                </span>
                <p className="text-sm font-semibold text-[var(--text-ink)]">Belum ada laporan yang cocok</p>
                <p className="text-xs text-[var(--text-subtle)]">
                  Klik tombol &ldquo;Buat Laporan&rdquo; di kanan atas untuk melaporkan barang hilang atau temuan.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((item) => (
                  <article
                    key={item.id}
                    className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            item.type === "HILANG"
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                              : "bg-[#134e35] text-white"
                          }`}
                        >
                          {item.type}
                        </span>
                        {item.status === "selesai" && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-3)] text-[10px] font-semibold text-[var(--text-subtle)]">
                            Selesai
                          </span>
                        )}
                        <span className="text-[11px] text-[var(--text-subtle)]">
                          {item.location} • {formatTimeAgo(item.created_at)}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[var(--text-ink)]">{item.title}</h3>
                      <p className="text-xs text-[var(--text-subtle)] leading-relaxed line-clamp-2">
                        {item.description}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Pelapor: <b>{item.reporter_name || "Mahasiswa"}</b>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedReport(item)}
                      className="min-h-11 px-4 py-1.5 rounded-full bg-[var(--bg-surface-2)] hover:bg-[#134e35] hover:text-white border border-[var(--border-hairline)] text-[var(--text-ink)] text-xs font-medium transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    >
                      Lihat Detail
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Report Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Buat Laporan Lost & Found"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] max-w-md w-full p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--text-ink)]">Buat Laporan Lost &amp; Found</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Tutup dialog buat laporan"
                className="min-w-11 min-h-11 flex items-center justify-center rounded-lg hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {["HILANG", "DITEMUKAN"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, type: t }))}
                  className={`min-h-11 py-2 rounded-full text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                    form.type === t
                      ? "bg-[#134e35] text-white border-[#134e35]"
                      : "bg-[var(--bg-surface-2)] text-[var(--text-subtle)] border-[var(--border-hairline)]"
                  }`}
                >
                  {t === "HILANG" ? "Barang Hilang" : "Barang Ditemukan"}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <label htmlFor="lf-title" className="text-[11px] font-medium text-[var(--text-subtle)]">Nama Barang</label>
              <input
                id="lf-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Contoh: Dompet Hitam Berisi KTM"
                className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label htmlFor="lf-location" className="text-[11px] font-medium text-[var(--text-subtle)]">Lokasi</label>
                <select
                  id="lf-location"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-2.5 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
                >
                  {LOCATIONS.filter((l) => l !== "Semua Lokasi Kampus").map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="lf-reporter" className="text-[11px] font-medium text-[var(--text-subtle)]">Nama Pelapor</label>
                <input
                  id="lf-reporter"
                  type="text"
                  value={form.reporter_name}
                  onChange={(e) => setForm((f) => ({ ...f, reporter_name: e.target.value }))}
                  placeholder="Mahasiswa USU"
                  className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="lf-desc" className="text-[11px] font-medium text-[var(--text-subtle)]">Ciri-ciri &amp; Keterangan</label>
              <textarea
                id="lf-desc"
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Jelaskan ciri barang dan perkiraan waktu..."
                className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="lf-contact" className="text-[11px] font-medium text-[var(--text-subtle)]">
                Kontak / Titik Klaim (WA / Pos Satpam)
              </label>
              <input
                id="lf-contact"
                type="text"
                required
                value={form.contact_info}
                onChange={(e) => setForm((f) => ({ ...f, contact_info: e.target.value }))}
                placeholder="Contoh: WA 0812xxxx atau Pos Satpam FISIP"
                className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
              />
            </div>

            {formError && <p className="text-xs text-rose-700 dark:text-rose-300">{formError}</p>}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="min-h-11 px-4 py-2 rounded-full bg-[var(--bg-surface-2)] text-xs font-medium text-[var(--text-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-11 px-5 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                {submitting ? "Menyimpan..." : "Kirim Laporan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Detail Modal */}
      {selectedReport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedReport.title || "Detail Laporan"}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setSelectedReport(null)}
        >
          <div
            className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] max-w-md w-full p-5 space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  selectedReport.type === "HILANG"
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                    : "bg-[#134e35] text-white"
                }`}
              >
                {selectedReport.type}
              </span>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                aria-label="Tutup detail laporan"
                className="min-w-11 min-h-11 flex items-center justify-center rounded-lg hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>
            <h3 className="text-base font-semibold text-[var(--text-ink)]">{selectedReport.title}</h3>
            <p className="text-xs text-[var(--text-subtle)] leading-relaxed">
              {selectedReport.description}
            </p>
            <div className="rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] p-3 space-y-1 text-xs">
              <p>
                <b>Lokasi:</b> {selectedReport.location}
              </p>
              <p>
                <b>Waktu:</b> {formatTimeAgo(selectedReport.created_at)}
              </p>
              <p>
                <b>Pelapor:</b> {selectedReport.reporter_name || "Mahasiswa"}
              </p>
              <p>
                <b>Kontak / Titik Klaim:</b> {selectedReport.contact_info}
              </p>
            </div>
            {!sesiWa && (
              <p className="text-[11px] text-[var(--text-subtle)]">
                Masuk ke akun terlebih dahulu untuk mengubah status penyelesaian laporan.
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleResolved(selectedReport)}
                className="flex-1 min-h-11 py-2 rounded-full bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-ink)] hover:bg-[var(--bg-surface-3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                {selectedReport.status === "selesai" ? "Tandai Masih Aktif" : "Tandai Sudah Selesai"}
              </button>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="min-h-11 px-5 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
