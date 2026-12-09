"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { useSesi } from "@/components/SesiProvider";
import { cn } from "@/lib/utils";
import { getCartItems } from "@/lib/cart";
import { fetchCampusesCached } from "@/lib/cachedKampus";
import { KampusKitaMark } from "@/components/KampusKitaLogo";
import { terapkanTema } from "@/lib/tampilan";
import { buildSlug } from "@/lib/slug";
import { rupiah } from "@/lib/fees";

const OTPModal = dynamic(() => import("@/components/OTPModal"), { ssr: false });
const NotificationCenter = dynamic(() => import("@/components/NotificationCenter"), { ssr: false });
const QuickSearchSheet = dynamic(() => import("@/components/QuickSearchSheet"), { ssr: false });

const NAV_ITEMS = [
  {
    key: "jual-beli",
    label: "Jual Beli",
    href: "/",
    icon: "shopping_bag",
    match: ["/", "/jual-beli", "/produk", "/jual", "/jasa", "/dicari", "/toko", "/penjual", "/keranjang", "/favorit", "/edit", "/swap"],
  },
  {
    key: "open-po",
    label: "Open PO",
    href: "/open-po",
    icon: "inventory_2",
    match: ["/open-po"],
  },
  {
    key: "linusku",
    label: "LINUSKU",
    href: "/linusku",
    icon: "directions_bus",
    match: ["/linusku"],
  },
  {
    key: "chat",
    label: "Chat",
    href: "/chat",
    icon: "forum",
    match: ["/chat"],
  },
  {
    key: "berita",
    label: "Berita",
    href: "/blog",
    icon: "newspaper",
    match: ["/blog"],
  },
  {
    key: "jelajahi",
    label: "Jelajahi",
    href: "/jelajahi",
    icon: "explore",
    match: ["/jelajahi", "/portofolio", "/menfess", "/mading", "/organisasi", "/oprec", "/faq", "/teman", "/cari-teman", "/sosial", "/panduan-aman"],
  },
];

function getActiveNav(pathname) {
  if (!pathname || pathname === "/") return NAV_ITEMS[0];
  for (const item of NAV_ITEMS) {
    if (item.key === "jual-beli") {
      if (item.match.some((p) => p !== "/" && pathname.startsWith(p))) return item;
    } else if (item.match.some((p) => pathname.startsWith(p))) {
      return item;
    }
  }
  return NAV_ITEMS[0];
}

