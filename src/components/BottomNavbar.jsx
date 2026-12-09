"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { hapticLight } from "@/lib/haptics";

const BOTTOM_TABS = [
  {
    key: "jual-beli",
    label: "Jual Beli",
    href: "/",
    icon: "shopping_bag",
    match: ["/", "/jual-beli", "/produk", "/jasa", "/dicari", "/toko", "/penjual", "/keranjang", "/favorit"],
  },
  {
    key: "open-po",
    label: "Open PO",
    href: "/open-po",
    icon: "receipt_long",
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
    match: ["/jelajahi", "/menfess", "/mading", "/organisasi", "/oprec", "/faq", "/teman", "/cari-teman", "/sosial", "/panduan-aman"],
  },
];

function isTabActive(tab, pathname) {
  if (!pathname || pathname === "/") return tab.key === "jual-beli";
  if (tab.key === "jual-beli") {
    return tab.match.some((p) => p !== "/" && pathname.startsWith(p));
  }
  return tab.match.some((p) => pathname.startsWith(p));
}

function BottomNavbarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Hide bottom nav on form/active-chat-thread/admin/product-detail routes so sticky footers have full space
  const isSellForm = pathname === "/jual" || pathname?.startsWith("/jual/");
  const isActiveChatThread =
    pathname?.startsWith("/chat") &&
    Boolean(
      searchParams?.get("room") ||
        searchParams?.get("anon") === "1" ||
        searchParams?.get("global") === "1"
    );
  const hiddenRoutes = ["/admin", "/edit/", "/produk/", "/c/"];
  if (isSellForm || isActiveChatThread || hiddenRoutes.some((r) => pathname?.startsWith(r))) {
    return null;
  }

  return (
    <aside
      aria-label="Navigasi Bawah Mobile"
      className="lg:hidden fixed bottom-4 inset-x-0 z-50 pointer-events-none flex justify-center pb-safe"
    >
      <nav className="pointer-events-auto w-[95%] max-w-[400px] bg-[var(--bg-surface-1)] rounded-full p-1.5 border border-[var(--border-hairline)] flex items-center justify-between">
        {BOTTOM_TABS.map((tab) => {
          const active = isTabActive(tab, pathname);
          if (active) {
            return (
              <Link
                key={tab.key}
                href={tab.href}
                prefetch={true}
                onClick={() => hapticLight()}
                aria-current="page"
                className="flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-full bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] font-medium text-xs transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">{tab.icon}</span>
                <span className="tracking-tight whitespace-nowrap">{tab.label}</span>
              </Link>
            );
          }

          return (
            <Link
              key={tab.key}
              href={tab.href}
              prefetch={true}
              onClick={() => hapticLight()}
              aria-label={tab.label}
              className={cn(
                "w-11 h-11 rounded-full flex items-center justify-center text-[var(--text-subtle)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-surface-3)] active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              )}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{tab.icon}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export default function BottomNavbar() {
  return (
    <Suspense fallback={null}>
      <BottomNavbarInner />
    </Suspense>
  );
}
