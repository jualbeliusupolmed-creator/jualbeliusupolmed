"use client";

import Link from "next/link";
import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { rupiah } from "@/lib/fees";
import { cn } from "@/lib/utils";
import { getOpenPoBatchMetrics } from "@/lib/openPoDisplay";
import { toast } from "sonner";
import DownloadPosterButton from "@/components/DownloadPosterButton";

const OPEN_PO_DRAFT_KEY = "open_po_reservation_draft";

const CATEGORIES = [
  { id: "Semua", label: "Semua", desktopLabel: "Semua Kategori", icon: "apps" },
  { id: "Makanan", label: "Makanan", desktopLabel: "Makanan & Minuman", icon: "restaurant" },
  { id: "Minuman", label: "Minuman", desktopLabel: "Minuman", icon: "local_cafe" },
  { id: "Danus Kampus", label: "Danus", desktopLabel: "Danus Kampus", icon: "volunteer_activism" },
  { id: "Merchandise", label: "Merch", desktopLabel: "Merchandise", icon: "checkroom" },
  { id: "Snack", label: "Snack", desktopLabel: "Snack & Kue", icon: "bakery_dining" },
  { id: "Jastip", label: "Jastip", desktopLabel: "Jastip", icon: "shopping_bag" },
  { id: "Lainnya", label: "Lainnya", desktopLabel: "Lainnya", icon: "more_horiz" },
];

function countdownLabel(value) {
  if (!value) return "Tenggat belum tersedia";
  const closeAt = new Date(value).getTime();
  if (!Number.isFinite(closeAt)) return "Tenggat tidak valid";
  const diffMs = closeAt - Date.now();
  if (diffMs <= 0) return "Ditutup";
  const hours = Math.floor(diffMs / 3600000);
  if (hours < 24) return `Tutup ${Math.max(1, hours)} jam lagi`;
  const days = Math.ceil(hours / 24);
  return `Tutup ${days} hari lagi`;
}

