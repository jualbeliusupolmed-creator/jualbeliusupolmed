"use client";

import Link from "next/link";
import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { rupiah } from "@/lib/fees";
import { optimizeSupabaseImageUrl } from "@/lib/imageUrl";
import { cn } from "@/lib/utils";
import { getOpenPoBatchMetrics } from "@/lib/openPoDisplay";
import { useSesi } from "@/components/SesiProvider";
import { toast } from "sonner";
import DownloadPosterButton from "@/components/DownloadPosterButton";

const OPEN_PO_DRAFT_KEY = "open_po_reservation_draft";
const OPEN_PO_FAV_KEY = "kk_open_po_favorites";

const CATEGORIES = [
  { id: "Semua", label: "Semua" },
  { id: "Makanan", label: "Makanan" },
  { id: "Minuman", label: "Minuman" },
  { id: "Danus Kampus", label: "Danus" },
  { id: "Merchandise", label: "Merchandise" },
  { id: "Snack", label: "Snack" },
  { id: "Jastip", label: "Jastip" },
  { id: "Lainnya", label: "Lainnya" },
];

function countdownLabel(value) {
  if (!value) return "Jadwal tutup belum tersedia";
  const closeAt = new Date(value).getTime();
  if (!Number.isFinite(closeAt)) return "Jadwal tidak valid";
  const diffMs = closeAt - Date.now();
  if (diffMs <= 0) return "Ditutup";
  const hours = Math.floor(diffMs / 3600000);
  if (hours < 24) return `Tutup ${Math.max(1, hours)} jam lagi`;
  const days = Math.ceil(hours / 24);
  return `Tutup ${days} hari lagi`;
}

