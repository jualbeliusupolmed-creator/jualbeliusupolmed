"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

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
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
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
    try {
      const res = await fetch("/api/jelajahi/lost-found", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.reports)) {
        setReports(data.reports);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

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
    const nextStatus = report.status === "selesai" ? "aktif" : "selesai";
    setReports((prev) => prev.map((r) => (r.id === report.id ? { ...r, status: nextStatus } : r)));
    setSelectedReport((cur) => (cur?.id === report.id ? { ...cur, status: nextStatus } : cur));
    await fetch("/api/jelajahi/lost-found", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: report.id, status: nextStatus }),
    }).catch(() => {});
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
              className="w-9 h-9 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-ink)] flex items-center justify-center shrink-0 hover:bg-[var(--bg-surface-2)]"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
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
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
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
                className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
                  tab === t
                    ? "bg-[#134e35] text-white"
                    : "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:text-[var(--text-ink)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4 text-xs text-[var(--text-subtle)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <b className="text-[var(--text-ink)]">
                {reports.filter((r) => r.type === "HILANG" && r.status === "aktif").length}
              </b>{" "}
              Hilang Aktif
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#27a644]" />
              <b className="text-[var(--text-ink)]">
                {reports.filter((r) => r.type === "DITEMUKAN" && r.status === "aktif").length}
              </b>{" "}
              Siap Diambil
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#134e35]" />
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
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[var(--text-ink)] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]">tune</span>
                  Filter Laporan
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setTab("Semua");
                    setLocationFilter("Semua Lokasi Kampus");
                    setSearch("");
                  }}
                  className="text-[11px] font-medium text-[#134e35] dark:text-[#34d399] hover:underline"
                >
                  Reset
                </button>
              </div>

              <div className="space-y-1.5">
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Lokasi Kampus
                </p>
                <select
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-2.5 py-2 text-xs text-[var(--text-ink)] outline-none focus:border-[#134e35]"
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
                  <span className="material-symbols-outlined text-[15px]">verified_user</span>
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
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[18px]">
                search
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama barang, ciri khusus, atau lokasi..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-xs text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[#134e35]"
              />
            </div>

            {loading ? (
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-xl p-8 text-center text-xs text-[var(--text-subtle)]">
                Memuat daftar laporan Lost &amp; Found...
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-xl p-8 text-center space-y-2">
                <span className="material-symbols-outlined text-[32px] text-[var(--text-subtle)]">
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
                    className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.type === "HILANG"
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                              : "bg-[#134e35] text-white"
                          }`}
                        >
                          {item.type}
                        </span>
                        {item.status === "selesai" && (
                          <span className="px-2 py-0.5 rounded bg-[var(--bg-surface-3)] text-[10px] font-semibold text-[var(--text-subtle)]">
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
                      className="px-3.5 py-1.5 rounded-lg bg-[var(--bg-surface-2)] hover:bg-[#134e35] hover:text-white border border-[var(--border-hairline)] text-[var(--text-ink)] text-xs font-medium transition-colors shrink-0"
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
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-xl max-w-md w-full p-5 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--text-ink)]">Buat Laporan Lost &amp; Found</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg hover:bg-[var(--bg-surface-2)]"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {["HILANG", "DITEMUKAN"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, type: t }))}
                  className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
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
              <label className="text-[11px] font-medium text-[var(--text-subtle)]">Nama Barang</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Contoh: Dompet Hitam Berisi KTM"
                className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none focus:border-[#134e35]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-subtle)]">Lokasi</label>
                <select
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-2.5 py-2 text-xs text-[var(--text-ink)] outline-none"
                >
                  {LOCATIONS.filter((l) => l !== "Semua Lokasi Kampus").map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-subtle)]">Nama Pelapor</label>
                <input
                  type="text"
                  value={form.reporter_name}
                  onChange={(e) => setForm((f) => ({ ...f, reporter_name: e.target.value }))}
                  placeholder="Mahasiswa USU"
                  className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-subtle)]">Ciri-ciri &amp; Keterangan</label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Jelaskan ciri barang dan perkiraan waktu..."
                className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none focus:border-[#134e35]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                Kontak / Titik Klaim (WA / Pos Satpam)
              </label>
              <input
                type="text"
                required
                value={form.contact_info}
                onChange={(e) => setForm((f) => ({ ...f, contact_info: e.target.value }))}
                placeholder="Contoh: WA 0812xxxx atau Pos Satpam FISIP"
                className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none focus:border-[#134e35]"
              />
            </div>

            {formError && <p className="text-xs text-rose-600">{formError}</p>}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-3.5 py-2 rounded-lg bg-[var(--bg-surface-2)] text-xs font-medium text-[var(--text-subtle)]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-[#134e35] text-white text-xs font-semibold disabled:opacity-50"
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
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedReport(null)}
        >
          <div
            className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-xl max-w-md w-full p-5 space-y-3.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span
                className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                  selectedReport.type === "HILANG"
                    ? "bg-rose-100 text-rose-700"
                    : "bg-[#134e35] text-white"
                }`}
              >
                {selectedReport.type}
              </span>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="p-1 rounded-lg hover:bg-[var(--bg-surface-2)]"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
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
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleResolved(selectedReport)}
                className="flex-1 py-2 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-ink)] hover:bg-[var(--bg-surface-3)]"
              >
                {selectedReport.status === "selesai" ? "Tandai Masih Aktif" : "Tandai Sudah Selesai"}
              </button>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="px-4 py-2 rounded-lg bg-[#134e35] text-white text-xs font-semibold"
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
