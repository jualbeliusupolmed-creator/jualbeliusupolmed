"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { rupiah } from "@/lib/fees";
import { buildSlug } from "@/lib/slug";
import { toggleCartItem } from "@/lib/cart";
import { openWhatsAppContact } from "@/lib/openWhatsAppContact";
import { useSesi } from "@/components/SesiProvider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/Icons";

const CATEGORIES = [
  { label: "Semua", icon: "apps" },
  { label: "Buku & Referensi", match: ["buku", "modul", "referensi", "atk"], icon: "menu_book" },
  { label: "Elektronik", match: ["elektronik", "laptop", "gadget", "hp"], icon: "devices" },
  { label: "Perlengkapan Kuliah", match: ["perlengkapan", "tas", "kuliah", "alat"], icon: "school" },
  { label: "Fashion", match: ["fashion", "baju", "celana", "jaket", "sepatu"], icon: "checkroom" },
  { label: "Konsumsi", match: ["makanan", "minuman", "snack", "konsumsi", "kuliner"], icon: "bakery_dining" },
  { label: "Kebutuhan Harian", match: ["kos", "harian", "kamar", "perabot"], icon: "shopping_basket" },
  { label: "Lainnya", match: ["lainnya", "jasa"], icon: "more_horiz" },
];

function getWantedIcon(category) {
  const value = String(category || "").toLowerCase();
  if (value.includes("buku") || value.includes("referensi")) return "auto_stories";
  if (value.includes("elektronik") || value.includes("laptop")) return "devices";
  if (value.includes("kalkulator")) return "calculate";
  return "manage_search";
}

