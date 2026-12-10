"use client";

import { useEffect, useState, Suspense } from "react";
import Script from "next/script";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams, useRouter } from "next/navigation";
import { rupiah, soldFeeFrom, adFeeFrom } from "@/lib/fees";
import { optimizeSupabaseImageUrl } from "@/lib/imageUrl";
import ConfirmModal from "@/components/ConfirmModal";
import InputModal from "@/components/InputModal";
import { formatWa } from "@/lib/constants";
import { buildSlug } from "@/lib/slug";
import { Icon } from "@/components/Icons";
import { toast } from "sonner";
import QRISModal from "@/components/QRISModal";
import PushNotificationButton from "@/components/PushNotificationButton";
import BagikanIklan from "@/components/BagikanIklan";
import BlogPenulisPanel from "@/components/BlogPenulisPanel";
import UnifiedProfilePanel from "@/components/dashboard/UnifiedProfilePanel";
import OnboardingChecklistBanner from "@/components/dashboard/OnboardingChecklistBanner";
import SellerAnalyticsView from "@/components/dashboard/SellerAnalyticsView";
import UkmDashboardView from "@/components/dashboard/UkmDashboardView";
import OprecPengurusPanel from "@/components/oprec/OprecPengurusPanel";
import BuatOprecModal from "@/components/oprec/BuatOprecModal";
import UserOpenPoWorkspace from "@/components/open-po/UserOpenPoWorkspace";
import { useSesi } from "@/components/SesiProvider";
import { StatusBadge } from "@/components/ui/DesignSystem";
import { DASHBOARD_TABS, resolveDashboardTab } from "@/lib/dashboardTabs";

function statusBadge(s) {
  const map = {
    active: "success",
    pending: "warning",
    sold: "neutral",
    expired: "danger",
    suspended: "danger",
  };
  return map[s] || "neutral";
}

