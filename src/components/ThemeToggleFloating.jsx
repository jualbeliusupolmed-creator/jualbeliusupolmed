"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "./Icons";
import { bacaTema, terapkanTema } from "@/lib/tampilan";
import { cn } from "@/lib/utils";

export default function ThemeToggleFloating() {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains("dark"));

    const handleThemeChange = (e) => {
      setDark(e.detail?.dark ?? document.documentElement.classList.contains("dark"));
    };
    window.addEventListener("theme:change", handleThemeChange);
    return () => window.removeEventListener("theme:change", handleThemeChange);
  }, []);

  const handleToggle = () => {
    const isDark = !dark;
    setDark(isDark);
    terapkanTema(isDark ? "gelap" : "terang");
  };

  // Pengalih tema sekarang tersedia langsung di Navbar header (desktop & mobile) agar tidak menutupi tombol kartu produk.
  return null;

  return (
    <aside
      aria-label="Pengaturan Tema Tampilan"
      className="hidden md:flex fixed bottom-6 right-6 z-40"
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-label={dark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
        title={dark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
        className={cn(
          "flex items-center gap-2 px-3 py-1.5 rounded-lg",
          "border border-[var(--border-hairline)] hover:border-[var(--border-strong)]",
          "bg-[var(--bg-surface-1)] text-[var(--text-ink)]",
          "shadow-sm active:translate-y-px transition-colors duration-150 group no-tap-highlight cursor-pointer focus-visible:outline-2 focus-visible:outline-[#134e35]"
        )}
      >
        <div
          className={cn(
            "w-6 h-6 rounded-full flex items-center justify-center shrink-0 motion-safe:transition-transform duration-200 group-hover:rotate-12 motion-reduce:transition-none",
            dark ? "bg-violet-500/20 text-amber-300" : "bg-amber-500/15 text-amber-600"
          )}
        >
          {dark ? (
            <Icon.Sun className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Icon.Moon className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </div>
        <span className="text-[11.5px] font-bold tracking-tight pr-1 select-none">
          Tema: {dark ? "Gelap" : "Terang"}
        </span>
      </button>
    </aside>
  );
}
