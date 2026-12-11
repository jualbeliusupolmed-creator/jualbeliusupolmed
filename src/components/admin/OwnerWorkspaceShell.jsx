"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusTrap } from "@/lib/useFocusTrap";
import ScopeSwitcher from "@/components/admin/ScopeSwitcher";
import {
  ArrowUpRight, BookOpenCheck, Boxes, ChartNoAxesCombined, Clock, Flag, LayoutDashboard, LogOut, Megaphone, Menu, MessageCircle, MessagesSquare, Sparkles,
  PanelLeftClose, Settings2, ShieldCheck, ShoppingBag, Smartphone, Users, WalletCards, BookOpen, X, MapPinned, ClipboardList, Layers,
  ShieldAlert, Ticket, Search, Command, ArrowRight, Globe, Bus
} from "lucide-react";

const iconByKey = {
  overview: LayoutDashboard, operational_guide: BookOpenCheck, marketplace: ShoppingBag, reports: Flag, po: Boxes, owners: ShieldCheck, organization: MapPinned, admin_requests: ClipboardList,
  users: Users, finance: WalletCards, analytics: ChartNoAxesCombined, content: BookOpen, settings: Settings2, audit: ShieldCheck,
  wabot: Smartphone, antrean: Clock, notifikasi: MessageCircle, broadcast: Megaphone,
  broadcast_grup: MessagesSquare, grouppost: MessagesSquare, fyp: Sparkles,
  kategori: Layers, transaksi: WalletCards, mading: MessagesSquare, rating: Sparkles, listings: ShoppingBag, roles: ShieldCheck,
  emergency: ShieldAlert, vouchers: Ticket, linusku: Bus,
};

const ADMIN_GROUPS = [
  { label: "Workspace", items: [
    { key: "overview", label: "Ringkasan", href: "/admin/overview" },
    { key: "operational_guide", label: "Panduan operasional Sumut", href: "/admin/operasional-sumut" },
  ] },
  { label: "Operasional", items: [
    { key: "marketplace", label: "Marketplace & Listing", href: "/admin/marketplace", permission: "marketplace" },
    { key: "kategori", label: "Kategori & Tarif", href: "/admin/kategori", permission: "marketplace" },
    { key: "users", label: "Pengguna & Penjual", href: "/admin/users", permission: "users" },
    { key: "transaksi", label: "Transaksi QRIS", href: "/admin/transaksi", permission: "finance" },
    { key: "vouchers", label: "Voucher & Kas", href: "/admin/vouchers", permission: "finance" },
    { key: "mading", label: "Moderasi Mading", href: "/admin/mading", permission: "content" },
    { key: "rating", label: "Ulasan & Rating", href: "/admin/rating", permission: "marketplace" },
    { key: "fyp", label: "Kurasi FYP provinsi", href: "/admin/fyp", roles: ["province_admin"] },
    { key: "reports", label: "Laporan pengguna", href: "/admin/reports", permission: "reports" },
    { key: "po", label: "Open PO", href: "/admin/po", permission: "po" },
    { key: "linusku", label: "Operasional LINUSKU", href: "/linusku/admin", superadmin: true },
    { key: "finance", label: "Keuangan", href: "/admin/finance", permission: "finance" },
  ] },
  { label: "Pemantauan", items: [
    { key: "analytics", label: "Analitik", href: "/admin/analytics", permission: "analytics" },
    { key: "content", label: "Konten", href: "/admin/content", permission: "content" },
  ] },
  { label: "Administrasi", items: [
    { key: "emergency", label: "Pusat Darurat & Blacklist", href: "/admin/emergency", superadmin: true },
    { key: "organization", label: "Struktur wilayah", href: "/admin/organization", superadmin: true, roles: ["province_admin"] },
    { key: "owners", label: "Akses owner", href: "/admin/owners", superadmin: true },
    { key: "admin_requests", label: "Permintaan admin kampus", href: "/admin/admin-requests", superadmin: true, roles: ["province_admin"] },
    { key: "banner", label: "Banner & Direct Link", href: "/admin/banner", permission: "settings" },
    { key: "settings", label: "Pengaturan platform", href: "/admin/settings", permission: "settings" },
    { key: "audit", label: "Jejak perubahan", href: "/admin/audit", superadmin: true },
    { key: "roles", label: "Role & Akses Admin", href: "/admin/roles", superadmin: true },
  ] },
  { label: "Saluran & Komunikasi", items: [
    { key: "social", label: "Instagram & Sosmed", href: "/admin/social", roles: ["province_admin", "university_admin"], permission: "social" },
    { key: "wabot", label: "Status Bot & Koneksi", href: "/admin/wabot", permission: "whatsapp" },
    { key: "broadcast", label: "Broadcast & Siaran", href: "/admin/broadcast", permission: "whatsapp" },
    { key: "antrean", label: "Antrean Pesan", href: "/admin/antrean", permission: "whatsapp" },
  ] },
];

