"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import ProductCard from "@/components/ProductCard";
import CategoryFilter from "@/components/CategoryFilter";
import { CATEGORIES as DEFAULT_CATEGORIES } from "@/lib/constants";
import { rupiah } from "@/lib/fees";
import { Icon } from "@/components/Icons";
import HeroLanding from "@/components/HeroLanding";
import { buildSlug } from "@/lib/slug";
import {
  buildSpecFilterToken,
  getListingSpecFilters,
  parseSpecFilterToken,
} from "@/lib/listingSpecs";
import BottomSheet from "@/components/BottomSheet";
import ProductGridSkeleton from "@/components/ProductSkeleton";

const SORT_OPTIONS = [
  { value: "bumped", label: "Paling Relevan" },
  { value: "newest", label: "Terbaru" },
  { value: "views", label: "Paling Populer" },
  { value: "price_asc", label: "Harga Terendah" },
  { value: "price_desc", label: "Harga Tertinggi" },
];

const PAGE_SIZE = 20;

export default function HomeBrowser({
  initialListings,
  initialTotal,
  featured,
  trending = [],
  categories,
  stats = null,
  heroTitle,
  heroSubtitle,
  layoutOrder = ["hero", "featured", "main"],
}) {
  const CATEGORIES =
    categories && categories.length ? categories : DEFAULT_CATEGORIES;

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Initialize filter state from URL params for shareable links
  const [cat, setCat] = useState(() => {
    const urlCat = searchParams.get("cat");
    return CATEGORIES.find((c) => c.name === urlCat || c.slug === urlCat)?.slug || "all";
  });
  const [q, setQ] = useState(() => searchParams.get("q") || "");
  const [sort, setSort] = useState(() => searchParams.get("sort") || "bumped");
  const [minPrice, setMinPrice] = useState(() => searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(() => searchParams.get("maxPrice") || "");
  const [showPriceFilter, setShowPriceFilter] = useState(false);
  const [campusFilter, setCampusFilter] = useState(() => searchParams.get("campus") || "Semua");
  const [campuses, setCampuses] = useState([]);
  const [negoFilter, setNegoFilter] = useState(() => searchParams.get("nego") === "1");
  const [conditionFilter, setConditionFilter] = useState(() => searchParams.get("condition") || "all");
  const [typeFilter, setTypeFilter] = useState(() => searchParams.get("type") || "default");
  const [selectedSpecFilters, setSelectedSpecFilters] = useState(() =>
    searchParams.getAll("spec").map(parseSpecFilterToken).filter(Boolean)
  );

  // Category subscribe state
  const [showCatSubModal, setShowCatSubModal] = useState(false);
  const [catSubForm, setCatSubForm] = useState({ name: "", wa: "" });
  const [catSubBusy, setCatSubBusy] = useState(false);

  // Pagination state
  const [listings, setListings] = useState(initialListings || []);
  const [total, setTotal] = useState(initialTotal || 0);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searching, setSearching] = useState(false);

  // Wanted listings for homepage teaser
  const [wantedTeaser, setWantedTeaser] = useState([]);
  const [wantedError, setWantedError] = useState("");
  const [browseError, setBrowseError] = useState("");
  const [marqueePaused, setMarqueePaused] = useState(false);

  // Recently viewed (localStorage)
  const [recentlyViewed, setRecentlyViewed] = useState([]);

  // PWA Install prompt state
  const [pwaReady, setPwaReady] = useState(false);
  const searchTimerRef = useRef(null);

  useEffect(() => {
    let active = true;
    let allCampuses = [];

    const filterByProvince = (rawCampuses) => {
      const prefProv = typeof window !== "undefined" ? localStorage.getItem("preferred_province") : null;
      const prefCamp = typeof window !== "undefined" ? localStorage.getItem("preferred_campus") : null;
      const matchedProv = prefProv || (prefCamp && rawCampuses.find((c) => c.shortName?.toLowerCase() === prefCamp.toLowerCase())?.provinceId) || "sumatera-utara";
      const filtered = rawCampuses.filter((c) => (c.provinceId || "sumatera-utara") === matchedProv);
      return filtered.length > 0 ? filtered : rawCampuses;
    };

    fetch("/api/kampus", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Gagal memuat daftar kampus.");
        return response.json();
      })
      .then((data) => {
        if (active && Array.isArray(data?.campuses)) {
          allCampuses = data.campuses;
          setCampuses(filterByProvince(allCampuses));
        }
      })
      .catch((error) => console.error("[Home] Gagal memuat daftar kampus:", error));

    const onCampusSync = (e) => {
      if (allCampuses.length > 0) {
        setCampuses(filterByProvince(allCampuses));
      }
      if (e.detail?.campus) setCampusFilter(e.detail.campus);
    };
    window.addEventListener("campus:change", onCampusSync);

    return () => {
      active = false;
      window.removeEventListener("campus:change", onCampusSync);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Sudah ada prompt yang disimpan di InstallPrompt.jsx (mungkin sudah fired sebelumnya)
    if (window.pwaDeferredPrompt) setPwaReady(true);

    const onPrompt = (e) => {
      e.preventDefault();
      window.pwaDeferredPrompt = e;
      setPwaReady(true);
    };
    
    const onInstalled = () => {
      setPwaReady(false);
      
      // 1. Send event to Google Analytics
      if (typeof window !== "undefined" && typeof window.gtag === "function") {
        window.gtag("event", "pwa_install", {
          event_category: "PWA",
          event_label: "Install App",
        });
      }

      // 2. Send event to Supabase Backend
      fetch("/api/analytics/pwa-install", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userAgent: navigator.userAgent }),
      }).catch(console.error);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Load recently viewed from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("recently_viewed");
      if (raw) setRecentlyViewed(JSON.parse(raw));
    } catch {}
  }, []);

  // Fetch wanted teaser on mount
  useEffect(() => {
    fetch("/api/wanted?limit=4")
      .then((r) => {
        if (!r.ok) throw new Error("Gagal memuat WTB terbaru.");
        return r.json();
      })
      .then((d) => {
        setWantedTeaser(d.listings?.slice(0, 4) || []);
        setWantedError("");
      })
      .catch(() => {
        setWantedError("Daftar WTB sementara tidak dapat dimuat.");
      });
  }, []);

  useEffect(() => {
    if (!showCatSubModal) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowCatSubModal(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showCatSubModal]);

  async function handlePwaInstall(e) {
    e.preventDefault();
    const prompt = window.pwaDeferredPrompt;
    if (!prompt) return;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") {
      window.pwaDeferredPrompt = null;
      setPwaReady(false);
    }
  }

  const catName = useCallback(
    (slug) => CATEGORIES.find((c) => c.slug === slug)?.name || null,
    [CATEGORIES]
  );
  const availableSpecFilters = useMemo(
    () => (cat === "all" ? [] : getListingSpecFilters(catName(cat))),
    [cat, catName]
  );

  // Sync filter state to URL for shareable links
  const syncToUrl = useCallback((overrides = {}) => {
    const params = new URLSearchParams();
    const state = {
      cat,
      q,
      sort,
      minPrice,
      maxPrice,
      campusFilter,
      negoFilter,
      conditionFilter,
      typeFilter,
      selectedSpecFilters,
      ...overrides,
    };
    if (state.q) params.set("q", state.q);
    if (state.cat && state.cat !== "all") {
      params.set("cat", catName(state.cat) || state.cat);
    }
    if (state.sort && state.sort !== "bumped") params.set("sort", state.sort);
    if (state.minPrice) params.set("minPrice", state.minPrice);
    if (state.maxPrice) params.set("maxPrice", state.maxPrice);
    if (state.campusFilter && state.campusFilter !== "Semua") params.set("campus", state.campusFilter);
    if (state.negoFilter) params.set("nego", "1");
    if (state.conditionFilter && state.conditionFilter !== "all") params.set("condition", state.conditionFilter);
    if (state.typeFilter && state.typeFilter !== "default") params.set("type", state.typeFilter);
    for (const spec of state.selectedSpecFilters || []) {
      const token = buildSpecFilterToken(spec.key, spec.value);
      if (token) params.append("spec", token);
    }
    const str = params.toString();
    router.replace(`${pathname}${str ? `?${str}` : ""}`, { scroll: false });
  }, [campusFilter, cat, catName, conditionFilter, maxPrice, minPrice, negoFilter, pathname, q, router, selectedSpecFilters, sort, typeFilter]);

  // Saat filter berubah, fetch ulang dari page 1
  const applyFilters = useCallback(
    async ({
      newCat = cat,
      newQ = q,
      newSort = sort,
      newMin = minPrice,
      newMax = maxPrice,
      newCampus = campusFilter,
      newNego = negoFilter,
      newCondition = conditionFilter,
      newType = typeFilter,
      newSpecs = selectedSpecFilters,
    } = {}) => {
      setSearching(true);
      setBrowseError("");
      setPage(1);
      try {
        const params = new URLSearchParams({ page: 1, limit: PAGE_SIZE, sort: newSort });
        if (newCat !== "all") params.set("cat", catName(newCat) || newCat);
        if (newQ) params.set("q", newQ);
        if (newMin) params.set("minPrice", newMin);
        if (newMax) params.set("maxPrice", newMax);
        if (newCampus && newCampus !== "Semua") params.set("campus", newCampus);
        if (newNego) params.set("nego", "1"); // FIXED: use newNego param, not stale closure
        if (newCondition && newCondition !== "all") params.set("condition", newCondition);
        if (newType && newType !== "default") params.set("type", newType);
        for (const spec of newSpecs || []) {
          const token = buildSpecFilterToken(spec.key, spec.value);
          if (token) params.append("spec", token);
        }

        const res = await fetch(`/api/listings/browse?${params}`);
        if (!res.ok) throw new Error("Gagal memuat daftar barang. Silakan coba lagi.");
        const data = await res.json();
        setListings(data.listings || []);
        setTotal(data.total || 0);
      } catch (err) {
        setBrowseError(err instanceof Error ? err.message : "Gagal memuat daftar barang. Silakan coba lagi.");
      } finally {
        setSearching(false);
      }
    },
    [cat, q, sort, minPrice, maxPrice, campusFilter, negoFilter, conditionFilter, typeFilter, selectedSpecFilters, catName]
  );

  // Listen to global campus changes from Top Navbar
  useEffect(() => {
    const handleCampusChange = (e) => {
      const newCampus = e.detail?.campus || "Semua";
      setCampusFilter(newCampus);
      applyFilters({ newCampus });
      syncToUrl({ campusFilter: newCampus });
    };
    window.addEventListener("campus:change", handleCampusChange);
    return () => window.removeEventListener("campus:change", handleCampusChange);
  }, [applyFilters, syncToUrl]);

  // Terapkan filter dari URL (?q= dari search navbar / SearchAction Google,
  // ?cat= dari breadcrumb halaman produk) — juga saat URL berubah tanpa remount.
  useEffect(() => {
    const urlQ = searchParams.get("q");
    const urlCat = searchParams.get("cat");
    const urlSpecs = searchParams.getAll("spec").map(parseSpecFilterToken).filter(Boolean);
    const catSlug = urlCat
      ? CATEGORIES.find((c) => c.name === urlCat || c.slug === urlCat)?.slug || null
      : null;
    if (urlQ === null && !catSlug && urlSpecs.length === 0) return;
    if (urlQ !== null) setQ(urlQ);
    if (catSlug) setCat(catSlug);
    setSelectedSpecFilters(urlSpecs);
    applyFilters({
      ...(urlQ !== null ? { newQ: urlQ } : {}),
      ...(catSlug ? { newCat: catSlug } : {}),
      newSpecs: urlSpecs,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  function handleCampus(newCampus) {
    setCampusFilter(newCampus);
    applyFilters({ newCampus });
    syncToUrl({ campusFilter: newCampus });
  }

  // Debounce search
  const handleSearch = useCallback((val) => {
    setQ(val);
    clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      applyFilters({ newQ: val });
      syncToUrl({ q: val });
    }, 400);
  }, [applyFilters, syncToUrl]);

  function handleCat(newCat) {
    setCat(newCat);
    setSelectedSpecFilters([]);
    applyFilters({ newCat, newSpecs: [] });
    syncToUrl({ cat: newCat, selectedSpecFilters: [] });
  }

  function handleSort(newSort) {
    setSort(newSort);
    applyFilters({ newSort });
    syncToUrl({ sort: newSort });
  }

  function handlePriceApply() {
    applyFilters({});
    syncToUrl({});
  }

  function handlePriceClear() {
    setMinPrice("");
    setMaxPrice("");
    applyFilters({ newMin: "", newMax: "" });
    syncToUrl({ minPrice: "", maxPrice: "" });
  }

  async function loadMore() {
    setLoadingMore(true);
    setBrowseError("");
    const nextPage = page + 1;
    try {
      const params = new URLSearchParams({ page: nextPage, limit: PAGE_SIZE, sort });
      if (cat !== "all") params.set("cat", catName(cat) || cat);
      if (q) params.set("q", q);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (campusFilter && campusFilter !== "Semua") params.set("campus", campusFilter);
      if (negoFilter) params.set("nego", "1");
      if (conditionFilter && conditionFilter !== "all") params.set("condition", conditionFilter);
      if (typeFilter && typeFilter !== "default") params.set("type", typeFilter);
      for (const spec of selectedSpecFilters) {
        const token = buildSpecFilterToken(spec.key, spec.value);
        if (token) params.append("spec", token);
      }

      const res = await fetch(`/api/listings/browse?${params}`);
      if (!res.ok) throw new Error("Gagal memuat barang tambahan.");
      const data = await res.json();
      setListings((prev) => [...prev, ...(data.listings || [])]);
      setPage(nextPage);
    } catch (err) {
      setBrowseError(err instanceof Error ? err.message : "Gagal memuat barang tambahan.");
    } finally {
      setLoadingMore(false);
    }
  }

  const hasMore = listings.length < total;
  const hasActiveFilter =
    cat !== "all" || q || sort !== "bumped" || minPrice || maxPrice || campusFilter !== "Semua" || negoFilter || conditionFilter !== "all" || typeFilter !== "default" || selectedSpecFilters.length > 0;

  function toggleSpecFilter(filter) {
    const exists = selectedSpecFilters.some(
      (item) => item.key === filter.key && item.value === filter.label
    );
    const next = exists
      ? selectedSpecFilters.filter(
          (item) => !(item.key === filter.key && item.value === filter.label)
        )
      : [...selectedSpecFilters, { key: filter.key, value: filter.label }];
    setSelectedSpecFilters(next);
    applyFilters({ newSpecs: next });
    syncToUrl({ selectedSpecFilters: next });
  }

  const order = layoutOrder && layoutOrder.length > 0 ? layoutOrder : ["hero", "featured", "recently_viewed", "wanted", "main"];

  const renderSection = (key) => {
    switch (key) {
      case "hero":
        return (
          <HeroLanding
            key="hero"
            q={q}
            onSearch={handleSearch}
            stats={stats}
            total={total}
            judul={heroTitle}
            subjudul={heroSubtitle}
            pwaSiap={pwaReady}
            onPasangPwa={handlePwaInstall}
          />
        );

      case "featured":
        if (!featured?.length) return null;
        return (
          <section key="featured" className="mb-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-[#6e6e73] dark:text-[#a1a1a6] uppercase tracking-tight">Unggulan</h2>
              <span className="text-[11px] font-semibold text-[var(--text-subtle)]">Dipromosikan</span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden no-tap-highlight">
              {featured.map((f) => (
                <Link
                  key={f.id}
                  href={`/produk/${buildSlug(f.title, f.id)}`}
                  className="flex w-56 shrink-0 items-center gap-3 rounded-[18px] border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] p-3 transition hover:border-[var(--border-strong)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <div className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-[12px] bg-[var(--bg-surface-2)]">
                    {f.image_url && (
                      <Image src={f.image_url} alt={f.title} width={52} height={52} loading="lazy" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[var(--text-ink)]">{f.title}</p>
                    <p className="mt-0.5 text-[15px] font-bold tracking-tight text-[var(--text-ink)]">{rupiah(f.price)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );

      case "recently_viewed":
        if (!recentlyViewed.length) return null;
        return (
          <section key="recently_viewed" className="mb-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-[#6e6e73] dark:text-[#a1a1a6] uppercase tracking-tight flex items-center gap-1.5">
                <Icon.Eye className="h-4 w-4" />
                Baru Dilihat
              </h2>
              <button
                type="button"
                onClick={() => {
                  try { localStorage.removeItem("recently_viewed"); } catch {}
                  setRecentlyViewed([]);
                }}
                className="min-h-11 px-2 inline-flex items-center text-[12px] font-medium text-[#134e35] hover:underline dark:text-[#34d399] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                Hapus
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden no-tap-highlight">
              {recentlyViewed.map((item) => (
                <Link
                  key={item.id}
                  href={`/produk/${item.slug}`}
                  className="flex w-[140px] shrink-0 flex-col overflow-hidden rounded-[18px] border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] transition hover:border-[var(--border-strong)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <div className="aspect-square bg-[var(--bg-surface-2)] overflow-hidden">
                    {item.image_url ? (
                      <Image src={item.image_url} alt={item.title} width={144} height={144} loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-[var(--text-subtle)]">
                        <Icon.Package className="h-8 w-8" />
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-[13px] font-semibold text-[var(--text-ink)]">{item.title}</p>
                    <p className="mt-1 text-[14px] tracking-tight font-bold text-[var(--text-ink)]">{rupiah(item.price)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );

      case "wanted":
        if (!wantedTeaser.length) return null;
        return (
          <section key="wanted" className="mb-5">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[var(--text-subtle)] uppercase tracking-wider flex items-center gap-1.5">
                Ada yang Butuh Ini
              </h2>
              <Link href="/dicari" className="min-h-11 inline-flex items-center text-xs font-semibold text-[#134e35] dark:text-[#34d399] hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]">
                Lihat semua
              </Link>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {wantedTeaser.map((w) => (
                <Link
                  key={w.id}
                  href="/dicari"
                  className="flex w-44 shrink-0 flex-col justify-between gap-1.5 rounded-[18px] border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] p-3 transition hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <div>
                    <span className="inline-block rounded-full bg-[#134e35]/10 dark:bg-[#34d399]/15 px-2 py-0.5 text-[10px] font-semibold text-[#134e35] dark:text-[#34d399] truncate max-w-full">
                      {w.category}
                    </span>
                    <p className="mt-1.5 text-xs font-semibold text-[var(--text-ink)] line-clamp-2 leading-snug">{w.title}</p>
                  </div>
                  <p className="text-[11px] font-semibold text-[#1d1d1f] dark:text-white">
                    {w.budget > 0 ? rupiah(w.budget) : "Budget nego"}
                  </p>
                </Link>
              ))}
              {/* CTA card */}
              <Link
                href="/dicari"
                className="flex w-36 shrink-0 flex-col items-center justify-center gap-1.5 rounded-[18px] border border-dashed border-[#d2d2d7] dark:border-[#38383d] hover:border-[#134e35] dark:hover:border-[#34d399] bg-transparent p-3 text-center transition hover:bg-[#134e35]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <Icon.Search className="h-5 w-5 text-[#134e35] dark:text-[#34d399]" />
                <span className="text-[10px] font-semibold text-[#134e35] dark:text-[#34d399] leading-tight">Lihat semua yang dicari</span>
              </Link>
            </div>
          </section>
        );

      case "main":
        return (
          <div key="main" id="daftar-barang" className="scroll-mt-20">
            {/* Real-time WTB Announcement Ticker */}
            <div className="w-full bg-[var(--bg-surface-1)] rounded-[18px] px-3.5 py-2.5 mb-3.5 flex items-center justify-between gap-2.5 border border-[var(--border-hairline)]">
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#134e35] text-white font-semibold text-[11px]">
                  WTB Ticker
                </span>
                <span className="hidden md:inline text-[11px] text-[var(--text-subtle)] font-semibold uppercase tracking-wider">
                  Cari Cepat:
                </span>
              </div>

              {/* Marquee Viewport */}
              <div className={`wtb-marquee-container flex-1 overflow-hidden relative select-none ${marqueePaused ? "wtb-marquee-paused" : ""}`}>
                <div className="wtb-marquee-track flex items-center gap-8 text-xs font-medium text-[var(--text-ink)] whitespace-nowrap">
                  {wantedTeaser.length > 0 ? (
                    wantedTeaser.map((w) => (
                      <Link key={w.id} href="/dicari" className="inline-flex items-center gap-1.5 hover:text-[#134e35] dark:hover:text-[#34d399] transition-colors">
                        <strong>{w.title}</strong>
                        <span className="text-[var(--text-subtle)] text-[10px]">
                          [{w.campus || "Kampus"}]
                        </span>
                        {w.max_budget ? `Maks Rp${Number(w.max_budget).toLocaleString("id-ID")}` : ""}
                      </Link>
                    ))
                  ) : (
                    <Link href="/dicari" className="inline-flex items-center gap-1.5 hover:text-[#134e35] dark:hover:text-[#34d399] transition-colors">
                      <span>{wantedError || "Cari barang atau tulis permintaan belimu di papan WTB mahasiswa."}</span>
                    </Link>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMarqueePaused((p) => !p)}
                aria-label={marqueePaused ? "Putar ticker WTB" : "Jeda ticker WTB"}
                aria-pressed={marqueePaused}
                className="shrink-0 min-h-11 min-w-11 px-3 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-2)] text-xs font-semibold text-[var(--text-ink)] hover:bg-[var(--bg-surface-3)] transition-colors flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                {marqueePaused ? "Putar" : "Jeda"}
              </button>

              {/* Pasang WTB CTA Action Button */}
              <Link
                href="/dicari"
                className="shrink-0 inline-flex items-center gap-1.5 min-h-11 px-3.5 py-1.5 rounded-full border border-[#d2d2d7] text-[#1d1d1f] hover:border-[#134e35] hover:text-[#134e35] dark:border-[#38383d] dark:text-white dark:hover:border-[#34d399] dark:hover:text-[#34d399] font-semibold text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <Icon.Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Pasang WTB</span>
              </Link>
            </div>

            {/* Campus COD Trust Banner */}
            <div className="w-full mb-4 px-3.5 py-2.5 rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#134e35] text-white flex items-center justify-center shrink-0">
                  <Icon.ShieldCheck className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-semibold text-[var(--text-ink)] truncate">
                      Titik Temu COD Resmi Terverifikasi Kampus
                    </p>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-[#134e35] dark:text-[#34d399] text-[9px] font-semibold uppercase tracking-wider">
                      Aman
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-subtle)] truncate">
                    Pilih tempat umum yang ramai dan sepakati titik temu bersama.
                  </p>
                </div>
              </div>
              <Link
                href="/panduan-aman"
                className="min-h-11 inline-flex items-center text-xs font-semibold text-[#134e35] dark:text-[#34d399] hover:underline shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span>Panduan COD</span>
              </Link>
            </div>

            <div className="relative mb-5">
              <svg
                aria-hidden="true"
                className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                aria-label="Cari barang, jasa, atau kos"
                placeholder="Cari barang, jasa, kos..."
                value={q}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] py-3.5 pl-11 pr-12 text-[15px] text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] focus:border-[#134e35] dark:focus:border-[#34d399] focus:bg-[var(--bg-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] transition-all"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    setPage(1);
                    applyFilters({ newQ: "" });
                    syncToUrl({ q: "" });
                  }}
                  className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  aria-label="Bersihkan pencarian"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/[0.08] text-[var(--text-ink)] hover:bg-black/[0.14] dark:bg-white/[0.12] dark:text-white dark:hover:bg-white/[0.2] transition-colors">
                    <Icon.X className="h-3.5 w-3.5" />
                  </span>
                </button>
              )}
            </div>

            {/* Filter chips — single horizontal scroll with momentum and touch feedback */}
            <div className="mt-2.5 flex gap-1.5 xs:gap-2 overflow-x-auto pb-1 touch-pan-x no-tap-highlight [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {/* Sort */}
              <select
                value={sort}
                onChange={(e) => handleSort(e.target.value)}
                aria-label="Urutkan"
                className="shrink-0 cursor-pointer appearance-none rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-3.5 py-1.5 min-h-11 text-xs font-semibold text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] transition active:scale-95"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>

              {/* Price */}
              <button
                type="button"
                onClick={() => setShowPriceFilter((v) => !v)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 min-h-11 text-xs font-semibold transition-all active:scale-95 inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${showPriceFilter || minPrice || maxPrice
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "border border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--border-strong)]"
                  }`}
              >
                Harga{minPrice || maxPrice ? <Icon.Check className="h-3.5 w-3.5" /> : null}
              </button>

              {/* Campus */}
              {["Semua", ...campuses.map((campus) => campus.shortName)].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleCampus(c)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 min-h-11 text-xs font-semibold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${campusFilter === c
                      ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                      : "border border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--border-strong)]"
                    }`}
                >
                  {c}
                </button>
              ))}

              {/* Nego */}
              <button
                type="button"
                onClick={() => {
                  const next = !negoFilter;
                  setNegoFilter(next);
                  applyFilters({ newNego: next });
                  syncToUrl({ negoFilter: next });
                }}
                className={`shrink-0 rounded-full px-3.5 py-1.5 min-h-11 text-xs font-semibold transition-all active:scale-95 inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${negoFilter
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "border border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--border-strong)]"
                  }`}
              >
                Nego{negoFilter ? <Icon.Check className="h-3.5 w-3.5" /> : null}
              </button>

              {/* Kondisi */}
              {["all", "new", "used"].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setConditionFilter(c);
                    applyFilters({ newCondition: c });
                    syncToUrl({ conditionFilter: c });
                  }}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 min-h-11 text-xs font-semibold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${conditionFilter === c
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "border border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {c === "all" ? "Semua Kondisi" : c === "new" ? "Baru" : "Bekas"}
                </button>
              ))}

              {/* Tipe Transaksi: Jual | Sewa | Gratis */}
              {[
                { id: "barang", label: "Jual" },
                { id: "sewa", label: "Sewa", icon: Icon.Key },
                { id: "gratis", label: "Gratis" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    const next = typeFilter === t.id ? "default" : t.id;
                    setTypeFilter(next);
                    applyFilters({ newType: next });
                    syncToUrl({ typeFilter: next });
                  }}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 min-h-11 text-xs font-semibold transition-all active:scale-95 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                    typeFilter === t.id
                      ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                      : "border border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {t.icon && <t.icon className="h-3.5 w-3.5" />}
                  <span>{t.label}</span>
                  {typeFilter === t.id ? <Icon.Check className="h-3.5 w-3.5" /> : null}
                </button>
              ))}

              {/* Reset */}
              {hasActiveFilter && (
                <button
                  type="button"
                  aria-label="Reset semua filter"
                  onClick={() => {
                    setCat("all");
                    setQ("");
                    setSort("bumped");
                    setMinPrice("");
                    setMaxPrice("");
                    setCampusFilter("Semua");
                    setNegoFilter(false);
                    setConditionFilter("all");
                    setTypeFilter("default");
                    setShowPriceFilter(false);
                    applyFilters({ newCat: "all", newQ: "", newSort: "bumped", newMin: "", newMax: "", newCampus: "Semua", newNego: false, newCondition: "all", newType: "default" });
                    syncToUrl({ cat: "all", q: "", sort: "bumped", minPrice: "", maxPrice: "", campusFilter: "Semua", negoFilter: false });
                  }}
                  className="shrink-0 px-3 py-1.5 min-h-11 text-xs font-bold text-rose-700 dark:text-rose-400 hover:underline active:scale-95 transition-transform"
                >
                  × Reset
                </button>
              )}
            </div>

            {/* Mobile Bottom Sheet Price Filter */}
            <BottomSheet
              isOpen={showPriceFilter}
              onClose={() => setShowPriceFilter(false)}
              title="Filter Rentang Harga"
            >
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="price-min" className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">Min (Rp)</label>
                    <input
                      id="price-min"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      placeholder="0"
                      className="w-full rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-3.5 py-2.5 text-base md:text-sm text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>
                  <div>
                    <label htmlFor="price-max" className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">Max (Rp)</label>
                    <input
                      id="price-max"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      placeholder="Tanpa batas"
                      className="w-full rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-3.5 py-2.5 text-base md:text-sm text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      handlePriceApply();
                      setShowPriceFilter(false);
                    }}
                    className="flex-1 min-h-11 py-3 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white font-semibold text-sm active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    Terapkan Filter
                  </button>
                  {(minPrice || maxPrice) && (
                    <button
                      type="button"
                      onClick={() => {
                        handlePriceClear();
                        setShowPriceFilter(false);
                      }}
                      className="min-h-11 px-5 py-3 rounded-full border border-[var(--border-hairline)] text-[var(--text-ink)] font-semibold text-sm active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </BottomSheet>

            {/* Categories */}
            <div className="mt-3">
              <CategoryFilter active={cat} onChange={handleCat} categories={CATEGORIES} />
            </div>

            {cat !== "all" && availableSpecFilters.length > 0 && (
              <div className="mt-3 rounded-[18px] border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--text-subtle)]">
                      Filter Spesifikasi
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[var(--text-ink)]">
                      Cari {catName(cat)} dengan atribut yang lebih spesifik
                    </p>
                  </div>
                  {selectedSpecFilters.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSpecFilters([]);
                        applyFilters({ newSpecs: [] });
                        syncToUrl({ selectedSpecFilters: [] });
                      }}
                      className="min-h-11 rounded-full border border-rose-200 px-3 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 transition hover:bg-rose-50 dark:border-rose-900/40 dark:hover:bg-rose-950/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    >
                      Reset chip
                    </button>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {availableSpecFilters.map((filter) => {
                    const active = selectedSpecFilters.some(
                      (item) => item.key === filter.key && item.value === filter.label
                    );
                    return (
                      <button
                        key={`${filter.key}:${filter.label}`}
                        type="button"
                        onClick={() => toggleSpecFilter(filter)}
                        className={`min-h-11 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                          active
                            ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                            : "border border-[var(--border-hairline)] bg-[var(--bg-surface-2)] text-[var(--text-ink)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {filter.label}
                      </button>
                    );
                  })}
                </div>
                {selectedSpecFilters.length > 0 && (
                  <p className="mt-3 text-xs text-[var(--text-subtle)]">
                    Menyaring {selectedSpecFilters.length} atribut sekaligus. Semua chip harus cocok.
                  </p>
                )}
              </div>
            )}

            {/* Category subscribe button — tampil saat kategori tertentu dipilih */}
            {cat !== "all" && (
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCatSubModal(true)}
                  className="min-h-11 flex items-center gap-1.5 rounded-full border border-[#d2d2d7] dark:border-[#38383d] bg-[var(--bg-surface-1)] px-3.5 py-1.5 text-xs font-semibold text-[#1d1d1f] dark:text-white hover:border-[#134e35] hover:text-[#134e35] dark:hover:border-[#34d399] dark:hover:text-[#34d399] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <Icon.Bell className="h-4 w-4" /> Notif saya kalau ada barang baru di <strong>{catName(cat)}</strong>
                </button>
              </div>
            )}

            {/* Rekomendasi OpenPO saat memilih kategori Makanan atau mencari kata kunci kuliner */}
            {(cat === "makanan" || (q && /risol|kopi|brownies|dimsum|matcha|makanan|snack|cemilan|minuman|jus|catering|nasi|cake|kue|kuliner/i.test(q))) && (
              <div className="mt-3 p-3.5 sm:p-4 rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="material-symbols-outlined text-[20px] text-[#134e35] dark:text-[#34d399] shrink-0" aria-hidden="true">local_cafe</span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-[var(--text-ink)]">
                      {q ? `Mencari jajanan/minuman "${q}"?` : "Mau Pesan Pre-Order Makanan & Minuman Kampus?"}
                    </p>
                    <p className="text-[11px] sm:text-xs text-[var(--text-subtle)] truncate">
                      Pesan risol, brownies, kopi susu langsung dari sesama mahasiswa di OpenPO.
                    </p>
                  </div>
                </div>
                <a
                  href={`/open-po?utm_source=kampuskita&ref=search${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 min-h-11 px-4 py-1.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold transition active:scale-98 flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <span>Cek OpenPO</span>
                  <Icon.ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {/* Modal subscribe kategori */}
            {showCatSubModal && (
              <div
                className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4"
                onClick={(e) => e.target === e.currentTarget && setShowCatSubModal(false)}
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="cat-sub-modal-title"
                  className="w-full max-w-sm rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] overflow-hidden"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-hairline)]">
                    <p id="cat-sub-modal-title" className="flex items-center gap-2 font-semibold text-sm text-[var(--text-ink)]"><Icon.Bell className="h-4 w-4 text-[#134e35] dark:text-[#34d399]" /> Notifikasi Kategori</p>
                    <button type="button" onClick={() => setShowCatSubModal(false)} className="min-h-11 min-w-11 flex items-center justify-center text-[var(--text-subtle)] hover:text-[var(--text-ink)] rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]" aria-label="Tutup"><Icon.X className="h-5 w-5" /></button>
                  </div>
                  <div className="p-4 space-y-3">
                    <p className="text-xs text-[var(--text-subtle)]">
                      Dapatkan notifikasi WA otomatis setiap ada barang baru di kategori <strong className="text-[var(--text-ink)]">{catName(cat)}</strong>
                    </p>
                    <div>
                      <label htmlFor="cat-sub-name" className="label text-xs">Namamu</label>
                      <input
                        id="cat-sub-name"
                        type="text"
                        value={catSubForm.name}
                        onChange={(e) => setCatSubForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="Nama panggilan kamu"
                        className="input text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cat-sub-wa" className="label text-xs">Nomor WhatsApp</label>
                      <input
                        id="cat-sub-wa"
                        type="tel"
                        value={catSubForm.wa}
                        onChange={(e) => setCatSubForm((f) => ({ ...f, wa: e.target.value }))}
                        placeholder="08xxxxxxxxxx"
                        className="input text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={catSubBusy || !catSubForm.wa}
                      onClick={async () => {
                        if (!catSubForm.wa) return;
                        setCatSubBusy(true);
                        try {
                          const { toast: t } = await import("sonner");
                          const res = await fetch("/api/subscriptions/category", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              buyer_wa: catSubForm.wa,
                              buyer_name: catSubForm.name || null,
                              category: catName(cat),
                              campus: campusFilter,
                            }),
                          });
                          if (!res.ok) throw new Error((await res.json()).error);
                          t.success("Berhasil! Kamu akan dapat notif WA kalau ada barang baru.");
                          setShowCatSubModal(false);
                          setCatSubForm({ name: "", wa: "" });
                        } catch (err) {
                          const { toast: t } = await import("sonner");
                          t.error(err.message);
                        } finally {
                          setCatSubBusy(false);
                        }
                      }}
                      className="btn-primary w-full rounded-full disabled:opacity-50"
                    >
                      {catSubBusy ? "Menyimpan…" : <><Icon.Bell className="h-4 w-4" /> Aktifkan Notifikasi</>}
                    </button>
                    <p className="text-[10px] text-center text-[var(--text-subtle)]">Untuk berhenti langganan, hubungi admin WA.</p>
                  </div>
                </div>
              </div>
            )}

            {/* Count */}
            <p className="mt-3 text-xs text-[var(--text-subtle)]">
              {searching ? "Mencari…" : `${total} barang`}
            </p>

            {browseError && (
              <div role="alert" className="mt-3 flex items-center justify-between gap-3 rounded-[18px] border border-rose-300 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-800 dark:text-rose-200">
                <span>{browseError}</span>
                <button
                  type="button"
                  onClick={() => applyFilters({})}
                  className="min-h-11 px-3.5 rounded-full bg-rose-700 text-white font-semibold hover:bg-rose-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  Coba Lagi
                </button>
              </div>
            )}

            {/* Grid */}
            {searching ? (
              <div className="mt-3">
                <ProductGridSkeleton count={8} />
              </div>
            ) : listings.length === 0 ? (
              <div className="mt-8 mb-12 flex flex-col items-center justify-center py-16 px-4 text-center bg-[var(--bg-surface-1)] rounded-[18px] border border-[var(--border-hairline)]">
                <div className="relative mb-6">
                  <svg aria-hidden="true" className="w-32 h-32 text-[var(--text-subtle)] relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-[var(--text-ink)] mb-2">Belum ada barang di kategori ini</h3>
                <p className="max-w-md text-sm text-[var(--text-subtle)] mb-8 leading-relaxed">
                  Belum ada yang jual di kategori ini, kamu duluan yuk!
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/jual"
                    className="inline-flex items-center gap-2 min-h-11 rounded-full px-5 py-2.5 text-sm font-semibold text-white bg-[#134e35] hover:bg-[#0b3826] active:scale-98 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span>+ Jual Barang Sekarang</span>
                  </Link>
                  <a
                    href={`/open-po?utm_source=kampuskita&ref=empty_state${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 min-h-11 rounded-full px-5 py-2.5 text-sm font-semibold border border-[#d2d2d7] text-[#1d1d1f] hover:border-[#134e35] hover:text-[#134e35] dark:border-[#38383d] dark:text-white dark:hover:border-[#34d399] dark:hover:text-[#34d399] active:scale-98 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span>Cari PO di OpenPO</span>
                  </a>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-2 gap-2.5 xs:gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                  {listings.map((l) => (
                    <ProductCard key={l.id} listing={l} />
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="min-h-11 rounded-full border border-[#d2d2d7] px-8 py-2.5 text-sm font-semibold text-[#1d1d1f] hover:border-[#134e35] hover:text-[#134e35] dark:border-[#38383d] dark:text-white dark:hover:border-[#34d399] dark:hover:text-[#34d399] transition disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    >
                      {loadingMore ? (
                        <span className="flex items-center gap-2">
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#134e35] dark:border-[#34d399] border-t-transparent" />
                          Memuat…
                        </span>
                      ) : (
                        `Muat lebih banyak (${total - listings.length} lagi)`
                      )}
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Paling Dilihat */}
            {!hasActiveFilter && trending.length > 0 && (
              <section className="mt-8 border-t border-[var(--border-hairline)] pt-6">
                <h2 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  <Icon.TrendingUp className="h-3.5 w-3.5 text-[#134e35] dark:text-[#34d399]" /> Paling Dilihat
                </h2>
                <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {trending.map((t, i) => (
                    <Link
                      key={t.id}
                      href={`/produk/${buildSlug(t.title, t.id)}`}
                      className="flex w-36 shrink-0 flex-col overflow-hidden rounded-[18px] border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] transition hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    >
                      <div className="relative aspect-square bg-[var(--bg-surface-2)]">
                        {t.image_url ? (
                          <Image src={t.image_url} alt={t.title} width={144} height={144} loading="lazy" className="h-full w-full object-cover" />
                        ) : (
                          <div className="grid h-full w-full place-items-center text-[var(--text-subtle)]">
                            <Icon.Package className="h-8 w-8" />
                          </div>
                        )}
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                          #{i + 1}
                        </span>
                      </div>
                      <div className="p-2.5">
                        <p className="truncate text-xs font-semibold text-[var(--text-ink)]">{t.title}</p>
                        <p className="text-xs font-bold text-[#1d1d1f] dark:text-white">{rupiah(t.price)}</p>
                        <p className="mt-0.5 flex items-center gap-0.5 text-[10px] text-[var(--text-subtle)]">
                          <Icon.Eye className="h-3 w-3" /> {t.views}×
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-3 pb-6 overflow-hidden">
      {order.map(renderSection)}
    </main>
  );
}
