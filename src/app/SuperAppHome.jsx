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
  const [mobileCols, setMobileCols] = useState(3);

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
    openWhatsAppContact({
      wa: item.seller_wa,
      listingTitle: item.title,
      listingUrl: typeof window !== "undefined" ? `${window.location.origin}/produk/${buildSlug(item.title, item.id)}` : "",
    });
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
    <div className="w-full min-h-screen bg-[#f4faf5] lg:bg-[#ecfeee] dark:bg-[#0a1710]">
      {/* ==================== MOBILE VIEW (< lg) — DENSE 3-COL CAMPUS COMMERCE ==================== */}
      <div className="lg:hidden max-w-lg mx-auto px-2.5 pt-2 pb-28 space-y-3">
        {/* 1. Top Profile & Quick Action Bar */}
        <section className="flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-full bg-[#d1ee7c] text-[#161f00] flex items-center justify-center font-bold text-[11px] shrink-0">
                {greetingName.charAt(0).toUpperCase()}
              </div>
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="text-[14px] font-bold text-[#101f15] dark:text-white truncate">
                  Halo, {greetingName}!
                </h1>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#dbeddd] text-[#003622] font-bold text-[10px] shrink-0">
                  <span className="material-symbols-outlined material-symbols-fill text-[11px]">verified</span>
                  USU
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#404943] dark:text-[#99d3b2] shrink-0">
              <span className="w-2 h-2 rounded-full bg-[#506600] animate-pulse" />
              <span>Pasar Aktif</span>
            </div>
          </div>

          {/* Search Bar + Dual Action Buttons (Jual & WTB) */}
          <div className="flex items-center gap-1.5">
            <div className="flex-1 flex items-center bg-white dark:bg-[#112218] rounded-full px-3 py-2 shadow-sm border border-[#134e35]/10">
              <span className="material-symbols-outlined text-[#707972] text-[18px] mr-1.5">search</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari buku, laptop, kosan, dll..."
                className="w-full bg-transparent text-[#101f15] dark:text-white text-[11px] focus:outline-none placeholder:text-[#707972]"
              />
            </div>
            <Link
              href="/jual"
              className="flex items-center gap-1 px-3 py-2 bg-[#003622] text-white rounded-full shadow-sm hover:opacity-95 transition-opacity shrink-0"
            >
              <span className="material-symbols-outlined text-[15px]">add_circle</span>
              <span className="text-[11px] font-bold">Jual</span>
            </Link>
            <Link
              href="/dicari"
              className="flex items-center gap-1 px-2.5 py-2 bg-[#d1ee7c] text-[#161f00] rounded-full shadow-sm hover:opacity-95 transition-opacity shrink-0"
            >
              <span className="material-symbols-outlined text-[15px]">search_check</span>
              <span className="text-[11px] font-bold">WTB</span>
            </Link>
          </div>
        </section>

        {/* 2. Mini Slim Promo Banner (Iklan / Promo Umum) */}
        {banner.enabled && (
          <section className="w-full">
            <Link
              href={banner.href}
              className={
                banner.imageUrl
                  ? "block w-full overflow-hidden rounded-xl shadow-sm border border-[#dbeddd]/40"
                  : "flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#003622] to-[#134e35] text-white shadow-sm border border-[#dbeddd]/30"
              }
            >
              {banner.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={banner.imageUrl} alt={banner.title} className="w-full max-h-24 object-cover block" />
              ) : (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="px-2 py-0.5 rounded-full bg-[#ceeb7a] text-[#161f00] text-[9px] font-extrabold uppercase shrink-0">
                      {banner.badge}
                    </span>
                    <span className="text-[11px] font-bold truncate">
                      {banner.title}
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-[#ceeb7a] text-[16px] shrink-0">
                    arrow_forward
                  </span>
                </>
              )}
            </Link>
          </section>
        )}

        {/* 3. Category Pill Filter (Horizontal Scroll) */}
        <section className="w-full overflow-hidden">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.label;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => setSelectedCategory(cat.label)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-[11px] font-semibold shrink-0 shadow-xs transition-colors",
                    active
                      ? "bg-[#003622] text-white"
                      : "bg-white dark:bg-[#112218] text-[#404943] dark:text-[#99d3b2] hover:bg-[#e0f3e3]"
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Sort & Column Switcher Bar */}
        <div className="flex items-center justify-between pt-0.5 text-[#101f15] dark:text-white">
          <div className="flex items-center gap-1.5 text-[11px] text-[#404943] dark:text-[#99d3b2]">
            <button
              type="button"
              onClick={() => setShowMobileFilter((v) => !v)}
              className="inline-flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[15px] text-[#003622] dark:text-[#bef264]">tune</span>
              <span className="font-medium">Urutkan:</span>
            </button>
            <select
              aria-label="Urutkan produk"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="font-bold text-[#003622] dark:text-[#bef264] bg-[#dbeddd] dark:bg-[#183022] px-2.5 py-0.5 rounded-full text-[11px] outline-none cursor-pointer border-0"
            >
              <option value="terkait">Terkait</option>
              <option value="terbaru">Terbaru</option>
              <option value="terlaris">Terlaris</option>
              <option value="price_asc">Termurah</option>
              <option value="price_desc">Termahal</option>
            </select>
          </div>
          <div className="flex items-center gap-1 bg-[#e6f8e8] dark:bg-[#183022] p-0.5 rounded-full border border-[#dbeddd] dark:border-white/10">
            <button
              type="button"
              onClick={() => setMobileCols(2)}
              aria-label="Tampilan 2 Kolom"
              className={cn(
                "w-6 h-6 flex items-center justify-center rounded-full transition-colors",
                mobileCols === 2 ? "bg-[#003622] text-white shadow-sm" : "text-[#707972]"
              )}
            >
              <span className="material-symbols-outlined text-[15px]">grid_view</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileCols(3)}
              aria-label="Tampilan 3 Kolom"
              className={cn(
                "w-6 h-6 flex items-center justify-center rounded-full transition-colors",
                mobileCols === 3 ? "bg-[#003622] text-white shadow-sm" : "text-[#707972]"
              )}
            >
              <span className="material-symbols-outlined text-[15px]">view_comfy</span>
            </button>
          </div>
        </div>

        {showMobileFilter && (
          <div className="bg-white dark:bg-[#112218] rounded-2xl p-3 border border-emerald-950/10 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#134e35] dark:text-white">Filter Kampus &amp; Kondisi</span>
              <button type="button" onClick={resetFilters} className="text-[11px] font-semibold text-[#506600] hover:underline">
                Reset
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={selectedCampus}
                onChange={(e) => setSelectedCampus(e.target.value)}
                className="bg-[#e6f8e8] text-[#101f15] text-xs rounded-xl px-2.5 py-1.5 outline-none"
              >
                {campusOptions.map((c) => (
                  <option key={c} value={c}>{c === "Semua" ? "Semua Kampus" : c}</option>
                ))}
              </select>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCondNew((v) => !v)}
                  className={cn(
                    "flex-1 py-1.5 rounded-xl text-xs font-semibold border transition-colors",
                    condNew ? "bg-[#134e35] text-white border-[#134e35]" : "bg-white text-slate-600 border-slate-200"
                  )}
                >
                  Baru
                </button>
                <button
                  type="button"
                  onClick={() => setCondUsed((v) => !v)}
                  className={cn(
                    "flex-1 py-1.5 rounded-xl text-xs font-semibold border transition-colors",
                    condUsed ? "bg-[#134e35] text-white border-[#134e35]" : "bg-white text-slate-600 border-slate-200"
                  )}
                >
                  Preloved
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. Product Catalog Grid (Dense 3-Col or 2-Col) */}
        {displayedListings.length === 0 ? (
          <div className="bg-white dark:bg-[#112218] rounded-2xl p-8 text-center border border-slate-200/60 space-y-2">
            <span className="material-symbols-outlined text-[36px] text-slate-400">inventory_2</span>
            <p className="text-sm font-bold text-slate-700 dark:text-white">Belum ada produk yang cocok</p>
            <button type="button" onClick={resetFilters} className="text-xs font-bold text-[#134e35] underline">
              Reset Pencarian
            </button>
          </div>
        ) : (
          <section className={cn("grid w-full", mobileCols === 3 ? "grid-cols-3 gap-1.5" : "grid-cols-2 gap-2.5")}>
            {displayedListings.map((item) => {
              const img = getListingImage(item);
              const cond = formatCondition(item.condition);
              const href = `/produk/${buildSlug(item.title, item.id)}`;
              const sellerInitial = (item.seller_name || "M").charAt(0).toUpperCase();
              const isThreeCol = mobileCols === 3;

              return (
                <article
                  key={item.id}
                  onClick={() => router.push(href)}
                  className={cn(
                    "bg-white dark:bg-[#112218] flex flex-col justify-between shadow-sm border border-[#e0f3e3] dark:border-white/10 cursor-pointer transition-shadow hover:shadow-md",
                    isThreeCol ? "rounded-md p-1.5" : "rounded-2xl p-2.5"
                  )}
                >
                  <div className="space-y-1">
                    <div className={cn("relative w-full aspect-square overflow-hidden bg-[#e0f3e3]", isThreeCol ? "rounded" : "rounded-xl")}>
                      {img ? (
                        <img
                          src={img}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <span className="material-symbols-outlined text-[28px]">image</span>
                        </div>
                      )}
                      <span
                        className={cn(
                          "absolute top-1 left-1 text-white font-bold shadow-sm",
                          isThreeCol ? "text-[8px] px-1 py-0.5 rounded" : "text-[10px] px-2 py-0.5 rounded-full",
                          cond.isNew ? "bg-[#003622]" : "bg-[#707972]"
                        )}
                      >
                        {cond.label}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleAddCart(e, item)}
                        aria-label="Tambah ke keranjang"
                        className={cn(
                          "absolute top-1 right-1 rounded-full bg-white/90 text-[#003622] flex items-center justify-center shadow-sm",
                          isThreeCol ? "w-5 h-5" : "w-6 h-6"
                        )}
                      >
                        <span className={cn("material-symbols-outlined", isThreeCol ? "text-[11px]" : "text-[14px]")}>
                          shopping_cart
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 pt-0.5">
                      <div
                        className={cn(
                          "rounded-full bg-[#d1ee7c] text-[#161f00] flex items-center justify-center font-bold shrink-0",
                          isThreeCol ? "w-3.5 h-3.5 text-[8px]" : "w-4 h-4 text-[9px]"
                        )}
                      >
                        {sellerInitial}
                      </div>
                      <span className={cn("text-[#404943] dark:text-[#99d3b2] truncate", isThreeCol ? "text-[9px]" : "text-[11px] font-semibold")}>
                        {item.seller_name || "Mahasiswa"}
                      </span>
                    </div>

                    <div>
                      <h3 className={cn("text-[#101f15] dark:text-white line-clamp-1 leading-snug font-bold", isThreeCol ? "text-[11px]" : "text-[13px]")}>
                        {item.title}
                      </h3>
                      <p className={cn("text-[#404943] dark:text-[#99d3b2] truncate", isThreeCol ? "text-[9px]" : "text-[11px]")}>
                        {item.description || "Siap COD kampus"}
                      </p>
                    </div>

                    <div className={cn("text-[#003622] dark:text-[#bef264] font-extrabold leading-none pt-0.5", isThreeCol ? "text-[12px]" : "text-[14px]")}>
                      {rupiah(item.price)}
                    </div>

                    <div className={cn("flex items-center gap-0.5 text-[#404943] dark:text-[#99d3b2] truncate", isThreeCol ? "text-[9px]" : "text-[11px]")}>
                      <span className={cn("material-symbols-outlined text-[#003622] dark:text-[#bef264] shrink-0", isThreeCol ? "text-[10px]" : "text-[13px]")}>
                        location_on
                      </span>
                      <span className="truncate">{item.area || item.campus || "Area Kampus"}</span>
                    </div>
                  </div>

                  <div className={cn("grid grid-cols-2 gap-1 mt-1.5 pt-1 border-t border-[#e0f3e3]/60 dark:border-white/10")}>
                    <Link
                      href={href}
                      onClick={(e) => e.stopPropagation()}
                      className={cn(
                        "flex items-center justify-center gap-0.5 rounded bg-[#e0f3e3] text-[#404943] font-bold hover:bg-[#dbeddd] transition-colors",
                        isThreeCol ? "py-1 px-1 text-[9px]" : "py-1.5 px-2 text-[11px]"
                      )}
                    >
                      <span>Detail</span>
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => handleWaClick(e, item)}
                      className={cn(
                        "flex items-center justify-center gap-0.5 rounded bg-[#003622] text-white font-bold hover:opacity-95 transition-opacity",
                        isThreeCol ? "py-1 px-1 text-[9px]" : "py-1.5 px-2 text-[11px]"
                      )}
                    >
                      <span className={cn("material-symbols-outlined", isThreeCol ? "text-[10px]" : "text-[13px]")}>chat</span>
                      <span>WA</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {filteredListings.length > visibleCount && (
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 16)}
              className="px-6 py-2.5 rounded-full bg-white border border-[#134e35]/15 text-xs font-bold text-[#134e35] shadow-sm hover:bg-[#e6f8e8] transition-colors"
            >
              Muat Lebih Banyak
            </button>
          </div>
        )}
      </div>

      {/* ==================== DESKTOP VIEW (lg+) — WIDE EDGE-TO-EDGE ==================== */}
      <div className="hidden lg:block max-w-[1640px] mx-auto px-3 xl:px-4 w-full pt-4 pb-16">
        <div className="flex items-start gap-4">
          {/* SIDEBAR KIRI (Greeting, Kategori & Filter) */}
          <aside className="w-[235px] xl:w-[250px] shrink-0 flex flex-col gap-4 sticky top-24">
            <div className="bg-white dark:bg-[#112218] rounded-2xl p-4 shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)] flex items-center gap-3.5 relative overflow-hidden">
              <div className="relative flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-[#134e35] text-[#ceeb7a] flex items-center justify-center text-lg font-extrabold shadow-sm">
                  {greetingName.charAt(0).toUpperCase()}
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#ceeb7a] rounded-full ring-2 ring-white" />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1">
                  <h1 className="text-[16px] font-bold text-[#003622] dark:text-white leading-tight truncate">
                    Halo, {greetingName}!
                  </h1>
                  <span className="text-base">👋</span>
                </div>
                <p className="text-[11px] text-[#404943] dark:text-[#99d3b2] truncate">
                  Kampus Kita • Marketplace Mahasiswa
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-[#112218] rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)]">
              <div className="flex items-center gap-2 mb-4 pb-1">
                <span className="material-symbols-outlined text-[#003622] dark:text-[#bef264] text-[20px]">grid_view</span>
                <h2 className="text-[16px] font-bold text-[#101f15] dark:text-white tracking-tight">Kategori</h2>
              </div>
              <nav className="flex flex-col gap-1">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.label;
                  return (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() => setSelectedCategory(cat.label)}
                      className={cn(
                        "group flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all",
                        active
                          ? "bg-[#e6f8e8] text-[#003622] font-semibold text-[14px]"
                          : "text-[#404943] dark:text-[#99d3b2] text-[13px] hover:bg-[#e6f8e8]/60 hover:text-[#101f15]"
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={cn(
                            "material-symbols-outlined text-[19px]",
                            active ? "text-[#003622]" : "text-[#707972] group-hover:text-[#003622]"
                          )}
                        >
                          {cat.icon}
                        </span>
                        <span>{cat.label}</span>
                      </span>
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-[#506600]" />}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="bg-white dark:bg-[#112218] rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#003622] dark:text-[#bef264] text-[20px]">tune</span>
                  <h2 className="text-[16px] font-bold text-[#101f15] dark:text-white tracking-tight">Filter</h2>
                </div>
                <button type="button" onClick={resetFilters} className="text-[11px] font-bold text-[#506600] hover:underline">
                  Reset
                </button>
              </div>

              <div className="mb-4">
                <label className="block text-[11px] font-semibold text-[#404943] dark:text-[#99d3b2] mb-1.5">
                  Lokasi Kampus
                </label>
                <div className="relative">
                  <select
                    value={selectedCampus}
                    onChange={(e) => setSelectedCampus(e.target.value)}
                    className="w-full appearance-none bg-[#e6f8e8] dark:bg-[#183022] py-2.5 pl-3.5 pr-8 rounded-xl text-[12px] text-[#101f15] dark:text-white focus:outline-none focus:ring-1 focus:ring-[#003622] cursor-pointer"
                  >
                    {campusOptions.map((c) => (
                      <option key={c} value={c}>{c === "Semua" ? "Semua Kampus" : c}</option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#707972] text-[18px]">
                    expand_more
                  </span>
                </div>
              </div>

              <div className="mb-5">
                <label className="block text-[11px] font-semibold text-[#404943] dark:text-[#99d3b2] mb-2">Kondisi</label>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={condNew}
                      onChange={(e) => setCondNew(e.target.checked)}
                      className="w-4 h-4 rounded text-[#003622] focus:ring-[#003622] accent-[#003622]"
                    />
                    <span className="text-[12px] text-[#101f15] dark:text-white">Baru</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={condUsed}
                      onChange={(e) => setCondUsed(e.target.checked)}
                      className="w-4 h-4 rounded text-[#003622] focus:ring-[#003622] accent-[#003622]"
                    />
                    <span className="text-[12px] text-[#101f15] dark:text-white">Bekas (Preloved)</span>
                  </label>
                </div>
              </div>

              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[11px] font-semibold text-[#404943] dark:text-[#99d3b2]">Rentang Harga</label>
                  <span className="text-[10px] text-[#003622] dark:text-[#bef264] font-bold">
                    Maks. {maxPrice >= 5000000 ? "5 Juta+" : rupiah(maxPrice)}
                  </span>
                </div>
                <div className="px-1 py-2">
                  <input
                    type="range"
                    min="0"
                    max="5000000"
                    step="50000"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#003622] bg-[#dbeddd] h-1.5 rounded-lg cursor-pointer"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 mt-2">
                  <div className="flex-1 bg-[#e6f8e8] dark:bg-[#183022] px-2.5 py-1.5 rounded-lg text-left">
                    <span className="text-[10px] text-[#707972] block">Min</span>
                    <span className="text-[11px] text-[#101f15] dark:text-white font-semibold">Rp0</span>
                  </div>
                  <span className="text-[#707972] text-xs">-</span>
                  <div className="flex-1 bg-[#e6f8e8] dark:bg-[#183022] px-2.5 py-1.5 rounded-lg text-right">
                    <span className="text-[10px] text-[#707972] block">Maks</span>
                    <span className="text-[11px] text-[#101f15] dark:text-white font-semibold">{rupiah(maxPrice)}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={resetFilters}
                className="w-full py-2.5 bg-[#003622] hover:bg-[#134e35] text-white text-[13px] font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]">check</span>
                Filter Aktif
              </button>
            </div>
          </aside>

          {/* KONTEN TENGAH UTAMA (Lebar Penuh) */}
          <section className="flex-1 flex flex-col gap-4 min-w-0">
            {/* Combined Search Bar + Jual Barang & Buat WTB Inline */}
            <div className="flex flex-col md:flex-row items-center gap-3 w-full">
              <div className="bg-white dark:bg-[#112218] p-1.5 rounded-2xl shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)] flex items-center gap-2 flex-1 w-full">
                <div className="flex items-center gap-2.5 flex-1 pl-3">
                  <span className="material-symbols-outlined text-[#707972] text-[20px]">search</span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder='Cari barang, misalnya "buku kalkulus", "tas kuliah", atau "laptop"...'
                    className="w-full bg-transparent text-[12px] text-[#101f15] dark:text-white placeholder:text-[#707972] outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => router.push(`/jual-beli${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ""}`)}
                  className="px-4 py-2 bg-[#003622] hover:bg-[#134e35] text-white text-[12px] font-bold rounded-xl transition-all shadow-sm shrink-0"
                >
                  Cari
                </button>
              </div>
              <div className="flex items-center gap-2.5 flex-shrink-0 w-full md:w-auto">
                <Link
                  href="/jual"
                  className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#003622] hover:bg-[#134e35] text-white rounded-xl text-[12px] font-bold shadow-[0_4px_14px_-2px_rgba(0,54,34,0.25)] transition-all hover:scale-[1.02]"
                >
                  <span className="material-symbols-outlined text-[18px] text-[#ceeb7a]">add</span>
                  <span>Jual Barang</span>
                </Link>
                <Link
                  href="/dicari"
                  className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#ceeb7a]/45 hover:bg-[#ceeb7a]/75 text-[#161f00] rounded-xl text-[12px] font-bold border border-[#ceeb7a] transition-all hover:scale-[1.02]"
                >
                  <span className="material-symbols-outlined text-[18px] text-[#506600]">edit_note</span>
                  <span>Buat WTB</span>
                </Link>
              </div>
            </div>

            {/* Banner Iklan / Promo Beranda */}
            {banner.enabled && (
              banner.imageUrl ? (
                <Link
                  href={banner.href}
                  className="block overflow-hidden rounded-3xl shadow-lg border border-[#dbeddd]/60 hover:opacity-95 transition"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={banner.imageUrl} alt={banner.title} className="w-full max-h-52 object-cover block" />
                </Link>
              ) : (
                <div className="relative overflow-hidden bg-[#134e35] rounded-3xl p-6 text-white shadow-lg flex items-center justify-between gap-6">
                  <div className="flex flex-col gap-2 z-10 max-w-sm">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ceeb7a] text-[#161f00] text-[10px] font-bold w-fit">
                      <span className="material-symbols-outlined text-[14px]">campaign</span>
                      {banner.badge}
                    </div>
                    <h2 className="text-[20px] font-extrabold text-white leading-tight">{banner.title}</h2>
                    <p className="text-[12px] text-[#99d3b2] leading-relaxed">
                      {banner.subtitle}
                    </p>
                    <div className="pt-2">
                      <Link
                        href={banner.href}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#ceeb7a] text-[#161f00] text-[12px] font-bold hover:bg-[#b5d263] transition-transform hover:scale-105 shadow-sm"
                      >
                        <span>{banner.cta}</span>
                        <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                      </Link>
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center justify-center z-10">
                    <div className="w-24 h-24 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-[#ceeb7a]">
                      <span className="material-symbols-outlined text-[48px]">campaign</span>
                    </div>
                  </div>
                  <div className="absolute -right-8 -bottom-10 w-48 h-48 bg-[#ceeb7a]/10 rounded-full blur-2xl pointer-events-none" />
                </div>
              )
            )}

            {/* Section: Produk Terbaru (Shopee-style Sort Bar + Dense 4-Col Grid) */}
            <div className="flex flex-col gap-3">
              <div className="bg-white dark:bg-[#112218] p-3 rounded-2xl shadow-[0_2px_12px_-3px_rgba(19,78,53,0.06)] flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#404943] dark:text-[#99d3b2]">
                  <span className="font-bold text-[#101f15] dark:text-white mr-1">Urutkan:</span>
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
                        "px-3.5 py-1.5 rounded-lg text-[11px] transition-all",
                        sortBy === tab.key
                          ? "bg-[#003622] text-white font-bold shadow-sm"
                          : "bg-[#e6f8e8] dark:bg-[#183022] hover:bg-[#dbeddd] text-[#101f15] dark:text-white font-medium"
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
                      className="appearance-none bg-[#e6f8e8] dark:bg-[#183022] hover:bg-[#dbeddd] text-[#101f15] dark:text-white px-3.5 py-1.5 pr-7 rounded-lg text-[11px] font-medium cursor-pointer outline-none focus:ring-1 focus:ring-[#003622]"
                    >
                      <option value="default">Harga: Rekomendasi</option>
                      <option value="price_asc">Harga: Rendah ke Tinggi</option>
                      <option value="price_desc">Harga: Tinggi ke Rendah</option>
                    </select>
                    <span className="material-symbols-outlined text-[16px] text-[#707972] absolute right-2 pointer-events-none">
                      expand_more
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#dbeddd] text-[#003622] font-bold">
                    {filteredListings.length} Barang
                  </span>
                  <Link href="/jual-beli" className="font-bold text-[#506600] dark:text-[#bef264] hover:underline flex items-center gap-0.5">
                    <span>Semua</span>
                    <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                  </Link>
                </div>
              </div>

              {displayedListings.length === 0 ? (
                <div className="bg-white dark:bg-[#112218] rounded-2xl p-10 text-center shadow-sm">
                  <p className="text-sm font-bold text-[#101f15] dark:text-white">Tidak ada barang yang cocok dengan filter.</p>
                  <button type="button" onClick={resetFilters} className="mt-2 text-xs font-bold text-[#003622] underline">
                    Reset Filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {displayedListings.map((item) => {
                    const img = getListingImage(item);
                    const cond = formatCondition(item.condition);
                    const href = `/produk/${buildSlug(item.title, item.id)}`;
                    const isFav = !!favorites[item.id];

                    return (
                      <article
                        key={item.id}
                        onClick={() => router.push(href)}
                        className="bg-white dark:bg-[#112218] rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_3px_16px_-3px_rgba(19,78,53,0.06)] hover:shadow-md transition-all group cursor-pointer"
                      >
                        <div>
                          <div className="relative aspect-square w-full overflow-hidden bg-[#e6f8e8]">
                            {img ? (
                              <img
                                src={img}
                                alt={item.title}
                                loading="lazy"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[#707972]">
                                <span className="material-symbols-outlined text-[40px]">image</span>
                              </div>
                            )}
                            <span
                              className={cn(
                                "absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold",
                                cond.isNew
                                  ? "bg-[#ceeb7a] text-[#161f00]"
                                  : "bg-white/90 backdrop-blur-sm text-[#101f15]"
                              )}
                            >
                              {cond.label}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => toggleFav(e, item.id)}
                              aria-label="Favorit"
                              className={cn(
                                "absolute top-2 right-2 w-7 h-7 rounded-full bg-white/85 backdrop-blur-sm flex items-center justify-center transition-colors",
                                isFav ? "text-[#ba1a1a]" : "text-[#707972] hover:text-[#ba1a1a]"
                              )}
                            >
                              <span className={cn("material-symbols-outlined text-[16px]", isFav && "material-symbols-fill")}>
                                favorite
                              </span>
                            </button>
                          </div>
                          <div className="p-3 pb-2">
                            <h3 className="text-[14px] text-[#101f15] dark:text-white font-semibold line-clamp-1 group-hover:text-[#003622] transition-colors">
                              {item.title}
                            </h3>
                            <p className="text-[16px] text-[#003622] dark:text-[#bef264] font-extrabold mt-0.5">
                              {rupiah(item.price)}
                            </p>
                          </div>
                        </div>
                        <div className="px-3 pb-3 space-y-2">
                          <div className="flex items-center justify-between text-[#404943] dark:text-[#99d3b2] text-[11px]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="material-symbols-outlined text-[14px] text-[#707972] flex-shrink-0">storefront</span>
                              <span className="truncate">{item.seller_name || "Mahasiswa"}</span>
                            </div>
                            <span className="text-[10px] font-semibold text-[#707972] flex-shrink-0">
                              {item.area || item.campus || "Kampus"}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#e0f3e3]/60 dark:border-white/10">
                            <Link
                              href={href}
                              onClick={(e) => e.stopPropagation()}
                              className="py-1.5 px-2 rounded-lg bg-[#e6f8e8] hover:bg-[#dbeddd] text-[#003622] text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[14px]">visibility</span>
                              <span>Detail</span>
                            </Link>
                            <button
                              type="button"
                              onClick={(e) => handleWaClick(e, item)}
                              className="py-1.5 px-2 rounded-lg bg-[#003622] hover:bg-[#134e35] text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-colors shadow-xs"
                            >
                              <span className="material-symbols-outlined text-[14px]">chat</span>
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
                    className="px-6 py-2.5 rounded-full bg-white border border-[#134e35]/15 text-xs font-bold text-[#003622] shadow-sm hover:bg-[#e6f8e8] transition-colors"
                  >
                    Muat Lebih Banyak Barang
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* SIDEBAR KANAN (Widgets & LINUSKU) */}
          <aside className="w-[245px] xl:w-[265px] shrink-0 flex flex-col gap-4 sticky top-24">
            {/* Widget: Open PO Populer */}
            <div className="bg-white dark:bg-[#112218] rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#003622] dark:text-[#bef264] text-[20px]">local_fire_department</span>
                  <h2 className="text-[16px] font-bold text-[#101f15] dark:text-white tracking-tight">Open PO Populer</h2>
                </div>
                <Link href="/open-po" className="text-[10px] font-bold text-[#506600] hover:underline flex items-center gap-0.5">
                  <span>Lihat semua</span>
                  <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                {initialPoBatches.length > 0 ? (
                  initialPoBatches.slice(0, 2).map((po) => {
                    const quota = Number(po.quota || po.max_quota || 30);
                    const sold = Number(po.ordered_count || po.current_orders || 0);
                    const sisa = Math.max(0, quota - sold);
                    return (
                      <div key={po.id} className="p-3 rounded-xl bg-[#e6f8e8] dark:bg-[#183022] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-lg bg-white overflow-hidden flex-shrink-0 flex items-center justify-center text-[#134e35]">
                            {po.image_url ? (
                              <img src={po.image_url} alt={po.title || po.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="material-symbols-outlined text-[20px]">inventory_2</span>
                            )}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <h4 className="text-[13px] font-semibold text-[#101f15] dark:text-white truncate">
                              {po.title || po.name}
                            </h4>
                            <span className="text-[10px] text-[#404943] dark:text-[#99d3b2]">
                              <strong className="text-[#506600] font-bold">Sisa {sisa} kuota</strong>
                            </span>
                          </div>
                        </div>
                        <Link
                          href="/open-po"
                          className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-[#003622] hover:bg-[#134e35] text-white text-[10px] font-bold transition-all shadow-sm"
                        >
                          Ikuti PO
                        </Link>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-[#404943]">Belum ada batch PO aktif saat ini.</p>
                )}
              </div>
            </div>

            {/* Widget: WTB Terbaru */}
            <div className="bg-white dark:bg-[#112218] rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#003622] dark:text-[#bef264] text-[20px]">manage_search</span>
                  <h2 className="text-[16px] font-bold text-[#101f15] dark:text-white tracking-tight">WTB Terbaru</h2>
                </div>
                <Link href="/dicari" className="text-[10px] font-bold text-[#506600] hover:underline flex items-center gap-0.5">
                  <span>Lihat semua</span>
                  <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                {wantedLoading && (
                  <p role="status" className="text-xs text-[#707972]">Memuat permintaan terbaru…</p>
                )}
                {wantedError && (
                  <p role="alert" className="text-xs text-rose-700">{wantedError}</p>
                )}
                {!wantedLoading && !wantedError && wantedItems.length === 0 && (
                  <p className="text-xs text-[#707972]">Belum ada permintaan barang yang tersedia.</p>
                )}
                {!wantedError && wantedItems.map((wtb, idx) => (
                  <Link
                    key={wtb.id}
                    href="/dicari"
                    className={cn(
                      "flex items-start justify-between gap-2 hover:opacity-80 transition-opacity",
                      idx < wantedItems.length - 1 && "pb-2.5 border-b border-[#dbeddd]/60"
                    )}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-[#dbeddd] flex items-center justify-center text-[#003622] flex-shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-[16px]">{getWantedIcon(wtb.category)}</span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <h4 className="text-[13px] font-semibold text-[#101f15] dark:text-white truncate">
                          {String(wtb.title || "Permintaan barang")}
                        </h4>
                        <span className="text-[10px] text-[#506600] font-semibold truncate">
                          {wtb.budget > 0 ? `Maks. ${rupiah(wtb.budget)}` : "Budget belum ditentukan"}
                          {wtb.category ? ` · ${wtb.category}` : ""}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] text-[#707972] flex-shrink-0">{formatWantedTime(wtb.created_at)}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Banner Promo LINUSKU */}
            <div className="bg-gradient-to-br from-white to-[#e6f8e8] dark:from-[#112218] dark:to-[#183022] rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)] flex flex-col gap-3 relative overflow-hidden">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#506600] dark:text-[#bef264] text-[22px]">directions_bus</span>
                <span className="text-[16px] text-[#003622] dark:text-white font-bold">Naik Bus Kampus?</span>
              </div>
              <p className="text-[11px] text-[#404943] dark:text-[#99d3b2] leading-snug">
                Cek rute dan posisi bus mahasiswa USU secara real-time di LINUSKU!
              </p>
              <div className="w-full h-20 rounded-xl bg-[#134e35]/10 flex items-center justify-center">
                <div className="bg-white/95 px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-[#506600] animate-ping" />
                  <span className="text-[10px] text-[#003622] font-bold">Cek status armada di peta LINUSKU</span>
                </div>
              </div>
              <Link
                href="/linusku"
                className="w-full py-2.5 rounded-xl bg-[#ceeb7a] hover:bg-[#b5d263] text-[#161f00] text-[12px] font-bold text-center flex items-center justify-center gap-2 transition-transform hover:scale-[1.02]"
              >
                <span>Buka LINUSKU</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
