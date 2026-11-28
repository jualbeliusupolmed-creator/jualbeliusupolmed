"use client";

import Link from "next/link";
import AdminNav from "./AdminNav";
import { NAV } from "./nav";
import { useBasisAdmin } from "./basis";

export { NAV };

/**
 * Sidebar Panel Admin Utama (Desktop Rail).
 */
export default function AdminSidebar({ counts = {} }) {
  const basis = useBasisAdmin();
  return (
    <aside className="g-rail hidden lg:flex font-sans bg-[#0d3826] text-white border-r border-[#08281b]">
      {/* Brand Header */}
      <div className="g-rail-brand justify-between bg-[#092b1d] border-b border-emerald-950/60">
        <Link href={`${basis}/overview`} className="flex items-center gap-3 transition-opacity hover:opacity-90">
          <div className="w-8 h-8 rounded-xl bg-[#134e35] text-[#ceeb7a] flex items-center justify-center shadow-sm">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-extrabold text-white leading-none tracking-tight">
              Kampus Kita
            </span>
            <span className="text-[10px] font-semibold text-emerald-300/70 mt-0.5">
              Admin Workspace
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation List */}
      <AdminNav counts={counts} />

      {/* Sidebar Footer Info */}
      <div className="flex-shrink-0 border-t border-white/10 p-3.5">
        <div className="flex items-center justify-between rounded-xl bg-white/10 p-2.5 border border-white/10">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ceeb7a] opacity-75"></span>
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#ceeb7a]"></span>
            </span>
            <span className="text-[11px] font-bold text-white">Sistem Online</span>
          </div>
          <Link
            href="/"
            target="_blank"
            className="text-[10px] font-bold text-[#ceeb7a] hover:underline flex items-center gap-0.5"
          >
            Lihat Web ↗
          </Link>
        </div>
      </div>
    </aside>
  );
}
