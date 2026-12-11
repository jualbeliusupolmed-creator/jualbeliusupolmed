"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import { rupiah } from "@/lib/fees";
import { formatWa } from "@/lib/constants";
import MinatButton from "@/components/MinatButton";
import OfferButton from "@/components/OfferButton";
import CartButton from "@/components/CartButton";
import ShareModal from "@/components/ShareModal";
import CopyLinkButton from "@/components/CopyLinkButton";
import QRButton from "@/components/QRButton";
import NativeShareButton from "@/components/NativeShareButton";
import OwnerFastActions from "@/components/OwnerFastActions";
import RatingWidget from "@/components/RatingWidget";
import ReportButton from "@/components/ReportButton";
import DownloadPosterButton from "@/components/DownloadPosterButton";
import { toast } from "sonner";
import { buildSlug } from "@/lib/slug";

export default function ProductDetailInteractive({
  listing,
  listingSpecs = [],
  sellerUsername,
  available,
  hasSellerWa = true,
  gallery,
}) {
  const [activeTab, setActiveTab] = useState("specs"); // 'specs' | 'usage' | 'diagnostic'
  
  const defaultCodPoints = [{
    id: "campus-public",
    title: listing.campus && listing.campus !== "Semua" ? `Area aman sekitar ${listing.campus}` : "Area kampus yang disepakati",
    tag: "Rekomendasi",
    desc: "Pilih titik temu publik yang ramai, terang, dan mudah dijangkau kedua pihak.",
    icon: "location_on",
  }];

  const [selectedCodPoint, setSelectedCodPoint] = useState(defaultCodPoints[0]);

  // Extract or synthesize hardware diagnosis and usage notes
  const conditionLabel =
    listing.condition === "new"
      ? "Baru (Segel / Belum Dipakai)"
      : listing.condition === "like_new"
      ? "Seperti Baru (Mulus 95-99%)"
      : "Bekas Normal (Pemakaian Kuliah)";

  // Seller display attributes
  const isStudentVerified = !!(
    listing.seller_profiles?.student_verified || listing.student_verified
  );
  const sellerCampus =
    listing.seller_profiles?.student_campus ||
    (listing.campus !== "Semua" ? listing.campus : "Semua Kampus");
  const sellerFaculty =
    listing.seller_profiles?.student_faculty ||
    listing.seller_profiles?.faculty ||
    "";
  const sellerNIM = listing.seller_profiles?.student_nim
    ? `NIM ${listing.seller_profiles.student_nim.slice(0, 4)}****`
    : "";

  // Hanya tampilkan data kepercayaan yang benar-benar ada. Angka karangan
  // (mis. 4.9/5 dari 42 COD) akan dianggap klaim menyesatkan oleh pembeli.
  const sellerRating = listing.seller_profiles?.avg_rating
    ? Number(listing.seller_profiles.avg_rating).toFixed(1)
    : null;
  const sellerDeals = Number(listing.seller_profiles?.total_deals) > 0
    ? Number(listing.seller_profiles.total_deals)
    : null;
  const sellerResponse = listing.seller_profiles?.response_time || null;
  const viewCount =
    listing.views !== null
    && listing.views !== undefined
    && listing.views !== ""
    && Number.isFinite(Number(listing.views))
      ? Number(listing.views)
      : null;

  // Rute aman WhatsApp via server tanpa membocorkan nomor penjual ke HTML
  const waUrl = `/chat-wa/${listing.id}?cod=${encodeURIComponent(selectedCodPoint.title || "")}`;

  return (
    <>
      {/* ── LEFT COLUMN: Gallery + Description + Tabs + Safety (ordered around main card on mobile) ── */}
      <div className="contents lg:col-span-7 lg:flex lg:flex-col lg:gap-5">
        {gallery && (
          <div className="order-1 lg:order-none rounded-2xl overflow-hidden shadow-xs border border-[#e2f0e6] dark:border-white/10 bg-white dark:bg-[var(--bg-surface-1)]">
            {gallery}
          </div>
        )}

        <section className="order-3 lg:order-none rounded-2xl border border-[#e2f0e6] bg-white p-4 sm:p-5 shadow-xs dark:border-white/10 dark:bg-[var(--bg-surface-1)]">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Tentang barang</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {listing.description || "Penjual belum menambahkan deskripsi."}
          </p>
        </section>

        {/* TAB NAVIGATION */}
        <div className="order-4 lg:order-none bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl p-4 sm:p-5 shadow-xs border border-[#e2f0e6] dark:border-white/10 flex flex-col gap-4">
          <div className="flex items-center gap-2 border-b border-[#e2f0e6] dark:border-white/10 pb-3 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab("specs")}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors shrink-0 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "specs"
                  ? "bg-[#134e35] text-white shadow-xs"
                  : "bg-[var(--bg-canvas)] dark:bg-white/5 text-[#404943] dark:text-slate-300 hover:bg-[var(--bg-surface-2)]"
              }`}
            >
              <Icon.Cpu className="w-4 h-4" aria-hidden="true" />
              <span>Data Teknis &amp; Spesifikasi</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("usage")}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors shrink-0 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "usage"
                  ? "bg-[#134e35] text-white shadow-xs"
                  : "bg-[var(--bg-canvas)] dark:bg-white/5 text-[#404943] dark:text-slate-300 hover:bg-[var(--bg-surface-2)]"
              }`}
            >
              <Icon.FileText className="w-4 h-4" aria-hidden="true" />
              <span>Catatan Pemakaian</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("diagnostic")}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors shrink-0 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "diagnostic"
                  ? "bg-[#134e35] text-white shadow-xs"
                  : "bg-[var(--bg-canvas)] dark:bg-white/5 text-[#404943] dark:text-slate-300 hover:bg-[var(--bg-surface-2)]"
              }`}
            >
              <Icon.CheckCircle className="w-4 h-4" aria-hidden="true" />
              <span>Panduan Cek Fisik COD</span>
            </button>
          </div>

          {/* TAB 1: DATA TEKNIS & SPESIFIKASI */}
          {activeTab === "specs" && (
            <div className="space-y-4 animate-fade-in">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Rincian Spesifikasi &amp; Fisik
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-white/5 flex flex-col gap-1">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Kondisi Unit
                  </span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    {conditionLabel}
                  </span>
                  <span className="text-xs text-slate-500">
                    Sesuai dengan foto fisik asli tanpa editan.
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-white/5 flex flex-col gap-1">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Kampus &amp; Wilayah
                  </span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    {listing.campus === "Semua" ? "Semua Kampus" : listing.campus} {listing.area ? `· ${listing.area}` : ""}
                  </span>
                  <span className="text-xs text-slate-500">
                    Siap temu langsung tatap muka COD.
                  </span>
                </div>

                {listingSpecs.map((spec) => (
                  <div
                    key={spec.key}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-white/5 flex flex-col gap-1"
                  >
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {spec.label}
                    </span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {spec.value}
                    </span>
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* TAB 2: CATATAN PEMAKAIAN & ALASAN DIJUAL */}
          {activeTab === "usage" && (
            <div className="space-y-4 motion-safe:animate-fade-in motion-reduce:animate-none">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Catatan Pemakaian &amp; Riwayat Barang
              </h3>
              
              <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 flex flex-col gap-1.5">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <Icon.Info className="w-4 h-4" aria-hidden="true" />
                  Alasan Dijual &amp; Riwayat
                </span>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  Penjual belum menambahkan catatan pemakaian atau alasan dijual.
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Standar Kelengkapan Paket Janjian COD:
                </span>
                <ul className="list-disc list-inside text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-1 pl-1">
                  <li>Unit barang utama sesuai foto dan deskripsi</li>
                  <li>Aksesoris / kabel / charger bawaan jika barang elektronik</li>
                  <li>Dapat dicek dan dicoba langsung sepuasnya saat COD sebelum bayar</li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 3: PANDUAN CEK FISIK MANDIRI SAAT COD */}
          {activeTab === "diagnostic" && (
            <div className="space-y-4 motion-safe:animate-fade-in motion-reduce:animate-none">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Panduan Periksa Mandiri saat COD
                </h3>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full">
                  Panduan Pembeli
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { label: "Bodi & Fisik", status: "Cek goresan, retak, atau jahitan" },
                  { label: "Layar & Tampilan", status: "Uji kecerahan & pixel layar" },
                  { label: "Koneksi & Jaringan", status: "Coba hubungkan ke Wi-Fi / Hotspot" },
                  { label: "Tombol & Fungsi", status: "Coba seluruh tuts & fungsi utama" },
                  { label: "Port & Colokan", status: "Periksa slot colokan & kabel daya" },
                  { label: "Baterai & Daya", status: "Periksa sisa persentase baterai" },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-white/5 text-xs font-medium"
                  >
                    <Icon.CheckCircle className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <div>
                      <span className="text-slate-900 dark:text-white font-bold block text-[11px]">
                        {item.label}
                      </span>
                      <span className="text-slate-500 text-[10px]">{item.status}</span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 italic">
                *Demi kenyamanan bersama, selalu periksa dan coba barang secara langsung di lokasi titik temu kampus sebelum melakukan pembayaran.
              </p>
            </div>
          )}
        </div>

        {/* PANDUAN AMAN TRANSAKSI MAHASISWA (COD) (12.html blueprint) */}
        <div className="order-5 lg:order-none rounded-2xl p-4 sm:p-5 bg-[var(--bg-canvas)] dark:bg-white/5 border border-[#e2f0e6] dark:border-white/10 flex flex-col sm:flex-row gap-4 items-center">
          <div className="w-14 h-14 rounded-2xl bg-[#134e35] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Icon.ShieldCheck className="w-7 h-7 text-emerald-100" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1.5 text-center sm:text-left">
            <h3 className="text-base font-bold text-[#101f15] dark:text-white">
              Panduan Aman Transaksi Mahasiswa (COD)
            </h3>
            <p className="text-xs text-[#404943] dark:text-[#9db8a2] leading-relaxed">
              Prioritaskan keselamatan dan transparansi. Jangan pernah mengirimkan uang panjar/DP sebelum memeriksa kondisi fisik barang secara langsung di titik jemput kampus resmi.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
              <span className="text-[11px] text-[#134e35] dark:text-[#ceeb7a] font-bold flex items-center gap-1">
                <Icon.Users className="w-3.5 h-3.5" aria-hidden="true" />
                Pilih Tempat Ramai
              </span>
              <span className="text-[#e2f0e6] dark:text-white/10">|</span>
              <span className="text-[11px] text-[#134e35] dark:text-[#ceeb7a] font-bold flex items-center gap-1">
                <Icon.Check className="w-3.5 h-3.5" aria-hidden="true" />
                Cek Fisik &amp; Fungsi
              </span>
              <span className="text-[#e2f0e6] dark:text-white/10">|</span>
              <span className="text-[11px] text-[#134e35] dark:text-[#ceeb7a] font-bold flex items-center gap-1">
                <Icon.QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                Bayar saat Cocok
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── RIGHT COLUMN (STICKY): Price, Interactive COD Picker, Seller & CTA ── */}
      <div className="order-2 lg:order-none lg:col-span-5 flex flex-col gap-4 lg:sticky lg:top-24">
        <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl p-4 sm:p-5 shadow-xs border border-[#e2f0e6] dark:border-white/10 flex flex-col gap-4">
          {/* Header & Badges — Shopee Price-First Hierarchy */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#ea580c] dark:text-orange-400 tracking-tight">
                  {rupiah(listing.price)}
                </span>
                <span className="text-[10.5px] font-bold bg-orange-50 text-[#ea580c] border border-orange-200/80 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800 px-2 py-0.5 rounded">
                  Nego COD
                </span>
              </div>
              {viewCount !== null && (
                <div className="flex items-center gap-1 text-xs text-[#59645c] dark:text-slate-400 shrink-0">
                  <Icon.Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{viewCount.toLocaleString("id-ID")} kali dilihat</span>
                </div>
              )}
            </div>

            <h1 className="mt-2 text-lg sm:text-2xl font-extrabold tracking-tight text-[#101f15] dark:text-white leading-snug">
              <span
                className={`mr-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold text-white align-middle ${
                  listing.condition === "new" || listing.condition === "baru" ? "bg-[#ea580c]" : "bg-[#134e35]"
                }`}
              >
                {conditionLabel}
              </span>
              {listing.title}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-2)] dark:bg-[#134e35]/40 text-[#134e35] dark:text-[#bef264] text-[11px] font-bold">
                {listing.category}
              </span>
              {listing.listing_code && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#404943] dark:text-slate-300 bg-[var(--bg-canvas)] dark:bg-white/5 px-2 py-0.5 rounded-full">
                  <Icon.Hash className="w-3 h-3 text-[#134e35] dark:text-[#bef264]" aria-hidden="true" />
                  #{listing.listing_code}
                </span>
              )}
            </div>
          </div>

          {/* Shopee-Style 2-Row Guarantee & COD Strip */}
          <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] dark:bg-white/5 text-xs">
            <div className="flex items-center gap-2.5 px-3 py-2.5">
              <Icon.MapPin className="w-4 h-4 shrink-0 text-[#134e35] dark:text-[#34d399]" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <span className="font-bold text-[#134e35] dark:text-[#34d399]">Bebas Ongkir · COD Kampus</span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                  {defaultCodPoints[0].title}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 px-3 py-2">
              <Icon.CheckCircle className="w-4 h-4 shrink-0 text-[#134e35] dark:text-[#34d399]" aria-hidden="true" />
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Cek fisik &amp; fungsi langsung · Bayar saat cocok
              </span>
            </div>
          </div>

          {/* INTERACTIVE TITIK KUMPUL COD PICKER / STATIC COD INFO */}
          {defaultCodPoints.length === 1 ? (
            <div className="rounded-xl p-3 bg-[var(--bg-canvas)] dark:bg-white/5 border border-[#e2f0e6] dark:border-white/10 flex items-start gap-2.5">
              <Icon.MapPin className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Titik COD: {defaultCodPoints[0].title}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {defaultCodPoints[0].desc}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 lg:gap-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Icon.MapPin className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  Pilih Titik Kumpul COD Favorit:
                </span>
                <span className="text-[10px] text-slate-400 font-semibold lg:hidden">Klik untuk pilih</span>
              </div>

              <div className="flex flex-col gap-2">
                {defaultCodPoints.map((point) => {
                  const isSelected = selectedCodPoint.id === point.id;
                  return (
                    <button
                      key={point.id}
                      type="button"
                      onClick={() => {
                        setSelectedCodPoint(point);
                        toast.success(`Titik COD dipilih: ${point.title}`);
                      }}
                      className={`text-left p-3 rounded-xl border transition-colors active:translate-y-px flex items-start gap-2.5 lg:p-2 focus-visible:outline-2 focus-visible:outline-[#003622] disabled:opacity-50 ${
                        isSelected
                          ? "bg-[var(--bg-surface-2)] dark:bg-[#134e35]/40 border-[#134e35] shadow-xs"
                          : "bg-[var(--bg-canvas)] dark:bg-white/5 border-[#e2f0e6] dark:border-white/5 hover:border-[#134e35]"
                      }`}
                    >
                      <Icon.MapPin
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isSelected ? "text-emerald-700 dark:text-emerald-400" : "text-slate-400"
                        }`}
                        aria-hidden="true"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {point.title}
                          </span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                              isSelected
                                ? "bg-[#134e35] text-white"
                                : "bg-[#e2f0e6] text-[#404943] dark:bg-white/10 dark:text-[#9db8a2]"
                            }`}
                          >
                            {point.tag}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5 lg:hidden">
                          {point.desc}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* VERIFIED SELLER PROFILE CARD */}
          <div className="p-4 rounded-xl bg-[var(--bg-canvas)] dark:bg-white/5 border border-[#e2f0e6] dark:border-white/10 flex flex-col gap-3 lg:gap-2 lg:p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-11 h-11 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                    {(listing.seller_name?.[0] || "M").toUpperCase()}
                  </div>
                  <span className="w-3 h-3 rounded-full bg-emerald-400 border-2 border-white dark:border-slate-900 absolute bottom-0 right-0"></span>
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {listing.seller_name || "Mahasiswa Kampus"}
                    </span>
                    {isStudentVerified && (
                      <Icon.CheckCircle className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" title="KTM Terverifikasi" aria-hidden="true" />
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {sellerCampus} {sellerFaculty ? `, ${sellerFaculty}` : ""} {sellerNIM ? `, ${sellerNIM}` : ""}
                  </span>
                </div>
              </div>

              <Link
                href={`/penjual/${sellerUsername}`}
                className="px-3 py-1.5 rounded-md bg-white dark:bg-slate-900 text-[#134e35] dark:text-[#34d399] hover:bg-[#134e35] hover:text-white text-xs font-bold border border-[#134e35] dark:border-[#34d399] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                Kunjungi Toko
              </Link>
            </div>

            {(sellerRating || sellerDeals || sellerResponse) ? (
              <div className={`grid gap-2 pt-1 ${sellerResponse ? "grid-cols-2" : "grid-cols-1"}`}>
                {(sellerRating || sellerDeals) && (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 lg:gap-1.5 lg:p-1.5">
                    <Icon.Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" aria-hidden="true" />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-900 dark:text-white leading-none">
                        {sellerRating ? `${sellerRating} / 5.0` : `${sellerDeals} COD Sukses`}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        {sellerRating && sellerDeals ? `${sellerDeals} COD Sukses` : "Reputasi penjual"}
                      </span>
                    </div>
                  </div>
                )}

                {sellerResponse && (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 lg:gap-1.5 lg:p-1.5">
                    <Icon.Clock className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-900 dark:text-white leading-none">
                        {sellerResponse}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5">Waktu respons</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] font-semibold text-[#134e35] dark:text-emerald-300">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 border border-emerald-200/70 dark:border-emerald-800/50">
                  <Icon.ShieldCheck className="w-3 h-3" aria-hidden="true" />
                  {isStudentVerified ? "Mahasiswa Terverifikasi" : "Penjual Kampus"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 text-slate-600 dark:text-slate-300">
                  COD Area Kampus
                </span>
              </div>
            )}
          </div>

          {!available && (
            <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              Barang ini sudah tidak tersedia atau stoknya habis.
            </p>
          )}

          {/* MOBILE QUICK UTILITY ACTIONS (Simpan, Salin Link, Poster, Bagikan) */}
          {available && (
            <div className="grid grid-cols-4 gap-2 pt-1 md:hidden">
              <CartButton listing={listing} className="!w-full !h-11 !rounded-xl border border-[#e2f0e6] dark:border-white/15 justify-center" />
              <CopyLinkButton listing={listing} className="!w-full !h-11 !rounded-xl justify-center" />
              <DownloadPosterButton
                badge={listing.category || "JUAL BELI"}
                title={listing.title}
                priceText={rupiah(listing.price)}
                metaLine={selectedCodPoint.title}
                sellerName={listing.seller_name || ""}
                imageUrl={listing.image_url || listing.images?.[0] || ""}
                linkPath={`/produk/${buildSlug(listing.title, listing.id)}`}
                filename={`poster-${listing.id}.png`}
                label=""
                className="!w-full !h-11 !rounded-xl border border-[#e2f0e6] dark:border-white/15 bg-emerald-50/70 text-[#134e35] dark:bg-emerald-950/30 dark:text-[#34d399] inline-flex items-center justify-center"
              />
              <ShareModal listing={listing} isIconOnly />
            </div>
          )}

          {/* DESKTOP ACTIONS */}
          {available && (
            <div className="hidden md:flex flex-col gap-2.5 pt-1 lg:gap-2">
              {hasSellerWa ? (
                <>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-xs transition-colors"
                  >
                    <Icon.MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Janjian COD via WhatsApp</span>
                  </a>

                  <OfferButton
                    listing={listing}
                    className="w-full py-2.5 px-4 rounded-full border border-[#e2f0e6] dark:border-white/15 hover:bg-[var(--bg-surface-2)] dark:hover:bg-white/5 text-[#003622] dark:text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Tawar Harga Mahasiswa</span>
                  </OfferButton>
                </>
              ) : (
                <>
                  <OfferButton
                    listing={listing}
                    className="w-full py-3 px-5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-xs transition-colors"
                  >
                    <span>Tawar / Obrolan Dalam Aplikasi</span>
                  </OfferButton>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                    Penjual belum menautkan WhatsApp — hubungi lewat fitur tawar/obrolan aplikasi.
                  </p>
                </>
              )}

              <div className="grid grid-cols-5 gap-1.5 pt-1">
                <CartButton
                  listing={listing}
                  label="Simpan"
                  className="!flex !h-14 !w-full flex-col items-center justify-center gap-1 !rounded-xl border border-[#e2f0e6] dark:border-white/15 bg-white dark:bg-slate-900 hover:bg-[#f3f8f4] dark:hover:bg-white/5 text-[#003622] dark:text-slate-100 !text-[10.5px] font-semibold leading-none whitespace-nowrap !shadow-none hover:!scale-100 px-1"
                />
                <CopyLinkButton
                  listing={listing}
                  compact
                  className="flex h-14 w-full flex-col items-center justify-center gap-1 rounded-xl border border-[#e2f0e6] dark:border-white/15 bg-white dark:bg-slate-900 hover:bg-[#f3f8f4] dark:hover:bg-white/5 text-[#003622] dark:text-slate-100 text-[10.5px] font-semibold leading-none whitespace-nowrap px-1 transition-colors"
                />
                <QRButton
                  listing={listing}
                  compact
                  className="flex h-14 w-full flex-col items-center justify-center gap-1 rounded-xl border border-[#e2f0e6] dark:border-white/15 bg-white dark:bg-slate-900 hover:bg-[#f3f8f4] dark:hover:bg-white/5 text-[#003622] dark:text-slate-100 text-[10.5px] font-semibold leading-none whitespace-nowrap px-1 transition-colors"
                />
                <DownloadPosterButton
                  badge={listing.category || "JUAL BELI"}
                  title={listing.title}
                  priceText={rupiah(listing.price)}
                  metaLine={selectedCodPoint.title}
                  sellerName={listing.seller_name || ""}
                  imageUrl={listing.image_url || listing.images?.[0] || ""}
                  linkPath={`/produk/${buildSlug(listing.title, listing.id)}`}
                  filename={`poster-${listing.id}.png`}
                  label="Poster"
                  className="flex h-14 w-full flex-col items-center justify-center gap-1 rounded-xl border border-emerald-700/20 dark:border-emerald-500/30 bg-emerald-50/70 hover:bg-emerald-100 text-[#134e35] dark:bg-emerald-950/30 dark:text-[#34d399] text-[10.5px] font-semibold leading-none whitespace-nowrap px-1 transition-colors"
                />
                <ShareModal listing={listing} compact />
              </div>
            </div>
          )}

          {/* Owner fast action panel */}
          <OwnerFastActions listing={listing} />

          {/* Reporting & Security link */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400">
            <Link href="/panduan-aman" className="hover:text-emerald-700 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600">
              Panduan COD Aman
            </Link>
            <span>|</span>
            <ReportButton listing={listing} />
          </div>
        </div>
      </div>

      {/* MOBILE STICKY BOTTOM BAR — Shopee 3-Part Action Bar in Kampus Kita Emerald */}
      {available && (
        <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white dark:bg-[#0f1e15] border-t border-[var(--border-hairline)] pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.08)] flex items-stretch h-14">
          <OfferButton
            listing={listing}
            className="!w-[82px] shrink-0 !h-full !rounded-none !p-1 flex flex-col items-center justify-center gap-0.5 border-r border-[var(--border-hairline)] bg-white dark:bg-[#0f1e15] text-[#134e35] dark:text-[#34d399] hover:bg-emerald-50/70 !text-[10px] font-bold !shadow-none"
          >
            <Icon.MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Chat</span>
          </OfferButton>

          <CartButton
            listing={listing}
            label="Keranjang"
            className="!w-[92px] shrink-0 !h-full !rounded-none !p-1 flex flex-col items-center justify-center gap-0.5 border-r border-[var(--border-hairline)] bg-white dark:bg-[#0f1e15] text-[#134e35] dark:text-[#34d399] hover:bg-emerald-50/70 !text-[10px] font-bold !shadow-none hover:!scale-100"
          />

          {hasSellerWa ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 h-full bg-[#134e35] hover:bg-[#0b3826] text-white flex flex-col items-center justify-center leading-tight px-3 transition-colors"
            >
              <span className="text-[11px] font-semibold opacity-95 flex items-center gap-1">
                <Icon.WhatsApp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Hubungi via WA
              </span>
              <span className="text-sm font-extrabold tracking-tight">
                {rupiah(listing.price)}
              </span>
            </a>
          ) : (
            <OfferButton
              listing={listing}
              className="!flex-1 !h-full !rounded-none bg-[#134e35] hover:bg-[#0b3826] text-white flex flex-col items-center justify-center leading-tight px-3 transition-colors !shadow-none"
            >
              <span className="text-[11px] font-semibold opacity-95">Chat Penjual</span>
              <span className="text-sm font-extrabold tracking-tight">{rupiah(listing.price)}</span>
            </OfferButton>
          )}
        </div>
      )}
    </>
  );
}