function daysLeft(expiredAt) {
  if (!expiredAt) return null;
  const diff = new Date(expiredAt) - new Date();
  if (diff <= 0) return { label: "Masa aktif habis", cls: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400", IconComponent: Icon.Clock3 };
  const days = Math.ceil(diff / 864e5);
  if (days <= 3) return { label: `Sisa ${days} hari`, cls: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400", IconComponent: Icon.AlertCircle };
  if (days <= 7) return { label: `Sisa ${days} hari`, cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", IconComponent: Icon.Clock3 };
  return null;
}

function DashboardInner() {
  const { wa: sesiWa, siap: sesiSiap } = useSesi();
  const params = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const [wa, setWa] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [items, setItems] = useState([]);
  const [sellerProfile, setSellerProfile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [loadError, setLoadError] = useState(false);

  const [wantedItems, setWantedItems] = useState([]);
  const [offers, setOffers] = useState([]);
  const [activeTab, setActiveTab] = useState("jual");
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // UKM / Organisasi state
  const [oprecList, setOprecList] = useState([]);
  const [oprecLoading, setOprecLoading] = useState(false);
  const [oprecLoaded, setOprecLoaded] = useState(false);
  const [pengurusPanel, setPengurusPanel] = useState(null); // oprec yang sedang dibuka panelnya
  const [buatOprecModal, setBuatOprecModal] = useState(false);
  const isUkmAccount = !!(sellerProfile?.account_type === "ukm" || sellerProfile?.ukm_verified || sellerProfile?.ukm_name);

  const [sponsoredModal, setSponsoredModal] = useState(null);
  const [sponsoredConfirm, setSponsoredConfirm] = useState(null);

  // Config from API (for dynamic admin WA number)
  const [cfg, setCfg] = useState(null);
  const [campuses, setCampuses] = useState([]);

  // Modal state
  const [soldModal, setSoldModal] = useState(null);
  const [soldPriceModal, setSoldPriceModal] = useState(null);
  const [stockModal, setStockModal] = useState(null);

  const [featuredModal, setFeaturedModal] = useState(null);
  const [featuredConfirm, setFeaturedConfirm] = useState(null);

  const [autobumpConfirm, setAutobumpConfirm] = useState(null);
  const [renewConfirm, setRenewConfirm] = useState(null);
  const [deleteListingConfirm, setDeleteListingConfirm] = useState(null);
  const [deleteWantedConfirm, setDeleteWantedConfirm] = useState(null);

  const [qrisModalItem, setQrisModalItem] = useState(null);
  const [openActionMenu, setOpenActionMenu] = useState(null);
  // Iklan yang sedang dibuka lembar "Bagikan"-nya.
  const [bagikan, setBagikan] = useState(null);
  const [activeQrisUrl, setActiveQrisUrl] = useState("");
  const [activeQrisFee, setActiveQrisFee] = useState(0);
  const [activeQrisOrderId, setActiveQrisOrderId] = useState("");

  const router = useRouter();

  function selectTab(tab, anchorId = "") {
    if (!DASHBOARD_TABS.includes(tab)) return;
    setActiveTab(tab);
    const currentTabParam = params.get("tab");
    if (tab === "jual" ? currentTabParam : currentTabParam !== tab) {
      router.push(tab === "jual" ? "/dashboard" : `/dashboard?tab=${tab}`, { scroll: false });
    }
    if (anchorId && typeof window !== "undefined") {
      const tryScroll = (attemptsLeft) => {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        if (attemptsLeft > 0) {
          setTimeout(() => tryScroll(attemptsLeft - 1), 150);
        }
      };
      setTimeout(() => tryScroll(10), 60);
    }
  }

  useEffect(() => {
    setMounted(true);
    fetch("/api/config")
      .then((r) => r.json())
      .then((d) => setCfg(d))
      .catch(() => {});
    fetch("/api/kampus", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.campuses)) setCampuses(d.campuses);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!openActionMenu && !qrisModalItem) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (qrisModalItem) setQrisModalItem(null);
        else if (openActionMenu) setOpenActionMenu(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [openActionMenu, qrisModalItem]);

  useEffect(() => {
    // Keep browser history, direct links, and the selected workspace in sync.
    setActiveTab(resolveDashboardTab(params.get("tab"), { isUkmAccount, loaded }));
    if (params.get("paid")) setNote("Pembayaran sukses! Barang segera ditampilkan.");
    if (params.get("pending")) setNote("Pembayaran pending. Selesaikan ya.");
    if (params.get("edited")) setNote("Detail jual barang berhasil diperbarui!");
  }, [params, loaded, isUkmAccount]);

  useEffect(() => {
    if (!wa) return;
    if (activeTab === "statistik" && !analytics) loadAnalytics(wa);
    if (activeTab === "ukm" && isUkmAccount && !oprecLoaded) loadOprec(wa);
    // Load tab-specific data for direct links and browser history navigation too.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, wa, isUkmAccount]);

  // Identitas dashboard datang dari sesi bersama.
  //
  // Dulu ia membaca localStorage lebih dulu dan baru menoleh ke
  // /api/auth/me kalau kosong. Dua akibatnya: (1) nomor basi di localStorage
  // — kuki sudah kedaluwarsa, atau peranti itu dipakai bergantian — dipercaya
  // apa adanya dan dashboard memuat akun yang salah; (2) panggilan
  // /api/auth/me kedua, sesudah Navbar memanggilnya juga.
  //
  // Sekarang kukinya yang menentukan, dan menunggu `siap` berarti tidak ada
  // lagi lemparan ke halaman login yang berkedip sepersekian detik sebelum
  // sesi selesai terbaca.
  useEffect(() => {
    if (!sesiSiap) return;
    if (!sesiWa) {
      router.push("/dashboard/login?next=" + encodeURIComponent(pathAsli()));
      return;
    }
    const cleanWa = formatWa(sesiWa) || sesiWa;
    setWa(cleanWa);
    load(cleanWa);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesiSiap, sesiWa]);

  async function load(num) {
    let raw = (num ?? wa)?.trim();
    if (!raw) return;
    const n = formatWa(raw) || raw;
    setWa(n);
    setBusy(true);
    setLoadError(false);
    try {
      const [resListings, resWanted, resOffers, resProfil] = await Promise.all([
        fetch(`/api/listings?seller_wa=${encodeURIComponent(n)}`),
        fetch(`/api/wanted?buyer_wa=${encodeURIComponent(n)}`),
        fetch(`/api/offers?seller_wa=${encodeURIComponent(n)}`),
        // Satu pintu. Dulu baris ini menembak /api/teman/profiles — kartu Cari
        // Teman dipakai sebagai sumber kebenaran untuk nama dan foto SELURUH
        // dashboard, lalu ditumpuk di atas profil penjual dengan rantai `||`.
        // Akibatnya siapa yang menang bergantung pada fitur mana yang kebetulan
        // diisi lebih dulu, dan identitas orang yang sama bisa berbeda antar
        // halaman. Sekarang sumbernya satu dan tahu perannya sendiri.
        fetch("/api/profil", { cache: "no-store" }),
      ]);
      const dataListings = await resListings.json();
      const dataWanted = await resWanted.json();
      const dataOffers = await resOffers.json();
      const dataProfil = await resProfil.json();
      const p = dataProfil?.profil || {};

      const mergedProfile = {
        ...(dataListings.profile || {}),
        ...p,
        name: p.name || dataListings.profile?.name || "Penjual",
        // Nama kolomnya `avatar_url`; `photo_url` dipertahankan di sini karena
        // itulah yang dibaca header dashboard dan beberapa komponen lain.
        photo_url: p.avatar_url || p.teman?.photo_url || "",
        campus: p.campus || "",
        faculty: p.faculty || "Umum",
        bio: p.bio || "",
      };

      setItems(dataListings.listings || []);
      setSellerProfile(mergedProfile);
      setWantedItems(dataWanted.listings || []);
      setOffers(dataOffers.offers || []);

      const isUkm = !!(mergedProfile?.account_type === "ukm" || mergedProfile?.ukm_verified || mergedProfile?.ukm_name);
      if (!loaded) {
        setActiveTab(resolveDashboardTab(params.get("tab"), { isUkmAccount: isUkm, loaded: true }));
      }
      setLoaded(true);
      localStorage.setItem("seller_wa", n);
    } catch (e) {
      console.error(e);
      setLoadError(true);
      toast.error("Gagal memuat data dashboard. Periksa koneksi internet lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function loadAnalytics(num) {
    const raw = (num ?? wa)?.trim();
    if (!raw) return;
    const n = formatWa(raw) || raw;
    setAnalyticsLoading(true);
    try {
      const res = await fetch(`/api/analytics/seller?wa=${encodeURIComponent(n)}`);
      const data = await res.json();
      setAnalytics(data);
    } catch (_) {
    } finally {
      setAnalyticsLoading(false);
    }
  }

  async function loadOprec(num) {
    const raw = (num ?? wa)?.trim();
    if (!raw) return;
    const n = formatWa(raw) || raw;
    setOprecLoading(true);
    try {
      const res = await fetch(`/api/oprec?ukm_wa=${encodeURIComponent(n)}&status=all`);
      const data = await res.json();
      setOprecList(data.oprecs || []);
      setOprecLoaded(true);
    } catch (_) {
    } finally {
      setOprecLoading(false);
    }
  }

  async function resolveWanted(id) {
    setBusy(true);
    try {
      const res = await fetch(`/api/wanted/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resolve" }),
      });
      if (!res.ok) throw new Error("Gagal menyelesaikan postingan");
      load(wa);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  function deleteListing(id, title) {
    setDeleteListingConfirm({ id, title });
  }

  async function confirmDeleteListing() {
    if (!deleteListingConfirm) return;
    const { id } = deleteListingConfirm;
    setDeleteListingConfirm(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/listings/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus barang jualan");
      toast.success("Barang jualan berhasil dihapus.");
      load(wa);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  function deleteWanted(id) {
    setDeleteWantedConfirm({ id });
  }

  async function confirmDeleteWanted() {
    if (!deleteWantedConfirm) return;
    const { id } = deleteWantedConfirm;
    setDeleteWantedConfirm(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/wanted/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Gagal menghapus postingan");
      toast.success("Postingan dicari berhasil dihapus");
      load(wa);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function patch(id, body) {
    const res = await fetch(`/api/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, seller_wa: wa }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal menyimpan perubahan");
    return data;
  }

  // Mark sold — 1-klik langsung jika tanpa komisi, atau konfirmasi jika ada komisi
  async function quickMarkSold(item) {
    const price = Number(item?.price) || 0;
    const fee = soldFeeFrom(cfg?.pricing, price);
    if (fee > 0) {
      setSoldPriceModal({ item, price, fee });
      return;
    }
    try {
      await patch(item.id, { action: "mark_sold", sold_price: price });
      toast.success(`"${item.title}" ditandai terjual.`);
      load(wa);
    } catch (e) {
      toast.error(e.message);
    }
  }

  // Mark sold — step 1: input harga (tetap tersedia bila ingin ubah harga jual)
  function openMarkSold(item) {
    setSoldModal(item);
  }

  // Mark sold — step 2: konfirmasi setelah harga dimasukkan
  function onSoldPriceEntered(item, priceStr) {
    const price = Number(priceStr);
    if (!price || isNaN(price)) return;
    setSoldModal(null);
    setSoldPriceModal({ item, price, fee: soldFeeFrom(cfg?.pricing, price) });
  }

  // Mark sold — step 3: eksekusi
  async function doMarkSold() {
    if (!soldPriceModal) return;
    const { item, price } = soldPriceModal;
    setSoldPriceModal(null);
    try {
      const data = await patch(item.id, { action: "mark_sold", sold_price: price });
      toast.success("Barang berhasil ditandai terjual.");
      if (data.paymentUrl && data.fee > 0) {
        setActiveQrisUrl(data.paymentUrl);
        setActiveQrisFee(data.finalAmount || data.fee);
        setActiveQrisOrderId(data.orderId || "");
      }
      load(wa);
    } catch (e) {
      toast.error(e.message);
    }
  }

  // Update stok — step 1: input stok
  function openUpdateStock(item) {
    setStockModal(item);
  }

  // Update stok — eksekusi
  async function doUpdateStock(stockStr) {
    const stock = Number(stockStr);
    if (isNaN(stock)) return;
    // Bug #3 Fix: Simpan referensi stockModal ke variable lokal SEBELUM di-null-kan,
    // karena setStockModal(null) bersifat async dan state lama tidak bisa dibaca
    // setelah null di-set. Mengakses stockModal.id setelah null → TypeError crash.
    const modalTarget = stockModal;
    setStockModal(null);
    try {
      const data = await patch(modalTarget.id, { action: "update_stock", stock });
      if (stock === 0 && data.fee > 0) {
        toast.success("Barang ditandai terjual. Silakan lunasi komisi sukses di bagian Tagihan Pending.");
      } else {
        toast.success("Stok berhasil diperbarui");
      }
      load(wa);
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function pay(url, body, label) {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memproses pembayaran");

      if (data.freeBumpUsed) {
        toast.success(
          data.dailyFreeBumpUsed
            ? "Iklan berhasil disundul gratis! Barangmu naik ke atas katalog."
            : "Berhasil disundul menggunakan Kuota Free Bump!"
        );
        load(wa);
        return;
      }

      if (data.paymentUrl) {
        setActiveQrisUrl(data.paymentUrl);
        // Gunakan finalAmount (total KlikQris termasuk kode unik) sebagai nominal yang harus dibayar
        const feeToShow = data.finalAmount || data.fee || data.amount;
        if (label === 'autobump') setActiveQrisFee(feeToShow || 15000);
        else if (label === 'bump') setActiveQrisFee(feeToShow || 1000);
        else if (label === 'featured') setActiveQrisFee(feeToShow || body.total || body.days * 5000);
        else if (label === 'renewal') setActiveQrisFee(feeToShow || 10000);
        else if (label === 'subscribe') setActiveQrisFee(feeToShow || 49000);
        else if (label === 'sponsored') setActiveQrisFee(feeToShow || (body.days || 1) * 7000);
        else if (label === 'sold_fee') setActiveQrisFee(feeToShow || 0);
        setActiveQrisOrderId(data.orderId || "");
      } else {
        setNote(`Tidak bisa memproses ${label}: link pembayaran tidak ditemukan.`);
      }
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  function bump(item) {
    return pay("/api/payments/bump", { listing_id: item.id }, "bump");
  }

  // Featured — step 1: input hari
  function openFeatured(item) {
    setFeaturedModal(item);
  }

  // Featured — step 2: konfirmasi bayar
  function onFeaturedDaysEntered(daysStr) {
    const days = Number(daysStr);
    if (!days || isNaN(days) || days < 1) return;
    setFeaturedModal(null);
    setFeaturedConfirm({ item: featuredModal, days, total: days * 5000 });
  }

  // Featured — eksekusi
  function doFeatured() {
    const { item, days } = featuredConfirm;
    setFeaturedConfirm(null);
    pay("/api/payments/featured", { listing_id: item.id, days, per_day: 5000 }, "featured");
  }

  // Autobump
  function doAutobump() {
    const { item } = autobumpConfirm;
    setAutobumpConfirm(null);
    pay("/api/payments/autobump", { listing_id: item.id }, "autobump");
  }

  // Renew (Perpanjang)
  function doRenew() {
    const { item } = renewConfirm;
    setRenewConfirm(null);
    pay("/api/payments/renew", { listing_id: item.id, seller_wa: wa }, "renewal");
  }

  const active = items.filter((i) => i.status === "active");
  const soldItems = items.filter((i) => i.status === "sold");
  const pendingItems = items.filter((i) => i.status === "pending");
  const otherItems = items.filter((i) => i.status === "expired" || i.status === "suspended");
  const totalFee = soldItems.reduce((s, i) => s + (i.sold_fee || 0), 0);
  const totalViews = items.reduce((s, i) => s + (i.views || 0), 0);

  if (!mounted) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 animate-pulse motion-reduce:animate-none space-y-6">
        <div className="h-32 rounded-3xl bg-gray-100 dark:bg-slate-800/50" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="h-10 rounded-xl bg-gray-100 dark:bg-slate-800/50" />
          <div className="h-10 rounded-xl bg-gray-100 dark:bg-slate-800/50" />
          <div className="h-10 rounded-xl bg-gray-100 dark:bg-slate-800/50" />
          <div className="h-10 rounded-xl bg-gray-100 dark:bg-slate-800/50" />
        </div>
        <div className="h-64 rounded-2xl bg-gray-100 dark:bg-slate-800/50" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-24 lg:pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">

      {/* ===== Modals ===== */}

      {/* Input harga jual */}
      <InputModal
        open={!!soldModal}
        title="Harga Jual Final"
        label="Harga jual (Rp)"
        type="number"
        min={0}
        defaultValue={soldModal?.price || ""}
        placeholder="Masukkan harga deal"
        confirmLabel="Lanjut"
        onConfirm={(val) => onSoldPriceEntered(soldModal, val)}
        onClose={() => setSoldModal(null)}
      />

      {/* Lembar "Bagikan" satu iklan — dipanggil dari tombol di kartu iklan. */}
      {bagikan && <BagikanIklan listing={bagikan} onClose={() => setBagikan(null)} />}

      {/* Konfirmasi mark sold */}
      <ConfirmModal
        open={!!soldPriceModal}
        title="Konfirmasi Terjual"
        message={
          soldPriceModal && (
            <div className="space-y-2">
              <p>Tandai <strong>{soldPriceModal.item.title}</strong> sebagai terjual?</p>
              <p className="text-gray-600 dark:text-slate-300">
                Harga jual: <strong>{rupiah(soldPriceModal.price)}</strong>
              </p>
              {soldPriceModal.fee > 0 && (
                <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 dark:bg-amber-900/20 dark:border-amber-900/50 text-sm">
                  <p className="inline-flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                    <Icon.AlertCircle className="h-4 w-4" aria-hidden="true" />
                    Barang langsung diturunkan
                  </p>
                  <p className="text-amber-700 dark:text-amber-400 mt-1">
                    Fee komisi <strong>{rupiah(soldPriceModal.fee)}</strong> akan muncul sebagai tagihan. Bayar via QRIS sekarang atau nanti.
                  </p>
                </div>
              )}
            </div>
          )
        }
        confirmLabel="Ya, Tandai Terjual"
        onConfirm={doMarkSold}
        onClose={() => setSoldPriceModal(null)}
      />

      {/* Input stok baru */}
      <InputModal
        open={!!stockModal}
        title="Update Stok"
        label={`Stok baru untuk "${stockModal?.title}"`}
        type="number"
        min={0}
        defaultValue={stockModal?.stock ?? ""}
        placeholder="0"
        confirmLabel="Simpan Stok"
        onConfirm={doUpdateStock}
        onClose={() => setStockModal(null)}
        hint="Stok 0 akan otomatis mengubah status menjadi Terjual"
      />

      {/* Input hari featured */}
      <InputModal
        open={!!featuredModal}
        title="Unggulkan Barang"
        label="Berapa hari featured?"
        type="number"
        min={1}
        defaultValue="1"
        placeholder="1"
        confirmLabel="Lanjut"
        onConfirm={onFeaturedDaysEntered}
        onClose={() => setFeaturedModal(null)}
        hint="Rp5.000 / hari: barang tampil di banner utama"
      />

      {/* Konfirmasi bayar featured */}
      <ConfirmModal
        open={!!featuredConfirm}
        title="Konfirmasi Featured"
        message={
          featuredConfirm && (
            <div>
              <p>
                Featured <strong>{featuredConfirm.item.title}</strong> selama{" "}
                <strong>{featuredConfirm.days} hari</strong>?
              </p>
              <p className="mt-2 text-[var(--text-subtle)]">
                Total: <strong className="text-[#1d1d1f] dark:text-white">{rupiah(featuredConfirm.total)}</strong>
              </p>
            </div>
          )
        }
        confirmLabel="Bayar Sekarang"
        onConfirm={doFeatured}
        onClose={() => setFeaturedConfirm(null)}
      />

      {/* Input hari sponsored */}
      <InputModal
        open={!!sponsoredModal}
        title="Promosikan Barang"
        label="Berapa hari ingin disponsori?"
        type="number"
        min={1}
        defaultValue="1"
        placeholder="1"
        confirmLabel="Lanjut"
        onConfirm={(daysStr) => {
          const days = Number(daysStr);
          if (!days || isNaN(days) || days < 1) return;
          setSponsoredModal(null);
          setSponsoredConfirm({ item: sponsoredModal, days, total: days * 7000 });
        }}
        onClose={() => setSponsoredModal(null)}
        hint="Rp7.000 / hari: barang tampil paling atas dengan label Sponsor"
      />
      <ConfirmModal
        open={!!sponsoredConfirm}
        title="Konfirmasi Sponsored"
        message={
          sponsoredConfirm && (
            <div>
              <p>Promosikan barang <strong>{sponsoredConfirm.item.title}</strong> selama <strong>{sponsoredConfirm.days} hari</strong>?</p>
              <p className="mt-2 text-[var(--text-subtle)]">Total: <strong className="text-[#1d1d1f] dark:text-white">{rupiah(sponsoredConfirm.total)}</strong></p>
            </div>
          )
        }
        confirmLabel="Bayar Sekarang"
        onConfirm={() => {
          const { item, days } = sponsoredConfirm;
          setSponsoredConfirm(null);
          pay("/api/payments/sponsored", { listing_id: item.id, days }, "sponsored");
        }}
        onClose={() => setSponsoredConfirm(null)}
      />

      {/* Konfirmasi bayar autobump */}
      <ConfirmModal
        open={!!autobumpConfirm}
        title="Konfirmasi Auto-Bump"
        message={
          autobumpConfirm && (
            <div>
              <p>
                Aktifkan Auto-Bump untuk <strong>{autobumpConfirm.item.title}</strong>?
              </p>
              <ul className="mt-2 list-inside list-disc text-sm text-[var(--text-subtle)] space-y-1">
                <li>Barang otomatis naik ke atas setiap jam 8 pagi.</li>
                <li>Berlaku selama 7 hari berturut-turut.</li>
              </ul>
              <p className="mt-3 text-[var(--text-subtle)]">
                Total: <strong className="text-[#1d1d1f] dark:text-white">{rupiah(15000)}</strong>
              </p>
            </div>
          )
        }
        confirmLabel="Bayar Rp 15.000"
        onConfirm={doAutobump}
        onClose={() => setAutobumpConfirm(null)}
      />

      {/* Konfirmasi bayar perpanjang (renew) */}
      <ConfirmModal
        open={!!renewConfirm}
        title="Konfirmasi Perpanjang Masa Tayang"
        message={
          renewConfirm && (
            <div>
              <p>
                Perpanjang masa tayang barang <strong>{renewConfirm.item.title}</strong>?
              </p>
              <ul className="mt-2 list-inside list-disc text-sm text-gray-600 dark:text-slate-300 space-y-1">
                <li>Barang akan kembali aktif dan naik ke atas feed.</li>
                <li>Masa tayang bertambah.</li>
              </ul>
            </div>
          )
        }
        confirmLabel="Lanjut Pembayaran"
        onConfirm={doRenew}
        onClose={() => setRenewConfirm(null)}
      />

      {/* Konfirmasi hapus barang jualan */}
      <ConfirmModal
        open={!!deleteListingConfirm}
        title="Hapus Barang Jualan Permanen"
        message={
          deleteListingConfirm && (
            <p>
              Hapus barang <strong>&ldquo;{deleteListingConfirm.title}&rdquo;</strong> secara permanen? Aksi ini tidak dapat dibatalkan.
            </p>
          )
        }
        confirmLabel="Ya, Hapus"
        onConfirm={confirmDeleteListing}
        onClose={() => setDeleteListingConfirm(null)}
      />

      {/* Konfirmasi hapus postingan dicari */}
      <ConfirmModal
        open={!!deleteWantedConfirm}
        title="Hapus Postingan Dicari"
        message="Hapus postingan dicari ini secara permanen?"
        confirmLabel="Ya, Hapus"
        onConfirm={confirmDeleteWanted}
        onClose={() => setDeleteWantedConfirm(null)}
      />

      <QRISModal 
        qrisUrl={activeQrisUrl} 
        fee={activeQrisFee} 
        transactionId={activeQrisOrderId}
        onClose={() => { setActiveQrisUrl(""); load(wa); }} 
      />

      {/* ===== UI ===== */}

      {/* ===== DASHBOARD SHELL (Stitch Desktop Sidebar + Mobile-First Main) ===== */}
      <div className="lg:grid lg:grid-cols-12 lg:gap-7 lg:items-start">
        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 bg-[var(--bg-surface-1)] rounded-[18px] p-4 border border-[var(--border-hairline)] sticky top-24 space-y-1">
          <Link
            href={isUkmAccount ? "/jual?type=danus" : "/jual"}
            className="mb-3 w-full min-h-11 flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[#134e35] hover:bg-[#0b3826] text-white transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[18px]">add</span>
            <span>{isUkmAccount ? "+ Danus / Merch" : "+ Jual Barang"}</span>
          </Link>

          {[
            { id: "jual", label: isUkmAccount ? "Danus & Barang" : "Barang Jualan", icon: "shopping_bag", count: active.length, anchor: "dashboard-workspace-panel" },
            { id: "open-po", label: "Open PO", icon: "calendar_today", anchor: "dashboard-workspace-panel" },
            { id: "dicari", label: "Barang Dicari (WTB)", icon: "campaign", count: wantedItems.length, anchor: "dashboard-workspace-panel" },
            { id: "tawaran", label: "Tawaran Masuk", icon: "chat_bubble_outline", count: offers.filter((o) => o.status === "pending").length, anchor: "dashboard-workspace-panel" },
            { id: "statistik", label: "Performa", icon: "bar_chart", anchor: "dashboard-workspace-panel" },
          ].map((nav) => {
            const targetTab = nav.target || nav.id;
            const isActive = activeTab === targetTab;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => selectTab(targetTab, nav.anchor)}
                className={`w-full min-h-11 flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  isActive
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "text-[var(--text-muted)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-[18px]">{nav.icon}</span>
                  {nav.label}
                </span>
                {typeof nav.count === "number" && nav.count > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isActive ? "bg-white/20 text-white dark:bg-[#1d1d1f]/15 dark:text-[#1d1d1f]" : "bg-[var(--bg-surface-2)] text-[var(--text-ink)]"}`}>
                    {nav.count}
                  </span>
                )}
              </button>
            );
          })}

          <div className="my-3 border-t border-[var(--border-hairline)]" />

          <Link
            href="/dashboard/portofolio"
            className="w-full min-h-11 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold bg-[#134e35]/10 dark:bg-[#34d399]/15 text-[#134e35] dark:text-[#34d399] hover:bg-[#134e35] hover:text-white dark:hover:bg-[#134e35] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
          >
            <span className="flex items-center gap-2.5">
              <span aria-hidden="true" className="material-symbols-outlined text-[18px]">badge</span>
              <span>Web Portofolio Saya</span>
            </span>
            <span aria-hidden="true" className="material-symbols-outlined text-[15px]">open_in_new</span>
          </Link>

          {[
            { id: "profil", label: "Profil & Toko", icon: "person_outline" },
            { id: "pro", label: "Kampus Kita PRO", icon: "workspace_premium", highlight: true },
            { id: "referral", label: "Referral", icon: "group_add" },
            { id: "blog", label: "Blog / Penulis", icon: "edit_note" },
            ...(isUkmAccount ? [{ id: "ukm", label: "UKM / Organisasi", icon: "apartment" }] : []),
          ].map((nav) => {
            const isActive = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => selectTab(nav.id)}
                className={`w-full min-h-11 flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  isActive
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : nav.highlight
                      ? "text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                      : "text-[var(--text-muted)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                }`}
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">{nav.icon}</span>
                {nav.label}
              </button>
            );
          })}
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 min-w-0">
          {/* Header */}
          <header className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-ink)] tracking-tight">
                Dashboard Saya
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-subtle)]">
                Kelola jual beli, Open PO, dan aktivitas toko kamu.
              </p>
            </div>
            <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:items-center">
              {wa && <PushNotificationButton wa={wa} />}
              <Link
                href="/dashboard/portofolio"
                className="inline-flex items-center justify-center gap-1.5 min-h-11 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] hover:border-[#134e35] dark:hover:border-[#34d399] text-[var(--text-ink)] px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]">badge</span>
                <span>Buat / Edit Portofolio</span>
              </Link>
              {loaded && (
                <Link
                  href={isUkmAccount ? "/jual?type=danus" : "/jual"}
                  className="inline-flex items-center justify-center gap-1.5 min-h-11 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[16px]">add</span>
                  <span>{isUkmAccount ? "Tambah Danus / Merch" : "Jual Barang"}</span>
                </Link>
              )}
            </div>
          </header>

          {loaded && (
            <OnboardingChecklistBanner
              profil={sellerProfile}
              wa={wa}
              campuses={campuses}
              onOpenProfil={(anchorId) => selectTab("profil", anchorId || "tautkan-wa")}
              onCampusSaved={(newCampus, updatedProfil) => {
                setSellerProfile((prev) => ({
                  ...(prev || {}),
                  ...(updatedProfil || {}),
                  campus: newCampus,
                }));
              }}
            />
          )}

          {/* Store Profile Card */}
          <section className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] mb-5 rounded-[18px] p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-2)] text-lg font-bold text-[#134e35] dark:text-[#34d399]">
                  {sellerProfile?.photo_url ? (
                    <Image
                      src={sellerProfile.photo_url}
                      alt="Avatar"
                      fill
                      className="object-cover"
                    />
                  ) : sellerProfile?.name ? (
                    sellerProfile.name.charAt(0).toUpperCase()
                  ) : (
                    <span aria-hidden="true" className="material-symbols-outlined text-[24px]">storefront</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-bold tracking-tight text-[var(--text-ink)]">
                      {sellerProfile?.ukm_name || sellerProfile?.name || "Toko Kampus"}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                      <span aria-hidden="true" className="material-symbols-outlined text-[12px]">check_circle</span>
                      Aktif
                    </span>
                    {isUkmAccount && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#134e35]/10 dark:bg-[#34d399]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#134e35] dark:text-[#34d399]">
                        UKM / BEM
                      </span>
                    )}
                    {sellerProfile?.subscription_tier === "pro" && new Date(sellerProfile?.subscription_expires_at) > new Date() && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                        PRO
                      </span>
                    )}
                    {sellerProfile?.distributor && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 dark:bg-orange-950/60 px-2.5 py-0.5 text-[10px] font-bold text-orange-700 dark:text-orange-400">
                        DISTRIBUTOR
                      </span>
                    )}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-subtle)]">
                    <span>Akun Penjual • {wa || "Nomor terhubung"}</span>
                    {sellerProfile?.free_bumps > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-2)] px-2 py-0.5 text-[10px] font-bold text-[var(--text-ink)]">
                        {sellerProfile.free_bumps}x Free Bump
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => selectTab("profil")}
                  className="inline-flex items-center justify-center min-h-11 px-4 py-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-2)] text-xs font-semibold text-[var(--text-ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  Edit Profil Toko
                </button>
                {sellerProfile?.slug && (
                  <a
                    href={isUkmAccount ? "/organisasi" : `/toko/${sellerProfile.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center min-h-11 px-4 py-2 rounded-full bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-ink)] hover:bg-[#134e35] hover:text-white hover:border-[#134e35] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    {isUkmAccount ? "Direktori" : "Lihat Toko"}
                  </a>
                )}
              </div>
            </div>
          </section>

          {/* 4 KPI Cards (Stitch Grid) — hanya tampil di tab Barang Jualan agar tab lain langsung naik ke atas */}
          {loaded && activeTab === "jual" && (
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
              <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-4 border border-[var(--border-hairline)]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-subtle)]">
                  <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]">inventory_2</span>
                  Barang aktif
                </div>
                <p className="mt-1.5 text-2xl font-bold text-[var(--text-ink)]">{active.length}</p>
              </div>
              <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-4 border border-[var(--border-hairline)]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-subtle)]">
                  <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]">chat_bubble_outline</span>
                  Tawaran masuk
                </div>
                <p className="mt-1.5 text-2xl font-bold text-[var(--text-ink)]">
                  {offers.filter((o) => o.status === "pending").length}
                </p>
              </div>
              <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-4 border border-[var(--border-hairline)]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-subtle)]">
                  <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]">visibility</span>
                  Total dilihat
                </div>
                <p className="mt-1.5 text-2xl font-bold text-[var(--text-ink)]">
                  {totalViews.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="bg-[var(--bg-surface-1)] rounded-[18px] p-4 border border-[var(--border-hairline)]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-subtle)]">
                  <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]">shopping_cart</span>
                  Barang terjual
                </div>
                <p className="mt-1.5 text-2xl font-bold text-[var(--text-ink)]">{soldItems.length}</p>
              </div>
            </section>
          )}

          {/* Mobile Portofolio & PRO Cards (tanpa duplikasi bar Akses Cepat) */}
          {loaded && (
            <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
              <Link
                href="/dashboard/portofolio"
                className="w-full text-left bg-[var(--bg-surface-1)] rounded-[18px] p-3.5 border border-[var(--border-hairline)] flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#134e35] text-white flex items-center justify-center shrink-0">
                    <span aria-hidden="true" className="material-symbols-outlined text-[20px]">badge</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[var(--text-ink)]">Web Portofolio Saya</span>
                    </div>
                    <p className="text-[10px] text-[var(--text-subtle)]">Buat web CV pribadi kampuskita.my.id/username</p>
                  </div>
                </div>
                <span aria-hidden="true" className="material-symbols-outlined text-[var(--text-subtle)] text-[18px]">chevron_right</span>
              </Link>

              <button
                type="button"
                onClick={() => selectTab("pro")}
                className="w-full text-left bg-[var(--bg-surface-1)] rounded-[18px] p-3.5 border border-[var(--border-hairline)] flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <span aria-hidden="true" className="material-symbols-outlined material-symbols-fill text-[20px]">star</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[var(--text-ink)]">Kampus Kita PRO</span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#451a03] text-[9px] font-bold">PRO</span>
                    </div>
                    <p className="text-[10px] text-[var(--text-subtle)]">Tingkatkan visibilitas dan fitur toko</p>
                  </div>
                </div>
                <span aria-hidden="true" className="material-symbols-outlined text-[var(--text-subtle)] text-[18px]">chevron_right</span>
              </button>
            </div>
          )}

      {note && (
        <div className="mb-6 rounded-[18px] bg-[#134e35]/10 dark:bg-[#34d399]/15 border border-[#134e35]/20 dark:border-[#34d399]/30 px-4 py-3 text-xs font-semibold text-[#134e35] dark:text-[#34d399]">
          {note}
        </div>
      )}

      {/* Bug #2 Fix: Tampilkan UI error yang jelas + tombol retry kalau load() gagal */}
      {loadError && !busy && (
        <div className="mb-6 rounded-[18px] bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <Icon.AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-300 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <div className="flex-1">
            <p className="text-sm font-bold text-rose-800 dark:text-rose-200">Gagal memuat data dashboard</p>
            <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">Periksa koneksi internet lalu coba lagi. Jika masalah berlanjut, coba muat ulang halaman.</p>
          </div>
          <button
            type="button"
            onClick={() => load(wa)}
            className="min-h-11 px-4 py-2 rounded-full text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white active:scale-95 transition-all shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
          >
            <Icon.RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Coba Lagi
          </button>
        </div>
      )}

      {busy && !loaded && (

        <div className="mt-6 space-y-6">
          <div className="flex gap-2 border-b border-[var(--border-hairline)]">
            <div className="h-8 w-32 animate-pulse motion-reduce:animate-none bg-[var(--bg-surface-2)] rounded-t-md"></div>
            <div className="h-8 w-32 animate-pulse motion-reduce:animate-none bg-[var(--bg-surface-1)] rounded-t-md"></div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-[18px] animate-pulse motion-reduce:animate-none bg-[var(--bg-surface-1)] border border-[var(--border-hairline)]"></div>
            ))}
          </div>
        </div>
      )}


      {loaded && (
        <>
          {/* Mobile navigation layer for dashboard workspace (desktop uses left sidebar). */}
          <nav
            aria-label="Bagian dashboard"
            className="lg:hidden sticky top-12 z-30 mb-5 flex min-w-0 gap-1 overflow-x-auto rounded-[18px] border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {(isUkmAccount ? [
              {
                id: "ukm",
                label: "UKM",
                IconComponent: Icon.Landmark,
                active: activeTab === "ukm",
                count: oprecList.filter((item) => item.status === "active").length,
                onClick: () => selectTab("ukm"),
              },
            ] : []).concat([
              {
                id: "jual",
                label: isUkmAccount ? "Danus" : "Barang",
                IconComponent: Icon.Package,
                active: activeTab === "jual" || activeTab === "dicari",
                count: active.length,
                onClick: () => selectTab(activeTab === "dicari" ? "dicari" : "jual"),
              },
              {
                id: "open-po",
                label: "Open PO",
                IconComponent: Icon.ShoppingBag,
                active: activeTab === "open-po",
                onClick: () => selectTab("open-po"),
              },
              {
                id: "tawaran",
                label: "Tawaran",
                IconComponent: Icon.MessageCircle,
                active: activeTab === "tawaran",
                count: offers.filter((offer) => offer.status === "pending").length,
                badgeColor: "bg-rose-500 text-white",
                onClick: () => selectTab("tawaran"),
              },
              {
                id: "performa",
                label: "Performa",
                IconComponent: Icon.Eye,
                active: ["statistik", "pro", "referral"].includes(activeTab),
                onClick: () => selectTab(["statistik", "pro", "referral"].includes(activeTab) ? activeTab : "statistik"),
              },
              {
                id: "akun",
                label: "Profil",
                IconComponent: Icon.User,
                active: activeTab === "profil" || activeTab === "blog",
                onClick: () => selectTab(["profil", "blog"].includes(activeTab) ? activeTab : "profil"),
              },
            ]).map((hub) => (
              <button
                key={hub.id}
                onClick={hub.onClick}
                type="button"
                aria-pressed={hub.active}
                className={`relative flex min-h-12 min-w-[68px] flex-1 shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-[10px] font-semibold transition-colors sm:min-w-0 sm:py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  hub.active
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                }`}
              >
                <hub.IconComponent className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="max-w-full truncate">{hub.label}</span>
                {typeof hub.count === "number" && hub.count > 0 && (
                  <span className={`absolute right-1 top-1 rounded-full px-1 py-0.5 text-[8px] font-bold ${hub.badgeColor || (hub.active ? "bg-white/25 text-white dark:bg-[#1d1d1f]/15 dark:text-[#1d1d1f]" : "bg-[#134e35]/10 text-[#134e35] dark:bg-[#34d399]/20 dark:text-[#34d399]")}`}>
                    {hub.count}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* Quick 1-tap sub-workspace switcher on mobile */}
          <div
            role="group"
            aria-label="Akses cepat sub-workspace"
            className="lg:hidden mb-4 flex min-w-0 items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[
              { id: "dicari", label: "Dicari (WTB)", IconComponent: Icon.Search, count: wantedItems.length },
              { id: "pro", label: "PRO", IconComponent: Icon.Star, highlight: true },
              { id: "referral", label: "Referral", IconComponent: Icon.Share },
              { id: "blog", label: "Blog", IconComponent: Icon.Edit2 },
            ].map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id, "dashboard-workspace-panel")}
                  aria-pressed={isActive}
                  className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                    isActive
                      ? "border-[#134e35] bg-[#134e35] text-white dark:border-[#34d399] dark:bg-[#34d399] dark:text-[#0b1914]"
                      : item.highlight
                        ? "border-amber-200 bg-amber-50/80 text-amber-800 hover:bg-amber-100 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface-1)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                  }`}
                >
                  <item.IconComponent className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                  {typeof item.count === "number" && item.count > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        isActive
                          ? "bg-white/20 text-white dark:bg-black/15 dark:text-[#0b1914]"
                          : "bg-[var(--bg-surface-2)] text-[var(--text-ink)]"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* SUB-TABS ROW (Contextual inside active category) */}
          <div id="dashboard-workspace-panel" />
          {(activeTab === "jual" || activeTab === "dicari") && (
            <div role="group" aria-label="Barang dan kebutuhan" className="mb-5 flex min-w-0 items-center gap-1 overflow-x-auto rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => selectTab("jual")}
                aria-pressed={activeTab === "jual"}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  activeTab === "jual"
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Icon.Package className="h-3.5 w-3.5" aria-hidden="true" />
                  Barang Dijual ({items.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => selectTab("dicari")}
                aria-pressed={activeTab === "dicari"}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  activeTab === "dicari"
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Icon.Search className="h-3.5 w-3.5" aria-hidden="true" />
                  Kebutuhan Dicari ({wantedItems.length})
                </span>
              </button>
            </div>
          )}

          {(activeTab === "statistik" || activeTab === "pro" || activeTab === "referral") && (
            <div role="group" aria-label="Performa akun" className="mb-5 flex min-w-0 items-center gap-1 overflow-x-auto rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => selectTab("statistik")}
                aria-pressed={activeTab === "statistik"}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  activeTab === "statistik"
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Icon.Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Statistik Kinerja
                </span>
              </button>
              <button
                type="button"
                onClick={() => selectTab("pro")}
                aria-pressed={activeTab === "pro"}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  activeTab === "pro"
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Icon.Star className="h-3.5 w-3.5" aria-hidden="true" />
                  Paket PRO Langganan
                </span>
              </button>
              <button
                type="button"
                onClick={() => selectTab("referral")}
                aria-pressed={activeTab === "referral"}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  activeTab === "referral"
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Icon.Share className="h-3.5 w-3.5" aria-hidden="true" />
                  Program Referral
                </span>
              </button>
            </div>
          )}

          {(activeTab === "profil" || activeTab === "blog") && (
            <div role="group" aria-label="Profil dan tulisan" className="mb-5 flex min-w-0 items-center gap-1 overflow-x-auto rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => selectTab("profil")}
                aria-pressed={activeTab === "profil"}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  activeTab === "profil"
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Icon.User className="h-3.5 w-3.5" aria-hidden="true" />
                  Biodata Satu Pintu
                </span>
              </button>
              <button
                type="button"
                onClick={() => selectTab("blog")}
                aria-pressed={activeTab === "blog"}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  activeTab === "blog"
                    ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                    : "text-[var(--text-subtle)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-ink)]"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Icon.Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Tulis Blog Mahasiswa
                </span>
              </button>
            </div>
          )}

          {/* ===== TAB UKM / ORGANISASI ===== */}
          {activeTab === "ukm" && isUkmAccount && (
            <UkmDashboardView
              sellerProfile={sellerProfile}
              wa={wa}
              items={items}
              onRefresh={() => load(wa)}
              onOpenBumpModal={(item) => bump(item)}
              onOpenBagikanModal={(item) => setBagikan(item)}
            />
          )}

          {activeTab === "open-po" ? (
            <UserOpenPoWorkspace embedded />
          ) : activeTab === "tawaran" ? (

            <div className="space-y-5">
              <h2 className="section-heading">Tawaran Harga Masuk</h2>
              {offers.length === 0 ? (
                <div className="mt-3 flex flex-col items-center justify-center rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-4 py-12 text-center">
                  <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--bg-surface-2)] text-[#134e35] dark:text-[#34d399]">
                    <Icon.MessageCircle className="h-8 w-8" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-[var(--text-ink)] mb-1">Belum ada tawaran</h3>
                  <p className="text-sm text-[var(--text-subtle)]">Tawaran dari pembeli akan muncul di sini.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {["pending", "accepted", "rejected"].map((statusGroup) => {
                    const grouped = offers.filter((o) => o.status === statusGroup);
                    if (!grouped.length) return null;
                    const MetaIcon = statusGroup === "pending" ? Icon.Clock3 : statusGroup === "accepted" ? Icon.Check : Icon.X;
                    const label = statusGroup === "pending" ? "Menunggu" : statusGroup === "accepted" ? "Diterima" : "Ditolak";
                    return (
                      <div key={statusGroup}>
                        <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-subtle)] uppercase tracking-wider mb-2">
                          <MetaIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          {label}
                        </p>
                        <div className="space-y-2">
                          {grouped.map((offer) => (
                            <div key={offer.id} className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                              <div className="min-w-0 flex-1">
                                <p className="text-xs text-[var(--text-subtle)] truncate">{offer.listing_title}</p>
                                <p className="font-bold text-[var(--text-ink)]">{rupiah(offer.offer_price)}</p>
                                <p className="text-sm text-[var(--text-subtle)]">
                                  {offer.buyer_name}
                                  {offer.message && <span className="text-[var(--text-subtle)]"> · "{offer.message}"</span>}
                                </p>
                              </div>
                              <div className="flex gap-2 shrink-0">
                                <a
                                  href={`https://wa.me/${offer.buyer_wa.startsWith("0") ? "62" + offer.buyer_wa.slice(1) : offer.buyer_wa}`}
                                  target="_blank" rel="noreferrer"
                                  className="btn-wa inline-flex items-center justify-center min-h-11 rounded-full text-xs py-1.5 px-3"
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <Icon.MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                    WA
                                  </span>
                                </a>
                                {offer.status === "pending" && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        try {
                                          const res = await fetch(`/api/offers/${offer.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "accept" }) });
                                          if (!res.ok) throw new Error((await res.json()).error);
                                          toast.success("Tawaran diterima! Pembeli sudah dinotif via WA.");
                                          load(wa);
                                        } catch (e) { toast.error(e.message); }
                                      }}
                                      className="inline-flex items-center justify-center min-h-11 rounded-full text-xs font-semibold py-1.5 px-4 bg-[#134e35] hover:bg-[#0b3826] text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                                    >
                                      <span className="inline-flex items-center gap-1.5">
                                        <Icon.Check className="h-3.5 w-3.5" aria-hidden="true" />
                                        Terima
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        try {
                                          const res = await fetch(`/api/offers/${offer.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reject" }) });
                                          if (!res.ok) throw new Error((await res.json()).error);
                                          toast.success("Tawaran ditolak.");
                                          load(wa);
                                        } catch (e) { toast.error(e.message); }
                                      }}
                                      className="inline-flex items-center justify-center min-h-11 rounded-full border border-[var(--border-hairline)] text-xs font-semibold py-1.5 px-4 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                                    >
                                      <span className="inline-flex items-center gap-1.5">
                                        <Icon.X className="h-3.5 w-3.5" aria-hidden="true" />
                                        Tolak
                                      </span>
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : activeTab === "pro" ? (
            <div className="space-y-6">
              <div className="rounded-[18px] p-6 bg-[var(--bg-surface-1)] border border-[var(--border-hairline)]">
                <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start text-center sm:text-left">
                  <div className="h-20 w-20 shrink-0 rounded-2xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] flex items-center justify-center">
                    <Icon.Star className="h-9 w-9 text-[#134e35] dark:text-[#34d399]" aria-hidden="true" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-[var(--text-ink)]">Langganan Penjual Pro</h2>
                    <p className="mt-2 text-sm text-[var(--text-subtle)] leading-relaxed max-w-lg">
                      Dengan Paket Pro, Anda bisa menjual barang standar sepuasnya (Rp 0 per barang) selama 30 hari penuh. Sangat cocok untuk Anda yang memiliki toko atau sering berjualan!
                    </p>

                    {sellerProfile?.subscription_tier === "pro" && new Date(sellerProfile?.subscription_expires_at) > new Date() ? (
                      <div className="mt-4 p-4 rounded-xl bg-green-50 border border-green-200 dark:bg-green-900/20 dark:border-green-900/50">
                        <p className="text-sm font-bold text-green-800 dark:text-green-300">Anda adalah Penjual Pro</p>
                        <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                          Langganan aktif sampai dengan {new Date(sellerProfile.subscription_expires_at).toLocaleDateString("id-ID", { dateStyle: "long" })}
                        </p>
                      </div>
                    ) : (
                      <div className="mt-5">
                        <button
                          type="button"
                          onClick={() => pay("/api/payments/subscribe", { seller_wa: wa }, "subscribe")}
                          disabled={busy}
                          className="min-h-11 bg-[#134e35] hover:bg-[#0b3826] text-white px-6 py-2.5 rounded-full font-semibold flex items-center gap-2 w-full sm:w-auto justify-center disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        >
                           Beli Paket Pro (Rp 49.000 / 30 Hari)
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === "referral" ? (
            <div className="space-y-6">
              <div className="rounded-[18px] p-6 bg-[var(--bg-surface-1)] border border-[var(--border-hairline)]">
                <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start text-center sm:text-left">
                  <div className="h-20 w-20 shrink-0 rounded-2xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] flex items-center justify-center">
                    <Icon.Share className="h-9 w-9 text-[#134e35] dark:text-[#34d399]" aria-hidden="true" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-[var(--text-ink)]">Program Ajak Teman</h2>
                    <p className="mt-2 text-sm text-[var(--text-subtle)] leading-relaxed max-w-lg">
                      Bagikan kode referral Anda kepada teman yang belum menggunakan Kampus Kita. Setiap teman yang mendaftar menggunakan kode Anda, Anda berdua akan mendapatkan <strong className="text-[#134e35] dark:text-[#34d399]">1x Kuota Naikkan Barang Gratis!</strong>
                    </p>
                    
                    {sellerProfile?.referral_code ? (
                      <div className="mt-4 flex flex-col sm:flex-row gap-3 items-center">
                        <div className="flex items-center gap-2 px-4 py-2 bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] rounded-lg">
                          <span className="text-xs text-[var(--text-subtle)] font-semibold uppercase">Kode Anda:</span>
                          <span className="font-mono text-lg font-bold tracking-wider text-[var(--text-ink)] select-all">{sellerProfile.referral_code}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(sellerProfile.referral_code);
                            toast.success("Kode referral disalin!");
                          }}
                          className="min-h-11 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-2)] text-[var(--text-ink)] text-sm font-semibold py-2 px-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        >
                           Salin Kode
                        </button>
                      </div>
                    ) : (
                      <p className="mt-4 text-sm text-amber-800 dark:text-amber-300 font-medium">Jual barang pertamamu untuk mendapatkan kode referral!</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-[18px] p-5 bg-[var(--bg-surface-1)] border border-[var(--border-hairline)]">
                  <h3 className="text-[var(--text-subtle)] text-sm font-semibold mb-1">Kuota Free Bump Anda</h3>
                  <div className="text-4xl font-bold text-[#1d1d1f] dark:text-white">{sellerProfile?.free_bumps || 0}</div>
                  <p className="mt-2 text-xs text-[var(--text-subtle)]">Gunakan kuota ini untuk menaikkan barang (sundul) secara gratis.</p>
                </div>
              </div>
            </div>
          ) : activeTab === "blog" ? (
            <BlogPenulisPanel />
          ) : activeTab === "jual" ? (
            <div className="space-y-6">
              {/* Peringatan Batas PRO */}
              {sellerProfile && (!sellerProfile.subscription_tier || sellerProfile.subscription_tier !== "pro" || new Date(sellerProfile.subscription_expires_at) < new Date()) && active.length >= 12 && (
                <div className="rounded-[18px] bg-[var(--bg-surface-1)] border border-amber-300 dark:border-amber-800/60 p-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 rounded-full bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center">
                      <Icon.Star className="h-5 w-5 text-amber-800 dark:text-amber-300" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-bold text-amber-900 dark:text-amber-200">
                        {active.length >= 15
                          ? "Batas jual barang gratis tercapai!"
                          : `Kamu punya sisa ${15 - active.length} slot jual barang gratis.`}
                      </p>
                      <p className="text-sm text-amber-800 dark:text-amber-300 mt-0.5">
                        Upgrade ke Paket PRO untuk menjual barang tanpa batas.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab("pro")}
                    className="min-h-11 whitespace-nowrap bg-[#134e35] hover:bg-[#0b3826] text-white px-4 py-2 text-sm font-semibold rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Icon.Star className="h-4 w-4" aria-hidden="true" />
                      Upgrade PRO
                    </span>
                  </button>
                </div>
              )}

              {/* Barang menunggu pembayaran */}
              {pendingItems.length > 0 && (
                <div className="rounded-[18px] p-4 border border-amber-200 bg-amber-500/5 dark:border-amber-950/40 dark:bg-amber-950/5 space-y-3">
                  <h2 className="inline-flex items-center gap-1.5 text-base font-bold text-amber-800 dark:text-amber-300">
                    <Icon.AlertCircle className="h-4 w-4" aria-hidden="true" />
                    Barang Menunggu Pembayaran ({pendingItems.length})
                  </h2>
                  <p className="text-xs text-amber-800 dark:text-amber-300">
                    Barang jualan belum aktif di marketplace. Silakan selesaikan pembayaran agar barang dapat ditampilkan.
                  </p>
                  <div className="space-y-3 mt-2">
                    {pendingItems.map((i) => (
                      <div
                        key={i.id}
                        className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center justify-between border border-amber-200/50 bg-[var(--bg-surface-1)] rounded-xl dark:border-[var(--border-hairline)]"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-surface-2)]">
                            {i.image_url && (
                              <Image src={i.image_url} alt={i.title || "Foto produk"} width={48} height={48} loading="lazy" data-zoom data-zoom-alt={i.title || "Foto produk"} className="h-full w-full object-cover" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-sm truncate max-w-[200px] text-[var(--text-ink)]">{i.title}</p>
                            <p className="text-xs text-[var(--text-subtle)]">{rupiah(i.price)}</p>
                          </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                setBusy(true);
                                const res = await fetch("/api/payments/resume", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ listing_id: i.id, seller_wa: wa }),
                                });
                                const data = await res.json();
                                if (!res.ok) throw new Error(data.error);
                                
                                if (data.paymentUrl) {
                                  setActiveQrisUrl(data.paymentUrl);
                                  setActiveQrisFee(data.finalAmount || data.amount || (i.price ? adFeeFrom(cfg?.pricing, i.type, i.price) : 0));
                                  setActiveQrisOrderId(data.orderId || "");
                                } else {
                                  toast.error("Gagal mendapatkan link pembayaran.");
                                }
                              } catch (e) {
                                toast.error(e.message);
                              } finally {
                                setBusy(false);
                              }
                            }}
                            className="min-h-11 py-1.5 px-4 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                          >
                            <Icon.CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                            Lanjutkan Pembayaran
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h2 className="section-heading">Daftar Barang</h2>
                {active.length === 0 ? (
                  <div className="mt-3 flex items-center gap-3 rounded-[18px] border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-4 py-5">
                    <Icon.Package className="h-5 w-5 shrink-0 text-[var(--text-subtle)]" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-ink)]">Belum ada barang aktif</p>
                      <p className="mt-0.5 text-xs text-[var(--text-subtle)]">Mulai jual barang lewat tombol di bagian atas.</p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    {(() => {
                      const staleItems = active.filter((item) => {
                        const ref = item.bumped_at || item.created_at;
                        return ref && Date.now() - new Date(ref).getTime() > 7 * 86400_000;
                      });
                      if (!staleItems.length) return null;
                      return (
                        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-100 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <p className="font-bold">
                              Ada {staleItems.length} barang aktif lebih dari 7 hari belum diperbarui
                            </p>
                            <p className="mt-0.5 text-[11px] opacity-85">
                              Kalau sudah laku, klik <strong>Tandai Terjual</strong> agar katalog tetap segar — atau klik <strong>Sundul</strong> untuk naikkan lagi.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => quickMarkSold(staleItems[0])}
                            className="shrink-0 rounded-full bg-amber-900 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-amber-800"
                          >
                            Tandai Terjual ({staleItems[0].title.slice(0, 18)})
                          </button>
                        </div>
                      );
                    })()}
                    {/* Ringkasan Performa Iklan Aktif */}
                    {active.length > 0 && (() => {
                      const totalViews = active.reduce((sum, item) => sum + Number(item.views || 0), 0);
                      const totalWaClicks = active.reduce((sum, item) => sum + Number(item.wa_clicks || 0), 0);
                      const readyFreeBumpCount = active.filter((item) => {
                        const last = item.bumped_at ? new Date(item.bumped_at).getTime() : 0;
                        return !Number.isFinite(last) || Date.now() - last >= 24 * 3600_000;
                      }).length;
                      return (
                        <div className="grid grid-cols-3 gap-2">
                          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-3 py-2.5">
                            <p className="text-[10.5px] font-medium text-[var(--text-subtle)]">Total Dilihat</p>
                            <p className="mt-0.5 text-base font-bold text-[var(--text-ink)]">{totalViews.toLocaleString("id-ID")}</p>
                          </div>
                          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] px-3 py-2.5">
                            <p className="text-[10.5px] font-medium text-[var(--text-subtle)]">Klik WA/Chat</p>
                            <p className="mt-0.5 text-base font-bold text-[var(--text-ink)]">{totalWaClicks.toLocaleString("id-ID")}</p>
                          </div>
                          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                            <p className="text-[10.5px] font-medium text-emerald-800 dark:text-emerald-300">Siap Sundul Gratis</p>
                            <p className="mt-0.5 text-base font-bold text-[#134e35] dark:text-emerald-300">{readyFreeBumpCount} iklan</p>
                          </div>
                        </div>
                      );
                    })()}
                    {active.map((i) => {
                      const expiry = daysLeft(i.expires_at);
                      const lastBumpMs = i.bumped_at ? new Date(i.bumped_at).getTime() : 0;
                      const hoursSinceBump = Number.isFinite(lastBumpMs) && lastBumpMs > 0
                        ? (Date.now() - lastBumpMs) / 3600_000
                        : 999;
                      const canDailyFreeBump = hoursSinceBump >= 24;
                      const hoursUntilFreeBump = Math.max(1, Math.ceil(24 - hoursSinceBump));
                      const isStale = Boolean(
                        (i.bumped_at || i.created_at) &&
                          Date.now() - new Date(i.bumped_at || i.created_at).getTime() > 7 * 86400_000
                      );
                      return (
                      <div
                        key={i.id}
                        className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-surface-2)]">
                          {i.image_url && (
                            <Image src={optimizeSupabaseImageUrl(i.image_url, { width: 160, quality: 72 })} alt={i.title || "Foto produk"} width={64} height={64} loading="lazy" data-zoom data-zoom-alt={i.title || "Foto produk"} className="h-full w-full object-cover" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <StatusBadge tone={statusBadge(i.status)}>{i.status}</StatusBadge>
                            <span className="badge bg-[#134e35]/10 text-[#134e35] dark:bg-[#34d399]/20 dark:text-[#34d399]">{i.category}</span>
                            <span className="badge bg-[var(--bg-surface-2)] text-[var(--text-muted)] flex items-center gap-1">
                              <Icon.MapPin className="h-3 w-3" aria-hidden="true" /> {i.campus}
                            </span>
                            {i.auto_bump_until && new Date(i.auto_bump_until) > new Date() && (
                              <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                                <span className="inline-flex items-center gap-1">
                                  <Icon.RefreshCcw className="h-3 w-3" aria-hidden="true" />
                                  Auto-Bump aktif
                                </span>
                              </span>
                            )}
                            {i.sponsored_until && new Date(i.sponsored_until) > new Date() && (
                              <span className="badge bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
                                <span className="inline-flex items-center gap-1">
                                  <Icon.Megaphone className="h-3 w-3" aria-hidden="true" />
                                  Sponsor aktif
                                </span>
                              </span>
                            )}
                            {i.featured && i.featured_until && new Date(i.featured_until) > new Date() && (
                              <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                                <span className="inline-flex items-center gap-1">
                                  <Icon.Star className="h-3 w-3" aria-hidden="true" />
                                  Featured aktif
                                </span>
                              </span>
                            )}
                            {expiry && (
                              <span className={`badge inline-flex items-center gap-1 text-[10px] ${expiry.cls}`}>
                                {expiry.IconComponent && <expiry.IconComponent className="h-3 w-3" aria-hidden="true" />}
                                {expiry.label}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate font-semibold text-[var(--text-ink)]">{i.title}</p>
                          <p className="text-sm text-[var(--text-subtle)] flex items-center gap-2 flex-wrap">
                            <span>{rupiah(i.price)} · stok {i.stock}</span>
                            <span className="flex items-center gap-0.5 text-xs text-[var(--text-subtle)]">
                              <Icon.Eye className="h-3 w-3" aria-hidden="true" /> {i.views || 0} dilihat
                            </span>
                            {Number(i.wa_clicks || 0) > 0 && (
                              <span className="flex items-center gap-0.5 text-xs text-emerald-700 dark:text-emerald-400">
                                <Icon.MessageCircle className="h-3 w-3" aria-hidden="true" /> {i.wa_clicks} klik WA
                              </span>
                            )}
                          </p>
                          {/* Tagihan Sold Fee */}
                          {i.pending_sold_fee_order_id && (
                            <div className="mt-3 p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl">
                              <p className="text-sm font-bold text-rose-700 dark:text-rose-300 mb-1">
                                Tagihan Komisi Terjual Belum Lunas
                              </p>
                              <p className="text-xs text-rose-700 dark:text-rose-300 mb-3">
                                Lunasi tagihan sebesar <strong className="font-bold">{rupiah(i.pending_sold_fee_amount)}</strong> agar barang ini diturunkan dari beranda dan Anda tidak diganggu pembeli lagi.
                              </p>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      setBusy(true);
                                      const res = await fetch("/api/payments/resume", {
                                        method: "POST",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({ listing_id: i.id, seller_wa: wa, type: "sold_fee" }),
                                      });
                                      const data = await res.json();
                                      if (!res.ok) throw new Error(data.error);
                                      
                                      if (data.paymentUrl) {
                                        setActiveQrisUrl(data.paymentUrl);
                                        setActiveQrisFee(data.amount || i.pending_sold_fee_amount || 0);
                                        setActiveQrisOrderId(data.orderId || "");
                                      } else {
                                        toast.error("Gagal mendapatkan link pembayaran.");
                                      }
                                    } catch (e) {
                                      toast.error(e.message);
                                    } finally {
                                      setBusy(false);
                                    }
                                }}
                                  className="min-h-11 py-1.5 px-4 rounded-full text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <Icon.CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                                    Bayar Tagihan (QRIS + AI)
                                  </span>
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Tools Promosi */}
                          <div className="flex items-center gap-2 mt-3">
                            <button
                              type="button"
                              onClick={() => bump(i)}
                              className={
                                canDailyFreeBump
                                  ? "min-h-11 rounded-full border border-emerald-300 bg-emerald-50 text-[#134e35] hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950 flex-1 text-xs font-semibold px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                                  : "min-h-11 rounded-full border border-[#134e35]/30 dark:border-[#34d399]/30 text-[#134e35] dark:text-[#34d399] hover:bg-[#134e35]/10 dark:hover:bg-[#34d399]/15 flex-1 text-xs font-semibold px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                              }
                              title={
                                canDailyFreeBump
                                  ? "Sundul gratis 1x/24 jam — naikkan barang ke atas katalog"
                                  : `Sundul gratis tersedia lagi dalam ~${hoursUntilFreeBump} jam (atau sundul instan sekarang)`
                              }
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <Icon.Rocket className="h-3.5 w-3.5" aria-hidden="true" />
                                {canDailyFreeBump ? "Sundul Gratis" : "Sundul"}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => quickMarkSold(i)}
                              className="min-h-11 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white flex-1 text-xs font-semibold px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                              title={isStale ? "Barang sudah lebih dari 7 hari — tandai terjual jika sudah laku" : "Tandai barang sudah terjual"}
                            >
                              <Icon.CheckCircle className="h-3 w-3 inline mr-1" aria-hidden="true" /> Tandai Terjual
                            </button>
                            {/* Bagikan: satu-satunya cara penjual menyebarkan
                                barangnya sendiri tanpa menunggu bot. Sengaja
                                sejajar dengan Sundul dan Mark Sold, bukan
                                disembunyikan di menu "•••" — menyebarkan barang
                                adalah hal yang paling sering ingin dilakukan
                                penjual sesudah memasangnya. */}
                            <button
                              type="button"
                              onClick={() => setBagikan(i)}
                              className="min-h-11 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-2)] text-[var(--text-ink)] text-xs font-semibold px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                              title="Bagikan ke grup WA atau aplikasi lain"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <Icon.Share className="h-3.5 w-3.5" aria-hidden="true" />
                                Bagikan
                              </span>
                            </button>
                            {/* More actions "..." */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setOpenActionMenu(openActionMenu === i.id ? null : i.id)}
                                className="min-h-11 min-w-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-2)] text-[var(--text-ink)] text-xs px-2.5 py-1.5 font-bold tracking-widest transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                                aria-label="Aksi lainnya"
                                aria-expanded={openActionMenu === i.id}
                                aria-haspopup="menu"
                                title="Aksi lainnya"
                              >
                                •••
                              </button>
                              {openActionMenu === i.id && (
                                <>
                                  <div className="fixed inset-0 z-10" onClick={() => setOpenActionMenu(null)} />
                                  <div
                                    role="menu"
                                    tabIndex={-1}
                                    className="absolute right-0 bottom-full mb-1 w-48 bg-[var(--bg-surface-1)] rounded-[18px] border border-[var(--border-hairline)] z-20 overflow-hidden"
                                  >
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => { setAutobumpConfirm({ item: i }); setOpenActionMenu(null); }}
                                      className="w-full min-h-11 text-left px-4 py-2.5 text-sm text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] transition-colors"
                                    >
                                      <span className="inline-flex items-center gap-1.5"><Icon.RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" />Auto-Bump</span> <span className="text-xs text-[var(--text-subtle)]">(Rp 15rb/7hr)</span>
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => { openFeatured(i); setOpenActionMenu(null); }}
                                      className="w-full min-h-11 text-left px-4 py-2.5 text-sm text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] transition-colors"
                                    >
                                      <span className="inline-flex items-center gap-1.5"><Icon.Star className="h-3.5 w-3.5" aria-hidden="true" />Featured</span> <span className="text-xs text-[var(--text-subtle)]">(Rp 5rb/hari)</span>
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => { openUpdateStock(i); setOpenActionMenu(null); }}
                                      className="w-full min-h-11 text-left px-4 py-2.5 text-sm text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] transition-colors"
                                    >
                                      <span className="inline-flex items-center gap-1.5"><Icon.Box className="h-3.5 w-3.5" aria-hidden="true" />Update Stok</span>
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => { setSponsoredModal(i); setOpenActionMenu(null); }}
                                      className="w-full min-h-11 text-left px-4 py-2.5 text-sm text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] transition-colors"
                                    >
                                      <span className="inline-flex items-center gap-1.5"><Icon.Megaphone className="h-3.5 w-3.5" aria-hidden="true" />Sponsor</span> <span className="text-xs text-[var(--text-subtle)]">(Rp 7rb/hari)</span>
                                    </button>
                                    <Link
                                      role="menuitem"
                                      href={`/edit/${i.id}`}
                                      onClick={() => setOpenActionMenu(null)}
                                      className="flex items-center min-h-11 px-4 py-2.5 text-sm text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)] transition-colors"
                                    >
                                      <span className="inline-flex items-center gap-1.5"><Icon.Edit2 className="h-3.5 w-3.5" aria-hidden="true" />Edit Barang</span>
                                    </Link>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                    })}
                  </div>
                )}
              </div>

              {soldItems.length > 0 && (
                <div>
                  <h2 className="section-heading">Riwayat Terjual</h2>
                  <div className="mt-3 space-y-2">
                    {soldItems.map((i) => (
                      <div key={i.id} className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-3.5 text-sm space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-[var(--text-ink)]">{i.title}</span>
                          <span className="shrink-0 text-[var(--text-subtle)] text-xs">
                            {rupiah(i.sold_price || i.price)}
                          </span>
                        </div>
                        {i.pending_sold_fee_order_id ? (
                          <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl">
                            <p className="text-sm font-bold text-rose-700 dark:text-rose-300 mb-1">
                              Tagihan Komisi Belum Lunas
                            </p>
                            <p className="text-xs text-rose-700 dark:text-rose-300 mb-2">
                              Bayar <strong>{rupiah(i.pending_sold_fee_amount)}</strong> agar akun tidak diblokir dari jual barang baru.
                            </p>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  setBusy(true);
                                  const res = await fetch("/api/payments/resume", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ listing_id: i.id, seller_wa: wa, type: "sold_fee" }),
                                  });
                                  const data = await res.json();
                                  if (!res.ok) throw new Error(data.error);
                                  if (data.paymentUrl) {
                                    setActiveQrisUrl(data.paymentUrl);
                                    setActiveQrisFee(data.amount || i.pending_sold_fee_amount || 0);
                                    setActiveQrisOrderId(data.orderId || "");
                                  } else toast.error("Gagal mendapatkan link pembayaran.");
                                } catch (e) { toast.error(e.message); }
                                finally { setBusy(false); }
                              }}
                              className="min-h-11 py-1.5 px-4 rounded-full text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <Icon.CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                                Bayar Tagihan (QRIS + AI)
                              </span>
                            </button>
                          </div>
                        ) : (
                          <p className="inline-flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400"><Icon.Check className="h-3.5 w-3.5" aria-hidden="true" /> Komisi lunas · {rupiah(i.sold_fee || 0)}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Barang tidak aktif */}
              {otherItems.length > 0 && (
                <div className="space-y-3 mt-6">
                  <h2 className="section-heading text-[var(--text-subtle)]">Barang Tidak Aktif (Kedaluwarsa / Ditangguhkan)</h2>
                  <div className="space-y-3">
                    {otherItems.map((i) => (
                      <div
                        key={i.id}
                        className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center justify-between opacity-75 hover:opacity-100 transition-opacity"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-surface-2)]">
                            {i.image_url && (
                              <Image src={i.image_url} alt={i.title || "Foto produk"} width={48} height={48} loading="lazy" data-zoom data-zoom-alt={i.title || "Foto produk"} className="h-full w-full object-cover" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <StatusBadge tone={statusBadge(i.status)}>{i.status}</StatusBadge>
                              <span className="badge bg-[var(--bg-surface-2)] text-[var(--text-subtle)]">{i.category}</span>
                            </div>
                            <p className="font-semibold text-sm mt-0.5 text-[var(--text-ink)]">{i.title}</p>
                            <p className="text-xs text-[var(--text-subtle)]">{rupiah(i.price)}</p>
                          </div>
                        </div>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                          {i.status === "expired" && (
                            <div className="flex flex-col gap-1">
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 dark:text-amber-300">
                                <Icon.Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                                Masa aktif habis
                              </span>
                              <button
                                type="button"
                                onClick={() => setRenewConfirm({ item: i })}
                                className="min-h-11 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold py-1.5 px-4 flex items-center gap-1 w-fit transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                                aria-label={`Perpanjang masa tayang barang ${i.title}`}
                              >
                                <Icon.RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" /> Perpanjang Masa Tayang
                              </button>
                              <p className="text-[10px] text-[var(--text-subtle)] max-w-[180px]">
                                Tampilkan kembali barang ini
                              </p>
                            </div>
                          )}
                          {i.status === "suspended" && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 dark:text-rose-300">
                              <Icon.AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              Ditangguhkan admin
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteListing(i.id, i.title)}
                            className="min-h-11 rounded-full border border-rose-200 dark:border-rose-900/50 text-xs font-semibold py-1 px-3.5 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/20 mt-1 w-fit transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                          >
                            <Icon.Trash2 className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" /> Hapus
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          ) : activeTab === "dicari" ? (
            <div className="space-y-4">
              <h2 className="section-heading">Postingan Kebutuhan Dicari</h2>
              {wantedItems.length === 0 ? (
                <div className="mt-3 flex flex-col items-center justify-center rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-4 py-12 text-center">
                  <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)]">
                    <Icon.Search className="w-10 h-10 text-[var(--text-subtle)]" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-bold text-[var(--text-ink)] mb-2">Belum ada postingan dicari</h3>
                  <p className="max-w-md text-sm text-[var(--text-subtle)] mb-6 leading-relaxed">
                    Sedang mencari barang spesifik? Buat postingan di halaman Cari Barang agar penjual yang punya barang bisa langsung menghubungi Anda.
                  </p>
                  <Link
                    href="/dicari"
                    className="inline-flex min-h-11 items-center justify-center rounded-full px-6 py-2.5 font-semibold text-white bg-[#134e35] hover:bg-[#0b3826] transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                  >
                    <span className="relative flex items-center gap-2">
                      <Icon.Edit2 className="w-4 h-4" aria-hidden="true" /> Pasang Kebutuhan Baru
                    </span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {wantedItems.map((wi) => (
                    <div
                      key={wi.id}
                      className="rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] flex flex-col gap-3 p-4 sm:flex-row sm:items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`badge ${wi.status === "active" ? "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400" : "bg-[var(--bg-surface-2)] text-[var(--text-subtle)]"}`}>
                            {wi.status}
                          </span>
                          <span className="badge bg-[#134e35]/10 text-[#134e35] dark:bg-[#34d399]/20 dark:text-[#34d399]">{wi.category}</span>
                          <span className="badge bg-[var(--bg-surface-2)] text-[var(--text-muted)] flex items-center gap-1"><Icon.MapPin className="h-3 w-3 shrink-0" aria-hidden="true" /> {wi.campus}</span>
                        </div>
                        <p className="mt-1.5 font-bold text-[var(--text-ink)]">{wi.title}</p>
                        <p className="text-xs text-[var(--text-subtle)] mt-0.5">
                          Budget: {wi.budget > 0 ? rupiah(wi.budget) : "Nego"} · Area: {wi.area || "Sekitar Kampus"}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {wi.status === "active" && (
                          <button
                            type="button"
                            onClick={() => resolveWanted(wi.id)}
                            className="min-h-11 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold px-4 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                          >
                            <Icon.Check className="h-3 w-3 inline mr-1" aria-hidden="true" /> Tandai Terpenuhi
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteWanted(wi.id)}
                          className="min-h-11 rounded-full border border-[var(--border-hairline)] text-xs font-semibold px-4 py-2 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        >
                          <Icon.X className="h-3 w-3 inline mr-1" aria-hidden="true" /> Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === "statistik" ? (
            <SellerAnalyticsView
              analytics={analytics}
              loading={analyticsLoading}
              onRefresh={() => loadAnalytics()}
              onOpenBumpModal={(item) => bump(item)}
              onOpenBagikanModal={(item) => setBagikan(item)}
            />
          ) : activeTab === "profil" ? (
            <div className="space-y-6">
              {/* Tanpa prop identitas: panel memuat profilnya sendiri dari
                  /api/profil, yang menentukan "siapa ini" dari sesi. Mengoper
                  `wa` dari state peramban berarti identitas ikut berpindah
                  tangan setiap kali state-nya salah. */}
              <UnifiedProfilePanel
                onProfileUpdated={(p) => {
                  if (p) {
                    setSellerProfile((prev) => ({
                      ...prev, ...p, photo_url: p.avatar_url || prev?.photo_url || "",
                    }));
                  }
                  load(wa);
                }}
              />
            </div>
          ) : null}
        </>
      )}

      {/* Modal QRIS Manual */}
      {qrisModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setQrisModalItem(null)}
          onKeyDown={(e) => { if (e.key === "Escape") setQrisModalItem(null); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="qris-modal-title"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-6 animate-fade-in"
          >
            <div className="text-center relative">
              <button
                type="button"
                aria-label="Tutup modal QRIS"
                onClick={() => setQrisModalItem(null)}
                className="absolute -right-2 -top-2 w-11 h-11 flex items-center justify-center rounded-full text-[var(--text-subtle)] hover:text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <Icon.X className="h-5 w-5" aria-hidden="true" />
              </button>
              <h2 id="qris-modal-title" className="text-xl font-bold text-[var(--text-ink)] flex items-center justify-center gap-2">
                <Icon.Camera className="h-5 w-5 text-[#134e35] dark:text-[#34d399]" aria-hidden="true" />
                QRIS Pembayaran Manual
              </h2>
              <p className="mt-1 text-sm text-[var(--text-subtle)]">
                Lakukan pembayaran manual dengan scan QRIS berikut:
              </p>
              
              <div className="mt-4 bg-white p-3 rounded-[18px] inline-block border border-[var(--border-hairline)] mx-auto">
                <Image 
                  src="/qris.png" 
                  alt="QRIS Kampus Kita"
                  width={400}
                  height={400}
                  data-zoom
                  data-zoom-alt="QRIS Kampus Kita"
                  className="max-h-[240px] object-contain"
                />
              </div>

              <div className="mt-3 p-3 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)]">
                <p className="text-xs text-[var(--text-subtle)] uppercase tracking-wider font-semibold">Nominal Transfer</p>
                <p className="text-2xl font-bold text-[#1d1d1f] dark:text-white mt-0.5">
                  {rupiah(qrisModalItem.payment_type === "sold_fee" ? qrisModalItem.pending_sold_fee_amount : (qrisModalItem.pending_amount || (qrisModalItem.type === "poster" ? 10000 : 5000)))}
                </p>
              </div>

              <p className="mt-4 text-xs text-[var(--text-subtle)] text-left leading-relaxed bg-[#134e35]/5 dark:bg-[#34d399]/10 p-3 rounded-xl border border-[#134e35]/20 dark:border-[#34d399]/30">
                Setelah transfer, klik tombol di bawah untuk mengirimkan bukti transfer ke admin.
              </p>

              <div className="mt-5 space-y-2">
                <a
                  href={`https://wa.me/${cfg?.contact?.marketplaceWa || "62895429126232"}?text=${encodeURIComponent(
                    qrisModalItem.payment_type === "sold_fee"
                      ? `Halo Admin, saya sudah melunasi Komisi Terjual sebesar ${rupiah(qrisModalItem.pending_sold_fee_amount)} untuk produk "${qrisModalItem.title}".\n\nDetail Barang:\n- Penjual: ${qrisModalItem.seller_name}\n- WA: ${qrisModalItem.seller_wa}\n\nTolong disetujui agar barang diturunkan:\n${typeof window !== "undefined" ? window.location.origin : ""}/admin/finance?orderId=${qrisModalItem.pending_sold_fee_order_id || ""}`
                      : `Halo Admin, saya sudah membayar biaya pemasangan barang sebesar ${rupiah(qrisModalItem.pending_amount || (qrisModalItem.type === "poster" ? 10000 : 5000))} untuk produk "${qrisModalItem.title}".\n\nDetail Barang:\n- Penjual: ${qrisModalItem.seller_name}\n- WA: ${qrisModalItem.seller_wa}\n\nTolong disetujui di link ini ya:\n${typeof window !== "undefined" ? window.location.origin : ""}/admin/finance?orderId=${qrisModalItem.pending_order_id || ""}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-wa w-full min-h-11 rounded-full text-center py-3 text-sm font-semibold transition active:scale-95 flex items-center justify-center gap-2"
                >
                  <Icon.MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Konfirmasi via WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setQrisModalItem(null)}
                  className="w-full min-h-11 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-2)] text-center py-2.5 text-xs font-semibold text-[var(--text-ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
        </div>
      </div>
      </div>
    </div>
  );
}

function pathAsli() {
  if (typeof window === "undefined") return "/dashboard";
  return window.location.pathname + (window.location.search || "");
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-600 dark:text-slate-300">Memuat…</div>}>
      <DashboardInner />
    </Suspense>
  );
}
