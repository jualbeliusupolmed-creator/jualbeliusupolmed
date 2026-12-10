"use client";

import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { rupiah } from "@/lib/fees";
import { buildSlug } from "@/lib/slug";
import { optimizeSupabaseImageUrl } from "@/lib/imageUrl";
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

const DEFAULT_COMMUNITY_LINKS = {
  instagramUrl: "https://www.instagram.com/jualbeliusupolmed",
  channelUrl: "/saluran",
  groupUrl: "https://chat.whatsapp.com/DQMZK2qSgq2D0WvH7BlBSA",
  globalChatUrl: "/chat?global=1",
};

function BrandInstagramIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7">
      <defs>
        <radialGradient id="kk-ig-grad" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="22" height="22" x="1" y="1" rx="6" fill="url(#kk-ig-grad)" />
      <rect width="12.5" height="12.5" x="5.75" y="5.75" rx="3.6" fill="none" stroke="#fff" strokeWidth="1.75" />
      <circle cx="12" cy="12" r="3.1" fill="none" stroke="#fff" strokeWidth="1.75" />
      <circle cx="15.8" cy="8.2" r="0.95" fill="#fff" />
    </svg>
  );
}

function BrandWhatsAppIcon({ fill = "#25D366" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="h-7 w-7">
      <path
        fill={fill}
        d="M16.004 2.667C8.64 2.667 2.67 8.636 2.67 16c0 2.352.616 4.648 1.787 6.672L2.667 29.333l6.832-1.792A13.27 13.27 0 0 0 16.004 29.333C23.368 29.333 29.337 23.364 29.337 16S23.368 2.667 16.004 2.667Z"
      />
      <path
        fill="#fff"
        d="M22.49 19.345c-.35-.175-2.067-1.02-2.388-1.136-.32-.117-.553-.175-.786.175s-.903 1.136-1.107 1.37c-.204.233-.408.262-.758.087-.35-.175-1.477-.544-2.813-1.736-1.04-.927-1.742-2.072-1.946-2.422-.204-.35-.022-.539.153-.713.158-.157.35-.408.525-.612.175-.204.233-.35.35-.583.117-.233.058-.437-.029-.612-.087-.175-.786-1.894-1.078-2.594-.284-.682-.573-.59-.786-.6-.204-.01-.437-.012-.67-.012s-.612.087-.933.437c-.32.35-1.224 1.195-1.224 2.914s1.253 3.38 1.428 3.613c.175.233 2.466 3.766 5.974 5.28.834.36 1.486.575 1.994.736.838.266 1.6.229 2.203.139.672-.1 2.067-.845 2.358-1.662.292-.816.292-1.515.204-1.661-.087-.146-.32-.233-.67-.408Z"
      />
    </svg>
  );
}

function BrandGlobalChatIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 28 28" className="h-7 w-7">
      <path
        fill="#ea580c"
        d="M5.5 4h12A4.5 4.5 0 0 1 22 8.5v6A4.5 4.5 0 0 1 17.5 19H10l-4.6 3.45A.75.75 0 0 1 4.2 21.85V18.8A4.5 4.5 0 0 1 1 14.5v-6A4.5 4.5 0 0 1 5.5 4Z"
      />
      <circle cx="8" cy="11.5" r="1.4" fill="#fff" />
      <circle cx="11.8" cy="11.5" r="1.4" fill="#fff" />
      <circle cx="15.6" cy="11.5" r="1.4" fill="#fff" />
      <path
        fill="#134e35"
        d="M23.5 10.5h.5a3 3 0 0 1 3 3v4.8a3 3 0 0 1-1.5 2.6v2.1a.6.6 0 0 1-.96.48L21.4 21.2h-5.9a3 3 0 0 1-2.83-2h5.33A5.5 5.5 0 0 0 23.5 13.7v-3.2Z"
      />
    </svg>
  );
}

function formatCondition(cond) {
  const c = String(cond || "").toLowerCase();
  if (c === "new" || c === "baru") return { label: "Baru", isNew: true };
  return { label: "Preloved", isNew: false };
}

function canUseSellerWa(item) {
  return Boolean(item && item.has_seller_wa !== false);
}

function getListingImage(item) {
  if (Array.isArray(item?.images) && item.images.length > 0 && item.images[0]) return item.images[0];
  if (item?.image_url) return item.image_url;
  return null;
}

