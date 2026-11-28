"use client";

import Link from "next/link";
import { useBasisAdmin } from "./basis";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Clock,
  FileText,
  MoreHorizontal,
  Send,
  ShoppingCart,
  Users,
  Wallet,
  Megaphone,
  ShieldAlert,
  Ticket,
  BookOpenCheck,
  Plus,
} from "lucide-react";

export default function OverviewView({ stats = {}, actor }) {
  const basis = useBasisAdmin() || "/admin";
  const isSuperadmin = actor?.role === "superadmin" || !actor;
  const adminName = isSuperadmin
    ? "Admin"
    : actor?.label?.split(" ")[0] || "Owner";

  const metrics = [
    {
      label: "Iklan aktif",
      value: stats.activeTotal ?? 0,
      href: `${basis}/marketplace`,
      icon: Megaphone,
      iconBg: "bg-emerald-50 text-emerald-600",
      hoverBorder: "hover:border-emerald-200",
    },
    {
      label: "Menunggu review",
      value: stats.pendingTotal ?? 0,
      href: `${basis}/marketplace`,
      icon: Clock,
      iconBg: "bg-emerald-50 text-emerald-600",
      hoverBorder: "hover:border-emerald-200",
    },
    {
      label: "Iklan terjual",
      value: stats.soldTotal ?? 0,
      href: `${basis}/marketplace`,
      icon: ShoppingCart,
      iconBg: "bg-emerald-50 text-emerald-600",
      hoverBorder: "hover:border-emerald-200",
    },
    {
      label: "Laporan terbuka",
      value: stats.openReportsTotal ?? 0,
      href: `${basis}/reports`,
      icon: AlertTriangle,
      iconBg: "bg-amber-50 text-amber-600",
      hoverBorder: "hover:border-rose-200",
    },
  ];

  const quickActions = [
    {
      label: "Moderasi Listing",
      mobileLabel: "Moderasi Listing",
      href: `${basis}/marketplace`,
      icon: CheckCircle2,
    },
    {
      label: "Kelola Pengguna",
      mobileLabel: "Pengguna",
      href: `${basis}/users`,
      icon: Users,
    },
    {
      label: "Kelola Open PO",
      mobileLabel: "Open PO",
      href: `${basis}/po`,
      icon: Boxes,
    },
    {
      label: "Laporan Pengguna",
      mobileLabel: "Laporan",
      href: `${basis}/reports`,
      icon: FileText,
    },
    {
      label: "Transaksi & Keuangan",
      mobileLabel: "Keuangan",
      href: `${basis}/finance`,
      icon: Wallet,
    },
    {
      label: "Buat Broadcast",
      mobileLabel: "Konten",
      href: `${basis}/broadcast`,
      icon: Send,
    },
  ];

  const activities = [
    {
      title: "Listing baru menunggu review",
      detail: `${stats.pendingTotal ?? 0} listing menunggu persetujuan moderasi`,
      href: `${basis}/marketplace`,
      icon: FileText,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Laporan pengguna masuk",
      detail: `${stats.openReportsTotal ?? 0} laporan terbuka perlu tindak lanjut`,
      href: `${basis}/reports`,
      icon: AlertTriangle,
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      title: "Open PO & Transaksi",
      detail: `${stats.pendingPaymentCount ?? 0} transaksi menunggu verifikasi`,
      href: `${basis}/transaksi`,
      icon: Boxes,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* BEGIN: WelcomeBanner (Exact Stitch dashboard_admin_desktop & mobile) */}
      <section
        className="relative bg-emerald-50/70 border border-emerald-100/90 rounded-2xl p-5 sm:p-7 overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
        data-purpose="welcome-banner"
      >
        <div className="z-10 max-w-xl">
          <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-emerald-950 flex items-center gap-2">
            Selamat datang, {adminName} <span className="inline-block">👋</span>
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-emerald-800/80 font-medium">
            Workspace pengelolaan Kampus Kita • Cakupan: {stats.scopeLabel || "Semua Kampus"}
          </p>
          {isSuperadmin && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Link
                href={`${basis}/owners`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#134e35] px-4 py-2 text-xs font-bold text-[#ceeb7a] shadow-xs hover:bg-[#0d3826] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Kelola Akses Owner
              </Link>
              <Link
                href={`${basis}/emergency`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-emerald-200 px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-50 transition-colors"
              >
                <ShieldAlert className="h-3.5 w-3.5 text-emerald-700" />
                Pusat Darurat
              </Link>
              <Link
                href={`${basis}/vouchers`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-emerald-200 px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-50 transition-colors"
              >
                <Ticket className="h-3.5 w-3.5 text-emerald-700" />
                Voucher &amp; Kas
              </Link>
            </div>
          )}
        </div>

        {/* Campus Illustration Graphic from Stitch dashboard_admin_desktop */}
        <div
          aria-hidden="true"
          className="relative shrink-0 flex items-center justify-center self-end md:self-center pr-2"
        >
          <div className="w-44 h-22 relative flex items-end justify-center">
            <div className="absolute -bottom-1 -left-4 w-12 h-12 bg-emerald-300/40 rounded-full blur-[1px]" />
            <div className="absolute bottom-0 right-1 w-14 h-14 bg-emerald-400/30 rounded-full blur-[1px]" />
            <svg
              className="w-40 h-20 drop-shadow-sm text-emerald-800"
              fill="none"
              viewBox="0 0 160 80"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect fill="#a7f3d0" height="10" rx="4" width="160" x="0" y="70" />
              <rect fill="#fde68a" height="40" stroke="#d97706" strokeWidth="1.5" width="44" x="58" y="32" />
              <polygon fill="#b45309" points="54,32 80,12 106,32" />
              <polygon fill="#78350f" points="80,4 78,12 82,12" />
              <circle cx="80" cy="24" fill="#fef3c7" r="5" stroke="#78350f" strokeWidth="1" />
              <rect fill="#fed7aa" height="28" stroke="#ea580c" strokeWidth="1.2" width="40" x="18" y="44" />
              <polygon fill="#c2410c" points="16,44 38,34 58,44" />
              <rect fill="#fed7aa" height="28" stroke="#ea580c" strokeWidth="1.2" width="40" x="102" y="44" />
              <polygon fill="#c2410c" points="102,44 122,34 144,44" />
              <rect fill="#78350f" height="18" rx="3" width="12" x="74" y="54" />
              <rect fill="#bae6fd" height="8" rx="1" width="6" x="64" y="38" />
              <rect fill="#bae6fd" height="8" rx="1" width="6" x="90" y="38" />
              <rect fill="#bae6fd" height="8" rx="1" width="6" x="25" y="50" />
              <rect fill="#bae6fd" height="8" rx="1" width="6" x="36" y="50" />
              <rect fill="#bae6fd" height="8" rx="1" width="6" x="47" y="50" />
              <rect fill="#bae6fd" height="8" rx="1" width="6" x="108" y="50" />
              <rect fill="#bae6fd" height="8" rx="1" width="6" x="119" y="50" />
              <rect fill="#bae6fd" height="8" rx="1" width="6" x="130" y="50" />
              <circle cx="10" cy="62" fill="#15803d" r="8" />
              <circle cx="150" cy="62" fill="#15803d" r="8" />
            </svg>
          </div>
        </div>
      </section>

      {/* BEGIN: FilterBar (Scope & Period Bar matching Stitch) */}
      <section
        className="flex flex-wrap items-center justify-between gap-3"
        data-purpose="scope-and-period-filters"
      >
        <div className="inline-flex items-center gap-2 bg-white border border-slate-200 text-slate-700 font-semibold text-xs sm:text-sm rounded-xl px-4 py-2 shadow-xs">
          <span>Cakupan: {stats.scopeLabel || "Semua Kampus"}</span>
        </div>
        <div className="inline-flex items-center gap-2 bg-white border border-slate-200 text-slate-700 font-semibold text-xs sm:text-sm rounded-xl px-4 py-2 shadow-xs">
          <span>Periode: 30 Hari Terakhir</span>
          <Link
            href={`${basis}/operasional-sumut`}
            className="ml-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
          >
            <BookOpenCheck className="h-3.5 w-3.5" />
            Panduan
          </Link>
        </div>
      </section>

      {/* BEGIN: KpiMetricRow (4 KPI Cards matching Stitch) */}
      <section
        aria-label="Ringkasan kinerja"
        className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4"
        data-purpose="kpi-metrics"
      >
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.label}
              href={m.href}
              className={`bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between ${m.hoverBorder} transition-all group`}
            >
              <div
                className={`w-9 h-9 rounded-xl ${m.iconBg} flex items-center justify-center mb-3`}
              >
                <Icon className="w-5 h-5" strokeWidth={1.8} />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-800 tracking-tight leading-none mb-1">
                  {m.value}
                </div>
                <div className="text-xs font-semibold text-slate-500">
                  {m.label}
                </div>
              </div>
            </Link>
          );
        })}
      </section>

      {/* BEGIN: AksiCepatSection (Responsive Desktop 3x2 row cards & Mobile 3x2 square icon cards) */}
      <section className="space-y-3" data-purpose="quick-actions-panel">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 tracking-tight">
            Aksi Cepat
          </h3>
          <Link
            href={`${basis}/marketplace`}
            className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 transition-colors"
          >
            Lihat semua
          </Link>
        </div>

        {/* Mobile 3-col square icon cards (matches dashboard_admin_mobile) */}
        <div className="grid grid-cols-3 gap-2.5 sm:hidden">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.label}
                href={act.href}
                className="bg-white rounded-2xl p-3 border border-slate-100 shadow-xs flex flex-col items-center text-center justify-center h-[96px] active:scale-[0.98] transition-transform"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-800 mb-1.5">
                  <Icon className="w-5 h-5" strokeWidth={1.9} />
                </div>
                <span className="text-[11px] font-semibold text-slate-800 leading-tight">
                  {act.mobileLabel}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Desktop 3-col horizontal cards (matches dashboard_admin_desktop) */}
        <div className="hidden sm:grid sm:grid-cols-2 md:grid-cols-3 gap-3">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.label}
                href={act.href}
                className="flex items-center gap-3 p-3.5 bg-white hover:bg-slate-50 border border-slate-200/80 rounded-xl shadow-xs transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                  <Icon className="w-4 h-4" strokeWidth={2} />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-slate-700 group-hover:text-slate-900">
                  {act.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* BEGIN: AktivitasTerbaruSection / Perlu Tindak Lanjut (matches Stitch desktop & mobile) */}
      <section className="space-y-3 pb-4" data-purpose="recent-activities-panel">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 tracking-tight">
            Aktivitas Terbaru &amp; Tindak Lanjut
          </h3>
          <Link
            href={`${basis}/audit`}
            className="text-xs sm:text-sm font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 group"
          >
            Lihat semua
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-xs overflow-hidden">
          {activities.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl ${item.iconBg} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={2} />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                      {item.detail}
                    </p>
                  </div>
                </div>
                <span className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
                  <MoreHorizontal className="w-4 h-4" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
