"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const CATEGORIES = ["Semua", "Seminar", "Workshop", "Lomba", "Kegiatan Mahasiswa"];
const PAGE_SIZE = 15;

function formatPublishedDate(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "Tanggal publikasi tidak tersedia";
  return `Diumumkan ${date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })}`;
}

export default function AgendaKampusPage() {
  const [selectedCat, setSelectedCat] = useState("Semua");
  const [events, setEvents] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [loadMoreError, setLoadMoreError] = useState("");

  // Agenda Registration / RSVP Modal
  const [rsvpEvent, setRsvpEvent] = useState(null);
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpError, setRsvpError] = useState("");
  const [rsvpNotice, setRsvpNotice] = useState("");
  const [registeredIds, setRegisteredIds] = useState({});
  const [rsvpForm, setRsvpForm] = useState({
    participant_name: "",
    participant_contact: "",
    faculty_or_unit: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadEvents() {
      try {
        const response = await fetch(`/api/mading?type=event&page=1&limit=${PAGE_SIZE}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "Pengumuman kegiatan belum dapat dimuat.");
        if (!Array.isArray(result.posts)) throw new Error("Respons pengumuman kegiatan tidak valid.");
        setEvents(result.posts);
        setHasMore(Number(result.totalPages) > 1);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "Pengumuman kegiatan belum dapat dimuat.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadEvents();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!rsvpEvent) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setRsvpEvent(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [rsvpEvent]);

  async function loadMoreEvents() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setLoadMoreError("");
    try {
      const nextPage = page + 1;
      const response = await fetch(`/api/mading?type=event&page=${nextPage}&limit=${PAGE_SIZE}`, {
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Pengumuman berikutnya belum dapat dimuat.");
      if (!Array.isArray(result.posts)) throw new Error("Respons pengumuman kegiatan tidak valid.");
      setEvents((current) => {
        const seen = new Set(current.map((event) => String(event.id)));
        return [...current, ...result.posts.filter((event) => !seen.has(String(event.id)))];
      });
      setPage(nextPage);
      setHasMore(Number(result.totalPages) > nextPage);
    } catch (cause) {
      setLoadMoreError(cause instanceof Error ? cause.message : "Pengumuman berikutnya belum dapat dimuat.");
    } finally {
      setLoadingMore(false);
    }
  }

  const handleRsvpSubmit = async (e) => {
    e.preventDefault();
    if (!rsvpEvent) return;
    setRsvpError("");
    if (!rsvpForm.participant_name.trim() || !rsvpForm.participant_contact.trim()) {
      setRsvpError("Nama peserta dan kontak WhatsApp/Email wajib diisi.");
      return;
    }
    setRsvpSubmitting(true);
    try {
      const res = await fetch("/api/jelajahi/agenda", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_id: String(rsvpEvent.id),
          event_title: rsvpEvent.title || rsvpEvent.content?.slice(0, 80) || "Kegiatan Kampus",
          ...rsvpForm,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.registration) {
        setRsvpError(data.error || "Gagal menyimpan pendaftaran.");
        return;
      }
      setRegisteredIds((prev) => ({ ...prev, [String(rsvpEvent.id)]: true }));
      setRsvpNotice(`Terdaftar untuk kegiatan: ${data.registration.event_title}`);
      setRsvpEvent(null);
      setRsvpForm({ participant_name: "", participant_contact: "", faculty_or_unit: "" });
    } catch {
      setRsvpError("Terjadi gangguan jaringan.");
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const filtered = useMemo(
    () =>
      events.filter((event) => {
        if (selectedCat === "Semua") return true;
        const text = `${event.title || ""} ${event.content || ""}`.toLowerCase();
        const term = selectedCat === "Kegiatan Mahasiswa" ? "kegiatan" : selectedCat.toLowerCase();
        return text.includes(term);
      }),
    [events, selectedCat]
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)]">
      <div className="max-w-[1200px] mx-auto px-4 lg:px-6 py-6 pb-28 lg:pb-16 space-y-5">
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
              <h1 className="text-xl lg:text-2xl font-semibold text-[var(--text-ink)] tracking-[-0.02em]">
                Agenda Kampus
              </h1>
              <p className="text-xs text-[var(--text-subtle)]">
                Jadwal kegiatan terbaru dari Mading Kampus Kita beserta pendaftaran kehadiran peserta.
              </p>
            </div>
          </div>

          <Link
            href="/mading"
            className="min-h-11 px-5 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">campaign</span>
            <span>Publikasikan Kegiatan di Mading</span>
          </Link>
        </div>

        {rsvpNotice && (
          <div className="rounded-[18px] bg-[#134e35]/10 border border-[#134e35]/30 px-4 py-3 text-xs font-medium text-[#134e35] dark:text-[#34d399]">
            {rsvpNotice}
          </div>
        )}

        {/* Category Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCat(c)}
              className={cn(
                "min-h-11 px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                selectedCat === c
                  ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                  : "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:text-[var(--text-ink)]"
              )}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Grid: Calendar + Events */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Mini Calendar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[var(--text-ink)]">
                  {new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-subtle)] text-[10px] font-medium">
                  Bulan Ini
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] font-semibold text-[var(--text-subtle)]">
                <span>Sen</span>
                <span>Sel</span>
                <span>Rab</span>
                <span>Kam</span>
                <span>Jum</span>
                <span>Sab</span>
                <span className="text-rose-700 dark:text-rose-300">Min</span>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                {(() => {
                  const now = new Date();
                  const y = now.getFullYear();
                  const m = now.getMonth();
                  const today = now.getDate();
                  const first = (new Date(y, m, 1).getDay() + 6) % 7;
                  const days = new Date(y, m + 1, 0).getDate();
                  const cells = [];
                  for (let i = 0; i < first; i++) {
                    cells.push(
                      <span key={`e-${i}`} className="py-1 text-[var(--text-subtle)]/40">
                        -
                      </span>
                    );
                  }
                  for (let d = 1; d <= days; d++) {
                    const isToday = d === today;
                    const isSun = (first + d - 1) % 7 === 6;
                    cells.push(
                      <span
                        key={d}
                        className={cn(
                          "py-1 rounded-md font-medium",
                          isToday
                            ? "bg-[#134e35] text-white font-bold"
                            : isSun
                            ? "text-rose-700 dark:text-rose-300"
                            : "text-[var(--text-ink)]"
                        )}
                      >
                        {d}
                      </span>
                    );
                  }
                  return cells;
                })()}
              </div>
            </div>
          </aside>

          {/* Event Cards */}
          <div className="lg:col-span-8 space-y-3">
            {loading ? (
              <div
                role="status"
                className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-8 text-center text-xs text-[var(--text-subtle)]"
              >
                Memuat pengumuman kegiatan...
              </div>
            ) : error ? (
              <div
                role="alert"
                className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-8 text-center text-xs text-rose-700 dark:text-rose-300"
              >
                {error}
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-8 text-center">
                <span className="material-symbols-outlined text-3xl text-[var(--text-subtle)]" aria-hidden="true">
                  event_busy
                </span>
                <p className="mt-2 text-sm font-semibold text-[var(--text-ink)]">
                  {events.length
                    ? "Tidak ada pengumuman pada kategori ini"
                    : "Belum ada pengumuman kegiatan"}
                </p>
                <p className="mt-1 text-xs text-[var(--text-subtle)]">
                  Publikasikan acara seminar, workshop, atau lomba baru melalui halaman Mading.
                </p>
              </div>
            ) : (
              filtered.map((event) => {
                const isRegistered = !!registeredIds[String(event.id)];
                return (
                  <article
                    key={event.id}
                    className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#134e35] text-white text-[10px] font-semibold">
                        Kegiatan Kampus
                      </span>
                      <h3 className="text-sm font-semibold text-[var(--text-ink)]">
                        {event.title || event.content?.slice(0, 100) || "Pengumuman Kegiatan"}
                      </h3>
                      <p className="text-xs text-[var(--text-subtle)] line-clamp-2">
                        {event.content || "Buka detail pengumuman untuk informasi selengkapnya."}
                      </p>
                      <span className="flex items-center gap-1 text-[11px] text-[var(--text-subtle)]">
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">schedule</span>
                        {formatPublishedDate(event.created_at)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setRsvpEvent(event)}
                        disabled={isRegistered}
                        className={`min-h-11 px-4 py-2 rounded-full text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                          isRegistered
                            ? "bg-[var(--bg-surface-2)] text-[#134e35] dark:text-[#34d399] border border-[var(--border-hairline)]"
                            : "bg-[#134e35] hover:bg-[#0b3826] text-white"
                        }`}
                      >
                        {isRegistered ? "Terdaftar" : "Daftar Hadir"}
                      </button>
                      <Link
                        href={`/mading/${encodeURIComponent(String(event.id))}`}
                        className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-full bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] text-[var(--text-ink)] text-xs font-medium text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      >
                        Detail
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
            {hasMore && !loading && !error && (
              <div className="space-y-2 pt-2">
                {loadMoreError && (
                  <p role="alert" className="text-center text-xs text-rose-700 dark:text-rose-300">
                    {loadMoreError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={loadMoreEvents}
                  disabled={loadingMore}
                  className="w-full min-h-11 px-4 py-2.5 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-ink)] text-xs font-semibold disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  {loadingMore ? "Memuat..." : "Muat kegiatan lainnya"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RSVP Modal */}
      {rsvpEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Daftar Kehadiran Kegiatan"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setRsvpEvent(null)}
        >
          <form
            onSubmit={handleRsvpSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] max-w-md w-full p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--text-ink)]">Daftar Kehadiran Kegiatan</h3>
              <button
                type="button"
                onClick={() => setRsvpEvent(null)}
                aria-label="Tutup dialog pendaftaran"
                className="min-w-11 min-h-11 flex items-center justify-center rounded-lg hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>
            <p className="text-xs text-[var(--text-subtle)] line-clamp-2">
              {rsvpEvent.title || rsvpEvent.content?.slice(0, 100)}
            </p>

            <div className="space-y-1">
              <label htmlFor="rsvp-name" className="text-[11px] font-medium text-[var(--text-subtle)]">Nama Peserta</label>
              <input
                id="rsvp-name"
                type="text"
                required
                value={rsvpForm.participant_name}
                onChange={(e) => setRsvpForm((f) => ({ ...f, participant_name: e.target.value }))}
                placeholder="Nama lengkap mahasiswa"
                className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="rsvp-faculty" className="text-[11px] font-medium text-[var(--text-subtle)]">
                Fakultas / Jurusan (Opsional)
              </label>
              <input
                id="rsvp-faculty"
                type="text"
                value={rsvpForm.faculty_or_unit}
                onChange={(e) => setRsvpForm((f) => ({ ...f, faculty_or_unit: e.target.value }))}
                placeholder="Contoh: Fasilkom-TI USU"
                className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="rsvp-contact" className="text-[11px] font-medium text-[var(--text-subtle)]">
                Kontak WhatsApp / Email
              </label>
              <input
                id="rsvp-contact"
                type="text"
                required
                value={rsvpForm.participant_contact}
                onChange={(e) => setRsvpForm((f) => ({ ...f, participant_contact: e.target.value }))}
                placeholder="0812xxxx atau email@students.usu.ac.id"
                className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
              />
            </div>

            {rsvpError && <p className="text-xs text-rose-700 dark:text-rose-300">{rsvpError}</p>}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRsvpEvent(null)}
                className="min-h-11 px-4 py-2 rounded-full bg-[var(--bg-surface-2)] text-xs font-medium text-[var(--text-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={rsvpSubmitting}
                className="min-h-11 px-5 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                {rsvpSubmitting ? "Mendaftarkan..." : "Konfirmasi Daftar"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