function formatDateTime(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

function getAvailability(batch) {
  const { remaining, closesAt } = getOpenPoBatchMetrics(batch);
  const closeMs = closesAt ? new Date(closesAt).getTime() : NaN;
  const isClosed = batch?.status !== "open" || (Number.isFinite(closeMs) && closeMs <= Date.now());
  if (isClosed) return { available: false, label: "Ditutup", reason: "Batas pemesanan untuk Open PO ini sudah berakhir." };
  if (remaining <= 0) return { available: false, label: "Kuota habis", reason: "Seluruh kuota pemesanan untuk produk ini sudah penuh." };
  const isClosingSoon = Number.isFinite(closeMs) && closeMs - Date.now() <= 24 * 3600000;
  return {
    available: true,
    label: isClosingSoon ? "Segera ditutup" : "Buka",
    isClosingSoon,
    reason: "",
  };
}

export default function OpenPoClient({
  initialBatches = [],
  isAuthenticated = false,
  initialError = "",
  initialPoId = null,
}) {
  const { wa: sessionWa, nama: sessionName, profil } = useSesi();
  const effectiveAuth = Boolean(isAuthenticated || sessionWa);
  const defaultBuyerName = String(sessionName || profil?.name || "").trim();

  const [query, setQuery] = useState("");
  const [campusFilter, setCampusFilter] = useState("Semua");
  const [category, setCategory] = useState("Semua");
  const [statusTab, setStatusTab] = useState("all"); // all | closing | today
  const [sortBy, setSortBy] = useState("newest"); // newest | closing | cheapest
  const [selected, setSelected] = useState(null);
  const [sheetStep, setSheetStep] = useState("detail"); // detail | checkout
  const [buyerName, setBuyerName] = useState(defaultBuyerName);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(initialError);
  const [checkoutError, setCheckoutError] = useState("");
  const [success, setSuccess] = useState(null);
  const [favorites, setFavorites] = useState({});
  const triggerRef = useRef(null);
  const didDeepLinkRef = useRef(false);

  // Sinkronkan nama pemesan otomatis dari akun jika belum diubah user
  useEffect(() => {
    if (defaultBuyerName && !buyerName) {
      setBuyerName(defaultBuyerName);
    }
  }, [defaultBuyerName, buyerName]);

  // Muat favorit persisten dari localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(OPEN_PO_FAV_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") setFavorites(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleFavorite = useCallback((id, event) => {
    event?.stopPropagation();
    setFavorites((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      if (!next[id]) delete next[id];
      try {
        localStorage.setItem(OPEN_PO_FAV_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const openDetail = useCallback((batch, event, step = "detail") => {
    triggerRef.current = event?.currentTarget ?? null;
    setCheckoutError("");
    setSelected(batch);
    setSheetStep(step);
    setQuantity(1);
  }, []);

  const closeSheet = useCallback(() => {
    setSelected(null);
    setSheetStep("detail");
    setCheckoutError("");
    triggerRef.current?.focus();
  }, []);

  async function handleShareBatch(batch, event) {
    event?.stopPropagation();
    if (!batch?.id) return;
    const url = `${window.location.origin}/open-po?batch=${encodeURIComponent(batch.id)}`;
    const title = batch.name || batch.title || "Open PO Kampus";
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
      toast.success("Tautan Open PO disalin!");
    } catch {
      toast.error("Gagal menyalin tautan Open PO.");
    }
  }

  // Deep link (?batch=... atau ?po=...)
  useEffect(() => {
    if (didDeepLinkRef.current || !initialPoId) return;
    const matched = initialBatches.find((b) => String(b.id) === String(initialPoId));
    if (matched) {
      didDeepLinkRef.current = true;
      openDetail(matched, null, "detail");
    }
  }, [initialPoId, initialBatches, openDetail]);

  // Tutup modal dengan Escape
  useEffect(() => {
    if (!selected && !success) return undefined;
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (success) setSuccess(null);
        else closeSheet();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selected, success, closeSheet]);

  // Kembalikan konteks checkout setelah login
  useEffect(() => {
    if (!effectiveAuth || !initialBatches.length) return;
    try {
      const raw = sessionStorage.getItem(OPEN_PO_DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      const matched = initialBatches.find((b) => String(b.id) === String(draft?.batchId));
      if (matched) {
        const { remaining } = getOpenPoBatchMetrics(matched);
        if (typeof draft.buyerName === "string" && draft.buyerName.trim()) {
          setBuyerName(draft.buyerName);
        }
        if (Number(draft.qty) >= 1) {
          setQuantity(Math.min(Math.max(1, remaining || 1), Math.max(1, Number(draft.qty))));
        }
        setSelected(matched);
        setSheetStep("checkout");
      }
      sessionStorage.removeItem(OPEN_PO_DRAFT_KEY);
    } catch {
      // ignore storage errors
    }
  }, [effectiveAuth, initialBatches]);

  // Terapkan kampus favorit pengguna bila ada data di katalog
  useEffect(() => {
    try {
      const saved = localStorage.getItem("preferred_campus");
      if (saved && saved !== "Semua") {
        const match = initialBatches.find(
          (b) => String(b.campus || "").toLowerCase() === saved.toLowerCase()
        );
        if (match) setCampusFilter(match.campus);
      }
    } catch {
      // ignore storage errors
    }
  }, [initialBatches]);

  const campuses = useMemo(
    () => ["Semua", ...new Set(initialBatches.map((b) => b.campus).filter(Boolean))],
    [initialBatches]
  );

  const closingSoonCount = useMemo(() => {
    const now = Date.now();
    return initialBatches.filter((b) => {
      const closeAt = new Date(b.closes_at || "").getTime();
      return Number.isFinite(closeAt) && closeAt > now && closeAt - now <= 48 * 3600000;
    }).length;
  }, [initialBatches]);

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
    } else if (sortBy === "closing") {
      list = [...list].sort(
        (a, b) => new Date(a.closes_at || 0).getTime() - new Date(b.closes_at || 0).getTime()
      );
    }
    return list;
  }, [initialBatches, query, campusFilter, category, statusTab, sortBy]);

  async function submitOrder(event) {
    event.preventDefault();
    if (!selected || submitting) return;

    const cleanName = buyerName.trim();
    if (cleanName.length < 2) {
      setCheckoutError("Masukkan nama pemesan minimal 2 karakter.");
      return;
    }

    if (!effectiveAuth) {
      try {
        sessionStorage.setItem(
          OPEN_PO_DRAFT_KEY,
          JSON.stringify({
            batchId: selected.id,
            buyerName: cleanName,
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
    setCheckoutError("");
    try {
      const response = await fetch("/api/open-po/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: selected.id,
          buyerName: cleanName,
          quantity,
          contactConsent: true,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 401) {
          try {
            sessionStorage.setItem(
              OPEN_PO_DRAFT_KEY,
              JSON.stringify({ batchId: selected.id, buyerName: cleanName, qty: quantity })
            );
          } catch {}
          window.location.href = `/dashboard/login?next=${encodeURIComponent("/open-po")}`;
          return;
        }
        throw new Error(result.error || "Pesanan gagal dibuat. Silakan coba lagi.");
      }

      setSuccess({
        order: result.order,
        sellerContact: result.sellerContact,
        productName: result.productName || selected.name || selected.title,
        unit: selected.unit || "pcs",
        quantity,
        totalIdr: result.order?.total_idr ?? Number(selected.price || 0) * quantity,
        sellerName: selected.seller_name || "Penjual Kampus",
        pickupPoint: selected.pickup_point || selected.campus || "Area Kampus",
        pickupNote: selected.pickup_note || "",
        closesAt: selected.closes_at,
      });
      toast.success("Pesanan berhasil dibuat!");
      setSelected(null);
      setSheetStep("detail");
      setQuantity(1);
    } catch (cause) {
      const msg = cause?.message || "Pesanan gagal dibuat.";
      setCheckoutError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  const createPoHref = effectiveAuth
    ? "/dashboard?tab=open-po&create=1"
    : "/dashboard/login?next=%2Fdashboard%3Ftab%3Dopen-po%26create%3D1";

  const selectedMetrics = selected ? getOpenPoBatchMetrics(selected) : null;
  const selectedAvailability = selected ? getAvailability(selected) : null;
  const maxSelectableQty = selectedMetrics ? Math.max(1, Math.min(100, selectedMetrics.remaining)) : 1;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-28 lg:pb-14">
      <div className="mx-auto max-w-6xl px-3.5 sm:px-6 pt-4 sm:pt-6">
        {/* ── HEADER: Jelas & Ringkas ── */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-ink)]">
              Open PO Kampus
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[var(--text-subtle)]">
              Pesan makanan, minuman, dan produk mahasiswa langsung sebelum kuota penuh.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/keranjang?tab=po"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-4 text-xs font-bold text-[var(--text-ink)] hover:border-[#134e35] hover:text-[#134e35] transition-colors"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[16px]">receipt_long</span>
              <span>Pesanan Saya</span>
            </Link>
            <Link
              href={createPoHref}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[#134e35] px-4 text-xs font-bold text-white hover:bg-[#0b3826] transition-colors"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[16px]">add</span>
              <span>Buka Open PO</span>
            </Link>
          </div>
        </header>

        {/* ── CARA KERJA 3 LANGKAH (1 Baris, Langsung Paham) ── */}
        <ol
          aria-label="Cara pesan Open PO"
          className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-3.5 py-2.5 text-[11px] sm:text-xs text-[var(--text-subtle)]"
        >
          <li className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-ink)]">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#134e35] text-[10px] font-extrabold text-white">1</span>
            Pilih &amp; Pesan
          </li>
          <span aria-hidden="true" className="text-[var(--border-strong)]">→</span>
          <li className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-ink)]">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-extrabold text-[#134e35] dark:bg-emerald-950 dark:text-[#34d399]">2</span>
            Penjual Konfirmasi
          </li>
          <span aria-hidden="true" className="text-[var(--border-strong)]">→</span>
          <li className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-ink)]">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-extrabold text-[#134e35] dark:bg-emerald-950 dark:text-[#34d399]">3</span>
            Bayar &amp; Ambil di Kampus
          </li>
        </ol>

        {/* ── SEARCH & FILTER BAR (Ringan & Tidak Mendominasi) ── */}
        <section className="mt-4 space-y-2.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <span
                aria-hidden="true"
                className="material-symbols-outlined pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[19px] text-[var(--text-subtle)]"
              >
                search
              </span>
              <input
                type="search"
                aria-label="Cari Open PO"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari makanan, minuman, merchandise, atau penjual..."
                className="w-full min-h-11 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] pl-10 pr-4 text-xs sm:text-sm text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] focus:border-[#134e35] focus:outline-none focus:ring-2 focus:ring-[#134e35]/20 dark:focus:border-[#34d399]"
              />
            </div>

            <div className="flex items-center gap-2">
              {campuses.length > 1 && (
                <select
                  aria-label="Filter kampus"
                  value={campusFilter}
                  onChange={(e) => setCampusFilter(e.target.value)}
                  className="min-h-10 flex-1 sm:flex-initial rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-3.5 text-xs font-semibold text-[var(--text-ink)] focus:border-[#134e35] focus:outline-none"
                >
                  {campuses.map((c) => (
                    <option key={c} value={c}>
                      {c === "Semua" ? "Semua Kampus" : c}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="Urutkan Open PO"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="min-h-10 flex-1 sm:flex-initial rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-3.5 text-xs font-semibold text-[var(--text-ink)] focus:border-[#134e35] focus:outline-none"
              >
                <option value="newest">Terbaru</option>
                <option value="closing">Segera Ditutup</option>
                <option value="cheapest">Harga Termurah</option>
              </select>
            </div>
          </div>

          {/* Section Tabs & Category Pills */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {[
                { id: "all", label: `Semua (${initialBatches.length})` },
                ...(closingSoonCount > 0 ? [{ id: "closing", label: `Segera Ditutup (${closingSoonCount})` }] : []),
                { id: "today", label: "Tutup Hari Ini" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusTab(tab.id)}
                  className={cn(
                    "min-h-9 shrink-0 rounded-full px-3.5 text-xs font-bold transition-colors",
                    statusTab === tab.id
                      ? "bg-[#134e35] text-white"
                      : "bg-[var(--bg-surface-1)] text-[var(--text-subtle)] border border-[var(--border-hairline)] hover:text-[var(--text-ink)]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Kategori Open PO"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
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
                      "min-h-9 shrink-0 rounded-full px-3 text-xs transition-colors",
                      active
                        ? "bg-[#1d1d1f] font-semibold text-white dark:bg-white dark:text-[#1d1d1f]"
                        : "bg-[var(--bg-surface-1)] font-medium text-[var(--text-ink)] border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-2)]"
                    )}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200"
          >
            {error}
          </div>
        )}

        {/* ── KATALOG PRODUK OPEN PO ── */}
        <section className="mt-5" aria-label="Daftar Open PO">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-6 py-12 text-center">
              <span aria-hidden="true" className="material-symbols-outlined text-[40px] text-[var(--text-subtle)]">
                inventory_2
              </span>
              <h2 className="mt-2.5 text-sm sm:text-base font-bold text-[var(--text-ink)]">
                {initialError
                  ? "Open PO belum dapat dimuat"
                  : initialBatches.length === 0
                    ? "Belum ada Open PO aktif saat ini"
                    : "Produk yang kamu cari tidak ditemukan"}
              </h2>
              <p className="mt-1 text-xs text-[var(--text-subtle)] max-w-sm mx-auto">
                {initialError
                  ? "Silakan muat ulang halaman beberapa saat lagi."
                  : initialBatches.length === 0
                    ? "Kamu bisa menjadi yang pertama membuka pre-order untuk teman kampusmu."
                    : "Coba ubah kata pencarian, kategori, atau filter kampus."}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {initialBatches.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setCategory("Semua");
                      setCampusFilter("Semua");
                      setStatusTab("all");
                    }}
                    className="min-h-10 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs font-bold text-[var(--text-ink)] hover:border-[#134e35]"
                  >
                    Reset Filter
                  </button>
                )}
                <Link
                  href={createPoHref}
                  className="inline-flex min-h-10 items-center rounded-full bg-[#134e35] px-5 text-xs font-bold text-white hover:bg-[#0b3826]"
                >
                  Buka Open PO
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((batch) => {
                const { quota, reserved, remaining, progress, photo, closesAt } = getOpenPoBatchMetrics(batch);
                const avail = getAvailability(batch);
                const displayName = batch.name || batch.title || "Produk Open PO";
                const isFav = Boolean(favorites[batch.id]);

                return (
                  <article
                    key={batch.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] transition-colors hover:border-[#134e35]/40"
                  >
                    <div>
                      {/* Foto Produk Dominan */}
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={(e) => openDetail(batch, e, "detail")}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            openDetail(batch, e, "detail");
                          }
                        }}
                        className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[var(--bg-surface-2)]"
                      >
                        {photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={optimizeSupabaseImageUrl(photo, { width: 480, quality: 75 })}
                            alt={displayName}
                            width={480}
                            height={360}
                            loading="lazy"
                            decoding="async"
                            onError={(e) => {
                              if (photo && e.currentTarget.src !== photo) e.currentTarget.src = photo;
                            }}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[var(--text-subtle)]">
                            <span aria-hidden="true" className="material-symbols-outlined text-[42px]">
                              local_mall
                            </span>
                          </div>
                        )}

                        <span
                          className={cn(
                            "absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-xs",
                            !avail.available
                              ? "bg-slate-800/90 text-white"
                              : avail.isClosingSoon
                                ? "bg-amber-500 text-white"
                                : "bg-[#134e35] text-white"
                          )}
                        >
                          {avail.available ? `Sisa ${remaining} kuota` : avail.label}
                        </span>

                        <button
                          type="button"
                          aria-label={isFav ? "Hapus dari favorit" : "Simpan ke favorit"}
                          onClick={(e) => toggleFavorite(batch.id, e)}
                          className={cn(
                            "absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-xs transition-colors dark:bg-slate-900/90",
                            isFav ? "text-rose-600" : "text-slate-600 hover:text-rose-600 dark:text-slate-300"
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn("material-symbols-outlined text-[18px]", isFav && "material-symbols-fill")}
                          >
                            favorite
                          </span>
                        </button>
                      </div>

                      {/* Informasi Penting */}
                      <div className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-subtle)]">
                          <span className="truncate font-medium">
                            {batch.seller_name || "Penjual Kampus"}
                          </span>
                          <span className="shrink-0 font-semibold text-[#134e35] dark:text-[#34d399]">
                            {batch.campus || "Kampus"}
                          </span>
                        </div>

                        <h2 className="line-clamp-2 text-sm sm:text-[15px] font-bold leading-snug text-[var(--text-ink)]">
                          {displayName}
                        </h2>

                        <div className="flex items-baseline gap-1.5">
                          <span className="text-lg font-extrabold text-[#003622] dark:text-white">
                            {rupiah(batch.price)}
                          </span>
                          <span className="text-xs text-[var(--text-subtle)]">
                            / {batch.unit || "pcs"}
                          </span>
                        </div>

                        {/* Kuota & Tenggat */}
                        <div className="space-y-1.5 pt-1">
                          <div
                            role="progressbar"
                            aria-label={`${reserved} dari ${quota} kuota sudah dipesan`}
                            aria-valuemin={0}
                            aria-valuemax={quota > 0 ? quota : 1}
                            aria-valuenow={Math.min(reserved, quota > 0 ? quota : 1)}
                            className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-2)]"
                          >
                            <div
                              className="h-full rounded-full bg-[#134e35] dark:bg-[#34d399] transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[var(--text-subtle)]">
                              {reserved} dari {quota} terpesan
                            </span>
                            <span className="font-semibold text-rose-700 dark:text-rose-400">
                              {countdownLabel(closesAt)}
                            </span>
                          </div>
                        </div>

                        <p className="flex items-center gap-1 text-[11px] text-[var(--text-subtle)] truncate pt-0.5">
                          <span aria-hidden="true" className="material-symbols-outlined text-[14px] shrink-0">
                            location_on
                          </span>
                          <span className="truncate">{batch.pickup_point || "Area kampus"}</span>
                        </p>
                      </div>
                    </div>

                    {/* CTA Utama */}
                    <div className="flex items-center gap-2 border-t border-[var(--border-hairline)] px-3.5 py-2.5 bg-[var(--bg-canvas)]/50">
                      <button
                        type="button"
                        onClick={(e) => handleShareBatch(batch, e)}
                        aria-label="Bagikan Open PO"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] text-[var(--text-ink)] hover:border-[#134e35] hover:text-[#134e35] transition-colors"
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-[18px]">share</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => openDetail(batch, e, "detail")}
                        aria-label={`Lihat Produk ${displayName}`}
                        className="flex-1 min-h-10 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs sm:text-sm font-bold transition-colors flex items-center justify-center"
                      >
                        Lihat Produk
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* ── SHEET DETAIL PRODUK & CHECKOUT RINGKAS ── */}
      {selected && selectedMetrics && selectedAvailability && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 sm:p-4"
          onClick={closeSheet}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="open-po-sheet-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] shadow-2xl"
          >
            {/* Sticky Sheet Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface-1)]/95 px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-2 min-w-0">
                {sheetStep === "checkout" && (
                  <button
                    type="button"
                    onClick={() => {
                      setSheetStep("detail");
                      setCheckoutError("");
                    }}
                    aria-label="Kembali ke detail produk"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)]"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-[18px]">arrow_back</span>
                  </button>
                )}
                <h2 id="open-po-sheet-title" className="truncate text-sm sm:text-base font-extrabold text-[var(--text-ink)]">
                  {sheetStep === "detail"
                    ? selected.name || selected.title
                    : "Pesan Produk"}
                </h2>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {sheetStep === "detail" && (
                  <>
                    <DownloadPosterButton
                      badge={selected.category === "Danus Kampus" ? "DANUS KAMPUS" : "OPEN PO"}
                      title={selected.name || selected.title || "Open PO"}
                      priceText={rupiah(selected.price)}
                      metaLine={`Pengambilan: ${selected.pickup_point || selected.campus || "Kampus"}`}
                      sellerName={selected.seller_name || ""}
                      imageUrl={selectedMetrics.photo || ""}
                      linkPath={`/open-po?batch=${selected.id}`}
                      filename={`poster-po-${selected.id}.png`}
                      label=""
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-ink)] hover:border-[#134e35]"
                    />
                    <button
                      type="button"
                      onClick={(e) => handleShareBatch(selected, e)}
                      aria-label="Bagikan tautan produk"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-ink)] hover:border-[#134e35]"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-[18px]">share</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={closeSheet}
                  aria-label="Tutup jendela"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-3)]"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            </div>

            {/* STEP 2: DETAIL PRODUK */}
            {sheetStep === "detail" ? (
              <div className="p-4 sm:p-5 space-y-4">
                {selectedMetrics.photo && (
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[var(--bg-surface-2)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={optimizeSupabaseImageUrl(selectedMetrics.photo, { width: 800, quality: 80 })}
                      alt={selected.name || selected.title}
                      decoding="async"
                      onError={(e) => {
                        if (selectedMetrics.photo && e.currentTarget.src !== selectedMetrics.photo) {
                          e.currentTarget.src = selectedMetrics.photo;
                        }
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--bg-surface-2)] px-2.5 py-0.5 text-[11px] font-bold text-[#134e35] dark:text-[#34d399]">
                      {selected.category || "Open PO"}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                        selectedAvailability.available
                          ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      )}
                    >
                      {selectedAvailability.available ? `Tersisa ${selectedMetrics.remaining} kuota` : selectedAvailability.label}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-extrabold text-[var(--text-ink)] leading-snug">
                    {selected.name || selected.title}
                  </h3>
                  {selected.title && selected.name && selected.title !== selected.name && (
                    <p className="text-xs text-[var(--text-subtle)]">{selected.title}</p>
                  )}

                  <div className="flex items-baseline gap-1.5 pt-1">
                    <span className="text-2xl font-extrabold text-[#003622] dark:text-white">
                      {rupiah(selected.price)}
                    </span>
                    <span className="text-xs text-[var(--text-subtle)]">
                      / {selected.unit || "pcs"}
                    </span>
                  </div>
                </div>

                {/* Penjual & Kampus */}
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-bold text-[var(--text-ink)]">{selected.seller_name || "Penjual Kampus"}</p>
                    <p className="text-[11px] text-[var(--text-subtle)]">
                      {selected.campus || "Kampus"}{selected.faculty ? ` · ${selected.faculty}` : ""}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-[#134e35] dark:text-[#34d399]">
                    {selectedMetrics.reserved}/{selectedMetrics.quota} terpesan
                  </span>
                </div>

                {/* Deskripsi */}
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-ink)]">Deskripsi Produk</h4>
                  <p className="mt-1 whitespace-pre-wrap text-xs sm:text-sm leading-relaxed text-[var(--text-muted)] dark:text-slate-300">
                    {selected.description || "Penjual belum menambahkan deskripsi tambahan."}
                  </p>
                </div>

                {/* Jadwal & Lokasi Pengambilan */}
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2 text-xs">
                  <div className="flex items-start gap-2">
                    <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399] mt-0.5">
                      schedule
                    </span>
                    <div>
                      <p className="font-bold text-[var(--text-ink)]">Batas Pemesanan</p>
                      <p className="text-[var(--text-subtle)]">
                        {formatDateTime(selected.closes_at)} ({countdownLabel(selected.closes_at)})
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399] mt-0.5">
                      location_on
                    </span>
                    <div>
                      <p className="font-bold text-[var(--text-ink)]">Lokasi &amp; Jadwal Pengambilan</p>
                      <p className="text-[var(--text-subtle)]">{selected.pickup_point || "Sesuai kesepakatan di kampus"}</p>
                      {selected.pickup_note && (
                        <p className="mt-0.5 text-[11px] text-[var(--text-subtle)]">
                          Catatan: {selected.pickup_note}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {!selectedAvailability.available && (
                  <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                    {selectedAvailability.reason}
                  </p>
                )}

                {/* Sticky Quick-Order Bar: atur jumlah + langsung ke konfirmasi */}
                <div className="sticky bottom-0 -mx-4 sm:-mx-5 -mb-4 sm:-mb-5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface-1)]/95 px-4 sm:px-5 py-3 backdrop-blur-sm">
                  {selectedAvailability.available ? (
                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1">
                        <button
                          type="button"
                          aria-label="Kurangi jumlah"
                          disabled={qty <= 1}
                          onClick={() => setQty((q) => Math.max(1, Number(q) - 1))}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] disabled:opacity-40"
                        >
                          <span aria-hidden="true" className="material-symbols-outlined text-[18px]">remove</span>
                        </button>
                        <span className="min-w-[1.5rem] text-center text-sm font-extrabold text-[var(--text-ink)]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label="Tambah jumlah"
                          disabled={qty >= maxSelectableQty}
                          onClick={() => setQty((q) => Math.min(maxSelectableQty, Number(q) + 1))}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] disabled:opacity-40"
                        >
                          <span aria-hidden="true" className="material-symbols-outlined text-[18px]">add</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSheetStep("checkout")}
                        className="flex-1 min-h-11 rounded-full bg-[#134e35] hover:bg-[#0b3826] px-4 text-white text-xs sm:text-sm font-extrabold transition-colors"
                      >
                        Pesan Sekarang · {rupiah((Number(selected.price) || 0) * Math.max(1, Number(qty) || 1))}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="w-full min-h-11 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm font-extrabold cursor-not-allowed"
                    >
                      {selectedAvailability.label}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              /* STEP 3: CHECKOUT RINGKAS */
              <form onSubmit={submitOrder} className="p-4 sm:p-5 space-y-4">
                {/* Ringkasan Produk */}
                <div className="flex items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                  {selectedMetrics.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={optimizeSupabaseImageUrl(selectedMetrics.photo, { width: 160, quality: 72 })}
                      alt={selected.name || selected.title}
                      decoding="async"
                      onError={(e) => {
                        if (selectedMetrics.photo && e.currentTarget.src !== selectedMetrics.photo) {
                          e.currentTarget.src = selectedMetrics.photo;
                        }
                      }}
                      className="h-14 w-14 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-surface-2)] text-[var(--text-subtle)]">
                      <span aria-hidden="true" className="material-symbols-outlined">local_mall</span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[var(--text-ink)]">
                      {selected.name || selected.title}
                    </p>
                    <p className="text-xs text-[var(--text-subtle)]">
                      {rupiah(selected.price)} / {selected.unit || "pcs"} · Sisa {selectedMetrics.remaining} kuota
                    </p>
                  </div>
                </div>

                {/* Stepper Jumlah (- / +) */}
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
                  <div>
                    <span className="text-xs font-bold text-[var(--text-ink)]">Jumlah Pesanan</span>
                    <p className="text-[11px] text-[var(--text-subtle)]">Maksimal {maxSelectableQty} {selected.unit || "pcs"}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Kurangi jumlah"
                      disabled={quantity <= 1 || submitting}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] text-base font-bold text-[var(--text-ink)] disabled:opacity-40"
                    >
                      −
                    </button>
                    <span
                      aria-live="polite"
                      className="min-w-[2.25rem] text-center text-sm font-extrabold text-[var(--text-ink)]"
                    >
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Tambah jumlah"
                      disabled={quantity >= maxSelectableQty || submitting}
                      onClick={() => setQuantity((q) => Math.min(maxSelectableQty, q + 1))}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] text-base font-bold text-[var(--text-ink)] disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Nama Pemesan (auto-fill dari akun) */}
                <div>
                  <label htmlFor="open-po-buyer-name" className="block text-xs font-bold text-[var(--text-ink)] mb-1">
                    Nama Pemesan
                  </label>
                  <input
                    id="open-po-buyer-name"
                    type="text"
                    required
                    maxLength={80}
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Nama lengkap kamu"
                    className="w-full min-h-11 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-ink)] focus:border-[#134e35] focus:outline-none focus:ring-2 focus:ring-[#134e35]/20"
                  />
                  {sessionWa && (
                    <p className="mt-1 text-[11px] text-[var(--text-subtle)]">
                      Nomor WhatsApp akun kamu akan dibagikan ke penjual untuk koordinasi pengambilan.
                    </p>
                  )}
                </div>

                {/* Ringkasan Harga & Pengambilan */}
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[var(--text-subtle)]">
                    <span>Harga satuan</span>
                    <span>{rupiah(selected.price)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[var(--text-subtle)]">
                    <span>Jumlah</span>
                    <span>{quantity} {selected.unit || "pcs"}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-2 text-sm font-extrabold text-[#003622] dark:text-white">
                    <span>Total Pembayaran</span>
                    <span>{rupiah(Number(selected.price || 0) * quantity)}</span>
                  </div>
                  <p className="pt-1 text-[11px] text-[var(--text-subtle)]">
                    Pengambilan: <strong className="text-[var(--text-ink)]">{selected.pickup_point || "Area kampus"}</strong>. Pembayaran disepakati langsung dengan penjual (tanpa biaya tambahan).
                  </p>
                </div>

                {checkoutError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200"
                  >
                    {checkoutError}
                  </div>
                )}

                {!effectiveAuth && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-[11px] font-medium text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
                    Kamu akan diminta masuk ke akun terlebih dahulu. Produk dan jumlah pesananmu akan tetap tersimpan.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-12 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-sm font-extrabold transition-colors disabled:opacity-50"
                >
                  {submitting
                    ? "Memproses pesanan..."
                    : effectiveAuth
                      ? `Buat Pesanan · ${rupiah(Number(selected.price || 0) * quantity)}`
                      : "Masuk & Buat Pesanan"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── STEP 4: KONFIRMASI PESANAN INFORMATIF ── */}
      {success && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 sm:p-4"
          onClick={() => setSuccess(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="open-po-success-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#134e35] text-white">
                <span aria-hidden="true" className="material-symbols-outlined text-[28px]">check_circle</span>
              </div>
              <h3 id="open-po-success-title" className="mt-3 text-lg font-extrabold text-[var(--text-ink)]">
                Pesanan Berhasil Dibuat!
              </h3>
              <p className="mt-1 text-xs text-[var(--text-subtle)]">
                Kode pesanan{" "}
                <strong className="text-[var(--text-ink)]">
                  #{String(success.order?.id || "").split("-")[0] || "PO"}
                </strong>
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-subtle)]">Produk</span>
                <span className="font-bold text-[var(--text-ink)] text-right">{success.productName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-subtle)]">Jumlah</span>
                <span className="font-bold text-[var(--text-ink)]">{success.quantity} {success.unit}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-subtle)]">Total Harga</span>
                <span className="font-extrabold text-[#003622] dark:text-[#34d399]">{rupiah(success.totalIdr)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-subtle)]">Penjual</span>
                <span className="font-semibold text-[var(--text-ink)]">{success.sellerName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-subtle)]">Pengambilan</span>
                <span className="font-semibold text-[var(--text-ink)] text-right">{success.pickupPoint}</span>
              </div>
              {success.pickupNote && (
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-subtle)]">Catatan</span>
                  <span className="text-[var(--text-subtle)] text-right">{success.pickupNote}</span>
                </div>
              )}
              <div className="flex justify-between gap-2 border-t border-[var(--border-hairline)] pt-2">
                <span className="text-[var(--text-subtle)]">Status</span>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                  Menunggu konfirmasi
                </span>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-[var(--text-subtle)] text-center">
              Penjual akan meninjau pesananmu. Pantau perubahan status dan informasi pengambilan kapan saja di halaman Pesanan Saya.
            </p>

            <div className="flex flex-col gap-2">
              <Link
                href="/keranjang?tab=po"
                className="flex min-h-11 w-full items-center justify-center rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-sm font-bold transition-colors"
              >
                Lihat Pesanan Saya
              </Link>
              <button
                type="button"
                onClick={() => setSuccess(null)}
                className="flex min-h-11 w-full items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-bold text-[var(--text-ink)] hover:border-[#134e35]"
              >
                Kembali ke Open PO
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
