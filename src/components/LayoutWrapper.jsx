"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import InstallPrompt from "./InstallPrompt";
import NotifPrompt from "./NotifPrompt";
import BottomNavbar from "./BottomNavbar";
import GlobalChatNotifier from "./GlobalChatNotifier";
import PopupSponsor from "./PopupSponsor";
import SwipeBackGesture from "./SwipeBackGesture";
import GlobalPullToRefresh from "./GlobalPullToRefresh";
import { SesiProvider } from "./SesiProvider";
import { cn } from "@/lib/utils";
import GlobalImageLightbox from "./GlobalImageLightbox";
import LeftSidebar from "./LeftSidebar";
import RightSidebar from "./RightSidebar";
import ThemeToggleFloating from "./ThemeToggleFloating";

const SYSTEM_ROOT_SEGMENTS = new Set([
  "admin",
  "api",
  "auth",
  "blog",
  "berita",
  "c",
  "cara-bergabung",
  "cari-teman",
  "chat",
  "chat-wa",
  "daftar-harga",
  "dashboard",
  "dicari",
  "distributor",
  "edit",
  "faq",
  "favorit",
  "gabung-admin",
  "jasa",
  "jelajahi",
  "jual",
  "jual-beli",
  "kebijakan-privasi",
  "keranjang",
  "linusku",
  "login",
  "mading",
  "menfess",
  "offline",
  "open-po",
  "oprec",
  "organisasi",
  "panduan-aman",
  "penjual",
  "portofolio",
  "produk",
  "profil",
  "progres",
  "refund-policy",
  "return-policy",
  "sosial",
  "swap",
  "syarat-ketentuan",
  "teman",
  "toko",
]);

function isStandalonePortfolioPath(pathname) {
  if (!pathname || pathname === "/") return false;
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length !== 1) return false;
  return !SYSTEM_ROOT_SEGMENTS.has(parts[0].toLowerCase());
}

export default function LayoutWrapper({ children }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");
  const isPortfolio = isStandalonePortfolioPath(pathname);
  const isChat = pathname?.startsWith("/chat");
  const isTeman = pathname?.startsWith("/teman");
  const hideFooter = isAdmin || isChat;
  const [config, setConfig] = useState(null);

  useEffect(() => {
    if (!isAdmin) {
      fetch("/api/config")
        .then((res) => res.json())
        .then((data) => setConfig(data))
        .catch((err) => console.error("Gagal memuat config:", err));
    }
  }, [isAdmin]);

  // Sinkronisasi Google OAuth
  useEffect(() => {
    if (typeof window === "undefined") return;

    // A. Tangani query param ?_gwa=...
    const params = new URLSearchParams(window.location.search);
    const gwa = params.get("_gwa");
    if (gwa) {
      localStorage.setItem("seller_wa", gwa);
      params.delete("_gwa");
      const newSearch = params.toString() ? `?${params.toString()}` : "";
      const newUrl = `${window.location.pathname}${newSearch}${window.location.hash}`;
      window.history.replaceState({}, "", newUrl);
    }

    // B. Tangani hash fragment #access_token=...
    const hash = window.location.hash.substring(1);
    if (hash && hash.includes("access_token=")) {
      const hashParams = new URLSearchParams(hash);
      const accessToken = hashParams.get("access_token");
      if (accessToken) {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + (window.location.search || "")
        );

        fetch("/auth/callback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            access_token: accessToken,
            next: window.location.pathname,
          }),
        })
          .then((res) => res.json())
          .then((data) => {
            if (data.success) {
              if (data.wa) localStorage.setItem("seller_wa", data.wa);
              if (data.name) localStorage.setItem("seller_name", data.name);
              if (data.redirectUrl) {
                window.location.href = data.redirectUrl;
              } else {
                window.location.reload();
              }
            } else {
              console.error("[OAuth Sync] Gagal sinkronisasi token Google:", data.error);
            }
          })
          .catch((err) => {
            console.error("[OAuth Sync] Error fetch /auth/callback:", err);
          });
      }
    }
  }, []);

  return (
    <SesiProvider>
      {isAdmin || isPortfolio ? (
        children
      ) : (
        <div className={cn(
          "w-full relative overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-ink)] flex flex-col justify-between font-sans transition-colors",
          isChat ? "h-screen h-dvh overflow-hidden" : "min-h-screen"
        )}>
          {/* Emergency Alert Banner */}
          {config?.emergencyBanner?.active && config.emergencyBanner.text ? (
            <aside
              role="alert"
              className={cn(
                "w-full px-4 py-2 text-center text-xs font-bold transition flex items-center justify-center gap-2 z-50",
                config.emergencyBanner.level === "danger"
                  ? "bg-rose-700 text-white shadow-sm"
                  : config.emergencyBanner.level === "info"
                  ? "bg-sky-700 text-white shadow-sm"
                  : "bg-amber-600 text-white shadow-sm"
              )}
            >
              <span className="shrink-0 font-extrabold uppercase text-[10px] tracking-wider bg-black/20 px-1.5 py-0.5 rounded">Info</span>
              <span className="truncate max-w-2xl">{config.emergencyBanner.text}</span>
              {config.emergencyBanner.link ? (
                <a
                  href={config.emergencyBanner.link}
                  className="underline font-black hover:opacity-85 shrink-0 ml-1"
                  target="_blank"
                  rel="noreferrer"
                >
                  Selengkapnya ↗
                </a>
              ) : null}
            </aside>
          ) : null}

          {/* Universal Sticky Top Navbar (Desktop 64px h-16, Mobile 56px h-14) */}
          <Navbar config={config} />

          {/* Main Content Area without vertical sidebar constraints */}
          <div className="w-full min-w-0 flex-1 flex flex-col min-h-0">
            <main className={cn(
              "flex-1 flex flex-col w-full min-h-0",
              !isChat && !isTeman ? "pb-24 lg:pb-0" : ""
            )}>
              {children}
            </main>
          </div>

          <GlobalChatNotifier />
          <SwipeBackGesture />
          <GlobalPullToRefresh />
          <InstallPrompt />
          <NotifPrompt />
          <PopupSponsor config={config} />
          <BottomNavbar />
          <ThemeToggleFloating />
          {!hideFooter && <Footer config={config} />}
        </div>
      )}
      <GlobalImageLightbox />
    </SesiProvider>
  );
}