function getMobileHeaderMeta(pathname) {
  if (pathname?.startsWith("/open-po")) return { title: "Open PO", icon: "receipt_long" };
  if (pathname?.startsWith("/linusku")) return { title: "LINUSKU", icon: "directions_bus", subtitle: "Layanan transportasi kampus USU" };
  if (pathname?.startsWith("/chat")) return { title: "Obrolan", icon: "forum" };
  if (pathname?.startsWith("/mading") || pathname?.startsWith("/blog")) return { title: "Kampus Kita", icon: "newspaper" };
  if (pathname?.startsWith("/jelajahi") || pathname?.startsWith("/organisasi") || pathname?.startsWith("/oprec") || pathname?.startsWith("/faq")) {
    return { title: "Jelajahi", icon: "explore" };
  }
  if (pathname?.startsWith("/dashboard")) return { title: "Dashboard Saya", icon: "person", subtitle: "Kelola aktivitas Kampus Kita" };
  if (pathname === "/jual" || pathname?.startsWith("/jual/")) return { title: "Jual Barang", icon: "add_box" };
  return { title: "Jual Beli", icon: "school" };
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { wa: sesiWa, nama: sesiNama, keluar, profil, segarkan } = useSesi();
  const [selectedCampus, setSelectedCampus] = useState("Universitas Sumatera Utara");
  const [unreadChat, setUnreadChat] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [favCount, setFavCount] = useState(0);
  const [notifTerbuka, setNotifTerbuka] = useState(false);
  const [cariTerbuka, setCariTerbuka] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [quickResults, setQuickResults] = useState({ listings: [], openPo: [], mading: [] });
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const userMenuRef = useRef(null);
  const desktopSearchRef = useRef(null);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
    const onTheme = (e) => {
      setIsDark(e.detail?.dark ?? document.documentElement.classList.contains("dark"));
    };
    window.addEventListener("theme:change", onTheme);
    return () => window.removeEventListener("theme:change", onTheme);
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    terapkanTema(nextDark ? "gelap" : "terang");
  };

  const activeNav = getActiveNav(pathname);
  const mobileMeta = getMobileHeaderMeta(pathname);

  useEffect(() => {
    const updateCartCount = () => setCartCount(getCartItems().length);
    const updateFavCount = () => {
      try {
        const raw = JSON.parse(localStorage.getItem("kk_favorites") || "{}");
        setFavCount(Object.keys(raw).filter((k) => raw[k]).length);
      } catch {
        setFavCount(0);
      }
    };
    updateCartCount();
    updateFavCount();
    window.addEventListener("cart-changed", updateCartCount);
    window.addEventListener("favorites-changed", updateFavCount);
    window.addEventListener("storage", updateCartCount);
    window.addEventListener("storage", updateFavCount);
    return () => {
      window.removeEventListener("cart-changed", updateCartCount);
      window.removeEventListener("favorites-changed", updateFavCount);
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("storage", updateFavCount);
    };
  }, []);

  useEffect(() => {
    fetchCampusesCached()
      .then((data) => {
        if (Array.isArray(data?.campuses)) {
          const saved = localStorage.getItem("preferred_campus");
          if (saved && saved !== "Semua") {
            const matched = data.campuses.find((c) => c.shortName === saved);
            if (matched?.name) setSelectedCampus(matched.name);
            else setSelectedCampus(saved);
          }
        }
      })
      .catch(() => {});

    const onChatUnread = (e) => setUnreadChat(e.detail?.count ?? 0);
    window.addEventListener("chat:unread", onChatUnread);

    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
      if (desktopSearchRef.current && !desktopSearchRef.current.contains(e.target)) {
        setQuickOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("chat:unread", onChatUnread);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (profil?.campus) {
      setSelectedCampus(profil.campus === "USU" ? "Universitas Sumatera Utara" : profil.campus);
    }
  }, [profil]);

  useEffect(() => {
    if (!userMenuOpen && !quickOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setUserMenuOpen(false);
        setQuickOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [userMenuOpen, quickOpen]);

  useEffect(() => {
    setQuickOpen(false);
  }, [pathname]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setQuickResults({ listings: [], openPo: [], mading: [] });
      setQuickLoading(false);
      setQuickOpen(false);
      return;
    }

    const controller = new AbortController();
    setQuickLoading(true);
    setQuickOpen(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/quick?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("search failed");
        const data = await res.json();
        setQuickResults({
          listings: Array.isArray(data?.listings) ? data.listings : [],
          openPo: Array.isArray(data?.openPo) ? data.openPo : [],
          mading: Array.isArray(data?.mading) ? data.mading : [],
        });
      } catch (err) {
        if (err?.name !== "AbortError") {
          setQuickResults({ listings: [], openPo: [], mading: [] });
        }
      } finally {
        if (!controller.signal.aborted) {
          setQuickLoading(false);
        }
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const handleDesktopSearch = (e) => {
    e.preventDefault();
    setQuickOpen(false);
    const q = searchQuery.trim();
    if (!q) {
      setCariTerbuka(true);
      return;
    }
    if (pathname?.startsWith("/open-po")) {
      router.push(`/open-po?q=${encodeURIComponent(q)}`);
    } else if (pathname?.startsWith("/mading") || pathname?.startsWith("/blog")) {
      router.push(`/mading?q=${encodeURIComponent(q)}`);
    } else if (pathname?.startsWith("/jelajahi")) {
      router.push(`/jelajahi?q=${encodeURIComponent(q)}`);
    } else {
      router.push(`/jual-beli?q=${encodeURIComponent(q)}`);
    }
  };

  // Sub-pages like /jual or /mading/[id] render their own Stitch back header on mobile if desired,
  // while keeping the unified sticky top header on desktop.
  const isCustomMobileHeader =
    pathname === "/jual" ||
    pathname?.startsWith("/jual/") ||
    pathname?.startsWith("/edit/") ||
    pathname?.startsWith("/blog/");

  return (
    <>
      {/* Desktop Sticky Header (Apple DESIGN.md Dual-Mode: h-12) */}
      <header className="hidden lg:block sticky top-0 left-0 right-0 w-full z-50 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)]">
        <div className="h-12 max-w-[1440px] mx-auto px-3 xl:px-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 flex-shrink-0">
            <Link href="/" className="flex items-center gap-2 text-[var(--text-ink)] group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]">
              <KampusKitaMark
                size={28}
                variant="dark-badge"
                className="transition-transform group-hover:scale-105 shrink-0"
              />
              <div className="flex flex-col">
                <span className="text-[14px] font-semibold text-[var(--text-ink)] leading-tight tracking-[-0.02em]">
                  Kampus Kita
                </span>
                <span className="text-[9.5px] font-medium text-[var(--text-subtle)] leading-none">
                  {selectedCampus}
                </span>
              </div>
            </Link>

            <nav
              aria-label="Navigasi Utama"
              className="flex items-center gap-1"
            >
              {NAV_ITEMS.map((item) => {
                const active = activeNav.key === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]",
                      active
                        ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] font-medium"
                        : "text-[var(--text-subtle)] font-medium hover:text-[var(--text-ink)] hover:bg-[var(--bg-surface-1)]"
                    )}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 justify-end flex-1 max-w-md">
            <div ref={desktopSearchRef} className="relative w-full max-w-[230px]">
              <form onSubmit={handleDesktopSearch} className="relative w-full">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[16px] pointer-events-none" aria-hidden="true">
                  search
                </span>
                <input
                  type="search"
                  aria-label="Cari barang, PO, atau berita"
                  value={searchQuery}
                  onFocus={() => {
                    if (searchQuery.trim().length >= 2) setQuickOpen(true);
                  }}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari barang, PO, berita..."
                  className="w-full pl-8 pr-3 py-1.5 bg-[var(--bg-surface-1)] hover:bg-[var(--bg-surface-2)] focus:bg-[var(--bg-canvas)] text-[var(--text-ink)] text-[12px] rounded-full border border-[var(--border-hairline)] focus:border-[#134e35] dark:focus:border-[#34d399] transition-colors placeholder:text-[var(--text-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                />
              </form>

              {quickOpen && searchQuery.trim().length >= 2 && (
                <div
                  role="region"
                  aria-label="Hasil pencarian cepat"
                  className="absolute right-0 mt-2 w-[360px] max-h-[75vh] overflow-y-auto rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] shadow-xl p-2 z-50"
                >
                  {quickLoading &&
                  quickResults.listings.length === 0 &&
                  quickResults.openPo.length === 0 &&
                  quickResults.mading.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-[var(--text-subtle)]">
                      Mencari &ldquo;{searchQuery.trim()}&rdquo;...
                    </div>
                  ) : quickResults.listings.length === 0 &&
                    quickResults.openPo.length === 0 &&
                    quickResults.mading.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-[var(--text-subtle)]">
                      Tidak ada hasil untuk &ldquo;{searchQuery.trim()}&rdquo;
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {quickResults.listings.length > 0 && (
                        <div>
                          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                            Barang Jualan
                          </p>
                          <div className="space-y-0.5">
                            {quickResults.listings.map((item) => (
                              <Link
                                key={item.id}
                                href={`/produk/${buildSlug(item.title, item.id)}`}
                                onClick={() => setQuickOpen(false)}
                                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-[var(--bg-surface-1)] transition-colors"
                              >
                                {item.image_url ? (
                                  <img
                                    src={item.image_url}
                                    alt=""
                                    className="w-8 h-8 rounded-lg object-cover shrink-0 bg-[var(--bg-surface-1)]"
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded-lg bg-[var(--bg-surface-1)] flex items-center justify-center shrink-0 text-[var(--text-subtle)]">
                                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">shopping_bag</span>
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-medium text-[var(--text-ink)] truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-[11px] text-[var(--text-subtle)] truncate">
                                    <span className="font-semibold text-[#134e35] dark:text-[#34d399]">{rupiah(item.price)}</span>
                                    {item.campus ? ` · ${item.campus}` : ""}
                                  </p>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {quickResults.openPo.length > 0 && (
                        <div>
                          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                            Open PO
                          </p>
                          <div className="space-y-0.5">
                            {quickResults.openPo.map((item) => (
                              <Link
                                key={item.id}
                                href={`/open-po?batch=${item.id}`}
                                onClick={() => setQuickOpen(false)}
                                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-[var(--bg-surface-1)] transition-colors"
                              >
                                <div className="w-8 h-8 rounded-lg bg-[var(--bg-surface-1)] flex items-center justify-center shrink-0 text-[#134e35] dark:text-[#34d399]">
                                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">inventory_2</span>
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-medium text-[var(--text-ink)] truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-[11px] text-[var(--text-subtle)] truncate">
                                    <span className="font-semibold text-[#134e35] dark:text-[#34d399]">{rupiah(item.price_idr)}</span>
                                    {item.product_name && item.product_name !== item.title ? ` · ${item.product_name}` : ""}
                                    {item.campus ? ` · ${item.campus}` : ""}
                                  </p>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {quickResults.mading.length > 0 && (
                        <div>
                          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                            Mading &amp; Berita
                          </p>
                          <div className="space-y-0.5">
                            {quickResults.mading.map((item) => (
                              <Link
                                key={item.id}
                                href={`/mading/${item.id}`}
                                onClick={() => setQuickOpen(false)}
                                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-[var(--bg-surface-1)] transition-colors"
                              >
                                <div className="w-8 h-8 rounded-lg bg-[var(--bg-surface-1)] flex items-center justify-center shrink-0 text-[var(--text-subtle)]">
                                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">newspaper</span>
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-medium text-[var(--text-ink)] truncate">
                                    {item.title || "Postingan Mading"}
                                  </p>
                                  <p className="text-[11px] text-[var(--text-subtle)] truncate capitalize">
                                    {item.type}
                                    {item.faculty ? ` · ${item.faculty}` : ""}
                                  </p>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
              title={isDark ? "Mode Terang" : "Mode Gelap"}
              className="w-8 h-8 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:text-[var(--text-ink)] hover:border-[var(--border-strong)] flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                {isDark ? "light_mode" : "dark_mode"}
              </span>
            </button>

            <Link
              href="/favorit"
              aria-label="Wishlist / Favorit"
              title="Favorit"
              className="relative w-8 h-8 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:text-rose-500 hover:border-[var(--border-strong)] flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">favorite</span>
              {favCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {favCount}
                </span>
              )}
            </Link>

            <Link
              href="/keranjang"
              aria-label="Keranjang"
              title="Keranjang"
              className="relative w-8 h-8 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:text-[var(--text-ink)] hover:border-[var(--border-strong)] flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">shopping_cart</span>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#134e35] text-white text-[9px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            <Link
              href="/chat"
              aria-label="Pesan Masuk"
              className="relative w-8 h-8 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:text-[var(--text-ink)] hover:border-[var(--border-strong)] flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
              {unreadChat > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#134e35] ring-2 ring-[var(--bg-canvas)]" />
              )}
            </Link>

            <button
              type="button"
              onClick={() => setNotifTerbuka((v) => !v)}
              aria-label="Notifikasi Kampus"
              className="relative w-8 h-8 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:text-[var(--text-ink)] hover:border-[var(--border-strong)] flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">notifications</span>
            </button>

            <div className="relative pl-0.5" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => {
                  if (!sesiWa) setShowOtp(true);
                  else setUserMenuOpen((v) => !v);
                }}
                aria-label={sesiWa ? "Menu Akun" : "Masuk Akun"}
                aria-expanded={sesiWa ? userMenuOpen : undefined}
                aria-haspopup={sesiWa ? "menu" : undefined}
                className="flex items-center gap-1 p-0.5 rounded-full hover:bg-[var(--bg-surface-1)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <div className="w-7 h-7 rounded-full bg-[#134e35] text-white flex items-center justify-center font-semibold text-[11px]">
                  {sesiNama ? (
                    sesiNama.charAt(0).toUpperCase()
                  ) : (
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">person</span>
                  )}
                </div>
                <span className="material-symbols-outlined text-[var(--text-subtle)] text-[16px]" aria-hidden="true">expand_more</span>
              </button>

              {userMenuOpen && sesiWa && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-1.5 z-50"
                >
                  <div className="px-3 py-2 border-b border-[var(--border-hairline)] mb-1">
                    <p className="text-xs font-semibold text-[var(--text-ink)] truncate">
                      {sesiNama || "Mahasiswa"}
                    </p>
                    <p className="text-[11px] text-[var(--text-subtle)] truncate">{sesiWa}</p>
                  </div>
                  <Link
                    href="/dashboard"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]" aria-hidden="true">dashboard</span>
                    Dashboard Saya
                  </Link>
                  <Link
                    href="/profil"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]" aria-hidden="true">manage_accounts</span>
                    Profil &amp; Toko
                  </Link>
                  <Link
                    href="/dashboard/portofolio"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]" aria-hidden="true">badge</span>
                    Web Portofolio Saya
                  </Link>
                  <Link
                    href="/jual"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]" aria-hidden="true">add_circle</span>
                    Jual Barang
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setUserMenuOpen(false);
                      keluar?.();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">logout</span>
                    Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Top App Bar (Apple DESIGN.md Dual-Mode: h-12) */}
      {!isCustomMobileHeader && (
        <header className="lg:hidden sticky top-0 inset-x-0 z-40 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)]">
          <div className="h-12 px-2.5 flex items-center justify-between max-w-lg mx-auto">
            <Link href={activeNav.href} className="flex items-center gap-2 min-w-0 min-h-11 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]">
              <KampusKitaMark size={26} variant="dark-badge" className="shrink-0" />
              <div className="min-w-0">
                <span className="font-semibold text-[14px] tracking-[-0.02em] text-[var(--text-ink)] block leading-tight truncate">
                  {mobileMeta.title}
                </span>
                {mobileMeta.subtitle && (
                  <span className="text-[9.5px] font-medium text-[var(--text-subtle)] block leading-none truncate">
                    {mobileMeta.subtitle}
                  </span>
                )}
              </div>
            </Link>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
                className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--text-subtle)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-surface-1)] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isDark ? "light_mode" : "dark_mode"}
                </span>
              </button>
              <Link
                href="/favorit"
                aria-label="Wishlist / Favorit"
                className="relative w-10 h-11 rounded-full flex items-center justify-center text-[var(--text-subtle)] hover:text-rose-500 hover:bg-[var(--bg-surface-1)] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">favorite</span>
                {favCount > 0 && (
                  <span className="absolute top-1.5 right-1 min-w-[14px] h-3.5 px-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {favCount}
                  </span>
                )}
              </Link>
              <Link
                href="/keranjang"
                aria-label="Keranjang"
                className="relative w-10 h-11 rounded-full flex items-center justify-center text-[var(--text-subtle)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-surface-1)] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">shopping_cart</span>
                {cartCount > 0 && (
                  <span className="absolute top-1.5 right-1 min-w-[14px] h-3.5 px-0.5 rounded-full bg-[#134e35] text-white text-[9px] font-bold flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>
              <Link
                href="/chat"
                aria-label="Pesan Masuk"
                className="relative w-11 h-11 rounded-full flex items-center justify-center text-[var(--text-subtle)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-surface-1)] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
                {unreadChat > 0 && (
                  <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[#134e35] ring-2 ring-[var(--bg-canvas)]" />
                )}
              </Link>
              <button
                type="button"
                onClick={() => setNotifTerbuka((v) => !v)}
                aria-label="Notifikasi"
                className="relative w-11 h-11 rounded-full flex items-center justify-center text-[var(--text-subtle)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-surface-1)] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">notifications</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (sesiWa) router.push("/dashboard");
                  else setShowOtp(true);
                }}
                aria-label="Profil"
                className="w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="w-7 h-7 rounded-full bg-[#134e35] text-white flex items-center justify-center text-[11px] font-semibold">
                  {sesiNama ? (
                    sesiNama.charAt(0).toUpperCase()
                  ) : (
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">person</span>
                  )}
                </span>
              </button>
            </div>
          </div>
        </header>
      )}

      {notifTerbuka && <NotificationCenter initialOpen={true} onClose={() => setNotifTerbuka(false)} />}
      {cariTerbuka && <QuickSearchSheet onClose={() => setCariTerbuka(false)} />}
      {showOtp && (
        <OTPModal
          isOpen={showOtp}
          onClose={() => setShowOtp(false)}
          onSuccess={() => {
            setShowOtp(false);
            void segarkan?.();
          }}
        />
      )}
    </>
  );
}
