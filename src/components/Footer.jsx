"use client";

import Link from "next/link";
import { KampusKitaMark } from "@/components/KampusKitaLogo";

export default function Footer() {
  return (
    <footer className="hidden lg:block w-full bg-white/90 dark:bg-[#112218] border-t border-[#134e35]/10 mt-auto">
      <div className="max-w-[1640px] mx-auto px-3 xl:px-5 py-5 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <KampusKitaMark size={34} variant="dark-badge" className="shrink-0" />
          <div className="flex flex-col">
            <span className="text-sm font-extrabold text-[#003622] dark:text-white tracking-tight leading-tight">
              Kampus Kita
            </span>
            <span className="text-[11px] font-medium text-[#404943] dark:text-[#99d3b2] leading-tight">
              Satu Ekosistem untuk <strong className="text-[#134e35] dark:text-[#bef264]">Cerita Kampusmu.</strong>
            </span>
          </div>
        </div>

        <nav aria-label="Bantuan dan informasi" className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#404943] dark:text-[#99d3b2]">
          <Link href="/jelajahi/bantuan" className="hover:text-[#003622] dark:hover:text-white transition-colors">
            Pusat Bantuan
          </Link>
          <Link href="/syarat-ketentuan" className="hover:text-[#003622] dark:hover:text-white transition-colors">
            Ketentuan Layanan
          </Link>
          <Link href="/kebijakan-privasi" className="hover:text-[#003622] dark:hover:text-white transition-colors">
            Privasi Mahasiswa
          </Link>
          <Link href="/panduan-aman" className="hover:text-[#003622] dark:hover:text-white transition-colors">
            Panduan Aman COD
          </Link>
          <Link href="/refund-policy" className="hover:text-[#003622] dark:hover:text-white transition-colors">
            Kebijakan Refund
          </Link>
          <Link href="/return-policy" className="hover:text-[#003622] dark:hover:text-white transition-colors">
            Kebijakan Pengembalian
          </Link>
        </nav>

        <p className="text-xs text-[#707972] dark:text-[#85be9e]">
          © {new Date().getFullYear()} Kampus Kita. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
