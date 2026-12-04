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

function toDateKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AgendaKampusPage() {
  const [selectedCat, setSelectedCat] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState("");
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

  const eventDateKeys = useMemo(() => {
    const set = new Set();
    for (const event of events) {
      const key = toDateKey(event.event_date || event.created_at);
      if (key) set.add(key);
    }
    return set;
  }, [events]);

  const filtered = useMemo(
    () =>
      events.filter((event) => {
        if (selectedCat !== "Semua") {
          const text = `${event.title || ""} ${event.content || ""}`.toLowerCase();
          const term = selectedCat === "Kegiatan Mahasiswa" ? "kegiatan" : selectedCat.toLowerCase();
          if (!text.includes(term)) return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          const hay = `${event.title || ""} ${event.content || ""} ${event.location || ""} ${event.sender_name || ""} ${event.faculty || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (selectedDate) {
          const key = toDateKey(event.event_date || event.created_at);
          if (key !== selectedDate) return false;
        }
        return true;
      }),
    [events, selectedCat, searchQuery, selectedDate]
  );

  const todayKey = toDateKey(new Date());
  const calYear = calendarMonth.getFullYear();
  const calMonthIdx = calendarMonth.getMonth();
  const firstWeekday = (new Date(calYear, calMonthIdx, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(calYear, calMonthIdx + 1, 0).getDate();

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

        {/* Search & Category Chips */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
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

          <div className="relative w-full md:w-72 shrink-0">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[18px]" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari judul, lokasi, atau penyelenggara agenda"
              placeholder="Cari judul, lokasi, penyelenggara..."
              className="w-full min-h-11 pl-9 pr-3 py-2 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-xs text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            />
          </div>
        </div>

        {/* Grid: Calendar + Events */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Mini Calendar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[var(--text-ink)] capitalize">
                  {calendarMonth.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Bulan sebelumnya"
                    onClick={() => setCalendarMonth(new Date(calYear, calMonthIdx - 1, 1))}
                    className="w-8 h-8 rounded-lg bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] text-[var(--text-ink)] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_left</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Bulan berikutnya"
                    onClick={() => setCalendarMonth(new Date(calYear, calMonthIdx + 1, 1))}
                    className="w-8 h-8 rounded-lg bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] text-[var(--text-ink)] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
                  </button>
                </div>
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
                {Array.from({ length: firstWeekday }).map((_, i) => (
                  <span key={`e-${i}`} className="py-1.5 text-[var(--text-subtle)]/40">
                    -
                  </span>
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const d = idx + 1;
                  const cellKey = `${calYear}-${String(calMonthIdx + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                  const isToday = cellKey === todayKey;
                  const isSelected = cellKey === selectedDate;
                  const hasEvent = eventDateKeys.has(cellKey);
                  const isSun = (firstWeekday + d - 1) % 7 === 6;
                  return (
                    <button
                      key={cellKey}
                      type="button"
                      onClick={() => setSelectedDate((prev) => (prev === cellKey ? "" : cellKey))}
                      aria-label={`Filter agenda tanggal ${d} ${calendarMonth.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}`}
                      aria-pressed={isSelected}
                      className={cn(
                        "relative py-1.5 rounded-lg font-medium flex flex-col items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                        isSelected
                          ? "bg-[#134e35] text-white font-bold"
                          : isToday
                          ? "bg-[#134e35]/15 text-[#134e35] dark:text-[#34d399] font-bold"
                          : isSun
                          ? "text-rose-700 dark:text-rose-300 hover:bg-[var(--bg-surface-2)]"
                          : "text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)]"
                      )}
                    >
                      <span>{d}</span>
                      {hasEvent && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "w-1 h-1 rounded-full mt-0.5",
                            isSelected ? "bg-white" : "bg-[#134e35] dark:bg-[#34d399]"
                          )}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedDate && (
                <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[var(--text-subtle)] truncate">
                    Tanggal: <b className="text-[var(--text-ink)]">{selectedDate}</b>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedDate("")}
                    className="font-semibold text-[#134e35] dark:text-[#34d399] hover:underline shrink-0"
                  >
                    Reset tanggal
                  </button>
                </div>
              )}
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
                    ? "Tidak ada agenda yang cocok dengan filter ini"
                    : "Belum ada pengumuman kegiatan"}
                </p>
                <p className="mt-1 text-xs text-[var(--text-subtle)]">
                  {events.length
                    ? "Coba ubah kata kunci, kategori, atau reset pilihan tanggal."
                    : "Publikasikan acara seminar, workshop, atau lomba baru melalui halaman Mading."}
                </p>
                {events.length > 0 && (selectedCat !== "Semua" || searchQuery || selectedDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCat("Semua");
                      setSearchQuery("");
                      setSelectedDate("");
                    }}
                    className="mt-3 min-h-11 inline-flex items-center justify-center rounded-full bg-[#134e35] hover:bg-[#0b3826] px-4 py-2 text-xs font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    Reset Filter
                  </button>
                )}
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