export default function SuperAppHome({
  latestListings = [],
  initialTotalCount = null,
  initialPageSize = 36,
  initialPoBatches = [],
  promoBanner = {},
  promoSlides: customPromoSlides = null,
  communityLinks = {},
}) {
  const resolvedCommunity = {
    instagramUrl: communityLinks?.instagramUrl || DEFAULT_COMMUNITY_LINKS.instagramUrl,
    channelUrl: communityLinks?.channelUrl || DEFAULT_COMMUNITY_LINKS.channelUrl,
    groupUrl: communityLinks?.groupUrl || DEFAULT_COMMUNITY_LINKS.groupUrl,
    globalChatUrl: communityLinks?.globalChatUrl || DEFAULT_COMMUNITY_LINKS.globalChatUrl,
  };
  const mobileShortcuts = [
    {
      label: "Instagram",
      href: resolvedCommunity.instagramUrl,
      external: true,
      badge: "",
      badgeTone: "",
      renderIcon: () => <BrandInstagramIcon />,
    },
    {
      label: "Saluran WA",
      href: resolvedCommunity.channelUrl,
      external: resolvedCommunity.channelUrl.startsWith("http"),
      badge: "INFO",
      badgeTone: "bg-[#134e35] text-white",
      renderIcon: () => <BrandWhatsAppIcon fill="#25D366" />,
    },
    {
      label: "Grup WA",
      href: resolvedCommunity.groupUrl,
      external: resolvedCommunity.groupUrl.startsWith("http"),
      badge: "GRUP",
      badgeTone: "bg-[#128C7E] text-white",
      renderIcon: () => <BrandWhatsAppIcon fill="#128C7E" />,
    },
    {
      label: "Chat Umum",
      href: resolvedCommunity.globalChatUrl,
      external: false,
      badge: "LIVE",
      badgeTone: "bg-[#ea580c] text-white",
      renderIcon: () => <BrandGlobalChatIcon />,
    },
  ];
  const banner = {
    enabled: promoBanner?.enabled !== false,
    badge: promoBanner?.badge || "Open PO",
    title: promoBanner?.title || "Ikuti Open PO Terbaru!",
    subtitle: promoBanner?.subtitle || "Pesan bareng teman sejurusan, lebih hemat ongkir, praktis, dan terpercaya.",
    cta: promoBanner?.cta || "Lihat Open PO",
    href: promoBanner?.href || "/open-po",
    imageUrl: promoBanner?.imageUrl || "",
  };
  const promoSlides = useMemo(() => {
    const themeBg = (theme) => {
      if (theme === "emerald") return "bg-[#0a2e1f] border border-emerald-800 text-white";
      if (theme === "dark") return "bg-slate-900 border border-slate-700 text-white";
      if (theme === "amber") return "bg-amber-50 border border-amber-200 text-amber-950";
      return "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-ink)]";
    };

    if (Array.isArray(customPromoSlides)) {
      return customPromoSlides
        .filter((s) => s && s.enabled !== false)
        .map((s, idx) => ({
          key: s.id || `custom-${idx}`,
          badge: s.badge || "",
          title: s.title || "",
          subtitle: s.subtitle || "",
          cta: s.cta || "",
          href: s.href || "/",
          imageUrl: s.imageUrl || "",
          icon: "campaign",
          bg: themeBg(s.theme),
          darkText: s.theme === "emerald" || s.theme === "dark",
        }));
    }

    return [
      {
        key: "promo-main",
        badge: banner.badge,
        title: banner.title,
        subtitle: banner.subtitle,
        cta: banner.cta,
        href: banner.href,
        imageUrl: banner.imageUrl,
        icon: "campaign",
        bg: themeBg("default"),
        darkText: false,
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
        bg: themeBg("default"),
        darkText: false,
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
        bg: themeBg("default"),
        darkText: false,
      },
    ];
  }, [customPromoSlides, banner.badge, banner.title, banner.subtitle, banner.cta, banner.href, banner.imageUrl]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isSlidePaused, setIsSlidePaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const safeActiveSlide = promoSlides.length > 0 ? activeSlide % promoSlides.length : 0;
  const showBannerCarousel =
    Array.isArray(customPromoSlides) ? promoSlides.length > 0 : banner.enabled && promoSlides.length > 0;
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = (event) => setPrefersReducedMotion(event.matches);
    setPrefersReducedMotion(preference.matches);
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);
  useEffect(() => {
    if (
      !showBannerCarousel ||
      promoSlides.length <= 1 ||
      isSlidePaused ||
      prefersReducedMotion
    ) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % promoSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [showBannerCarousel, promoSlides.length, isSlidePaused, prefersReducedMotion]);
  const currentSlide = promoSlides[safeActiveSlide] || promoSlides[0] || { href: "/", title: "", subtitle: "", badge: "", cta: "", imageUrl: "", bg: "" };
  const { nama: sesiNama, profil } = useSesi();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [selectedCampus, setSelectedCampus] = useState("Semua");
  const [condNew, setCondNew] = useState(false);
  const [condUsed, setCondUsed] = useState(false);
  const [maxPrice, setMaxPrice] = useState(5000000);
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [favorites, setFavorites] = useState({});
  const [allListings, setAllListings] = useState(latestListings);
  const [browsePage, setBrowsePage] = useState(1);
  const [hasMore, setHasMore] = useState(() =>
    typeof initialTotalCount === "number"
      ? latestListings.length < initialTotalCount
      : latestListings.length >= initialPageSize
  );
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState("");
  const mobileSentinelRef = useRef(null);
  const desktopSentinelRef = useRef(null);

  useEffect(() => {
    setAllListings(latestListings);
    setBrowsePage(1);
    setHasMore(
      typeof initialTotalCount === "number"
        ? latestListings.length < initialTotalCount
        : latestListings.length >= initialPageSize
    );
    setLoadMoreError("");
  }, [latestListings, initialTotalCount, initialPageSize]);

  const router = useRouter();
  const [chattingId, setChattingId] = useState("");
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    try {
      const savedFav = JSON.parse(localStorage.getItem("kk_favorites") || "{}");
      if (savedFav && typeof savedFav === "object") setFavorites(savedFav);
    } catch {}
  }, []);

  const campusOptions = useMemo(() => {
    const set = new Set(["Semua"]);
    allListings.forEach((l) => {
      if (l.campus) set.add(l.campus);
    });
    return Array.from(set);
  }, [allListings]);

  const [sortBy, setSortBy] = useState("terkait");
  const [mobileCols, setMobileCols] = useState(2);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allListings.filter((item) => {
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
  }, [allListings, searchQuery, selectedCategory, selectedCampus, condNew, condUsed, maxPrice, sortBy]);

  const displayedListings = filteredListings.slice(0, visibleCount);

  const loadMoreListings = useCallback(async () => {
    const nextVisible = visibleCount + 24;
    if (visibleCount < filteredListings.length) {
      setVisibleCount(nextVisible);
    }
    if (!hasMore || loadingMore) return;
    if (visibleCount < filteredListings.length && nextVisible < filteredListings.length) {
      return;
    }

    setLoadingMore(true);
    setLoadMoreError("");
    const nextPage = browsePage + 1;
    try {
      const res = await fetch(`/api/listings/browse?page=${nextPage}&limit=36&sort=bumped`, {
        credentials: "same-origin",
      });
      if (!res.ok) throw new Error("Gagal memuat barang tambahan.");
      const data = await res.json();
      const incoming = Array.isArray(data?.listings) ? data.listings : [];
      setAllListings((prev) => {
        const seenIds = new Set(prev.map((item) => item.id));
        const merged = [...prev];
        for (const item of incoming) {
          if (item?.id && !seenIds.has(item.id)) {
            seenIds.add(item.id);
            merged.push(item);
          }
        }
        return merged;
      });
      setBrowsePage(nextPage);
      setHasMore(Boolean(data?.hasMore) && incoming.length > 0);
      setVisibleCount((c) => c + Math.max(24, incoming.length));
    } catch (err) {
      setLoadMoreError(err instanceof Error ? err.message : "Gagal memuat barang tambahan.");
    } finally {
      setLoadingMore(false);
    }
  }, [visibleCount, filteredListings.length, hasMore, loadingMore, browsePage]);

  useEffect(() => {
    if (!hasMore || loadingMore || loadMoreError) return undefined;
    if (typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMoreListings();
        }
      },
      { rootMargin: "320px" }
    );

    if (mobileSentinelRef.current) observer.observe(mobileSentinelRef.current);
    if (desktopSentinelRef.current) observer.observe(desktopSentinelRef.current);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, loadMoreError, loadMoreListings]);

  const toggleFav = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem("kk_favorites", JSON.stringify(next));
        window.dispatchEvent(new Event("favorites-changed"));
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

  const handleDirectChatClick = async (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    if (!item?.id || chattingId === item.id) return;
    setChattingId(item.id);
    try {
      const res = await fetch("/api/chat/marketplace/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: item.id,
          message: `Halo, saya tertarik dengan "${item.title || "barang ini"}" (${rupiah(item.price)}). Apakah masih tersedia?`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          toast.error("Silakan masuk terlebih dahulu untuk chat penjual.");
          router.push("/dashboard/login");
          return;
        }
        if (res.status === 409 && /universitas|profil|kampus|provinsi/i.test(data.error || "")) {
          toast.error(data.error || "Pilih universitas acuan di profil sebelum menghubungi penjual.", {
            duration: 6000,
            action: { label: "Atur Kampus", onClick: () => router.push("/dashboard?tab=profil") },
          });
          return;
        }
        throw new Error(data.error || "Gagal memulai obrolan.");
      }
      router.push(`/chat?room=${data.roomId}`);
    } catch (err) {
      toast.error(err?.message || "Gagal memulai obrolan.");
    } finally {
      setChattingId("");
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
      {/* ==================== MOBILE VIEW (< lg) — SHOPEE-STYLE CAMPUS MARKETPLACE ==================== */}
      <div className="lg:hidden max-w-lg mx-auto px-2.5 pb-28 space-y-2.5">
        {/* 1. Branded Emerald Search Strip (Shopee Top Search Pattern) */}
        <section className="-mx-2.5 bg-[#134e35] px-2.5 py-2.5 shadow-xs">
          <div className="flex items-center gap-1.5">
            <div className="flex-1 min-h-10 flex items-center bg-white dark:bg-slate-900 rounded-lg px-3 py-1.5 shadow-2xs">
              <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[18px] mr-1.5" aria-hidden="true">search</span>
              <input
                type="search"
                aria-label="Cari barang di Kampus Kita"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari barang, buku, laptop, Open PO..."
                className="w-full bg-transparent text-slate-900 dark:text-white text-[12px] focus-visible:outline-none placeholder:text-slate-500 dark:placeholder:text-slate-400"
              />
            </div>
            <Link
              href="/jual"
              className="flex items-center gap-1 min-h-10 px-3 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">add</span>
              <span className="text-[11px] font-bold">Jual</span>
            </Link>
            <Link
              href="/dicari"
              className="flex items-center min-h-10 px-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="text-[11px] font-bold">WTB</span>
            </Link>
          </div>
        </section>

        {/* 1b. Shortcut Komunitas 1 Baris (Full-Bleed Shopee Band + Ikon Brand Asli) */}
        {!searchQuery && (
          <section
            aria-label="Komunitas Kampus Kita"
            className="-mx-2.5 grid grid-cols-4 gap-1 bg-white dark:bg-[var(--bg-surface-1)] border-b border-black/[0.06] dark:border-white/10 px-2.5 py-3"
          >
            {mobileShortcuts.map((sc) => {
              const inner = (
                <>
                  <span className="relative flex h-11 w-11 items-center justify-center rounded-[14px] bg-white dark:bg-slate-900 border border-black/[0.08] dark:border-white/10 shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-transform group-active:scale-95">
                    {sc.renderIcon()}
                    {sc.badge ? (
                      <span
                        className={cn(
                          "absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full px-1.5 py-[1px] text-[7.5px] font-extrabold leading-none tracking-tight shadow-2xs",
                          sc.badgeTone
                        )}
                      >
                        {sc.badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-0.5 text-[10.5px] font-medium leading-tight text-slate-800 dark:text-slate-100 line-clamp-1">
                    {sc.label}
                  </span>
                </>
              );
              const cls =
                "flex flex-col items-center gap-1 text-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] rounded-lg py-0.5";
              return sc.external ? (
                <a key={sc.label} href={sc.href} target="_blank" rel="noopener noreferrer" className={cls}>
                  {inner}
                </a>
              ) : (
                <Link key={sc.label} href={sc.href} className={cls}>
                  {inner}
                </Link>
              );
            })}
          </section>
        )}

        {/* 1c. Horizontal Rail "TERBARU DI KAMPUS" (Full-Bleed Shopee Flash Sale Band) */}
        {!searchQuery && selectedCategory === "Semua" && allListings.length > 0 && (
          <section className="-mx-2.5 bg-white dark:bg-[var(--bg-surface-1)] border-y border-black/[0.06] dark:border-white/10 px-3 py-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#ea580c] text-white" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
                    <path d="M11.3 1.046A1 1 0 0 1 12 2v5h4a1 1 0 0 1 .82 1.573l-7 10A1 1 0 0 1 8 18v-5H4a1 1 0 0 1-.82-1.573l7-10a1 1 0 0 1 1.12-.381Z" />
                  </svg>
                </span>
                <h2 className="text-[13px] font-black italic tracking-tight text-[#ea580c] dark:text-orange-400 uppercase">
                  Terbaru di Kampus
                </h2>
              </div>
              <Link
                href="/jual-beli"
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-[#134e35]"
              >
                <span>Lihat Lainnya</span>
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">chevron_right</span>
              </Link>
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5 snap-x">
              {allListings.slice(0, 6).map((item) => {
                const rawImg = getListingImage(item);
                const img = rawImg ? optimizeSupabaseImageUrl(rawImg, { width: 240, quality: 70 }) : null;
                const cond = formatCondition(item.condition);
                const href = `/produk/${buildSlug(item.title, item.id)}`;
                return (
                  <Link
                    key={`rail-${item.id}`}
                    href={href}
                    className="w-[118px] shrink-0 snap-start rounded-md border border-black/[0.07] dark:border-white/10 bg-white dark:bg-slate-900 overflow-hidden"
                  >
                    <div className="relative aspect-square w-full bg-slate-100 dark:bg-slate-800">
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={img}
                          alt={item.title}
                          width={240}
                          height={240}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            if (rawImg && e.currentTarget.src !== rawImg) e.currentTarget.src = rawImg;
                          }}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[var(--text-subtle)]">
                          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">image</span>
                        </div>
                      )}
                      <span
                        className={cn(
                          "absolute top-0 left-0 rounded-br px-1.5 py-0.5 text-[8.5px] font-bold",
                          cond.isNew ? "bg-[#ea580c] text-white" : "bg-[#134e35] text-white"
                        )}
                      >
                        {cond.label}
                      </span>
                    </div>
                    <div className="p-1.5 space-y-0.5">
                      <p className="text-[12px] font-extrabold text-[#ea580c] dark:text-orange-400 truncate">
                        {rupiah(item.price)}
                      </p>
                      <p className="text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                        {item.campus || "Kampus"} · {item.views || 0} dilihat
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 2. Promo Banner Carousel */}
        {showBannerCarousel && (
          <section className="w-full relative">
            <Link
              href={currentSlide.href}
              className={
                currentSlide.imageUrl
                  ? "block w-full overflow-hidden rounded-[18px] border border-[var(--border-hairline)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  : `flex items-center justify-between gap-3 px-4 pt-3.5 ${promoSlides.length > 1 ? "pb-14" : "pb-3.5"} rounded-[18px] ${currentSlide.bg} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]`
              }
            >
              {currentSlide.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={currentSlide.imageUrl} alt={currentSlide.title} width={960} height={224} className="w-full h-28 object-cover block" />
              ) : (
                <div className="flex flex-col gap-1 min-w-0 pr-9">
                  {currentSlide.badge ? (
                    <span className="truncate px-2 py-0.5 rounded-full bg-[#134e35] text-white text-[9px] font-semibold uppercase w-fit">
                      {currentSlide.badge}
                    </span>
                  ) : null}
                  <span className="text-[12.5px] font-semibold leading-snug line-clamp-1">
                    {currentSlide.title}
                  </span>
                  {currentSlide.subtitle ? (
                    <span className={`text-[10.5px] line-clamp-2 leading-snug ${currentSlide.darkText ? "text-white/80" : "text-[var(--text-subtle)]"}`}>
                      {currentSlide.subtitle}
                    </span>
                  ) : null}
                </div>
              )}
            </Link>
            {promoSlides.length > 1 && (
              <button
                type="button"
                onClick={() => setIsSlidePaused((paused) => !paused)}
                disabled={prefersReducedMotion}
                aria-label={
                  prefersReducedMotion
                    ? "Putar otomatis dinonaktifkan sesuai preferensi gerakan"
                    : isSlidePaused
                      ? "Lanjutkan putar promo otomatis"
                      : "Jeda putar promo otomatis"
                }
                aria-pressed={isSlidePaused}
                className="absolute top-2.5 right-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-white/95 text-[#1d1d1f] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {prefersReducedMotion ? "motion_photos_off" : isSlidePaused ? "play_arrow" : "pause"}
                </span>
              </button>
            )}
            {promoSlides.length > 1 && (
              <div className="absolute bottom-2 right-3 flex items-center gap-1 z-10">
                {promoSlides.map((slide, idx) => (
                  <button
                    key={slide.key}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setActiveSlide(idx);
                    }}
                    aria-label={`Slide ${idx + 1}: ${slide.title}`}
                    className="min-h-11 min-w-11 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-full"
                  >
                    <span
                      className={cn(
                        "h-1.5 rounded-full transition-colors block",
                        idx === safeActiveSlide ? "w-4 bg-[#134e35] dark:bg-[#34d399]" : "w-1.5 bg-[#d2d2d7] dark:bg-white/30"
                      )}
                    />
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 3. Category Tabs (Clean Underline Style) */}
        <section className="w-full overflow-hidden border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.label;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => setSelectedCategory(cat.label)}
                  className={cn(
                    "min-h-11 flex items-center text-[11.5px] shrink-0 transition-colors border-b-2 whitespace-nowrap px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                    active
                      ? "border-[#1d1d1f] text-[#1d1d1f] dark:border-white dark:text-white font-semibold"
                      : "border-transparent text-[var(--text-subtle)] font-medium hover:text-[var(--text-ink)]"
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
              className="inline-flex items-center gap-1 min-h-11 px-3 py-1 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span className="material-symbols-outlined text-[14px] text-[#134e35] dark:text-[#34d399]" aria-hidden="true">tune</span>
              <span>Filter</span>
            </button>
            <select
              aria-label="Urutkan produk"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="min-h-11 font-semibold text-[var(--text-ink)] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-1 rounded-full text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] cursor-pointer"
            >
              <option value="terkait">Terkait</option>
              <option value="terbaru">Terbaru</option>
              <option value="terlaris">Terlaris</option>
              <option value="price_asc">Termurah</option>
              <option value="price_desc">Termahal</option>
            </select>
          </div>
          <div className="flex items-center gap-0.5 bg-[var(--bg-surface-1)] p-0.5 rounded-full border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setMobileCols(2)}
              aria-label="Tampilan 2 Kolom"
              className={cn(
                "w-11 h-11 flex items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                mobileCols === 2 ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]" : "text-[var(--text-subtle)]"
              )}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">grid_view</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileCols(3)}
              aria-label="Tampilan 3 Kolom"
              className={cn(
                "w-11 h-11 flex items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                mobileCols === 3 ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]" : "text-[var(--text-subtle)]"
              )}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">view_comfy</span>
            </button>
          </div>
        </div>

        {showMobileFilter && (
          <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-3 border border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#134e35] dark:text-[#34d399]">Filter Kampus &amp; Kondisi</span>
              <button type="button" onClick={resetFilters} className="min-h-11 px-2 text-[11px] font-semibold text-[#134e35] dark:text-[#34d399] hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]">
                Reset
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                aria-label="Pilih lokasi kampus"
                value={selectedCampus}
                onChange={(e) => setSelectedCampus(e.target.value)}
                className="min-h-11 bg-[var(--bg-surface-2)] text-[var(--text-ink)] text-[11px] rounded-full px-3 py-1 border border-[var(--border-hairline)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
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
                    "flex-1 min-h-11 py-1 rounded-full text-[11px] font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                    condNew ? "bg-[#1d1d1f] text-white border-[#1d1d1f] dark:bg-white dark:text-[#1d1d1f] dark:border-white" : "bg-[var(--bg-surface-2)] text-[var(--text-ink)] border-[var(--border-hairline)]"
                  )}
                >
                  Baru
                </button>
                <button
                  type="button"
                  onClick={() => setCondUsed((v) => !v)}
                  className={cn(
                    "flex-1 min-h-11 py-1 rounded-full text-[11px] font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                    condUsed ? "bg-[#1d1d1f] text-white border-[#1d1d1f] dark:bg-white dark:text-[#1d1d1f] dark:border-white" : "bg-[var(--bg-surface-2)] text-[var(--text-ink)] border-[var(--border-hairline)]"
                  )}
                >
                  Preloved
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. Product Catalog Grid (Apple Gallery Cards) */}
        {displayedListings.length === 0 ? (
          <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-6 text-center border border-[var(--border-hairline)] space-y-1.5">
            <span className="material-symbols-outlined text-[30px] text-[var(--text-subtle)]" aria-hidden="true">inventory_2</span>
            <p className="text-xs font-semibold text-[var(--text-ink)]">Belum ada produk yang cocok</p>
            <button type="button" onClick={resetFilters} className="min-h-11 px-3 inline-flex items-center justify-center text-[11px] font-semibold text-[#134e35] dark:text-[#34d399] underline rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]">
              Reset Pencarian
            </button>
          </div>
        ) : (
          <section className={cn("grid w-full", mobileCols === 3 ? "grid-cols-3 gap-1.5" : "grid-cols-2 gap-2.5")}>
            {displayedListings.map((item, idx) => {
              const rawImg = getListingImage(item);
              const img = rawImg ? optimizeSupabaseImageUrl(rawImg, { width: 360, quality: 70 }) : null;
              const cond = formatCondition(item.condition);
              const href = `/produk/${buildSlug(item.title, item.id)}`;
              const isThreeCol = mobileCols === 3;
              const waEnabled = canUseSellerWa(item);
              const isPriorityImg = idx < 2;

              return (
                <article
                  key={item.id}
                  className={cn(
                    "bg-white dark:bg-[var(--bg-surface-1)] flex flex-col justify-between border border-black/[0.07] dark:border-white/10 overflow-hidden transition-colors hover:border-[var(--border-strong)]",
                    isThreeCol ? "rounded-md" : "rounded-lg"
                  )}
                >
                  <div>
                    <div className="relative w-full aspect-square overflow-hidden bg-[var(--bg-surface-2)]">
                      <Link href={href} aria-label={item.title || "Lihat produk"} className="block w-full h-full">
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={img}
                            alt={item.title}
                            width={400}
                            height={400}
                            loading={isPriorityImg ? "eager" : "lazy"}
                            fetchPriority={idx < 2 ? "high" : undefined}
                            decoding="async"
                            onError={(e) => {
                              if (rawImg && e.currentTarget.src !== rawImg) {
                                e.currentTarget.src = rawImg;
                              }
                            }}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[var(--text-subtle)]">
                            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">image</span>
                          </div>
                        )}
                      </Link>
                      <span
                        className={cn(
                          "pointer-events-none absolute top-1.5 left-1.5 font-semibold",
                          isThreeCol ? "text-[8px] px-1.5 py-0.5 rounded-full" : "text-[9px] px-2 py-0.5 rounded-full",
                          cond.isNew ? "bg-[#1d1d1f]/85 text-white" : "bg-white/90 text-[#1d1d1f]"
                        )}
                      >
                        {cond.label}
                      </span>
                      <div className={cn("absolute flex items-center gap-1", isThreeCol ? "top-1.5 right-1.5" : "top-1.5 right-1.5")}>
                        {!isThreeCol && (
                          <button
                            type="button"
                            onClick={(e) => toggleFav(e, item.id)}
                            aria-label="Favorit"
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/95 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                          >
                            <span
                              className={cn(
                                "material-symbols-outlined text-[14px] transition-colors",
                                favorites[item.id] ? "text-[#ba1a1a] material-symbols-fill" : "text-[#1d1d1f] hover:text-[#ba1a1a]"
                              )}
                              aria-hidden="true"
                            >
                              favorite
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleAddCart(e, item)}
                          aria-label="Tambah ke keranjang"
                          className={cn(
                            "flex items-center justify-center rounded-full bg-white/95 text-[#1d1d1f] shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                            isThreeCol ? "h-6 w-6" : "h-7 w-7"
                          )}
                        >
                          <span className={cn("material-symbols-outlined", isThreeCol ? "text-[12px]" : "text-[14px]")} aria-hidden="true">
                            shopping_cart
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className={cn(isThreeCol ? "p-1.5 pb-1 space-y-0.5" : "p-2 pb-1.5 space-y-1")}>
                      <Link href={href} className="block hover:underline">
                        <h3 className={cn("text-[var(--text-ink)] leading-snug font-medium", isThreeCol ? "text-[10.5px] line-clamp-2 min-h-[27px]" : "text-[11.5px] line-clamp-2 min-h-[32px]")}>
                          {cond.isNew && !isThreeCol && (
                            <span className="mr-1 inline-block rounded bg-[#ea580c] px-1 py-0.2 text-[9px] font-bold text-white align-middle">
                              Baru
                            </span>
                          )}
                          {item.title}
                        </h3>
                      </Link>
                      <div className="flex items-baseline justify-between gap-1">
                        <div className={cn("text-[#ea580c] dark:text-orange-400 font-extrabold leading-tight", isThreeCol ? "text-[11.5px]" : "text-[14px]")}>
                          {rupiah(item.price)}
                        </div>
                        {!isThreeCol && Number(item.views || 0) > 0 && (
                          <span className="text-[9.5px] text-[var(--text-subtle)] shrink-0">
                            {item.views} dilihat
                          </span>
                        )}
                      </div>
                      {!isThreeCol && (
                        <div className="flex items-center gap-1 text-[var(--text-subtle)] text-[10px]">
                          <span className="material-symbols-outlined text-[11px] shrink-0" aria-hidden="true">location_on</span>
                          <span className="truncate">{item.campus || "Kampus"}{item.area ? ` · ${item.area}` : ""}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {isThreeCol ? (
                    <div className="px-1.5 pb-1.5 pt-1 border-t border-[var(--border-hairline)]">
                      {waEnabled ? (
                        <button
                          type="button"
                          onClick={(e) => handleWaClick(e, item)}
                          className="flex h-7 w-full items-center justify-center gap-1 rounded-full bg-[#15803d] hover:bg-[#166534] text-white text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35]"
                        >
                          <Icon.WhatsApp className="w-2.5 h-2.5 shrink-0" />
                          <span>WA</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={chattingId === item.id}
                          onClick={(e) => handleDirectChatClick(e, item)}
                          className="flex h-7 w-full items-center justify-center gap-1 rounded-full bg-emerald-50 text-[#134e35] border border-emerald-200 hover:bg-emerald-100 text-[10px] font-semibold transition-colors disabled:opacity-60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                        >
                          <Icon.MessageCircle className="w-2.5 h-2.5 shrink-0" />
                          <span>{chattingId === item.id ? "..." : "Chat"}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 border-t border-[var(--border-hairline)] px-2 py-1.5">
                      <Link
                        href={href}
                        aria-label={`Lihat detail ${item.title}`}
                        className="flex h-8 items-center justify-center rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] text-[10.5px] font-semibold hover:bg-[var(--bg-surface-3)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      >
                        <span>Detail</span>
                      </Link>
                      {waEnabled ? (
                        <button
                          type="button"
                          onClick={(e) => handleWaClick(e, item)}
                          className="flex h-8 items-center justify-center gap-1 rounded-full bg-[#15803d] hover:bg-[#166534] text-white text-[10.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        >
                          <Icon.WhatsApp className="w-3 h-3 shrink-0" />
                          <span>WA</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={chattingId === item.id}
                          onClick={(e) => handleDirectChatClick(e, item)}
                          className="flex h-8 items-center justify-center gap-1 rounded-full bg-emerald-50 text-[#134e35] border border-emerald-200 hover:bg-emerald-100 text-[10.5px] font-semibold transition-colors disabled:opacity-60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                        >
                          <Icon.MessageCircle className="w-3 h-3 shrink-0" />
                          <span>{chattingId === item.id ? "..." : "Chat"}</span>
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}

        {(filteredListings.length > visibleCount || hasMore || loadingMore || loadMoreError) && (
          <div ref={mobileSentinelRef} className="pt-2 flex flex-col items-center gap-2">
            {loadMoreError && (
              <p className="text-[11px] font-medium text-[#ba1a1a]">{loadMoreError}</p>
            )}
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => void loadMoreListings()}
              className="min-h-11 px-5 py-2 rounded-full bg-[var(--bg-canvas)] border border-[#d2d2d7] text-[11px] font-semibold text-[#1d1d1f] hover:border-[#134e35] hover:text-[#134e35] dark:border-[#38383d] dark:text-white dark:hover:border-[#34d399] dark:hover:text-[#34d399] transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              {loadingMore ? "Memuat barang..." : loadMoreError ? "Coba Lagi" : "Muat Lebih Banyak"}
            </button>
          </div>
        )}
      </div>

      {/* ==================== DESKTOP VIEW (lg+) — APPLE GALLERY LAYOUT ==================== */}
      <div className="hidden lg:block max-w-[1440px] mx-auto px-3 xl:px-5 w-full pt-3 pb-12">
        <div className="flex items-start gap-3.5">
          {/* SIDEBAR KIRI SLIM (Greeting, Kategori & Filter) */}
          <aside className="w-[190px] xl:w-[205px] shrink-0 flex flex-col gap-2.5 sticky top-14">
            <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-3 flex items-center gap-2.5 relative overflow-hidden border border-[var(--border-hairline)]">
              <div className="relative flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-[#134e35] text-white flex items-center justify-center text-xs font-bold">
                  {greetingName.charAt(0).toUpperCase()}
                </div>
              </div>
              <div className="flex flex-col min-w-0">
                <h1 className="text-[13px] font-semibold text-[var(--text-ink)] leading-tight truncate">
                  Halo, {greetingName}!
                </h1>
                <p className="text-[10px] text-[var(--text-subtle)] truncate">
                  Marketplace Kampus
                </p>
              </div>
            </div>

            <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-3 border border-[var(--border-hairline)]">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[16px]" aria-hidden="true">grid_view</span>
                <h2 className="text-[13px] font-semibold text-[var(--text-ink)] tracking-tight">Kategori</h2>
              </div>
              <nav aria-label="Kategori Produk" className="flex flex-col gap-0.5">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.label;
                  return (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() => setSelectedCategory(cat.label)}
                      className={cn(
                        "group flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                        active
                          ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] font-semibold text-[12px]"
                          : "text-[var(--text-subtle)] text-[12px] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                      )}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            "material-symbols-outlined text-[16px] shrink-0",
                            active ? "text-white dark:text-[#1d1d1f]" : "text-[var(--text-subtle)] group-hover:text-[var(--text-ink)]"
                          )}
                          aria-hidden="true"
                        >
                          {cat.icon}
                        </span>
                        <span className="truncate">{cat.label}</span>
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-3 border border-[var(--border-hairline)]">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[16px]" aria-hidden="true">tune</span>
                  <h2 className="text-[13px] font-semibold text-[var(--text-ink)] tracking-tight">Filter</h2>
                </div>
                <button type="button" onClick={resetFilters} className="text-[10.5px] font-semibold text-[#134e35] dark:text-[#34d399] hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]">
                  Reset
                </button>
              </div>

              <div className="mb-3">
                <label htmlFor="desktop-campus-filter" className="block text-[10.5px] font-semibold text-[var(--text-subtle)] mb-1">
                  Lokasi Kampus
                </label>
                <div className="relative">
                  <select
                    id="desktop-campus-filter"
                    value={selectedCampus}
                    onChange={(e) => setSelectedCampus(e.target.value)}
                    className="w-full appearance-none bg-[var(--bg-surface-2)] py-1.5 pl-2.5 pr-7 rounded-lg text-[11.5px] text-[var(--text-ink)] border border-[var(--border-hairline)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] cursor-pointer"
                  >
                    {campusOptions.map((c) => (
                      <option key={c} value={c}>{c === "Semua" ? "Semua Kampus" : c}</option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-subtle)] text-[16px]" aria-hidden="true">
                    expand_more
                  </span>
                </div>
              </div>

              <div className="mb-3">
                <span className="block text-[10.5px] font-semibold text-[var(--text-subtle)] mb-1.5">Kondisi</span>
                <div className="flex flex-col gap-2">
                  <label className="flex min-h-7 items-center gap-2.5 cursor-pointer py-0.5">
                    <input
                      type="checkbox"
                      checked={condNew}
                      onChange={(e) => setCondNew(e.target.checked)}
                      className="w-5 h-5 rounded text-[var(--text-ink)] focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] accent-[#134e35] dark:accent-[#34d399]"
                    />
                    <span className="text-[11.5px] text-[var(--text-ink)]">Baru</span>
                  </label>
                  <label className="flex min-h-7 items-center gap-2.5 cursor-pointer py-0.5">
                    <input
                      type="checkbox"
                      checked={condUsed}
                      onChange={(e) => setCondUsed(e.target.checked)}
                      className="w-5 h-5 rounded text-[var(--text-ink)] focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] accent-[#134e35] dark:accent-[#34d399]"
                    />
                    <span className="text-[11.5px] text-[var(--text-ink)]">Bekas (Preloved)</span>
                  </label>
                </div>
              </div>

              <div className="mb-3">
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="desktop-max-price" className="text-[10.5px] font-semibold text-[var(--text-subtle)]">Maks. Harga</label>
                  <span className="text-[10px] text-[#134e35] dark:text-[#34d399] font-semibold">
                    {maxPrice >= 5000000 ? "5 Juta+" : rupiah(maxPrice)}
                  </span>
                </div>
                <input
                  id="desktop-max-price"
                  type="range"
                  min="0"
                  max="5000000"
                  step="50000"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-[#134e35] dark:accent-[#34d399] bg-[var(--bg-surface-3)] h-1 rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                />
              </div>

              <button
                type="button"
                onClick={resetFilters}
                className="w-full py-2 border border-[#d2d2d7] bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed] dark:border-[#38383d] dark:bg-[#272729] dark:text-white text-[11.5px] font-semibold rounded-full transition-colors flex items-center justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">refresh</span>
                Reset Filter
              </button>
            </div>
          </aside>

          {/* KONTEN TENGAH UTAMA (Lebar Maksimal untuk Katalog Jualan) */}
          <section className="flex-1 flex flex-col gap-3 min-w-0">
            {/* Banner Iklan / Promo Carousel */}
            {showBannerCarousel && (
              <div className="relative group">
                {currentSlide.imageUrl ? (
                  <Link
                    href={currentSlide.href}
                    className="w-full block overflow-hidden rounded-[18px] border border-[var(--border-hairline)] hover:opacity-95 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={currentSlide.imageUrl} alt={currentSlide.title} width={1200} height={144} className="w-full h-36 object-cover block" />
                  </Link>
                ) : (
                  <div className={`w-full relative overflow-hidden ${currentSlide.bg} rounded-[18px] px-5 pt-4 ${promoSlides.length > 1 ? "pb-14" : "pb-4"} flex items-center justify-between gap-4`}>
                    <div className="flex flex-col gap-1.5 z-10 max-w-md">
                      {currentSlide.badge ? (
                        <div className="inline-flex max-w-[calc(100%-5.5rem)] items-center gap-1 truncate px-2.5 py-0.5 rounded-full bg-[#134e35] text-white text-[10px] font-semibold w-fit">
                          <span className="material-symbols-outlined text-[12px]" aria-hidden="true">{currentSlide.icon}</span>
                          {currentSlide.badge}
                        </div>
                      ) : null}
                      <h2 className="text-[16px] font-semibold tracking-[-0.02em] leading-snug">{currentSlide.title}</h2>
                      {currentSlide.subtitle ? (
                        <p className={`text-[11.5px] leading-snug line-clamp-2 ${currentSlide.darkText ? "text-white/80" : "text-[var(--text-subtle)]"}`}>
                          {currentSlide.subtitle}
                        </p>
                      ) : null}
                      {currentSlide.cta ? (
                        <div className="pt-1">
                          <Link
                            href={currentSlide.href}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                          >
                            <span>{currentSlide.cta}</span>
                          </Link>
                        </div>
                      ) : null}
                    </div>
                    <div className="hidden sm:flex items-center justify-center z-10 shrink-0 pr-6">
                      <div className="w-14 h-14 rounded-[14px] bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] flex items-center justify-center text-[#134e35] dark:text-[#34d399]">
                        <span className="material-symbols-outlined text-[28px]" aria-hidden="true">{currentSlide.icon}</span>
                      </div>
                    </div>
                  </div>
                )}
                {promoSlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsSlidePaused((paused) => !paused)}
                      disabled={prefersReducedMotion}
                      aria-label={
                        prefersReducedMotion
                          ? "Putar otomatis dinonaktifkan sesuai preferensi gerakan"
                          : isSlidePaused
                            ? "Lanjutkan putar promo otomatis"
                            : "Jeda putar promo otomatis"
                      }
                      aria-pressed={isSlidePaused}
                      className="absolute top-2 right-2 z-20 flex min-h-11 items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-white/95 px-2.5 text-[10px] font-semibold text-[#1d1d1f] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        {prefersReducedMotion ? "motion_photos_off" : isSlidePaused ? "play_arrow" : "pause"}
                      </span>
                      {prefersReducedMotion ? "Gerak mati" : isSlidePaused ? "Putar" : "Jeda"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev - 1 + promoSlides.length) % promoSlides.length)}
                      aria-label="Banner sebelumnya"
                      className="absolute left-2 top-1/2 -translate-y-1/2 min-h-11 min-w-11 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#1d1d1f] border border-[#e0e0e0] flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] transition-opacity z-20"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % promoSlides.length)}
                      aria-label="Banner berikutnya"
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-h-11 min-w-11 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#1d1d1f] border border-[#e0e0e0] flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] transition-opacity z-20"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
                    </button>
                    <div className="absolute bottom-1 right-4 flex items-center gap-0.5 z-20">
                      {promoSlides.map((slide, idx) => (
                        <button
                          key={slide.key}
                          type="button"
                          onClick={() => setActiveSlide(idx)}
                          aria-label={`Slide ${idx + 1}: ${slide.title}`}
                          className="min-h-11 min-w-11 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-full"
                        >
                          <span
                            className={cn(
                              "h-1.5 rounded-full transition-colors block",
                              idx === safeActiveSlide ? "w-4 bg-[#134e35] dark:bg-[#34d399]" : "w-1.5 bg-[#d2d2d7] hover:bg-[#a1a1a6]"
                            )}
                          />
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Section: Produk Terbaru (Dense E-Commerce Sort Bar + 5-6 Col Grid) */}
            <div className="flex flex-col gap-2.5">
              <div className="bg-[var(--bg-surface-1)] px-3 py-2 rounded-[18px] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-subtle)]">
                  <span className="font-semibold text-[var(--text-ink)] mr-1">Urutkan:</span>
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
                        "px-3 py-1 rounded-full text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                        sortBy === tab.key
                          ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] font-semibold"
                          : "bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] text-[var(--text-ink)] font-medium"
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
                      className="appearance-none bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] text-[var(--text-ink)] px-3 py-1 pr-6 rounded-full text-[11px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    >
                      <option value="default">Harga: Rekomendasi</option>
                      <option value="price_asc">Harga: Rendah ke Tinggi</option>
                      <option value="price_desc">Harga: Tinggi ke Rendah</option>
                    </select>
                    <span className="material-symbols-outlined text-[15px] text-[var(--text-subtle)] absolute right-1.5 pointer-events-none" aria-hidden="true">
                      expand_more
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] font-semibold">
                    {filteredListings.length} Barang
                  </span>
                  <Link
                    href="/jual"
                    className="inline-flex items-center gap-1 px-3 py-1 bg-[#134e35] hover:bg-[#0b3826] text-white rounded-full font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">add</span>
                    <span>Jual</span>
                  </Link>
                  <Link
                    href="/dicari"
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#d2d2d7] text-[#1d1d1f] hover:border-[#134e35] hover:text-[#134e35] dark:border-[#38383d] dark:text-white dark:hover:border-[#34d399] dark:hover:text-[#34d399] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span>WTB</span>
                  </Link>
                  <Link href="/jual-beli" className="font-semibold text-[#134e35] dark:text-[#34d399] hover:underline flex items-center gap-0.5 pl-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]">
                    <span>Semua</span>
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">chevron_right</span>
                  </Link>
                </div>
              </div>

              {displayedListings.length === 0 ? (
                <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-10 text-center">
                  <p className="text-sm font-semibold text-[var(--text-ink)]">Tidak ada barang yang cocok dengan filter.</p>
                  <button type="button" onClick={resetFilters} className="mt-2 text-xs font-semibold text-[#134e35] dark:text-[#34d399] underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]">
                    Reset Filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2.5">
                  {displayedListings.map((item, idx) => {
                    const rawImg = getListingImage(item);
                    const img = rawImg ? optimizeSupabaseImageUrl(rawImg, { width: 360, quality: 70 }) : null;
                    const cond = formatCondition(item.condition);
                    const href = `/produk/${buildSlug(item.title, item.id)}`;
                    const isFav = !!favorites[item.id];
                    const isPriorityImg = idx < 2;

                    return (
                      <article
                        key={item.id}
                        className="bg-[var(--bg-surface-1)] rounded-[18px] overflow-hidden flex flex-col justify-between border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors group"
                      >
                        <div>
                          <div className="relative aspect-square w-full overflow-hidden bg-[var(--bg-surface-2)]">
                            <Link href={href} aria-label={item.title || "Lihat produk"} className="block w-full h-full">
                              {img ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={img}
                                  alt={item.title}
                                  width={400}
                                  height={400}
                                  loading={isPriorityImg ? "eager" : "lazy"}
                                  fetchPriority={idx < 2 ? "high" : undefined}
                                  decoding="async"
                                  onError={(e) => {
                                    if (rawImg && e.currentTarget.src !== rawImg) {
                                      e.currentTarget.src = rawImg;
                                    }
                                  }}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[var(--text-subtle)]">
                                  <span className="material-symbols-outlined text-[32px]" aria-hidden="true">image</span>
                                </div>
                              )}
                            </Link>
                            <span
                              className={cn(
                                "pointer-events-none absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[9.5px] font-semibold",
                                cond.isNew
                                  ? "bg-[#1d1d1f]/85 text-white"
                                  : "bg-white/90 text-[#1d1d1f]"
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
                                  "w-7 h-7 rounded-full bg-white/95 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                                  isFav ? "text-[#ba1a1a]" : "text-[#1d1d1f] hover:text-[#ba1a1a]"
                                )}
                              >
                                <span className={cn("material-symbols-outlined text-[14px]", isFav && "material-symbols-fill")} aria-hidden="true">
                                  favorite
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleAddCart(e, item)}
                                aria-label="Tambah ke keranjang"
                                className="w-7 h-7 rounded-full bg-white/95 text-[#1d1d1f] hover:bg-[#134e35] hover:text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                              >
                                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                  shopping_cart
                                </span>
                              </button>
                            </div>
                          </div>
                          <div className="p-2.5 pb-1">
                            <Link href={href} className="block hover:underline">
                              <h3 className="text-[12.5px] text-[var(--text-ink)] font-medium leading-snug line-clamp-2 min-h-[34px]">
                                {item.title}
                              </h3>
                            </Link>
                            <p className="text-[14px] text-[#ea580c] dark:text-orange-400 font-extrabold mt-0.5">
                              {rupiah(item.price)}
                            </p>
                          </div>
                        </div>
                        <div className="px-2.5 pb-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-[var(--text-subtle)] text-[10.5px]">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="material-symbols-outlined text-[12px] text-[var(--text-subtle)] flex-shrink-0" aria-hidden="true">storefront</span>
                              <span className="truncate">{item.seller_name || "Mahasiswa"}</span>
                            </div>
                            <span className="text-[10px] text-[var(--text-subtle)] flex-shrink-0 truncate max-w-[70px]">
                              {item.area || item.campus || "Kampus"}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1 pt-1 border-t border-[var(--border-hairline)]">
                            <Link
                              href={href}
                              aria-label={`Lihat detail ${item.title}`}
                              className="py-1.5 px-2 rounded-full bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] text-[var(--text-ink)] text-[10.5px] font-semibold flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                            >
                              <span>Detail</span>
                            </Link>
                            {canUseSellerWa(item) ? (
                              <button
                                type="button"
                                onClick={(e) => handleWaClick(e, item)}
                                className="py-1.5 px-2 rounded-full bg-[#15803d] hover:bg-[#166534] text-white text-[10.5px] font-semibold flex items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                              >
                                <Icon.WhatsApp className="w-3 h-3 shrink-0" />
                                <span>WA</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={chattingId === item.id}
                                onClick={(e) => handleDirectChatClick(e, item)}
                                className="py-1.5 px-2 rounded-full bg-emerald-50 text-[#134e35] border border-emerald-200 hover:bg-emerald-100 text-[10.5px] font-semibold flex items-center justify-center gap-1 transition-colors disabled:opacity-60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                              >
                                <Icon.MessageCircle className="w-3 h-3 shrink-0" />
                                <span>{chattingId === item.id ? "..." : "Chat"}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {(filteredListings.length > visibleCount || hasMore || loadingMore || loadMoreError) && (
                <div ref={desktopSentinelRef} className="pt-3 flex flex-col items-center gap-2">
                  {loadMoreError && (
                    <p className="text-xs font-medium text-[#ba1a1a]">{loadMoreError}</p>
                  )}
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void loadMoreListings()}
                    className="px-6 py-2 rounded-full bg-[var(--bg-canvas)] border border-[#d2d2d7] text-xs font-semibold text-[#1d1d1f] hover:border-[#134e35] hover:text-[#134e35] dark:border-[#38383d] dark:text-white dark:hover:border-[#34d399] dark:hover:text-[#34d399] transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    {loadingMore ? "Memuat barang..." : loadMoreError ? "Coba Lagi" : "Muat Lebih Banyak Barang"}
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