function formatWantedTime(value) {
  const createdAt = new Date(value).getTime();
  if (!Number.isFinite(createdAt)) return "Tanggal tidak tersedia";
  const minutes = Math.max(0, Math.floor((Date.now() - createdAt) / 60_000));
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} mnt lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.floor(hours / 24)} hari lalu`;
}

function formatCondition(cond) {
  const c = String(cond || "").toLowerCase();
  if (c === "new" || c === "baru") return { label: "Baru", isNew: true };
  return { label: "Preloved", isNew: false };
}

function getListingImage(item) {
  if (Array.isArray(item?.images) && item.images.length > 0 && item.images[0]) return item.images[0];
  if (item?.image_url) return item.image_url;
  return null;
}

export default function SuperAppHome({
  latestListings = [],
  initialPoBatches = [],
  promoBanner = {},
}) {
  const banner = {
    enabled: promoBanner?.enabled !== false,
    badge: promoBanner?.badge || "Open PO",
    title: promoBanner?.title || "Ikuti Open PO Terbaru!",
    subtitle: promoBanner?.subtitle || "Pesan bareng teman sejurusan, lebih hemat ongkir, praktis, dan terpercaya.",
    cta: promoBanner?.cta || "Lihat Open PO",
    href: promoBanner?.href || "/open-po",
    imageUrl: promoBanner?.imageUrl || "",
  };
  const promoSlides = useMemo(
    () => [
      {
        key: "promo-main",
        badge: banner.badge,
        title: banner.title,
        subtitle: banner.subtitle,
        cta: banner.cta,
        href: banner.href,
        imageUrl: banner.imageUrl,
        icon: "campaign",
        bg: "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)]",
      },
      {
        key: "promo-linusku",
        badge: "LINUSKU Live",
        title: "Pantau Bus Kampus Real-Time",
        subtitle: "Cek posisi armada, rute koridor, dan halte terdekat di sekitar USU.",
        cta: "Buka Peta",
        href: "/linusku",
        imageUrl: "",
        icon: "directions_bus",
        bg: "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)]",
      },
      {
        key: "promo-wtb",
        badge: "Titip Cari",
        title: "Belum Ketemu Barangnya? Buat WTB!",
        subtitle: "Pasang permintaan barang beserta budget, biar penjual kampus yang hubungi kamu.",
        cta: "Buat WTB",
        href: "/dicari",
        imageUrl: "",
        icon: "manage_search",
        bg: "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)]",
      },
    ],
    [banner.badge, banner.title, banner.subtitle, banner.cta, banner.href, banner.imageUrl]
  );
  const [activeSlide, setActiveSlide] = useState(0);
  useEffect(() => {
    if (!banner.enabled) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % promoSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [banner.enabled, promoSlides.length]);
  const currentSlide = promoSlides[activeSlide] || promoSlides[0];
  const router = useRouter();
  const { nama: sesiNama, profil } = useSesi();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [selectedCampus, setSelectedCampus] = useState("Semua");
  const [condNew, setCondNew] = useState(false);
  const [condUsed, setCondUsed] = useState(false);
  const [maxPrice, setMaxPrice] = useState(5000000);
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [favorites, setFavorites] = useState({});
  const [visibleCount, setVisibleCount] = useState(16);
  const [wantedItems, setWantedItems] = useState([]);
  const [wantedLoading, setWantedLoading] = useState(true);
  const [wantedError, setWantedError] = useState("");

  useEffect(() => {
    try {
      const savedFav = JSON.parse(localStorage.getItem("kk_favorites") || "{}");
      if (savedFav && typeof savedFav === "object") setFavorites(savedFav);
    } catch {}
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadWantedItems() {
      try {
        const response = await fetch("/api/wanted", {
          cache: "no-store",
          signal: controller.signal,
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "Daftar barang dicari belum dapat dimuat.");
        if (!Array.isArray(result.listings)) throw new Error("Respons barang dicari tidak valid.");
        setWantedItems(result.listings.slice(0, 3));
      } catch (cause) {
        if (!controller.signal.aborted) {
          setWantedError(cause instanceof Error ? cause.message : "Daftar barang dicari belum dapat dimuat.");
        }
      } finally {
        if (!controller.signal.aborted) setWantedLoading(false);
      }
    }

    loadWantedItems();
    return () => controller.abort();
  }, []);

  const campusOptions = useMemo(() => {
    const set = new Set(["Semua"]);
    latestListings.forEach((l) => {
      if (l.campus) set.add(l.campus);
    });
    return Array.from(set);
  }, [latestListings]);

  const [sortBy, setSortBy] = useState("terkait");
  const [mobileCols, setMobileCols] = useState(2);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = latestListings.filter((item) => {
      if (q) {
        const hay = `${item.title || ""} ${item.description || ""} ${item.category || ""} ${item.area || ""} ${item.seller_name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedCategory !== "Semua") {
        const catObj = CATEGORIES.find((c) => c.label === selectedCategory);
        const itemCat = String(item.category || "").toLowerCase();
        const itemTitle = String(item.title || "").toLowerCase();
        if (catObj?.match) {
          const matched = catObj.match.some((m) => itemCat.includes(m) || itemTitle.includes(m));
          if (!matched) return false;
        } else if (!itemCat.includes(selectedCategory.toLowerCase())) {
          return false;
        }
      }
      if (selectedCampus !== "Semua" && item.campus !== selectedCampus) return false;
      if (condNew && !condUsed) {
        const c = String(item.condition || "").toLowerCase();
        if (c !== "new" && c !== "baru") return false;
      } else if (condUsed && !condNew) {
        const c = String(item.condition || "").toLowerCase();
        if (c === "new" || c === "baru") return false;
      }
      const priceNum = Number(item.price || 0);
      if (maxPrice < 5000000 && priceNum > maxPrice) return false;
      return true;
    });

    if (sortBy === "terbaru") {
      return [...list].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    }
    if (sortBy === "terlaris") {
      return [...list].sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
    }
    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return list;
  }, [latestListings, searchQuery, selectedCategory, selectedCampus, condNew, condUsed, maxPrice, sortBy]);

  const displayedListings = filteredListings.slice(0, visibleCount);

  const toggleFav = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem("kk_favorites", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleAddCart = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCartItem({
      id: item.id,
      title: item.title,
      price: item.price,
      image_url: getListingImage(item),
      seller_wa: item.seller_wa,
      seller_name: item.seller_name,
      campus: item.campus,
    });
    toast.success("Ditambahkan ke keranjang");
  };

  const handleWaClick = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    if (!item?.id) return;
    const listingUrl =
      typeof window !== "undefined" ? `${window.location.origin}/produk/${buildSlug(item.title, item.id)}` : "";
    const message = `Halo kak, saya lihat "${item.title || "barang ini"}" di Kampus Kita. Apakah masih tersedia?${
      listingUrl ? `\n${listingUrl}` : ""
    }`;
    if (!openWhatsAppContact(item.id, message)) {
      toast.error("Izinkan pop-up browser untuk membuka WhatsApp penjual.");
    }
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("Semua");
    setSelectedCampus("Semua");
    setCondNew(false);
    setCondUsed(false);
    setMaxPrice(5000000);
  };

  const greetingName = sesiNama || profil?.name || "Mahasiswa";

  return (
    <div className="w-full min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)]">
      {/* ==================== MOBILE VIEW (< lg) — COMPACT E-COMMERCE ==================== */}
      <div className="lg:hidden max-w-lg mx-auto px-2.5 pt-2 pb-24 space-y-2">
        {/* 1. Compact Search Bar + Jual & WTB */}
        <section className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <div className="flex-1 flex items-center bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-lg px-2.5 py-1.5 shadow-xs border border-[var(--border-hairline)]">
              <span className="material-symbols-outlined text-[var(--text-subtle)] text-[16px] mr-1.5">search</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari barang di Kampus Kita..."
                className="w-full bg-transparent text-[var(--text-ink)] text-[11.5px] focus:outline-none placeholder:text-[var(--text-subtle)]"
              />
            </div>
            <Link
              href="/jual"
              className="flex items-center gap-1 px-2.5 py-1.5 bg-[#134e35] text-white rounded-lg shadow-xs hover:opacity-95 transition-opacity shrink-0"
            >
              <span className="material-symbols-outlined text-[14px] text-[#34d399]">add</span>
              <span className="text-[11px] font-bold">Jual</span>
            </Link>
            <Link
              href="/dicari"
              className="flex items-center gap-1 px-2.5 py-1.5 bg-[#134e35] text-white rounded-lg shadow-xs hover:opacity-95 transition-opacity shrink-0"
            >
              <span className="text-[11px] font-bold">WTB</span>
            </Link>
          </div>
        </section>

        {/* 2. Promo Banner Carousel */}
        {banner.enabled && (
          <section className="w-full relative">
            <Link
              href={currentSlide.href}
              className={
                currentSlide.imageUrl
                  ? "block w-full overflow-hidden rounded-xl shadow-xs border border-[var(--border-hairline)]"
                  : `flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl ${currentSlide.bg} text-[var(--text-ink)] shadow-xs`
              }
            >
              {currentSlide.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={currentSlide.imageUrl} alt={currentSlide.title} width={960} height={224} className="w-full h-28 object-cover block" />
              ) : (
                <>
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="px-1.5 py-0.5 rounded bg-[#134e35] text-white text-[9px] font-semibold uppercase w-fit">
                      {currentSlide.badge}
                    </span>
                    <span className="text-[12.5px] font-semibold leading-snug line-clamp-1">
                      {currentSlide.title}
                    </span>
                    <span className="text-[10.5px] text-[var(--text-subtle)] line-clamp-1">
                      {currentSlide.subtitle}
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[18px] shrink-0">
                    arrow_forward
                  </span>
                </>
              )}
            </Link>
            <div className="flex items-center justify-center gap-1.5 mt-1.5">
              {promoSlides.map((slide, idx) => (
                <button
                  key={slide.key}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Slide ${idx + 1}: ${slide.title}`}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    idx === activeSlide ? "w-4 bg-[#134e35] dark:bg-[#134e35]" : "w-1.5 bg-[#134e35]/25"
                  )}
                />
              ))}
            </div>
          </section>
        )}

        {/* 3. Category Tabs (Clean Underline Style) */}
        <section className="w-full overflow-hidden border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.label;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => setSelectedCategory(cat.label)}
                  className={cn(
                    "pb-1.5 text-[11.5px] shrink-0 transition-colors border-b-2 whitespace-nowrap",
                    active
                      ? "border-[#003622] text-[#134e35] dark:text-[#34d399] dark:border-[#bef264] font-bold"
                      : "border-transparent text-[var(--text-subtle)] font-medium hover:text-[#101f15]"
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Compact Sort & Column Switcher Bar */}
        <div className="flex items-center justify-between text-[var(--text-ink)]">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-subtle)]">
            <button
              type="button"
              onClick={() => setShowMobileFilter((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--bg-surface-1)] border-[var(--border-hairline)] border border-[var(--border-hairline)] text-[10.5px] font-semibold"
            >
              <span className="material-symbols-outlined text-[14px] text-[#134e35] dark:text-[#34d399]">tune</span>
              <span>Filter</span>
            </button>
            <select
              aria-label="Urutkan produk"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="font-semibold text-[#134e35] dark:text-[#34d399] bg-white dark:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-2 py-1 rounded-md text-[10.5px] outline-none focus-visible:ring-1 focus-visible:ring-[#134e35] cursor-pointer"
            >
              <option value="terkait">Terkait</option>
              <option value="terbaru">Terbaru</option>
              <option value="terlaris">Terlaris</option>
              <option value="price_asc">Termurah</option>
              <option value="price_desc">Termahal</option>
            </select>
          </div>
          <div className="flex items-center gap-0.5 bg-white dark:bg-[var(--bg-surface-2)] p-0.5 rounded-md border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setMobileCols(2)}
              aria-label="Tampilan 2 Kolom"
              className={cn(
                "w-6 h-6 flex items-center justify-center rounded transition-colors",
                mobileCols === 2 ? "bg-[#134e35] text-white" : "text-[var(--text-subtle)]"
              )}
            >
              <span className="material-symbols-outlined text-[14px]">grid_view</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileCols(3)}
              aria-label="Tampilan 3 Kolom"
              className={cn(
                "w-6 h-6 flex items-center justify-center rounded transition-colors",
                mobileCols === 3 ? "bg-[#134e35] text-white" : "text-[var(--text-subtle)]"
              )}
            >
              <span className="material-symbols-outlined text-[14px]">view_comfy</span>
            </button>
          </div>
        </div>

        {showMobileFilter && (
          <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-xl p-2.5 border border-emerald-950/10 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#134e35] dark:text-white">Filter Kampus &amp; Kondisi</span>
              <button type="button" onClick={resetFilters} className="text-[10.5px] font-semibold text-[#134e35] dark:text-[#34d399] hover:underline">
                Reset
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={selectedCampus}
                onChange={(e) => setSelectedCampus(e.target.value)}
                className="bg-[var(--bg-surface-2)] text-[#101f15] text-[11px] rounded-lg px-2 py-1 outline-none border border-[var(--border-hairline)]"
              >
                {campusOptions.map((c) => (
                  <option key={c} value={c}>{c === "Semua" ? "Semua Kampus" : c}</option>
                ))}
              </select>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCondNew((v) => !v)}
                  className={cn(
                    "flex-1 py-1 rounded-lg text-[11px] font-semibold border transition-colors",
                    condNew ? "bg-[#134e35] text-white border-[#134e35]" : "bg-white text-slate-600 border-slate-200"
                  )}
                >
                  Baru
                </button>
                <button
                  type="button"
                  onClick={() => setCondUsed((v) => !v)}
                  className={cn(
                    "flex-1 py-1 rounded-lg text-[11px] font-semibold border transition-colors",
                    condUsed ? "bg-[#134e35] text-white border-[#134e35]" : "bg-white text-slate-600 border-slate-200"
                  )}
                >
                  Preloved
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. Product Catalog Grid (Compact E-Commerce Cards) */}
        {displayedListings.length === 0 ? (
          <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-xl p-6 text-center border border-slate-200/60 space-y-1.5">
            <span className="material-symbols-outlined text-[30px] text-slate-400">inventory_2</span>
            <p className="text-xs font-bold text-slate-700 dark:text-white">Belum ada produk yang cocok</p>
            <button type="button" onClick={resetFilters} className="text-[11px] font-bold text-[#134e35] underline">
              Reset Pencarian
            </button>
          </div>
        ) : (
          <section className={cn("grid w-full", mobileCols === 3 ? "grid-cols-3 gap-1.5" : "grid-cols-2 gap-2")}>
            {displayedListings.map((item) => {
              const img = getListingImage(item);
              const cond = formatCondition(item.condition);
              const href = `/produk/${buildSlug(item.title, item.id)}`;
              const isThreeCol = mobileCols === 3;

              return (
                <article
                  key={item.id}
                  tabIndex={0}
                  role="link"
                  onClick={() => router.push(href)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      router.push(href);
                    }
                  }}
                  className={cn(
                    "bg-[var(--bg-surface-1)] border-[var(--border-hairline)] flex flex-col justify-between shadow-xs border border-[var(--border-hairline)] dark:border-white/10 overflow-hidden cursor-pointer transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35]",
                    isThreeCol ? "rounded-md" : "rounded-lg"
                  )}
                >
                  <div>
                    <div className="relative w-full aspect-square overflow-hidden bg-[var(--bg-surface-2)]">
                      {img ? (
                        <img
                          src={img}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <span className="material-symbols-outlined text-[24px]">image</span>
                        </div>
                      )}
                      <span
                        className={cn(
                          "absolute top-1 left-1 text-white font-bold shadow-xs",
                          isThreeCol ? "text-[8px] px-1 py-0.5 rounded" : "text-[9px] px-1.5 py-0.5 rounded",
                          cond.isNew ? "bg-[#134e35]" : "bg-[#59645c]/90"
                        )}
                      >
                        {cond.label}
                      </span>
                      <div className="absolute top-1 right-1 flex items-center gap-1">
                        {!isThreeCol && (
                          <button
                            type="button"
                            onClick={(e) => toggleFav(e, item.id)}
                            aria-label="Favorit"
                            className={cn(
                              "w-6 h-6 rounded-full bg-white/90 flex items-center justify-center shadow-xs transition-colors",
                              favorites[item.id] ? "text-[#ba1a1a]" : "text-[var(--text-subtle)] hover:text-[#ba1a1a]"
                            )}
                          >
                            <span className={cn("material-symbols-outlined text-[13px]", favorites[item.id] && "material-symbols-fill")}>
                              favorite
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleAddCart(e, item)}
                          aria-label="Tambah ke keranjang"
                          className={cn(
                            "rounded-full bg-white/90 text-[var(--text-ink)] flex items-center justify-center shadow-xs",
                            isThreeCol ? "w-5 h-5" : "w-6 h-6"
                          )}
                        >
                          <span className={cn("material-symbols-outlined", isThreeCol ? "text-[11px]" : "text-[13px]")}>
                            shopping_cart
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className={cn(isThreeCol ? "p-1.5 space-y-0.5" : "p-2 pb-1 space-y-0.5")}>
                      <h3 className={cn("text-[var(--text-ink)] leading-snug font-medium", isThreeCol ? "text-[10px] line-clamp-1" : "text-[11.5px] line-clamp-2 min-h-[30px]")}>
                        {item.title}
                      </h3>
                      <div className={cn("text-[#134e35] dark:text-[#34d399] font-extrabold leading-tight", isThreeCol ? "text-[11px]" : "text-[13.5px]")}>
                        {rupiah(item.price)}
                      </div>
                      {!isThreeCol && (
                        <div className="flex items-center justify-between gap-1 text-[var(--text-subtle)] text-[10px] pt-0.5">
                          <span className="truncate">{item.seller_name || "Mahasiswa"}</span>
                          <span className="truncate shrink-0 max-w-[65px]">{item.area || item.campus || "Kampus"}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className={cn("grid grid-cols-2 gap-1 border-t border-[var(--border-hairline)]", isThreeCol ? "p-1" : "px-2 py-1.5")}>
                    <Link
                      href={href}
                      onClick={(e) => e.stopPropagation()}
                      className={cn(
                        "flex items-center justify-center rounded bg-[var(--bg-surface-2)] text-[var(--text-ink)] font-bold hover:bg-[var(--bg-surface-3)] transition-colors",
                        isThreeCol ? "py-0.5 text-[9px]" : "py-1 text-[10px]"
                      )}
                    >
                      <span>Detail</span>
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => handleWaClick(e, item)}
                      className={cn(
                        "flex items-center justify-center gap-1 rounded bg-[#134e35] text-white font-bold hover:opacity-95 transition-opacity",
                        isThreeCol ? "py-0.5 text-[9px]" : "py-1 text-[10px]"
                      )}
                    >
                      <Icon.WhatsApp className={cn("shrink-0", isThreeCol ? "w-2.5 h-2.5" : "w-3 h-3")} />
                      <span>WA</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {filteredListings.length > visibleCount && (
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 16)}
              className="px-5 py-2 rounded-full bg-white border border-[var(--border-hairline)] text-[11px] font-bold text-[#134e35] shadow-xs hover:bg-[var(--bg-surface-2)] transition-colors"
            >
              Muat Lebih Banyak
            </button>
          </div>
        )}
      </div>

      {/* ==================== DESKTOP VIEW (lg+) — COMPACT E-COMMERCE LAYOUT ==================== */}
      <div className="hidden lg:block max-w-[1440px] mx-auto px-3 xl:px-5 w-full pt-3 pb-12">
        <div className="flex items-start gap-3.5">
          {/* SIDEBAR KIRI SLIM (Greeting, Kategori & Filter) */}
          <aside className="w-[190px] xl:w-[205px] shrink-0 flex flex-col gap-2.5 sticky top-16">
            <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-xl p-2.5 shadow-[0_2px_10px_-3px_rgba(19,78,53,0.06)] flex items-center gap-2.5 relative overflow-hidden border border-[var(--border-hairline)]">
              <div className="relative flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-[#134e35] text-white flex items-center justify-center text-xs font-extrabold">
                  {greetingName.charAt(0).toUpperCase()}
                </div>
                <span className="absolute bottom-0 right-0 w-2 h-2 bg-[#134e35] rounded-full ring-2 ring-white" />
              </div>
              <div className="flex flex-col min-w-0">
                <h1 className="text-[13px] font-bold text-[var(--text-ink)] leading-tight truncate">
                  Halo, {greetingName}!
                </h1>
                <p className="text-[10px] text-[var(--text-subtle)] truncate">
                  Marketplace Kampus
                </p>
              </div>
            </div>

            <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-xl p-3 shadow-[0_2px_10px_-3px_rgba(19,78,53,0.06)] border border-[var(--border-hairline)]">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[16px]">grid_view</span>
                <h2 className="text-[13px] font-bold text-[var(--text-ink)] tracking-tight">Kategori</h2>
              </div>
              <nav className="flex flex-col gap-0.5">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.label;
                  return (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() => setSelectedCategory(cat.label)}
                      className={cn(
                        "group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-all",
                        active
                          ? "bg-[var(--bg-surface-2)] text-[var(--text-ink)] font-semibold text-[12px]"
                          : "text-[var(--text-subtle)] text-[12px] hover:bg-[var(--bg-surface-2)]/60 hover:text-[#101f15]"
                      )}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            "material-symbols-outlined text-[16px] shrink-0",
                            active ? "text-[var(--text-ink)]" : "text-[var(--text-subtle)] group-hover:text-[var(--text-ink)]"
                          )}
                        >
                          {cat.icon}
                        </span>
                        <span className="truncate">{cat.label}</span>
                      </span>
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-[#134e35] shrink-0" />}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-xl p-3 shadow-[0_2px_10px_-3px_rgba(19,78,53,0.06)] border border-[var(--border-hairline)]">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[16px]">tune</span>
                  <h2 className="text-[13px] font-bold text-[var(--text-ink)] tracking-tight">Filter</h2>
                </div>
                <button type="button" onClick={resetFilters} className="text-[10.5px] font-bold text-[#134e35] dark:text-[#34d399] hover:underline">
                  Reset
                </button>
              </div>

              <div className="mb-3">
                <label className="block text-[10.5px] font-semibold text-[var(--text-subtle)] mb-1">
                  Lokasi Kampus
                </label>
                <div className="relative">
                  <select
                    value={selectedCampus}
                    onChange={(e) => setSelectedCampus(e.target.value)}
                    className="w-full appearance-none bg-[var(--bg-surface-2)] py-1.5 pl-2.5 pr-7 rounded-lg text-[11.5px] text-[var(--text-ink)] border border-[var(--border-hairline)] focus:outline-none focus:ring-1 focus:ring-[#003622] cursor-pointer"
                  >
                    {campusOptions.map((c) => (
                      <option key={c} value={c}>{c === "Semua" ? "Semua Kampus" : c}</option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-subtle)] text-[16px]">
                    expand_more
                  </span>
                </div>
              </div>

              <div className="mb-3">
                <label className="block text-[10.5px] font-semibold text-[var(--text-subtle)] mb-1.5">Kondisi</label>
                <div className="flex flex-col gap-1.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={condNew}
                      onChange={(e) => setCondNew(e.target.checked)}
                      className="w-3.5 h-3.5 rounded text-[var(--text-ink)] focus:ring-[#003622] accent-[#003622]"
                    />
                    <span className="text-[11.5px] text-[var(--text-ink)]">Baru</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={condUsed}
                      onChange={(e) => setCondUsed(e.target.checked)}
                      className="w-3.5 h-3.5 rounded text-[var(--text-ink)] focus:ring-[#003622] accent-[#003622]"
                    />
                    <span className="text-[11.5px] text-[var(--text-ink)]">Bekas (Preloved)</span>
                  </label>
                </div>
              </div>

              <div className="mb-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10.5px] font-semibold text-[var(--text-subtle)]">Maks. Harga</label>
                  <span className="text-[10px] text-[#134e35] dark:text-[#34d399] font-bold">
                    {maxPrice >= 5000000 ? "5 Juta+" : rupiah(maxPrice)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="5000000"
                  step="50000"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-[#134e35] bg-[var(--bg-surface-3)] h-1 rounded-lg cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={resetFilters}
                className="w-full py-1.5 bg-[#134e35] hover:bg-[#0b3826] dark:hover:bg-[#059669] text-white text-[11.5px] font-bold rounded-lg transition-all flex items-center justify-center gap-1"
              >
                <span className="material-symbols-outlined text-[14px]">refresh</span>
                Reset Filter
              </button>
            </div>
          </aside>

          {/* KONTEN TENGAH UTAMA (Lebar Maksimal untuk Katalog Jualan) */}
          <section className="flex-1 flex flex-col gap-3 min-w-0">
            {/* Banner Iklan / Promo Carousel */}
            {banner.enabled && (
              <div className="relative group">
                {currentSlide.imageUrl ? (
                  <Link
                    href={currentSlide.href}
                    className="w-full block overflow-hidden rounded-xl shadow-sm border border-[var(--border-hairline)]/60 hover:opacity-95 transition"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={currentSlide.imageUrl} alt={currentSlide.title} width={1200} height={144} className="w-full h-36 object-cover block" />
                  </Link>
                ) : (
                  <div className={`w-full relative overflow-hidden ${currentSlide.bg} rounded-xl px-5 py-4 text-[var(--text-ink)] shadow-xs flex items-center justify-between gap-4`}>
                    <div className="flex flex-col gap-1.5 z-10 max-w-md">
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#134e35] text-white text-[10px] font-semibold w-fit">
                        <span className="material-symbols-outlined text-[12px]">{currentSlide.icon}</span>
                        {currentSlide.badge}
                      </div>
                      <h2 className="text-[16px] font-semibold text-[var(--text-ink)] tracking-[-0.02em] leading-snug">{currentSlide.title}</h2>
                      <p className="text-[11.5px] text-[var(--text-subtle)] leading-snug line-clamp-2">
                        {currentSlide.subtitle}
                      </p>
                      <div className="pt-1">
                        <Link
                          href={currentSlide.href}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#134e35] text-white text-[11px] font-medium hover:bg-[#0b3826] dark:hover:bg-[#059669] transition-colors"
                        >
                          <span>{currentSlide.cta}</span>
                          <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                        </Link>
                      </div>
                    </div>
                    <div className="hidden sm:flex items-center justify-center z-10 shrink-0 pr-6">
                      <div className="w-14 h-14 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] flex items-center justify-center text-[#134e35] dark:text-[#34d399]">
                        <span className="material-symbols-outlined text-[28px]">{currentSlide.icon}</span>
                      </div>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev - 1 + promoSlides.length) % promoSlides.length)}
                  aria-label="Banner sebelumnya"
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 hover:bg-white text-[var(--text-ink)] flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity z-20"
                >
                  <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % promoSlides.length)}
                  aria-label="Banner berikutnya"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 hover:bg-white text-[var(--text-ink)] flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity z-20"
                >
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>
                <div className="absolute bottom-2 right-4 flex items-center gap-1.5 z-20">
                  {promoSlides.map((slide, idx) => (
                    <button
                      key={slide.key}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Slide ${idx + 1}: ${slide.title}`}
                      className={cn(
                        "h-1.5 rounded-full transition-all",
                        idx === activeSlide ? "w-4 bg-[#134e35]" : "w-1.5 bg-white/40 hover:bg-white/70"
                      )}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Section: Produk Terbaru (Dense E-Commerce Sort Bar + 5-6 Col Grid) */}
            <div className="flex flex-col gap-2.5">
              <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] px-3 py-2 rounded-xl shadow-[0_2px_10px_-3px_rgba(19,78,53,0.06)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-subtle)]">
                  <span className="font-bold text-[var(--text-ink)] mr-1">Urutkan:</span>
                  {[
                    { key: "terkait", label: "Terkait" },
                    { key: "terbaru", label: "Terbaru" },
                    { key: "terlaris", label: "Terlaris" },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setSortBy(tab.key)}
                      className={cn(
                        "px-2.5 py-1 rounded-md text-[11px] transition-all",
                        sortBy === tab.key
                          ? "bg-[#134e35] text-white font-bold"
                          : "bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-2)] text-[var(--text-ink)] font-medium"
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                  <div className="relative inline-flex items-center">
                    <select
                      aria-label="Urutkan harga"
                      value={sortBy.startsWith("price_") ? sortBy : "default"}
                      onChange={(e) => setSortBy(e.target.value === "default" ? "terkait" : e.target.value)}
                      className="appearance-none bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-2)] text-[var(--text-ink)] px-2.5 py-1 pr-6 rounded-md text-[11px] font-medium cursor-pointer outline-none focus:ring-1 focus:ring-[#003622]"
                    >
                      <option value="default">Harga: Rekomendasi</option>
                      <option value="price_asc">Harga: Rendah ke Tinggi</option>
                      <option value="price_desc">Harga: Tinggi ke Rendah</option>
                    </select>
                    <span className="material-symbols-outlined text-[15px] text-[var(--text-subtle)] absolute right-1.5 pointer-events-none">
                      expand_more
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-surface-2)] text-[var(--text-ink)] font-bold">
                    {filteredListings.length} Barang
                  </span>
                  <Link
                    href="/jual"
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#134e35] hover:bg-[#0b3826] dark:hover:bg-[#059669] text-white rounded-md font-bold transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px] text-[#34d399]">add</span>
                    <span>Jual</span>
                  </Link>
                  <Link
                    href="/dicari"
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#134e35]/60 hover:bg-[#134e35] text-white rounded-md font-bold transition-colors"
                  >
                    <span>WTB</span>
                  </Link>
                  <Link href="/jual-beli" className="font-bold text-[#134e35] dark:text-[#34d399] hover:underline flex items-center gap-0.5 pl-1">
                    <span>Semua</span>
                    <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                  </Link>
                </div>
              </div>

              {displayedListings.length === 0 ? (
                <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-xl p-10 text-center shadow-sm">
                  <p className="text-sm font-bold text-[var(--text-ink)]">Tidak ada barang yang cocok dengan filter.</p>
                  <button type="button" onClick={resetFilters} className="mt-2 text-xs font-bold text-[var(--text-ink)] underline">
                    Reset Filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2.5">
                  {displayedListings.map((item) => {
                    const img = getListingImage(item);
                    const cond = formatCondition(item.condition);
                    const href = `/produk/${buildSlug(item.title, item.id)}`;
                    const isFav = !!favorites[item.id];

                    return (
                      <article
                        key={item.id}
                        tabIndex={0}
                        role="link"
                        onClick={() => router.push(href)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            router.push(href);
                          }
                        }}
                        className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-xl overflow-hidden flex flex-col justify-between shadow-[0_2px_10px_-3px_rgba(19,78,53,0.08)] border border-[var(--border-hairline)] hover:shadow-md hover:border-[#134e35]/20 transition-all group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35]"
                      >
                        <div>
                          <div className="relative aspect-square w-full overflow-hidden bg-[var(--bg-surface-2)]">
                            {img ? (
                              <img
                                src={img}
                                alt={item.title}
                                loading="lazy"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[var(--text-subtle)]">
                                <span className="material-symbols-outlined text-[32px]">image</span>
                              </div>
                            )}
                            <span
                              className={cn(
                                "absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9.5px] font-bold",
                                cond.isNew
                                  ? "bg-[#134e35] text-white"
                                  : "bg-white/95 text-[#101f15]"
                              )}
                            >
                              {cond.label}
                            </span>
                            <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => toggleFav(e, item.id)}
                                aria-label="Favorit"
                                className={cn(
                                  "w-7 h-7 rounded-full bg-white/90 flex items-center justify-center transition-colors shadow-xs",
                                  isFav ? "text-[#ba1a1a]" : "text-[var(--text-subtle)] hover:text-[#ba1a1a]"
                                )}
                              >
                                <span className={cn("material-symbols-outlined text-[14px]", isFav && "material-symbols-fill")}>
                                  favorite
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleAddCart(e, item)}
                                aria-label="Tambah ke keranjang"
                                className="w-7 h-7 rounded-full bg-white/90 text-[var(--text-ink)] hover:bg-[#134e35] flex items-center justify-center transition-colors shadow-xs"
                              >
                                <span className="material-symbols-outlined text-[14px]">
                                  shopping_cart
                                </span>
                              </button>
                            </div>
                          </div>
                          <div className="p-2.5 pb-1">
                            <h3 className="text-[12.5px] text-[var(--text-ink)] font-medium leading-snug line-clamp-2 min-h-[34px] group-hover:text-[var(--text-ink)] transition-colors">
                              {item.title}
                            </h3>
                            <p className="text-[14px] text-[#134e35] dark:text-[#34d399] font-extrabold mt-0.5">
                              {rupiah(item.price)}
                            </p>
                          </div>
                        </div>
                        <div className="px-2.5 pb-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-[var(--text-subtle)] text-[10.5px]">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="material-symbols-outlined text-[12px] text-[var(--text-subtle)] flex-shrink-0">storefront</span>
                              <span className="truncate">{item.seller_name || "Mahasiswa"}</span>
                            </div>
                            <span className="text-[10px] text-[var(--text-subtle)] flex-shrink-0 truncate max-w-[70px]">
                              {item.area || item.campus || "Kampus"}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1 pt-1 border-t border-[var(--border-hairline)]">
                            <Link
                              href={href}
                              onClick={(e) => e.stopPropagation()}
                              className="py-1 px-1.5 rounded-md bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] text-[var(--text-ink)] text-[10.5px] font-bold flex items-center justify-center transition-colors"
                            >
                              <span>Detail</span>
                            </Link>
                            <button
                              type="button"
                              onClick={(e) => handleWaClick(e, item)}
                              className="py-1 px-1.5 rounded-md bg-[#134e35] hover:bg-[#0b3826] dark:hover:bg-[#059669] text-white text-[10.5px] font-bold flex items-center justify-center gap-1 transition-colors"
                            >
                              <Icon.WhatsApp className="w-3 h-3 shrink-0" />
                              <span>WA</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {filteredListings.length > visibleCount && (
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 12)}
                    className="px-5 py-2 rounded-full bg-white border border-[var(--border-hairline)] text-xs font-bold text-[var(--text-ink)] shadow-xs hover:bg-[var(--bg-surface-2)] transition-colors"
                  >
                    Muat Lebih Banyak Barang
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