function canShow(actor, item) {
  if (actor.role === "superadmin") return true;
  if (item.roles?.some((roleCode) => actor.roles?.some((role) => role.role_code === roleCode))) return true;
  if (item.superadmin) return false;
  if (!item.permission) return true;
  const grant = actor.permissions?.[item.permission];
  return Array.isArray(grant) ? grant.includes("read") || grant.includes("manage") : !!grant?.read || !!grant?.manage;
}

export default function OwnerWorkspaceShell({ actor, scopeFilter, children }) {
  const pathname = usePathname() || "/admin/overview";
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandSearch, setCommandSearch] = useState("");
  const mobileNavigationRef = useRef(null);
  const commandInputRef = useRef(null);

  const closeMobileNavigation = useCallback(() => setMobileOpen(false), []);
  useFocusTrap({ isOpen: mobileOpen, onClose: closeMobileNavigation, containerRef: mobileNavigationRef });

  useEffect(() => {
    setMobileOpen(false);
    setCommandOpen(false);
  }, [pathname]);

  // Keyboard shortcut listener untuk Cmd+K / Ctrl+K
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setCommandOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (commandOpen) {
      setTimeout(() => commandInputRef.current?.focus(), 50);
    } else {
      setCommandSearch("");
    }
  }, [commandOpen]);

  const groups = useMemo(() => ADMIN_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => canShow(actor, item)),
  })).filter((group) => group.items.length), [actor]);

  const allItems = useMemo(() => groups.flatMap((group) => group.items), [groups]);
  const current = allItems.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const currentTitle = current?.label || "Workspace";

  const scopeText = actor.role === "superadmin"
    ? "Seluruh platform"
    : (actor.scopes || []).map((scope) => String(scope.scope_id || "").replaceAll("-", " ")).filter(Boolean).join(", ") || "Belum ada cakupan";

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.replace("/admin");
    router.refresh();
  }

  const filteredCommands = useMemo(() => {
    if (!commandSearch.trim()) return allItems;
    const query = commandSearch.toLowerCase();
    return allItems.filter((item) => item.label.toLowerCase().includes(query) || item.href.toLowerCase().includes(query));
  }, [allItems, commandSearch]);

  function navContent(onNavigate) {
    return (
      <nav aria-label="Navigasi admin" className="space-y-5 pb-5">
        {groups.map((group) => (
          <section key={group.label}>
            <h2 className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200/50">{group.label}</h2>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = iconByKey[item.key] || LayoutDashboard;
                const active = current?.key === item.key;
                return (
                  <Link key={item.key} href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
                    className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition focus-visible:outline-2 focus-visible:outline-[#ceeb7a] active:opacity-85 ${active ? "bg-[#134e35] text-white shadow-xs" : "text-emerald-100/75 hover:bg-white/10 hover:text-white"}`}>
                    <Icon className={`h-[17px] w-[17px] shrink-0 ${active ? "text-[#ceeb7a]" : ""}`} strokeWidth={1.8} />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {active ? <span className="h-1.5 w-1.5 rounded-full bg-[#ceeb7a]" /> : null}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </nav>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-slate-800 flex flex-col">
      {/* BEGIN: MainHeader (Exact Stitch dashboard_admin_desktop h-16 topbar) */}
      <header className="h-16 bg-white border-b border-slate-200/80 sticky top-0 z-40 px-4 sm:px-5 flex items-center justify-between shadow-xs gap-3">
        {/* Left: Brand logo & platform title (or mobile hamburger + current title) */}
        <div className="flex items-center gap-3 lg:w-64 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label="Buka navigasi admin"
            aria-haspopup="dialog"
            aria-expanded={mobileOpen}
            aria-controls="admin-mobile-navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/admin/overview" className="hidden lg:flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-700 flex items-center justify-center text-white shadow-sm shadow-emerald-900/20">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
              </svg>
            </div>
            <span className="text-xl font-extrabold tracking-tight text-emerald-950">Kampus Kita</span>
          </Link>

          <h1 className="truncate text-base font-bold tracking-tight text-slate-900 lg:hidden">
            {currentTitle}
          </h1>
        </div>

        {/* Center Search Bar (Command Palette Trigger) */}
        <div className="flex-1 max-w-xl px-2 hidden sm:block">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="w-full relative flex items-center pl-10 pr-4 py-2 bg-slate-100/80 hover:bg-slate-100 text-xs md:text-sm rounded-full border border-slate-200 hover:border-emerald-600/50 text-slate-400 transition-all text-left"
          >
            <Search className="w-4 h-4 absolute left-3.5 text-slate-400" />
            <span className="flex-1 truncate">Cari fitur, pengguna, atau data...</span>
            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-400">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right Quick Actions & Profile */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          {actor.role === "superadmin" ? (
            <Link
              href="/admin/emergency"
              title="Pusat Kendali Darurat"
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-bold text-rose-800 transition hover:bg-rose-100"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
              <span>Pusat Darurat</span>
            </Link>
          ) : null}

          <ScopeSwitcher actor={actor} />

          <Link
            href="/"
            target="_blank"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-700" />
            <span>Lihat Web</span>
          </Link>

          <Link
            href="/admin/reports"
            aria-label="Notifikasi & Laporan"
            className="relative p-2 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path
                d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white" />
          </Link>

          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div
              title={actor.role === "superadmin" ? "Superadmin" : actor.label}
              className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center font-bold text-emerald-800 text-xs shadow-inner"
            >
              AD
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* BEGIN: DarkForestGreenSidebar (Exact Stitch #0d3826 sidebar) */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 select-none shadow-xl border-r border-[#08281b] bg-[#0d3826] text-white sticky top-16 h-[calc(100dvh-4rem)] ${
            collapsed ? "w-[84px]" : "w-64"
          }`}
        >
          <div
            className={`px-5 py-3.5 flex items-center justify-between border-b border-emerald-950/60 bg-[#092b1d] ${
              collapsed ? "justify-center px-2" : ""
            }`}
          >
            {!collapsed ? (
              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 text-emerald-400">
                  <svg fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                  </svg>
                </div>
                <span className="text-sm font-bold tracking-tight text-white">Kampus Kita</span>
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Perluas menu" : "Ciutkan menu"}
              title={collapsed ? "Perluas menu" : "Ciutkan menu"}
              className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-white/10 hover:text-white"
            >
              {collapsed ? <Menu className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>

          <div
            id="admin-desktop-navigation"
            className={`flex-1 overflow-y-auto py-3 ${collapsed ? "px-2" : "px-3"}`}
          >
            {collapsed ? (
              <div className="space-y-2">
                {allItems.map((item) => {
                  const Icon = iconByKey[item.key] || LayoutDashboard;
                  return (
                    <Link
                      key={item.key}
                      title={item.label}
                      aria-label={item.label}
                      aria-current={current?.key === item.key ? "page" : undefined}
                      href={item.href}
                      className={`mx-auto grid h-10 w-10 place-items-center rounded-xl ${
                        current?.key === item.key
                          ? "bg-[#134e35] text-[#ceeb7a]"
                          : "text-emerald-100/70 hover:bg-white/10"
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </Link>
                  );
                })}
              </div>
            ) : (
              navContent()
            )}
          </div>

          <div className={`border-t border-white/10 py-3 ${collapsed ? "px-2" : "px-3"}`}>
            {!collapsed ? (
              <div className="mb-2 rounded-xl bg-white/10 px-3 py-2">
                <p className="truncate text-xs font-extrabold text-white">
                  {actor.role === "superadmin" ? "Superadmin" : actor.label}
                </p>
                <p className="mt-0.5 truncate text-[10px] font-medium text-emerald-200/70">
                  {scopeText}
                </p>
              </div>
            ) : null}
            <button
              type="button"
              onClick={logout}
              aria-label="Keluar"
              title="Keluar"
              className={`flex min-h-9 w-full items-center gap-2.5 rounded-xl px-3 text-xs font-bold text-emerald-100/75 transition hover:bg-rose-500/20 hover:text-rose-200 ${
                collapsed ? "justify-center px-0" : ""
              }`}
            >
              <LogOut className="h-4 w-4" />
              {collapsed ? null : "Keluar"}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        <div
          hidden={!mobileOpen}
          className="fixed inset-0 z-50 bg-slate-950/50 lg:hidden"
          onClick={closeMobileNavigation}
        >
          <aside
            ref={mobileNavigationRef}
            id="admin-mobile-navigation"
            role="dialog"
            aria-modal={mobileOpen ? "true" : undefined}
            aria-label="Navigasi admin"
            className="flex h-full w-72 max-w-[86vw] flex-col bg-[#134e35] text-white p-4 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-emerald-800/80">
              <div className="flex items-center gap-2.5">
                <svg className="w-6 h-6 text-emerald-400 fill-current" viewBox="0 0 24 24">
                  <path d="M12 3L1 9L12 15L21 10.09V17H23V9M5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" />
                </svg>
                <span className="font-bold text-base tracking-tight">Kampus Kita</span>
              </div>
              <button
                type="button"
                onClick={closeMobileNavigation}
                className="rounded-lg p-1.5 text-emerald-300 hover:text-white"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 flex-1 overflow-y-auto">{navContent(closeMobileNavigation)}</div>
            <div className="border-t border-emerald-800/80 pt-3">
              <div className="flex items-center justify-between px-2 text-xs text-emerald-200 mb-2">
                <span className="font-medium truncate">
                  {actor.role === "superadmin" ? "Admin / Superadmin" : actor.label}
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              </div>
              <button
                type="button"
                onClick={logout}
                className="flex min-h-9 w-full items-center gap-2.5 rounded-xl px-3 text-xs font-bold text-emerald-100 hover:bg-rose-500/20 hover:text-rose-200"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            </div>
          </aside>
        </div>

        {/* Main Content Canvas */}
        <main className="flex-1 min-w-0 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="mx-auto max-w-[1440px]">
          {scopeFilter && !scopeFilter.isAll ? (
            <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-200/90 bg-gradient-to-r from-emerald-50/90 via-teal-50/60 to-white p-3.5 text-xs shadow-xs animate-in fade-in slide-in-from-top-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-700 text-white shadow-xs">
                  <MapPinned className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-extrabold text-emerald-950 truncate">
                    Konteks Wilayah Aktif: <span className="underline decoration-emerald-500/60 decoration-2">{scopeFilter.label}</span>
                  </p>
                  <p className="text-[11px] text-emerald-800/80 truncate">
                    Marketplace, pengguna, transaksi, kurasi FYP &amp; ringkasan difokuskan pada daerah ini.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                {scopeFilter.provinceId ? (
                  <Link
                    href={`/admin/organization?province=${scopeFilter.provinceId}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900 shadow-2xs hover:bg-emerald-50 transition"
                  >
                    <Settings2 className="h-3.5 w-3.5 text-emerald-700" />
                    Pengaturan Wilayah {scopeFilter.label.replace("Provinsi ", "")}
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/admin/scope-context", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ scope: "all" }),
                    });
                    window.location.reload();
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/90 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
                  title="Kembalikan ke tampilan nasional"
                >
                  <X className="h-3.5 w-3.5 text-slate-400" />
                  Semua Kampus
                </button>
              </div>
            </div>
          ) : null}
          {children}
          </div>
        </main>
      </div>

      {/* Global Command Palette Modal (Cmd + K) */}
      {commandOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/45 p-4 pt-[15vh] backdrop-blur-sm" onClick={() => setCommandOpen(false)}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-100" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                ref={commandInputRef}
                type="text"
                value={commandSearch}
                onChange={(e) => setCommandSearch(e.target.value)}
                placeholder="Lompat ke menu atau ketik nama modul..."
                className="w-full text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-mono text-slate-400">ESC</kbd>
            </div>

            <div className="max-h-[360px] overflow-y-auto p-2">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Menu Workspace ({filteredCommands.length})
              </div>
              {filteredCommands.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">Modul tidak ditemukan</div>
              ) : (
                filteredCommands.map((item) => {
                  const Icon = iconByKey[item.key] || LayoutDashboard;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        router.push(item.href);
                        setCommandOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-950 focus:bg-emerald-50 focus:outline-none"
                    >
                      <div className="flex items-center gap-3">
                        <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100 text-slate-600">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span>{item.label}</span>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                    </button>
                  );
                })
              )}
            </div>

            <div className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-400 flex items-center justify-between">
              <span>Navigasi instan Founder & Superadmin</span>
              <span><kbd className="font-mono">↵</kbd> pilih</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
