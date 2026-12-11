"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { CATEGORIES, formatWa, MARKETPLACE_WA } from "@/lib/constants";
import { rupiah } from "@/lib/fees";
import { Icon } from "@/components/Icons";
import { toast } from "sonner";
import { useSesi } from "@/components/SesiProvider";
import OTPModal from "@/components/OTPModal";

const QRISModal = dynamic(() => import("@/components/QRISModal"), { ssr: false });
const WTB_DRAFT_KEY = "wtb_form_draft";

function formatWtbAge(createdAt) {
  if (!createdAt) return "Baru diposting";
  const diffMs = Date.now() - new Date(createdAt).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return "Baru diposting";
  const hours = Math.floor(diffMs / 3600000);
  if (hours < 1) return "Diposting baru saja";
  if (hours < 24) return `Diposting ${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  return `Diposting ${days} hari lalu`;
}

export default function DicariPage({ initialItems = [] }) {
  const { wa: sesiWa, siap: sesiSiap, segarkan: segarkanSesi, tunggu: tungguSesi } = useSesi();
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [cats, setCats] = useState(CATEGORIES);
  const [loading, setLoading] = useState(initialItems.length === 0);
  const [error, setError] = useState("");

  // Filters
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [campus, setCampus] = useState("Semua");
  const [campuses, setCampuses] = useState([]);

  // Form modal
  const [showModal, setShowModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [qrisModal, setQrisModal] = useState(null);
  const postingDialogRef = useRef(null);
  const paymentDialogRef = useRef(null);
  const previousModalFocusRef = useRef(null);

  // Dibuka dari tombol "Buat" di dock bawah: /rute?tulis=1 langsung
  // membuka form, jadi pengguna tidak perlu mencari tombolnya di halaman.
  useEffect(() => {
    let allCampuses = [];

    const filterByProv = (rawCampuses, targetProv) => {
      const prefProv = targetProv || (typeof window !== "undefined" ? localStorage.getItem("preferred_province") : null);
      const prefCamp = typeof window !== "undefined" ? localStorage.getItem("preferred_campus") : null;
      const matchedProv = prefProv || (prefCamp && rawCampuses.find((c) => c.shortName?.toLowerCase() === prefCamp.toLowerCase())?.provinceId) || "sumatera-utara";
      const filtered = rawCampuses.filter((c) => (c.provinceId || "sumatera-utara") === matchedProv);
      return filtered.length > 0 ? filtered : rawCampuses;
    };

    fetch("/api/kampus", { cache: "no-store" })
      .then((r) => r.ok ? r.json() : null)
      .then((d) => {
        if (Array.isArray(d?.campuses)) {
          allCampuses = d.campuses;
          setCampuses(filterByProv(allCampuses));
        }
      })
      .catch(() => { });

    const onCampusSync = (e) => {
      if (allCampuses.length > 0) {
        setCampuses(filterByProv(allCampuses, e.detail?.province));
      }
      if (e.detail?.campus) setCampus(e.detail.campus);
    };
    window.addEventListener("campus:change", onCampusSync);
    return () => window.removeEventListener("campus:change", onCampusSync);
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tulis") === "1") {
      setShowModal(true);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    const dialog = showModal
      ? postingDialogRef.current
      : qrisModal
        ? paymentDialogRef.current
        : null;
    if (!dialog) return;

    previousModalFocusRef.current = document.activeElement;
    const focusable = Array.from(
      dialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    focusable[0]?.focus();

    function handleDialogKeyDown(event) {
      if (event.key === "Escape") {
        if (showModal) setShowModal(false);
        else setQrisModal(null);
        return;
      }

      if (event.key !== "Tab" || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleDialogKeyDown);
    return () => {
      document.removeEventListener("keydown", handleDialogKeyDown);
      if (previousModalFocusRef.current?.isConnected) {
        previousModalFocusRef.current.focus?.();
      }
    };
  }, [showModal, qrisModal]);
  const [activeQrisUrl, setActiveQrisUrl] = useState("");
  const [activeQrisFee, setActiveQrisFee] = useState(0);
  const [activeQrisOrderId, setActiveQrisOrderId] = useState("");
  const [form, setForm] = useState({
    buyer_name: "",
    buyer_wa: "",
    title: "",
    description: "",
    budget: "",
    category: CATEGORIES[0].name,
    campus: "Semua",
    area: "",
    item_condition: "Bekas",
  });
  const [submitting, setSubmitting] = useState(false);
  const [manualOrderId, setManualOrderId] = useState(null);
  const [manualLoading, setManualLoading] = useState(false);
  const [manualFile, setManualFile] = useState(null);
  const [manualError, setManualError] = useState("");
  const [unlockResult, setUnlockResult] = useState(null);

  // Budget masking
  const [budgetRaw, setBudgetRaw] = useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(WTB_DRAFT_KEY);
      if (saved) {
        const draft = JSON.parse(saved);
        if (draft?.form && typeof draft.form === "object") {
          setForm((prev) => ({ ...prev, ...draft.form }));
          if (typeof draft.budgetRaw === "string") setBudgetRaw(draft.budgetRaw);
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setDraftLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      const hasContent = Boolean(form.title.trim() || form.description.trim() || form.budget || form.area.trim());
      if (hasContent) {
        localStorage.setItem(WTB_DRAFT_KEY, JSON.stringify({ form, budgetRaw }));
      } else {
        localStorage.removeItem(WTB_DRAFT_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [draftLoaded, form, budgetRaw]);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((d) => {
        if (d?.categories?.length) setCats(d.categories);
      })
      .catch(() => { });
  }, []);

  const fetchItems = async () => {
    setError("");
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (cat !== "all") params.set("cat", cat);
      if (campus !== "Semua") params.set("campus", campus);
      if (q) params.set("q", q);

      const res = await fetch(`/api/wanted?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memuat data");
      setItems(data.listings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, campus]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems();
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const handleInputChange = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  const submitWantedPayload = async (overrideWa) => {
    const formattedWa = formatWa(overrideWa || form.buyer_wa);
    if (!form.buyer_name || !formattedWa || !form.title || !form.category) {
      toast.error("Lengkapi nama, WA, judul, dan kategori.");
      return;
    }

    const activeWa = overrideWa || (sesiSiap ? sesiWa : await tungguSesi());
    if (!activeWa) {
      setShowAuthModal(true);
      return;
    }

    setSubmitting(true);
    try {
      const finalDesc = `[Kondisi: ${form.item_condition}]\n${form.description || ""}`;
      const res = await fetch("/api/wanted", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, description: finalDesc, buyer_wa: formattedWa }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setShowAuthModal(true);
        return;
      }
      if (!res.ok) throw new Error(data.error || "Gagal mengirim postingan");

      // Save WA to localStorage for seller/buyer convenience
      localStorage.setItem("seller_wa", formattedWa);
      localStorage.removeItem(WTB_DRAFT_KEY);

      // Reset & close
      setBudgetRaw("");
      setForm({
        buyer_name: "",
        buyer_wa: formattedWa, // Keep WA for next time
        title: "",
        description: "",
        budget: "",
        category: cats[0].name,
        campus: "Semua",
        area: "",
        item_condition: "Bekas",
      });
      if (data.isFree) {
        toast.success("Postingan dicari berhasil ditayangkan! (Gratis via kuota 3 kali posting pertama)");
      } else {
        toast.success("Postingan dicari berhasil dibuat! Silakan selesaikan pembayaran Rp 1.000 agar postingan aktif.");
      }
      setShowModal(false);
      if (data.paymentUrl) {
        setActiveQrisUrl(data.paymentUrl);
        setActiveQrisFee(data.amount || 1000);
        setActiveQrisOrderId(data.orderId || "");
      } else {
        fetchItems();
      }
    } catch (err) {
      if (err.message !== "Unauthorized") {
        toast.error(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const submitWanted = async (e) => {
    e.preventDefault();
    await submitWantedPayload();
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)]">
      <div className="mx-auto max-w-[1440px] px-3 xl:px-5 py-3.5 pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {/* Compact Minimalist Header */}
        <div className="mb-3 flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border-hairline)]">
          <div>
            <nav aria-label="Breadcrumb" className="mb-0.5 flex items-center gap-1.5 text-[11px] text-[var(--text-subtle)]">
              <Link href="/" className="transition-colors hover:text-[#134e35] dark:hover:text-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded">Beranda</Link>
              <span>/</span>
              <span className="font-semibold text-[var(--text-ink)]">Barang Dicari (WTB)</span>
            </nav>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-ink)]">
              Barang Dicari (WTB)
            </h1>
            <p className="mt-0.5 text-[11.5px] text-[var(--text-subtle)]">
              Daftar kebutuhan barang &amp; jasa mahasiswa. Tawarkan langsung jika kamu memiliki barangnya.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              const savedWa = sesiWa || "";
              setForm((f) => ({ ...f, buyer_wa: savedWa }));
              setShowModal(true);
            }}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#134e35] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0b3826] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] self-start sm:self-auto"
            aria-label="Pasang kebutuhan barang yang sedang dicari"
          >
            <Icon.Plus className="h-3.5 w-3.5 stroke-[2.5] text-white" aria-hidden="true" />
            <span>Pasang WTB</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Search */}
          <div className="relative min-w-0 flex-1">
            <svg
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-subtle)]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Cari kebutuhan mahasiswa"
              placeholder="Cari kebutuhan..."
              className="w-full min-h-11 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] py-2.5 pl-9 pr-3 text-xs text-[var(--text-ink)] transition placeholder:text-[var(--text-subtle)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            />
          </div>

          {/* Campus Filter */}
          <select
            value={campus}
            onChange={(e) => setCampus(e.target.value)}
            aria-label="Filter berdasarkan kampus"
            className="min-h-11 shrink-0 cursor-pointer rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-3.5 py-2 text-xs font-semibold text-[var(--text-ink)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
          >
            <option value="Semua">Semua Kampus</option>
            {campuses.map((item) => (
              <option key={item.shortName} value={item.shortName}>{item.shortName}</option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            aria-label="Filter berdasarkan kategori"
            className="min-h-11 shrink-0 cursor-pointer rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-3.5 py-2 text-xs font-semibold text-[var(--text-ink)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
          >
            <option value="all">Semua Kategori</option>
            {cats.map((c) => (
              <option key={c.slug} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* 12-Column Main Layout matching SCREEN_11 */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Core WTB Feed (Left / 8-Cols) */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base text-[var(--text-ink)]">
                  Daftar Kebutuhan Mahasiswa
                </span>
                {!loading && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#f5f5f7] text-[#134e35] dark:bg-[#272729] dark:text-[#34d399] font-semibold text-[11px]">
                    {items.length} Menunggu Penawaran
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[var(--text-subtle)] hidden sm:inline">Diperbarui realtime</span>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="animate-pulse motion-reduce:animate-none p-2.5 sm:p-4 space-y-2 sm:space-y-3 bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px]">
                    <div className="h-3 w-1/3 rounded bg-[var(--bg-surface-2)]" />
                    <div className="h-4 w-3/4 rounded bg-[var(--bg-surface-2)]" />
                    <div className="h-2.5 w-5/6 rounded bg-[var(--bg-surface-2)]" />
                    <div className="h-4 w-1/2 rounded bg-[var(--bg-surface-3)]" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="text-center text-rose-600 dark:text-rose-400 py-10">{error}</div>
            ) : items.length === 0 ? (
              <div className="grid place-items-center py-12 text-center text-[var(--text-subtle)] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px]">
                <Icon.Package className="h-12 w-12 text-[var(--text-subtle)] mb-2" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-[var(--text-ink)]">
                  Belum ada kebutuhan di filter ini.
                </p>
                <p className="mt-1 max-w-sm text-xs text-[var(--text-subtle)]">
                  Posting kebutuhanmu sekarang: gratis dan langsung dilihat oleh penjual mahasiswa lainnya.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const savedWa = sesiWa || "";
                    setForm((f) => ({ ...f, buyer_wa: savedWa }));
                    setShowModal(true);
                  }}
                  className="mt-4 min-h-11 inline-flex items-center justify-center whitespace-nowrap px-5 py-2.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold transition-colors active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  + Posting Kebutuhan
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 sm:gap-2.5">
                {items.map((item) => {
                  const condMatch = item.description?.match(/^\[Kondisi:\s*(Baru|Bekas)\]\n?/i);
                  const itemCondition = condMatch ? condMatch[1] : null;
                  const cleanDesc = condMatch ? item.description.replace(condMatch[0], "") : item.description;
                  const isUrgent = (item.title || "").toLowerCase().includes("mendesak") || (item.title || "").toLowerCase().includes("urgent") || (item.category || "").toLowerCase().includes("praktikum");

                  return (
                    <article
                      key={item.id}
                      className={`flex flex-col justify-between p-3 bg-[var(--bg-surface-1)] rounded-[18px] border border-[var(--border-hairline)] hover:border-[#134e35] dark:hover:border-[#34d399] transition-colors active:translate-y-px relative overflow-hidden ${item.status === "resolved" ? "opacity-60 grayscale-[30%]" : ""}`}
                    >
                      <div>
                        {/* Top Badges & Budget */}
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <div className="flex items-center gap-1 flex-wrap min-w-0">
                            {isUrgent && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 text-[8px] font-bold shrink-0">
                                Mendesak
                              </span>
                            )}
                            <span className="rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] font-semibold text-[9px] px-2 py-0.5 shrink-0">
                              {item.category}
                            </span>
                          </div>
                          <span className="font-bold text-[#1d1d1f] dark:text-white text-[10px] sm:text-xs shrink-0 tracking-tight">
                            {item.budget > 0 ? rupiah(item.budget) : "Nego"}
                          </span>
                        </div>

                        <h3 className="font-bold text-[var(--text-ink)] leading-snug text-xs sm:text-sm line-clamp-2">
                          {item.title}
                        </h3>

                        <div className="mt-2 flex items-center gap-1 text-[10px] sm:text-xs text-[var(--text-subtle)]">
                          <Icon.MapPin className="h-2.5 w-2.5 shrink-0 text-[#134e35] dark:text-[#34d399]" aria-hidden="true" />
                          <span className="truncate">{item.campus} · {item.area || "Kampus"}</span>
                        </div>

                        <p className="mt-1 text-[9px] sm:text-[10px] text-[var(--text-subtle)] leading-snug line-clamp-1">
                          {cleanDesc}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setManualOrderId(null);
                          setManualFile(null);
                          setManualError("");
                          setUnlockResult(null);
                          setQrisModal(item);
                          fetch("/api/payments/unlock-wanted", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ wanted_id: item.id, check: true }),
                          })
                            .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
                            .then(({ ok, d }) => { if (!ok) setManualError(d.error || "Kontak postingan ini belum bisa dibuka."); })
                            .catch(() => { });
                        }}
                        className="w-full min-h-11 mt-2.5 py-2 px-3 rounded-full bg-[var(--bg-surface-2)] hover:bg-[#134e35] text-[var(--text-ink)] hover:text-white border border-[var(--border-hairline)] hover:border-[#134e35] text-[10px] sm:text-xs font-semibold transition-colors active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] flex items-center justify-center gap-1"
                      >
                        <Icon.MessageCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">Tawari Barang</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Sticky Sidebar (4-Cols on Desktop) */}
          <aside className="hidden lg:flex lg:col-span-4 flex-col gap-4 sticky top-20">
            {/* CTA Box */}
            <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-5 border border-[var(--border-hairline)] flex flex-col gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-[#134e35] dark:text-[#34d399] flex items-center justify-center">
                <Icon.ShoppingBag className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[var(--text-ink)]">
                  Cari Kebutuhan Kuliah?
                </h3>
                <p className="text-xs text-[var(--text-subtle)] mt-1">
                  Posting barang yang kamu cari. Mahasiswa yang punya barang akan langsung menghubungimu.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const savedWa = sesiWa || "";
                  setForm((f) => ({ ...f, buyer_wa: savedWa }));
                  setShowModal(true);
                }}
                className="w-full min-h-11 whitespace-nowrap py-2.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold transition-colors active:translate-y-px text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                + Posting Kebutuhan
              </button>
            </div>

            {/* Tips COD Aman */}
            <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-5 border border-[var(--border-hairline)] flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-ink)]">
                <Icon.ShieldCheck className="w-4 h-4 text-[#134e35] dark:text-[#34d399]" aria-hidden="true" />
                <span>Protokol Keamanan WTB</span>
              </div>
              <ul className="text-xs text-[var(--text-subtle)] space-y-1.5 list-disc list-inside">
                <li>Pilih titik COD ramai di kampus (Pendopo / Kantin).</li>
                <li>Periksa fisik &amp; fungsi barang sebelum membayar.</li>
                <li>Jangan pernah transfer uang muka (DP) duluan.</li>
                <li>Pastikan identitas stambuk penjual sesuai.</li>
              </ul>
            </div>

            {/* Permintaan Populer */}
            <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-5 border border-[var(--border-hairline)] flex flex-col gap-2.5">
              <span className="text-xs font-bold text-[var(--text-ink)]">
                Paling Sering Dicari:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {["Papan LED Laprak", "Buku Kalkulus Purcell", "Jas Lab Kimia", "Kosan Pintu 2", "Laptop Core i5"].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setQ(tag)}
                    className="min-h-11 px-3.5 py-2 rounded-full bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-2)] text-[var(--text-muted)] hover:text-[var(--text-ink)] text-[11px] font-semibold transition border border-[var(--border-hairline)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Posting Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div ref={postingDialogRef} role="dialog" aria-modal="true" aria-labelledby="wanted-dialog-title" className="w-full max-w-lg rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-6 animate-fade-in max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-[var(--border-hairline)]">
              <h2 id="wanted-dialog-title" className="text-lg font-bold text-[var(--text-ink)]">Posting Barang</h2>
              <button type="button" onClick={() => setShowModal(false)} className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-full text-[var(--text-subtle)] hover:text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]" aria-label="Tutup"><Icon.X className="h-5 w-5" aria-hidden="true" /></button>
            </div>
            <form onSubmit={submitWanted} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="floating-group">
                  <input
                    id="wanted-buyer-name"
                    className="floating-input peer"
                    value={form.buyer_name}
                    onChange={handleInputChange("buyer_name")}
                    placeholder=" "
                    required
                  />
                  <label htmlFor="wanted-buyer-name" className="floating-label">Nama Lengkap</label>
                </div>
                <div className="floating-group">
                  <input
                    id="wanted-buyer-wa"
                    className="floating-input peer"
                    value={form.buyer_wa}
                    onChange={handleInputChange("buyer_wa")}
                    placeholder=" "
                    required
                  />
                  <label htmlFor="wanted-buyer-wa" className="floating-label">No. WhatsApp</label>
                </div>
              </div>

              <div className="floating-group">
                <input
                  id="wanted-title"
                  className="floating-input peer"
                  value={form.title}
                  onChange={handleInputChange("title")}
                  placeholder=" "
                  required
                />
                <label htmlFor="wanted-title" className="floating-label">Barang/Jasa yang Dicari</label>
              </div>

              <div className="floating-group">
                <textarea
                  id="wanted-desc"
                  className="floating-input peer min-h-20"
                  value={form.description}
                  onChange={handleInputChange("description")}
                  placeholder=" "
                />
                <label htmlFor="wanted-desc" className="floating-label">Deskripsi detail (kondisi, spek, dll)</label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Budget with masking */}
                <div className="floating-group">
                  <input
                    id="wanted-budget"
                    type="text"
                    inputMode="numeric"
                    className="floating-input peer"
                    value={budgetRaw}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, "");
                      setBudgetRaw(raw ? Number(raw).toLocaleString("id-ID") : "");
                      setForm((f) => ({ ...f, budget: raw || "" }));
                    }}
                    placeholder=" "
                  />
                  <label htmlFor="wanted-budget" className="floating-label">Budget Maks (Rp), kosongkan jika nego</label>
                </div>
                <div>
                  <label htmlFor="wanted-category" className="text-xs font-semibold text-[var(--text-ink)] block mb-1">Kategori</label>
                  <select
                    id="wanted-category"
                    className="w-full min-h-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs font-medium text-[var(--text-ink)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    value={form.category}
                    onChange={handleInputChange("category")}
                  >
                    {cats.map((c) => (
                      <option key={c.slug} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="wanted-campus" className="text-xs font-semibold text-[var(--text-ink)] block mb-1">Target Kampus</label>
                  <select
                    id="wanted-campus"
                    className="w-full min-h-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs font-medium text-[var(--text-ink)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    value={form.campus}
                    onChange={handleInputChange("campus")}
                  >
                    <option value="Semua">Semua Kampus</option>
                    {campuses.map((item) => (
                      <option key={item.shortName} value={item.shortName}>{item.shortName} ({item.name})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="wanted-condition" className="text-xs font-semibold text-[var(--text-ink)] block mb-1">Kondisi Barang</label>
                  <select
                    id="wanted-condition"
                    className="w-full min-h-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs font-medium text-[var(--text-ink)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    value={form.item_condition}
                    onChange={handleInputChange("item_condition")}
                  >
                    <option value="Bekas">Bekas (Second)</option>
                    <option value="Baru">Baru (New)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="wanted-area" className="text-xs font-semibold text-[var(--text-ink)] block mb-1">Area COD</label>
                  <input
                    id="wanted-area"
                    type="text"
                    className="w-full min-h-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs font-medium text-[var(--text-ink)] focus:border-[#134e35] dark:focus:border-[#34d399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    value={form.area}
                    onChange={handleInputChange("area")}
                    placeholder="Contoh: area kampus atau lokasi umum"
                  />
                </div>
              </div>
              <div className="pt-3 border-t border-[var(--border-hairline)] flex gap-2 justify-end">
                <button type="button" onClick={() => setShowModal(false)} className="min-h-11 px-4 py-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]">Batal</button>
                <button type="submit" disabled={submitting} className="min-h-11 px-5 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]">{submitting ? "Mengirim..." : "Post Kebutuhan"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Buka Kontak — Transfer Manual */}
      {qrisModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div ref={paymentDialogRef} role="dialog" aria-modal="true" aria-labelledby="wanted-payment-title" className="w-full max-w-sm rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-6 animate-fade-in my-8">
            <div className="flex justify-between items-center pb-2 border-b border-[var(--border-hairline)]">
              <h2 id="wanted-payment-title" className="text-base font-bold text-[var(--text-ink)]">
                Buka Kontak (Transfer Manual)
              </h2>
              <button
                type="button"
                onClick={() => setQrisModal(null)}
                aria-label="Tutup pembayaran"
                className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-full text-[var(--text-subtle)] hover:text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="inline-block h-[1em] w-[1em] shrink-0 align-[-0.125em] fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
              </button>
            </div>

            {unlockResult?.pending ? (
              <div className="mt-4 text-center">
                <div className="p-3 rounded-xl bg-green-50 text-green-700 text-sm font-bold border border-green-200 dark:bg-green-900/20 dark:border-green-800/50 dark:text-green-400">
                  Pembayaran diterima!
                </div>
                <p className="mt-3 text-xs text-[var(--text-subtle)] leading-relaxed">
                  Nomor pembeli untuk postingan ini sedang diproses admin dan akan dikirim ke WhatsApp Anda segera. Mohon tunggu ya.
                </p>
                <button
                  type="button"
                  onClick={() => setQrisModal(null)}
                  className="w-full min-h-11 mt-4 py-2.5 text-xs font-semibold bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-2)] text-[var(--text-ink)] border border-[var(--border-hairline)] rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  Tutup
                </button>
              </div>
            ) : unlockResult ? (
              <div className="mt-4 text-center">
                <div className="p-3 rounded-xl bg-green-50 text-green-700 text-sm font-bold border border-green-200 dark:bg-green-900/20 dark:border-green-800/50 dark:text-green-400">
                  Struk valid! Pembayaran dikonfirmasi AI.
                </div>

                <div className="mt-4 border border-[var(--border-hairline)] rounded-xl divide-y divide-[var(--border-hairline)] text-left text-xs">
                  <div className="p-3 flex justify-between gap-4">
                    <span className="text-[var(--text-subtle)]">Nama Pembeli</span>
                    <span className="font-bold text-[var(--text-ink)]">{unlockResult.buyer_name}</span>
                  </div>
                  <div className="p-3 flex justify-between gap-4">
                    <span className="text-[var(--text-subtle)]">No. WhatsApp</span>
                    <span className="font-bold text-[#134e35] dark:text-[#34d399] select-all">{unlockResult.buyer_wa}</span>
                  </div>
                </div>

                <p className="mt-2 text-[10px] text-[var(--text-subtle)]">
                  Simpan nomor ini sebelum menutup jendela.
                </p>

                <div className="mt-4 space-y-2">
                  <a
                    href={`https://wa.me/${unlockResult.buyer_wa.startsWith("0") ? "62" + unlockResult.buyer_wa.slice(1) : unlockResult.buyer_wa}?text=${encodeURIComponent(
                      `Halo ${unlockResult.buyer_name}, saya lihat postingan Anda mencari "${unlockResult.title}". Saya ada barangnya.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full min-h-11 py-2.5 text-xs bg-[#134e35] hover:bg-[#0b3826] text-white font-semibold rounded-full flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <Icon.MessageCircle className="h-4 w-4" aria-hidden="true" /><span>Chat Pembeli Sekarang</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setQrisModal(null)}
                    className="w-full min-h-11 py-2.5 text-xs font-semibold bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-2)] text-[var(--text-ink)] border border-[var(--border-hairline)] rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 text-center">
                <div className="mb-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-left text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--text-ink)] line-clamp-1">{qrisModal.title}</span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        qrisModal.status === "resolved"
                          ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                          : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      }`}
                    >
                      {qrisModal.status === "resolved" ? "Sudah Terpenuhi" : "Status: Aktif"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-subtle)]">
                    {formatWtbAge(qrisModal.created_at)} · {qrisModal.campus || "Semua Kampus"}
                  </p>
                </div>

                <p className="text-xs text-[var(--text-subtle)]">
                  Scan QR Code di bawah untuk membayar Rp 2.000, lalu upload struk transfernya (AI kami langsung verifikasi otomatis).
                </p>

                <div className="mt-4 flex justify-center">
                  <div className="rounded-[18px] border border-[var(--border-hairline)] p-2 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/qris.png"
                      alt="QRIS Admin"
                      width={192}
                      height={192}
                      className="w-48 h-48 object-cover rounded-lg"
                    />
                  </div>
                </div>

                <div className="mt-4 bg-[var(--bg-surface-2)] p-2.5 rounded-xl border border-[var(--border-hairline)]">
                  <p className="text-xs text-[var(--text-subtle)] font-medium mb-0.5">Total Pembayaran</p>
                  <p className="text-xl font-bold text-[#1d1d1f] dark:text-white">Rp 2.000</p>
                </div>

                <div className="mt-4 text-left">
                  <label htmlFor="wanted-payment-proof" className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5">
                    <span className="inline-flex items-center gap-1.5"><Icon.Camera className="h-4 w-4" aria-hidden="true" /> Upload Bukti Transfer</span>
                  </label>
                  <input
                    id="wanted-payment-proof"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setManualFile(e.target.files[0]);
                        setManualError("");
                      }
                    }}
                    disabled={manualLoading}
                    className="block w-full text-xs text-[var(--text-subtle)]
                      file:mr-3 file:py-2 file:px-4
                      file:rounded-full file:border-0
                      file:text-xs file:font-semibold
                      file:bg-[#134e35]/10 file:text-[#134e35]
                      hover:file:bg-[#134e35]/20
                      dark:file:bg-[#34d399]/20 dark:file:text-[#34d399]
                      cursor-pointer"
                  />
                </div>

                {manualError && (
                  <div className="mt-3 p-3 rounded-lg bg-rose-50 text-rose-700 dark:text-rose-300 text-xs text-left border border-rose-200 dark:bg-rose-950/30 dark:border-rose-900/50">
                    <span className="inline-flex items-center gap-1.5"><Icon.X className="h-4 w-4" aria-hidden="true" /> {manualError}</span>
                  </div>
                )}

                <div className="mt-4 space-y-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!manualFile) {
                        setManualError("Mohon pilih gambar struk transfer Anda terlebih dahulu.");
                        return;
                      }
                      setManualLoading(true);
                      setManualError("");
                      try {
                        // Terbitkan tagihannya sekarang — atau pakai lagi yang
                        // sudah terbit kalau struk sebelumnya ditolak AI, supaya
                        // percobaan kedua tidak menambah baris baru.
                        let orderId = manualOrderId;
                        if (!orderId) {
                          const inv = await fetch("/api/payments/unlock-wanted", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              wanted_id: qrisModal.id,
                              method: "manual",
                              requester_wa: sesiWa || "",
                            }),
                          }).then((r) => r.json());
                          if (!inv.orderId) throw new Error(inv.error || "Gagal membuat transaksi");
                          orderId = inv.orderId;
                          setManualOrderId(orderId);
                        }

                        const formData = new FormData();
                        formData.append("receipt", manualFile);
                        formData.append("transactionId", orderId);

                        const res = await fetch("/api/payments/verify-receipt", {
                          method: "POST",
                          body: formData,
                        });
                        const data = await res.json();
                        if (!res.ok || !data.success) throw new Error(data.error || "Gagal memverifikasi struk.");

                        if (data.pendingReview) {
                          toast.success("Struk diterima. Menunggu admin memeriksa dana masuk.");
                          setQrisModal(null);
                        } else if (data.unlock) {
                          setUnlockResult(data.unlock);
                        } else {
                          toast.success("Pembayaran terverifikasi! Kontak pembeli dikirim ke WhatsApp Anda.");
                          setQrisModal(null);
                        }
                      } catch (err) {
                        setManualError(err.message);
                      } finally {
                        setManualLoading(false);
                      }
                    }}
                    disabled={!manualFile || manualLoading}
                    className="w-full min-h-11 whitespace-nowrap py-2.5 text-xs bg-[#134e35] hover:bg-[#0b3826] text-white font-semibold rounded-full flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    {manualLoading ? (
                      <>
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        AI Sedang Membaca Struk…
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1.5"><Icon.Rocket className="h-4 w-4" aria-hidden="true" /> Kirim &amp; Verifikasi AI</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrisModal(null)}
                    disabled={manualLoading}
                    className="w-full min-h-11 py-2.5 text-xs font-semibold bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-2)] text-[var(--text-ink)] border border-[var(--border-hairline)] rounded-full flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <QRISModal
        qrisUrl={activeQrisUrl}
        fee={activeQrisFee}
        transactionId={activeQrisOrderId}
        onClose={() => {
          setActiveQrisUrl("");
          router.push(`/dashboard?pending=1&wa=${encodeURIComponent(form.buyer_wa || sesiWa || "")}`);
        }}
        onSuccess={() => {
          setActiveQrisUrl("");
          router.push(`/dashboard?paid=1&wa=${encodeURIComponent(form.buyer_wa || sesiWa || "")}`);
        }}
      />

      <OTPModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        initialWa={formatWa(form.buyer_wa) || ""}
        onSuccess={(verifiedWa) => {
          setShowAuthModal(false);
          const verifiedNumber = formatWa(verifiedWa || "");
          if (!verifiedNumber) {
            toast.error("Nomor WhatsApp terverifikasi tidak valid.");
            return;
          }
          setForm((f) => ({ ...f, buyer_wa: verifiedNumber }));
          segarkanSesi();
          submitWantedPayload(verifiedNumber);
        }}
      />
    </div>
  );
}