export default function OpenPoClient({ initialBatches = [], isAuthenticated = false, initialError = "", initialPoId = null }) {
  const [query, setQuery] = useState("");
  const [campusFilter, setCampusFilter] = useState("Semua");
  const [category, setCategory] = useState("Semua");
  const [statusTab, setStatusTab] = useState("all"); // all | active | today | closing
  const [sortBy, setSortBy] = useState("newest");
  const [selected, setSelected] = useState(null);
  const [buyerName, setBuyerName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(initialError);
  const [success, setSuccess] = useState(null);
  const [favorites, setFavorites] = useState({});
  const reservationTriggerRef = useRef(null);
  const didDeepLinkRef = useRef(false);

  const openReservation = useCallback((batch, event) => {
    reservationTriggerRef.current = event?.currentTarget ?? null;
    setError("");
    setSelected(batch);
  }, []);

  const closeReservation = useCallback(() => {
    setSelected(null);
    reservationTriggerRef.current?.focus();
  }, []);

  async function handleShareBatch(batch, event) {
    event?.stopPropagation();
    if (!batch?.id) return;
    const url = `${window.location.origin}/open-po?po=${encodeURIComponent(batch.id)}`;
    const title = batch.title || batch.name || "Open PO Kampus";
    const text = `Yuk ikutan Open PO "${title}" (${rupiah(batch.price)}) di Kampus Kita!`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link Open PO disalin!");
    } catch {
      toast.error("Gagal menyalin link Open PO.");
    }
  }

  useEffect(() => {
    if (didDeepLinkRef.current || !initialPoId) return;
    const matched = initialBatches.find((b) => String(b.id) === String(initialPoId));
    if (matched) {
      didDeepLinkRef.current = true;
      openReservation(matched);
    }
  }, [initialPoId, initialBatches, openReservation]);

  useEffect(() => {
    if (!selected && !success) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (success) setSuccess(null);
        else closeReservation();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selected, success, closeReservation]);

  useEffect(() => {
    if (!isAuthenticated || !initialBatches.length) return;
    try {
      const raw = sessionStorage.getItem(OPEN_PO_DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      const matched = initialBatches.find((b) => String(b.id) === String(draft?.batchId));
      if (matched) {
        if (typeof draft.buyerName === "string") setBuyerName(draft.buyerName);
        if (Number(draft.qty) >= 1) setQuantity(Math.min(20, Math.max(1, Number(draft.qty))));
        setSelected(matched);
      }
      sessionStorage.removeItem(OPEN_PO_DRAFT_KEY);
    } catch {
      // ignore storage errors
    }
  }, [isAuthenticated, initialBatches]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("preferred_campus");
      if (saved && saved !== "Semua") {
        const match = initialBatches.find(
          (b) => String(b.campus || "").toLowerCase() === saved.toLowerCase()
        );
        if (match) setCampusFilter(match.campus);
      }
    } catch { }
  }, [initialBatches]);

  const campuses = useMemo(
    () => ["Semua", ...new Set(initialBatches.map((b) => b.campus).filter(Boolean))],
    [initialBatches]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let list = initialBatches.filter((batch) => {
      const text = `${batch.title || ""} ${batch.name || ""} ${batch.description || ""} ${batch.pickup_point || ""} ${batch.seller_name || ""}`.toLowerCase();
      if (needle && !text.includes(needle)) return false;
      if (campusFilter !== "Semua" && batch.campus !== campusFilter) return false;
      if (category !== "Semua") {
        const cat = String(batch.category || "").toLowerCase();
        if (!cat.includes(category.toLowerCase())) return false;
      }
      if (statusTab === "today") {
        const closeAt = new Date(batch.closes_at || "").getTime();
        const now = Date.now();
        const endOfToday = new Date();
        endOfToday.setHours(23, 59, 59, 999);
        if (!Number.isFinite(closeAt) || closeAt <= now || closeAt > endOfToday.getTime()) return false;
      }
      if (statusTab === "closing") {
        const closeAt = new Date(batch.closes_at || "").getTime();
        const diff = closeAt - Date.now();
        if (!Number.isFinite(closeAt) || diff > 48 * 3600000 || diff <= 0) return false;
      }
      return true;
    });

    if (sortBy === "cheapest") {
      list = [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === "quota") {
      list = [...list].sort((a, b) => Number(b.quota || 0) - Number(a.quota || 0));
    }
    return list;
  }, [initialBatches, query, campusFilter, category, statusTab, sortBy]);

  async function reserve(event) {
    event.preventDefault();
    if (!selected) return;
    if (!isAuthenticated) {
      try {
        sessionStorage.setItem(
          OPEN_PO_DRAFT_KEY,
          JSON.stringify({
            batchId: selected.id,
            buyerName,
            qty: quantity,
          })
        );
      } catch {
        // ignore storage errors
      }
      window.location.href = `/dashboard/login?next=${encodeURIComponent("/open-po")}`;
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/open-po/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId: selected.id, buyerName, quantity, contactConsent: true }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Reservasi gagal dibuat.");
      setSuccess({ order: result.order, sellerContact: result.sellerContact, productName: result.productName });
      toast.success("Pesanan PO berhasil dicatat!");
      setSelected(null);
      setBuyerName("");
      setQuantity(1);
    } catch (cause) {
      setError(cause.message);
      toast.error(cause.message);
    } finally {
      setSubmitting(false);
    }
  }

  const nextPath = isAuthenticated ? "/dashboard/open-po" : "/dashboard/login?next=%2Fdashboard%2Fopen-po";

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)]">
      {/* ==================== MOBILE VIEW (< lg) — 100% STITCH open_po_1 ==================== */}
      <div className="lg:hidden max-w-lg mx-auto px-2.5 pt-2.5 pb-28">
        <div className="mb-3.5">
          <h1 className="text-[22px] font-extrabold text-[var(--text-ink)] tracking-tight leading-tight">
            Open Pre-Order
          </h1>
          <p className="text-[13px] text-[var(--text-subtle)] font-normal">
            Preorder bareng teman kampus, kuota tercapai lebih hemat!
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full mb-3">
          <span aria-hidden="true" className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] text-[20px]">
            search
          </span>
          <input
            type="text"
            aria-label="Cari Open PO"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari makanan, minuman, merch kampus..."
            className="w-full min-h-11 bg-[var(--bg-surface-1)] text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] text-[13px] rounded-full pl-10 pr-12 py-3 border border-[var(--border-hairline)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] transition"
          />
          <Link
            href="/keranjang?tab=po"
            aria-label="Pesanan PO Saya"
            className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#134e35] text-white hover:bg-[#0b3826] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[17px]">shopping_bag</span>
          </Link>
        </div>

        {/* Category Filter Pills */}
        <div
          role="group"
          aria-label="Kategori Open PO"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 mb-4 -mx-4 px-4"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                aria-label={cat.label}
                className={cn(
                  "min-h-11 px-3.5 py-2 rounded-full text-[12px] whitespace-nowrap flex items-center gap-1.5 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                  active
                    ? "font-semibold bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "font-medium bg-[var(--bg-surface-1)] text-[var(--text-ink)] border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-2)]"
                )}
              >
                {cat.emoji && <span>{cat.emoji}</span>}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mb-4 rounded-[18px] bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 p-3 text-xs text-rose-700 dark:text-rose-300 font-medium">
            {error}
          </div>
        )}

        {/* Horizontal Pre-Order Cards List */}
        <div className="flex flex-col gap-3 mb-5">
          {filtered.length === 0 ? (
            <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-8 text-center border border-[var(--border-hairline)]">
              <span aria-hidden="true" className="material-symbols-outlined text-[36px] text-[var(--text-subtle)]">inventory_2</span>
              <p className="mt-2 text-sm font-bold text-[var(--text-ink)]">
                {initialError
                  ? "Open PO belum dapat dimuat"
                  : initialBatches.length === 0
                    ? "Belum ada batch Open PO aktif"
                    : "Belum ada batch yang cocok"}
              </p>
              <p className="text-xs text-[var(--text-subtle)] mt-1">
                {initialError
                  ? "Coba muat ulang halaman beberapa saat lagi."
                  : "Coba kata kunci atau kategori lain, atau buka PO baru."}
              </p>
            </div>
          ) : (
            filtered.map((batch) => {
              const { quota, reserved: ordered, progress: pct, photo, closesAt } = getOpenPoBatchMetrics(batch);
              const title = batch.title || batch.name || "Open PO Kampus";
              const isFav = !!favorites[batch.id];

              return (
                <article
                  key={batch.id}
                  className="bg-[var(--bg-surface-1)] rounded-[18px] p-3 border border-[var(--border-hairline)] hover:border-[var(--border-strong)] flex gap-3 relative transition-colors"
                >
                  <div className="relative w-[104px] h-[104px] shrink-0 rounded-xl overflow-hidden bg-[var(--bg-surface-2)]">
                    {photo ? (
                      <img src={photo} alt={title} width={104} height={104} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[var(--text-ink)]">
                        <span aria-hidden="true" className="material-symbols-outlined text-[32px]">local_mall</span>
                      </div>
                    )}
                    <span className="absolute top-1.5 left-1.5 bg-[#134e35] text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                      {batch.category || "PO"}
                    </span>
                  </div>

                  <div className="flex flex-col justify-between flex-1 min-w-0 py-0.5">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <h3 className="font-bold text-[14px] text-[var(--text-ink)] truncate">{title}</h3>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFavorites((p) => ({ ...p, [batch.id]: !p[batch.id] }));
                          }}
                          aria-label={isFav ? "Hapus dari favorit" : "Tambah ke favorit"}
                          className={cn("min-w-11 min-h-11 inline-flex items-center justify-center -mr-2 -mt-2 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]", isFav ? "text-[#ba1a1a]" : "text-[var(--text-subtle)] hover:text-[#ba1a1a]")}
                        >
                          <span aria-hidden="true" className="material-symbols-outlined text-[19px]">favorite</span>
                        </button>
                      </div>
                      <p className="text-[11px] text-[var(--text-subtle)] truncate mt-0.5">
                        oleh {batch.seller_name || "Penjual"} • {batch.pickup_point || batch.campus || "Kampus"}
                      </p>
                      <div className="text-[15px] font-bold text-[#1d1d1f] dark:text-white mt-1">
                        {rupiah(batch.price)}
                      </div>
                    </div>

                    <div className="mt-1">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-bold text-[var(--text-ink)]">
                          {ordered} dari {quota} slot dipesan
                        </span>
                        <span className="text-[var(--text-subtle)] text-[10.5px] flex items-center gap-1">
                          <span aria-hidden="true" className="material-symbols-outlined text-[13px] text-[#ba1a1a]">schedule</span>
                          {countdownLabel(closesAt)}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${ordered} dari ${quota} slot sudah dipesan`}
                        aria-valuemin={0}
                        aria-valuemax={quota > 0 ? quota : 1}
                        aria-valuenow={Math.min(ordered, quota > 0 ? quota : 1)}
                        className="w-full h-1.5 bg-[var(--bg-surface-2)] rounded-full overflow-hidden"
                      >
                        <div className="h-full bg-[#134e35] dark:bg-[#34d399] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="mt-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={(event) => handleShareBatch(batch, event)}
                          aria-label="Bagikan link Open PO"
                          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] hover:border-[#134e35] hover:text-[#134e35] dark:border-[#38383d] dark:bg-[#272729] dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">share</span>
                        </button>
                        <button
                          type="button"
                          onClick={(event) => openReservation(batch, event)}
                          className="min-h-11 inline-flex items-center justify-center rounded-full bg-[#134e35] px-4 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#0b3826] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        >
                          Pesan slot
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Banner Ajakan Buka PO Sendiri */}
        <section className="relative bg-[#1d1d1f] dark:bg-[#272729] text-white rounded-[18px] p-4 border border-[var(--border-hairline)] overflow-hidden mb-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 pr-1">
              <div className="flex items-center gap-1.5 text-[#34d399] text-[10px] font-semibold uppercase tracking-wider mb-1">
                <span aria-hidden="true" className="material-symbols-outlined text-[14px]">storefront</span>
                PUNYA USAHA SENDIRI?
              </div>
              <h2 className="text-[15px] font-bold leading-snug">Mau buka Preorder sendiri?</h2>
              <p className="text-[11px] text-[#d2d2d7] mt-1 leading-relaxed">
                Ajak teman satu kampus barengan, kuota kumpul lebih cepat &amp; hemat ongkir!
              </p>
            </div>
            <Link
              href={nextPath}
              className="shrink-0 min-h-11 inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
            >
              + Buka PO
            </Link>
          </div>
        </section>
      </div>

      {/* ==================== DESKTOP VIEW (lg+) — COMPACT E-COMMERCE ==================== */}
      <div className="hidden lg:flex max-w-[1440px] mx-auto w-full px-3 xl:px-5 py-3 pb-16 flex-col gap-3.5">
        {/* Header Banner */}
        <div className="w-full bg-[var(--bg-surface-1)] rounded-[18px] p-4 border border-[var(--border-hairline)] flex items-center justify-between gap-4 relative overflow-hidden">
          <div className="flex items-center gap-3.5 z-10">
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-ink)] flex-shrink-0">
              <span aria-hidden="true" className="material-symbols-outlined text-[24px]">storefront</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h1 className="text-[18px] font-bold text-[var(--text-ink)] tracking-tight">Open PO</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-[#134e35] text-white text-[10px] font-semibold uppercase">
                  Pre-order Bareng
                </span>
              </div>
              <p className="text-[12px] text-[var(--text-subtle)] mt-0.5">
                Temukan dan ikuti sistem preorder bareng di lingkungan kampus. Lebih hemat, transparan, dan terpercaya.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 z-10 justify-end">
            <div className="flex items-center gap-2.5 px-3 py-1.5 bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] rounded-lg">
              <div className="w-8 h-8 rounded-lg bg-[#134e35] text-white flex items-center justify-center">
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">inventory_2</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[9.5px] text-[var(--text-subtle)] font-semibold">BATCH AKTIF</span>
                <span className="text-[12.5px] text-[var(--text-ink)] font-bold">
                  {initialBatches.length} Pesanan Terbuka
                </span>
              </div>
            </div>
            <Link
              href={nextPath}
              className="min-h-11 flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-[12px] font-semibold transition-colors active:scale-95 flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[17px]">add_circle</span>
              <span>Buat Open PO</span>
            </Link>
          </div>
        </div>

        {/* Main Grid Content */}
        <div className="flex items-start gap-3.5">
          {/* Left Sidebar */}
          <aside className="w-[195px] xl:w-[210px] shrink-0 flex flex-col gap-3 sticky top-16">
            <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-3 border border-[var(--border-hairline)] flex flex-col gap-1.5">
              <div className="flex items-center justify-between px-2 pb-1">
                <h2 className="text-[13px] text-[var(--text-ink)] font-bold">Kategori PO</h2>
                <span aria-hidden="true" className="material-symbols-outlined text-[var(--text-subtle)] text-[16px]">category</span>
              </div>
              <nav className="flex flex-col gap-0.5">
                {CATEGORIES.map((cat) => {
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={cn(
                        "flex items-center justify-between w-full min-h-11 px-2.5 py-2 rounded-lg text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                        active
                          ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] text-[12px] font-semibold"
                          : "hover:bg-[var(--bg-surface-2)] text-[var(--text-subtle)] hover:text-[var(--text-ink)] text-[12px]"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span aria-hidden="true" className={cn("material-symbols-outlined text-[16px]", active ? "text-white dark:text-[#1d1d1f]" : "text-[var(--text-subtle)]")}>
                          {cat.icon}
                        </span>
                        <span>{cat.desktopLabel}</span>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="bg-[#1d1d1f] dark:bg-[#272729] text-white rounded-[18px] p-5 border border-[var(--border-hairline)] flex flex-col gap-3 relative overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-[#134e35] text-white flex items-center justify-center font-bold">
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">verified_user</span>
              </div>
              <span className="text-[14px] font-bold">Titik Pickup Terverifikasi</span>
              <p className="text-[11px] text-[#d2d2d7]">
                Semua batch Open PO menyepakati titik temu atau pickup jelas di lingkungan kampus.
              </p>
            </div>
          </aside>

          {/* Right Main Area */}
          <div className="flex-1 min-w-0 flex flex-col gap-5">
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4 flex items-center gap-3">
              <div className="relative flex-1">
                <span aria-hidden="true" className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[20px]">
                  search
                </span>
                <input
                  type="text"
                  aria-label="Cari Open PO"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder='Cari Open PO, misalnya "makanan", "merch USU", "buku"...'
                  className="w-full min-h-11 pl-11 pr-4 py-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-ink)] text-[13px] rounded-lg focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] placeholder:text-[var(--text-subtle)]"
                />
              </div>
              <select
                aria-label="Filter kampus"
                value={campusFilter}
                onChange={(e) => setCampusFilter(e.target.value)}
                className="min-h-11 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-ink)] text-[12px] py-2.5 px-3.5 rounded-lg focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] cursor-pointer"
              >
                {campuses.map((c) => (
                  <option key={c} value={c}>{c === "Semua" ? "Semua Kampus" : c}</option>
                ))}
              </select>
              <select
                aria-label="Urutkan Open PO"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="min-h-11 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-ink)] text-[12px] py-2.5 px-3.5 rounded-lg focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] cursor-pointer"
              >
                <option value="newest">Urutkan: Terbaru</option>
                <option value="quota">Kuota Terbanyak</option>
                <option value="cheapest">Harga Terendah</option>
              </select>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {[
                { id: "all", label: "Semua PO" },
                { id: "active", label: "Sedang Berjalan" },
                { id: "today", label: "Tutup Hari Ini" },
                { id: "closing", label: "Segera Ditutup" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStatusTab(t.id)}
                  className={cn(
                    "min-h-11 px-5 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                    statusTab === t.id
                      ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                      : "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                  )}
                >
                  {t.label}
                </button>
              ))}
              <Link
                href="/keranjang?tab=po"
                className="min-h-11 inline-flex items-center px-5 py-2 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] text-[13px] font-semibold whitespace-nowrap ml-auto transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                Pesanan Saya
              </Link>
            </div>

            {filtered.length === 0 ? (
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-12 text-center">
                <span aria-hidden="true" className="material-symbols-outlined text-[42px] text-[var(--text-subtle)]">inventory_2</span>
                <p className="mt-2 text-base font-bold text-[var(--text-ink)]">
                  {initialError
                    ? "Open PO belum dapat dimuat"
                    : initialBatches.length === 0
                      ? "Belum ada Open PO aktif"
                      : "Belum ada Open PO yang cocok"}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
                {filtered.map((batch) => {
                  const { quota, reserved: ordered, remaining: sisa, progress: pct, photo, closesAt } = getOpenPoBatchMetrics(batch);
                  const title = batch.title || batch.name || "Open PO Kampus";
                  const isFav = !!favorites[batch.id];

                  return (
                    <div
                      key={batch.id}
                      className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] rounded-[18px] p-4 transition-colors flex flex-col justify-between group"
                    >
                      <div className="flex flex-col gap-3">
                        <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[var(--bg-surface-2)]">
                          {photo ? (
                            <img
                              src={photo}
                              alt={title}
                              width={400}
                              height={400}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[var(--text-ink)]">
                              <span aria-hidden="true" className="material-symbols-outlined text-[44px]">local_mall</span>
                            </div>
                          )}
                          <button
                            type="button"
                            aria-label={isFav ? "Hapus dari favorit" : "Tambah ke favorit"}
                            onClick={() => setFavorites((p) => ({ ...p, [batch.id]: !p[batch.id] }))}
                            className={cn(
                              "absolute top-2 right-2 w-11 h-11 rounded-full bg-[var(--bg-canvas)]/90 border border-[var(--border-hairline)] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                              isFav ? "text-[#ba1a1a]" : "text-[var(--text-muted)] hover:text-[#ba1a1a]"
                            )}
                          >
                            <span aria-hidden="true" className="material-symbols-outlined text-[18px]">favorite</span>
                          </button>
                          <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#134e35] text-white text-[10px] font-semibold">
                            Sisa {sisa} kuota
                          </div>
                        </div>

                        <div className="flex flex-col">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[var(--text-subtle)] font-medium">
                              {batch.category || "Open PO"} • {batch.seller_name || "Mahasiswa"}
                            </span>
                            <span aria-hidden="true" className="material-symbols-outlined text-[var(--text-subtle)] text-[16px]">verified</span>
                          </div>
                          <h3 className="text-[14px] text-[var(--text-ink)] font-bold mt-0.5 line-clamp-1">
                            {title}
                          </h3>
                          <span className="text-[20px] text-[#1d1d1f] dark:text-white font-bold mt-1">
                            {rupiah(batch.price)}
                          </span>
                        </div>

                        <div className="flex flex-col gap-1.5 mt-1">
                          <div
                            role="progressbar"
                            aria-label={`${ordered} dari ${quota} slot sudah dipesan pada tampilan desktop`}
                            aria-valuemin={0}
                            aria-valuemax={quota > 0 ? quota : 1}
                            aria-valuenow={Math.min(ordered, quota > 0 ? quota : 1)}
                            className="w-full bg-[var(--bg-surface-2)] rounded-full h-2 overflow-hidden"
                          >
                            <div className="bg-[#134e35] dark:bg-[#34d399] h-full rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-[var(--text-subtle)]">
                            <span>Progres pesanan</span>
                            <span className="font-bold text-[var(--text-ink)]">{ordered}/{quota} kuota</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-[#ba1a1a] text-[10px] font-semibold">
                          <span aria-hidden="true" className="material-symbols-outlined text-[16px]">schedule</span>
                          <span>{countdownLabel(closesAt)}</span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 mt-4 pt-3 bg-[var(--bg-surface-2)]/60 dark:bg-[var(--bg-surface-2)] border-t border-[var(--border-hairline)] -mx-4 -mb-4 p-4 rounded-b-[17px]">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-[var(--text-subtle)] font-semibold truncate">
                            {batch.pickup_point || "Titik Pickup Kampus"}
                          </span>
                          <span className="text-[10px] text-[var(--text-subtle)] shrink-0">{batch.campus || "Kampus"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(event) => handleShareBatch(batch, event)}
                            aria-label="Bagikan link Open PO"
                            className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] hover:border-[#134e35] hover:text-[#134e35] dark:border-[#38383d] dark:bg-[#272729] dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                          >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">share</span>
                          </button>
                          <button
                            type="button"
                            onClick={(event) => openReservation(batch, event)}
                            aria-label={`Pesan slot untuk ${title}`}
                            className="flex-1 min-h-11 py-2.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-[13px] font-semibold transition-colors flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                          >
                            <span>Pesan slot</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Reservasi Open PO */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={closeReservation}
          onKeyDown={(e) => { if (e.key === "Escape") closeReservation(); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="open-po-reservation-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-[#134e35] text-white">
                  Ikuti Open PO
                </span>
                <h3 id="open-po-reservation-title" className="text-lg font-bold text-[var(--text-ink)] mt-1.5">
                  {selected.title || selected.name}
                </h3>
                <p className="text-xs text-[var(--text-subtle)]">
                  {rupiah(selected.price)} • Pickup: {selected.pickup_point || selected.campus || "Kampus"}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <DownloadPosterButton
                  badge={selected.category === "Danus Kampus" ? "DANUS KAMPUS" : "OPEN PO"}
                  title={selected.title || selected.name || "Open PO"}
                  priceText={rupiah(selected.price)}
                  metaLine={`Pickup: ${selected.pickup_point || selected.campus || "Kampus"}`}
                  sellerName={selected.seller_name || ""}
                  imageUrl={selected.image_url || ""}
                  linkPath={`/open-po?batch=${selected.id}`}
                  filename={`poster-po-${selected.id}.png`}
                  label=""
                  className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] hover:border-[#134e35] hover:text-[#134e35] dark:border-[#38383d] dark:bg-[#272729] dark:text-white transition-colors"
                />
                <button
                  type="button"
                  onClick={(event) => handleShareBatch(selected, event)}
                  aria-label="Bagikan link Open PO"
                  className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] hover:border-[#134e35] hover:text-[#134e35] dark:border-[#38383d] dark:bg-[#272729] dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">share</span>
                </button>
                <button
                  type="button"
                  onClick={closeReservation}
                  aria-label="Tutup reservasi"
                  className="w-11 h-11 rounded-full bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            </div>

            <form onSubmit={reserve} className="space-y-3">
              <div>
                <label htmlFor="open-po-buyer-name" className="block text-xs font-bold text-[var(--text-ink)] mb-1">Nama Pemesan</label>
                <input
                  id="open-po-buyer-name"
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Nama lengkap kamu"
                  className="w-full min-h-11 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm text-[var(--text-ink)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                />
              </div>
              <div>
                <label htmlFor="open-po-quantity" className="block text-xs font-bold text-[var(--text-ink)] mb-1">Jumlah Pesanan</label>
                <input
                  id="open-po-quantity"
                  type="number"
                  min={1}
                  max={20}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full min-h-11 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm text-[var(--text-ink)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                />
              </div>
              <p className="text-xs text-[var(--text-subtle)]">
                Dengan mengonfirmasi pesanan, kontak kamu diteruskan ke penyelenggara PO untuk koordinasi pickup.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-11 py-3 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-sm font-semibold disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                {submitting ? "Memproses..." : `Konfirmasi Pesanan (${rupiah(Number(selected.price || 0) * quantity)})`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Sukses Reservasi */}
      {success && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setSuccess(null)}
          onKeyDown={(e) => { if (e.key === "Escape") setSuccess(null); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="open-po-success-title"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] max-w-md w-full p-6 space-y-3 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-[#134e35] text-white flex items-center justify-center mx-auto">
              <span aria-hidden="true" className="material-symbols-outlined text-[28px]">check_circle</span>
            </div>
            <h3 id="open-po-success-title" className="text-lg font-bold text-[var(--text-ink)]">Reservasi Berhasil!</h3>
            <p className="text-xs text-[var(--text-subtle)]">
              Pesanan untuk <strong>{success.productName}</strong> telah dicatat.
            </p>
            <button
              type="button"
              onClick={() => setSuccess(null)}
              className="w-full min-h-11 py-2.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
