"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import { adFeeFrom, rupiah } from "@/lib/fees";
import { uploadMedia } from "@/lib/upload";
import MediaUploader from "@/components/MediaUploader";
import { CATEGORIES, formatWa, parseWaInput } from "@/lib/constants";
import { buildSlug } from "@/lib/slug";
import {
  buildListingDescriptionTemplate,
  formatListingSpecs,
  getListingSpecConfig,
} from "@/lib/listingSpecs";
import { toast } from "sonner";
import OTPModal from "@/components/OTPModal";
import QRISModal from "@/components/QRISModal";
import { useSesi } from "@/components/SesiProvider";
import { cn } from "@/lib/utils";

const DRAFT_KEY = "jual_listing_draft";
const INITIAL_FORM = {
  seller_name: "",
  seller_wa: "",
  title: "",
  description: "",
  price: "",
  stock: 1,
  category: CATEGORIES[0].name,
  type: "barang",
  area: "",
  condition: "used",
  rental_period: "harian",
  specs: {},
};

function getCategoryFeeLabel(category, pricing, isFreeMode, sellerIsDistributor, sellerPunyaToko) {
  if (isFreeMode || sellerIsDistributor || sellerPunyaToko) return "GRATIS";
  const fee = adFeeFrom(pricing, "barang", 0);
  return fee > 0 ? `Rp ${fee.toLocaleString("id-ID")}` : "GRATIS";
}

export default function JualPage() {
  const router = useRouter();
  const [form, setForm] = useState(() => ({ ...INITIAL_FORM, specs: {} }));
  const [media, setMedia] = useState([]);
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState("");
  const [msg, setMsg] = useState("");
  const [createdListing, setCreatedListing] = useState(null);
  const [createdOrderId, setCreatedOrderId] = useState("");
  const [showQRISModal, setShowQRISModal] = useState(false);
  const [qrisUrl, setQrisUrl] = useState("");
  const [qrisFinalAmount, setQrisFinalAmount] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authIntent, setAuthIntent] = useState(null);
  const [draftReady, setDraftReady] = useState(false);
  const [draftStatus, setDraftStatus] = useState("");
  const [hasRecoveredDraft, setHasRecoveredDraft] = useState(false);
  const [showCampusWarning, setShowCampusWarning] = useState(false);
  const [campusServerRequired, setCampusServerRequired] = useState(false);
  const [campuses, setCampuses] = useState([]);
  const [selectedInlineCampus, setSelectedInlineCampus] = useState("");
  const [inlineSavedCampus, setInlineSavedCampus] = useState("");
  const [campusSaveError, setCampusSaveError] = useState("");
  const [campusListError, setCampusListError] = useState("");
  const [loadingCampuses, setLoadingCampuses] = useState(false);
  const [checkedDirectProfil, setCheckedDirectProfil] = useState(false);
  const [savingInlineCampus, setSavingInlineCampus] = useState(false);

  const [cfg, setCfg] = useState(null);
  const [sellerIsDistributor, setSellerIsDistributor] = useState(false);
  const [sellerPunyaToko, setSellerPunyaToko] = useState(false);

  const { wa: sesiWa, nama: sesiNama, siap: sesiSiap, profil, segarkan: segarkanSesi, tunggu: tungguSesi } = useSesi();

  // Auto-format WA input as user types
  const handleWaChange = useCallback((e) => {
    const raw = e.target.value;
    const formatted = parseWaInput(raw);
    setForm((f) => ({ ...f, seller_wa: formatted }));
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const draft = JSON.parse(saved);
        if (draft?.form && typeof draft.form === "object") {
          setForm((current) => ({
            ...current,
            ...draft.form,
            seller_name: draft.form.seller_name || current.seller_name,
            seller_wa: draft.form.seller_wa || current.seller_wa,
            specs: { ...current.specs, ...(draft.form.specs || {}) },
          }));
          if (Array.isArray(draft.mediaUrls) && draft.mediaUrls.length > 0) {
            setMedia(draft.mediaUrls.filter((u) => typeof u === "string" && u).map((url) => ({ url, preview: url })));
          }
          setHasRecoveredDraft(true);
          setDraftStatus("Draft tersimpan berhasil dipulihkan.");
        }
      }
    } catch (error) {
      console.error("Gagal memulihkan draft iklan:", error);
      setDraftStatus("Draft sebelumnya tidak bisa dibaca. Kamu tetap bisa membuat iklan baru.");
    } finally {
      setDraftReady(true);
    }
  }, []);

  useEffect(() => {
    if (!draftReady) return undefined;
    const timeout = window.setTimeout(() => {
      try {
        const mediaUrls = media.map((m) => m?.url).filter((u) => typeof u === "string" && u);
        const hasDraftContent =
          mediaUrls.length > 0 ||
          Object.keys(INITIAL_FORM).some(
            (key) => JSON.stringify(form[key]) !== JSON.stringify(INITIAL_FORM[key])
          );

        if (hasDraftContent) {
          localStorage.setItem(
            DRAFT_KEY,
            JSON.stringify({ form, mediaUrls, savedAt: new Date().toISOString() })
          );
          setDraftStatus("Draft tersimpan otomatis di browser ini.");
        } else {
          localStorage.removeItem(DRAFT_KEY);
        }
      } catch (error) {
        console.error("Gagal menyimpan draft iklan:", error);
        setDraftStatus("Draft tidak bisa disimpan. Jangan tutup halaman sebelum selesai.");
      }
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [draftReady, form, media]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (!sesiSiap) return;
      const savedWa = formatWa(profil?.phone_wa || sesiWa || "");
      const savedName = sesiNama || "";
      if (savedWa || savedName || sesiWa) {
        setForm((f) => ({
          ...f,
          seller_wa: formatWa(f.seller_wa) ? f.seller_wa : savedWa,
          seller_name: f.seller_name || savedName,
        }));
        if (savedWa || sesiWa) {
          fetch(`/api/listings?seller_wa=${encodeURIComponent(savedWa || sesiWa)}`)
            .then((r) => r.json())
            .then((d) => {
              setSellerIsDistributor(!!d.profile?.distributor);
              setSellerPunyaToko(!!d.punyaToko);
            })
            .catch(() => { });
        }
      }
    }

    fetch("/api/config")
      .then((r) => r.json())
      .then((d) => setCfg(d))
      .catch(() => { });
  }, [sesiSiap, sesiWa, sesiNama, profil?.phone_wa]);

  const extractProfileCampus = useCallback((p) => {
    const raw =
      p?.campus ||
      p?.marketplace_campus ||
      p?.student_campus ||
      p?.home_university_id ||
      p?.verified_university_id ||
      p?.marketplace_university_id ||
      "";
    const trimmed = String(raw || "").trim();
    if (!trimmed || trimmed.toLowerCase() === "semua" || trimmed.toLowerCase() === "umum") return "";
    return trimmed;
  }, []);

  const preferredProvinceRef = useRef("");
  preferredProvinceRef.current =
    profil?.fyp_province_id ||
    (typeof window !== "undefined" ? localStorage.getItem("preferred_province") : "") ||
    "";

  const loadCampusesForWarning = useCallback(() => {
    setCampusListError("");
    setLoadingCampuses(true);
    fetch("/api/kampus", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.campuses) && d.campuses.length > 0) {
          setCampuses(d.campuses);
          const prefProv = preferredProvinceRef.current;
          const defaultCampus =
            (prefProv && d.campuses.find((c) => c.provinceId === prefProv)) || d.campuses[0];
          setSelectedInlineCampus((prev) => prev || defaultCampus.shortName);
        } else {
          setCampusListError("Daftar kampus belum tersedia.");
        }
      })
      .catch(() => {
        setCampusListError("Gagal memuat daftar kampus.");
      })
      .finally(() => {
        setLoadingCampuses(false);
      });
  }, []);

  // Pastikan daftar kampus selalu dimuat saat banner peringatan tampil (termasuk setelah error submit 409)
  useEffect(() => {
    if (showCampusWarning && campuses.length === 0 && !loadingCampuses && !campusListError) {
      loadCampusesForWarning();
    }
  }, [showCampusWarning, campuses.length, loadingCampuses, campusListError, loadCampusesForWarning]);

  // Check campus requirement (checks all profile campus fields + fresh /api/profil fallback)
  useEffect(() => {
    if (!sesiSiap) return;

    const storedCampus =
      typeof window !== "undefined" ? String(localStorage.getItem("preferred_campus") || "").trim() : "";
    const validStoredCampus =
      storedCampus && storedCampus.toLowerCase() !== "semua" && storedCampus.toLowerCase() !== "umum"
        ? storedCampus
        : "";
    const profileCampus = extractProfileCampus(profil);
    const hasCampus = inlineSavedCampus || profileCampus || validStoredCampus;

    if (hasCampus) {
      if (!campusServerRequired) {
        setShowCampusWarning(false);
      }
      if (profileCampus && profileCampus !== validStoredCampus && typeof window !== "undefined") {
        try {
          localStorage.setItem("preferred_campus", profileCampus);
        } catch {}
      }
      return;
    }

    // Jika sesi login aktif tapi cache SesiProvider belum memuat campus terbaru, cek langsung ke /api/profil
    if (sesiWa && !checkedDirectProfil) {
      setCheckedDirectProfil(true);
      fetch("/api/profil", { cache: "no-store", credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const freshCampus = extractProfileCampus(d?.profil);
          if (freshCampus) {
            setInlineSavedCampus(freshCampus);
            setShowCampusWarning(false);
            if (typeof window !== "undefined") {
              try {
                localStorage.setItem("preferred_campus", freshCampus);
              } catch {}
            }
            void segarkanSesi?.();
          } else {
            setShowCampusWarning(true);
            if (campuses.length === 0) loadCampusesForWarning();
          }
        })
        .catch(() => {
          setShowCampusWarning(true);
          if (campuses.length === 0) loadCampusesForWarning();
        });
      return;
    }

    setShowCampusWarning(true);
    if (campuses.length === 0) {
      loadCampusesForWarning();
    }
  }, [sesiSiap, sesiWa, profil, inlineSavedCampus, campusServerRequired, checkedDirectProfil, campuses.length, extractProfileCampus, loadCampusesForWarning, segarkanSesi]);

  async function saveInlineCampus() {
    setCampusSaveError("");
    if (!selectedInlineCampus) {
      const msgText = "Pilih kampus terlebih dahulu.";
      setCampusSaveError(msgText);
      toast.error(msgText);
      return;
    }
    const matched = campuses.find((c) => c.shortName === selectedInlineCampus);
    setSavingInlineCampus(true);
    try {
      if (sesiWa) {
        const res = await fetch("/api/profil", {
          method: "PUT",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campus: selectedInlineCampus,
            ...(matched?.id ? { home_university_id: matched.id } : {}),
            ...(matched?.provinceId ? { fyp_province_id: matched.provinceId } : {}),
          }),
        });
        const rawText = await res.text();
        let data = {};
        try {
          data = rawText ? JSON.parse(rawText) : {};
        } catch {}

        if (res.status === 401) {
          // Browser cookie belum aktif / login lewat OTP saat Terbitkan; simpan pilihan untuk sesi ini
          setInlineSavedCampus(selectedInlineCampus);
        } else if (!res.ok || !data.ok) {
          throw new Error(data.error || `Gagal menyimpan kampus ke profil (HTTP ${res.status}).`);
        } else {
          setInlineSavedCampus(selectedInlineCampus);
          void segarkanSesi?.();
        }
      } else {
        setInlineSavedCampus(selectedInlineCampus);
      }

      if (typeof window !== "undefined") {
        localStorage.setItem("preferred_campus", selectedInlineCampus);
        if (matched?.id) localStorage.setItem("preferred_university_id", matched.id);
        if (matched?.provinceId) localStorage.setItem("preferred_province", matched.provinceId);
        window.dispatchEvent(
          new CustomEvent("campus:change", {
            detail: {
              campus: selectedInlineCampus,
              province: matched?.provinceId || undefined,
            },
          })
        );
      }
      setCampusServerRequired(false);
      setShowCampusWarning(false);
      toast.success(`Kampus ${selectedInlineCampus} disimpan! Kamu bisa langsung terbitkan barang.`);
    } catch (err) {
      const errText = err.message || "Gagal menyimpan kampus.";
      setCampusSaveError(errText);
      toast.error(errText);
    } finally {
      setSavingInlineCampus(false);
    }
  }

  const cats = cfg?.categories?.length ? cfg.categories : CATEGORIES;
  const adFeeFor = (type, price = 0) => adFeeFrom(cfg?.pricing, type, price);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const specConfig = getListingSpecConfig(form.category);
  const specPreview = useMemo(() => formatListingSpecs(form.category, form.specs), [form.category, form.specs]);
  const fee = adFeeFor(form.type, form.price);
  const isFreeMode = fee === 0 || cfg?.pricing?.freeMode !== false;
  const gratis = sellerIsDistributor || sellerPunyaToko || isFreeMode;
  const sebabGratis = sellerIsDistributor
    ? "Distributor"
    : sellerPunyaToko
      ? "punya toko"
      : "Pasar Bebas Mahasiswa";
  const totalBiaya = gratis ? 0 : fee;

  function validateListingDetails() {
    const requiredFields = [
      ["form-title", form.title, "Nama / judul barang"],
      ["form-price", form.price, "Harga"],
      ["form-stock", form.stock, "Stok"],
      ["form-seller-name", form.seller_name, "Nama penjual"],
      ["form-seller-wa", form.seller_wa, "Nomor WhatsApp"],
    ];
    for (const [id, value, label] of requiredFields) {
      const field = document.getElementById(id);
      if (!String(value || "").trim()) {
        if (field) field.reportValidity();
        else toast.error(`${label} wajib diisi.`);
        return false;
      }
    }
    if (Number(form.stock) < 1) {
      toast.error("Stok harus minimal 1.");
      return false;
    }
    const formatted = formatWa(form.seller_wa);
    if (!formatted) {
      toast.error("Masukkan nomor WhatsApp yang valid (contoh: 081234567890).");
      return false;
    }
    return true;
  }

  function clearSavedDraft() {
    try {
      localStorage.removeItem(DRAFT_KEY);
      setHasRecoveredDraft(false);
      setDraftStatus("");
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }

  function handleCategoryChange(e) {
    const nextCategory = e.target.value;
    setForm((current) => ({
      ...current,
      category: nextCategory,
      specs: {},
    }));
  }

  function handleSpecChange(fieldKey) {
    return (e) => {
      const value = e.target.value;
      setForm((current) => ({
        ...current,
        specs: {
          ...current.specs,
          [fieldKey]: value,
        },
      }));
    };
  }

  function applyCategoryTemplate() {
    const template = buildListingDescriptionTemplate(form.category);
    if (!template) {
      toast.info(`Kategori ${form.category} belum memiliki template bawaan.`);
      return;
    }

    setForm((current) => {
      const existing = current.description.trim();
      const nextDescription = existing ? `${existing}\n\n${template}` : template;
      return { ...current, description: nextDescription };
    });
    toast.success(`Template ${form.category} berhasil disisipkan ke deskripsi.`);
  }

  async function handleSubmit(e) {
    if (e) e.preventDefault();
    setMsg("");
    setFileError("");

    // Blokir submit jika kampus acuan belum dipilih. Banner peringatan
    // saja tidak cukup — user bisa mengabaikannya dan tetap submit,
    // lalu server mengembalikan 409. Tombol dinonaktifkan + toast
    // memberitahu ke mana harus pergi.
    if (showCampusWarning) {
      toast.error("Pilih kampus di Profil terlebih dahulu sebelum memasang iklan.", { duration: 5000 });
      return;
    }

    if (!validateListingDetails()) return;

    // Auto-multiply price < 1000 — tawarkan pilihan, bukan paksa.
    // User kadang memang maksud ongkir Rp 50 atau biaya kecil; tanpa
    // opsi Cancel, angka yang dijanjikan dan yang dikasih tidak sama.
    const numPrice = Number(form.price);
    if (form.type !== "gratis" && form.category !== "Hibah" && numPrice > 0 && numPrice < 1000) {
      const correctedPrice = numPrice * 1000;
      const ok = confirm(
        `Harga tertera Rp ${numPrice.toLocaleString("id-ID")}. Apakah maksud kamu Rp ${(correctedPrice).toLocaleString("id-ID")}? Klik OK untuk menyesuaikan otomatis, atau Cancel jika memang Rp ${numPrice}.`
      );
      if (ok) {
        setForm((f) => ({ ...f, price: String(correctedPrice) }));
        form.price = String(correctedPrice);
      }
    }

    const waSesi = sesiSiap ? sesiWa : await tungguSesi();

    if (!waSesi) {
      setAuthIntent("submit");
      setShowAuthModal(true);
      return;
    }

    const targetWa = formatWa(form.seller_wa) || waSesi;
    await processListing(targetWa);
  }

  async function processListing(formattedWa) {
    setBusy(true);
    try {
      const images = await uploadMedia(media);
      const image_url = images[0] || null;
      const storedCampus =
        typeof window !== "undefined" ? String(localStorage.getItem("preferred_campus") || "").trim() : "";
      const validStoredCampus =
        storedCampus && storedCampus.toLowerCase() !== "semua" && storedCampus.toLowerCase() !== "umum"
          ? storedCampus
          : "";
      const effectiveCampus =
        inlineSavedCampus ||
        extractProfileCampus(profil) ||
        validStoredCampus ||
        "USU";
      const effectiveUnivId =
        profil?.home_university_id ||
        profil?.verified_university_id ||
        profil?.marketplace_university_id ||
        (typeof window !== "undefined" ? localStorage.getItem("preferred_university_id") : "") ||
        "usu";
      const effectiveArea = form.area?.trim() || (effectiveCampus && effectiveCampus !== "Semua" ? `Sekitar Kampus ${effectiveCampus}` : "Sekitar Kampus");

      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          campus: effectiveCampus,
          home_university_id: effectiveUnivId,
          area: effectiveArea,
          seller_wa: formattedWa,
          image_url,
          images,
        }),
      });
      const rawBody = await res.text();
      let data = {};
      try {
        data = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        data = {};
      }

      if (!res.ok) {
        // Fix #6: Tampilkan pesan error server apa adanya agar penyebab asli terlihat
        const errorMsg = data.error || `Gagal membuat listing (HTTP ${res.status})`;
        if (res.status === 409 && data.code === "SELLER_WA_REQUIRED") {
          toast.error(errorMsg, {
            duration: 7000,
            action: {
              label: "Buka Profil",
              onClick: () => router.push("/dashboard?tab=profil"),
            },
          });
          setMsg(errorMsg);
        } else if (
          res.status === 409 &&
          (errorMsg.includes("universitas") || errorMsg.includes("kampus") || errorMsg.includes("provinsi"))
        ) {
          toast.error(errorMsg, { duration: 6000 });
          setMsg(errorMsg);
          setCampusServerRequired(true);
          setShowCampusWarning(true);
          if (campuses.length === 0) {
            loadCampusesForWarning();
          }
        } else if (res.status === 401 || errorMsg.includes("session") || errorMsg.includes("login")) {
          toast.error("Sesi berakhir, silakan login lagi");
          setShowAuthModal(true);
        } else {
          throw new Error(errorMsg);
        }
        return;
      }

      clearSavedDraft();
      localStorage.setItem("seller_wa", formattedWa);
      localStorage.setItem("seller_name", form.seller_name);

      // Fix #4: Redirect to /produk/{slug} after successful posting
      const productSlug = buildSlug(data.listing?.title || form.title, data.listing?.id);
      const goToProduct = (data.listing?.id) ? `/produk/${productSlug}` : `/dashboard?wa=${encodeURIComponent(sesiWa || formattedWa)}`;

      if (data.pending_payment || data.paymentUrl) {
        setQrisUrl(data.paymentUrl || "/qris.png");
        setQrisFinalAmount(data.finalAmount || data.amount || null);
        setCreatedOrderId(data.orderId || data.paymentId || "");
        setCreatedListing(data.listing || null);
        setShowQRISModal(true);
        return;
      }

      if (data.isDistributor) {
        const feeInfo = data.distributorFee > 0 ? ` Fee bagi hasil: ${rupiah(data.distributorFee)}` : "";
        toast.success(`Barang berhasil ditayangkan! (Gratis via Distributor)${feeInfo}`);
        router.push(goToProduct);
        return;
      }

      if (data.punyaToko) {
        toast.success("Barang langsung ditayangkan, gratis karena kamu punya toko!");
        router.push(goToProduct);
        return;
      }

      if (data.isPro || data.isFreeMode || gratis) {
        toast.success("Barang berhasil ditayangkan! (100% Gratis - Pasar Bebas)");
        router.push(goToProduct);
        return;
      }

      if (data.paymentUrl) {
        setQrisUrl(data.paymentUrl);
        setQrisFinalAmount(data.finalAmount || null);
        setCreatedOrderId(data.orderId || data.paymentId || "");
        setCreatedListing(data.listing || null);
        setShowQRISModal(true);
      } else {
        toast.warning("Iklan diterima, tetapi informasi pembayaran belum tersedia. Periksa statusnya di Dashboard atau hubungi Bantuan.");
        router.push(`/dashboard?wa=${encodeURIComponent(sesiWa || formattedWa)}`);
      }
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Gagal membuat listing");
      setMsg(err.message || "Gagal membuat listing");
    } finally {
      setBusy(false);
    }
  }

  const descLen = (form.description || "").length;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] text-[var(--text-ink)]">
      {/* Mobile Sticky Back Header */}
      <header className="lg:hidden sticky top-0 z-40 bg-white/95 dark:bg-[var(--bg-surface-1)]/95 backdrop-blur-md border-b border-[var(--border-hairline)]">
        <div className="h-14 max-w-md mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Kembali"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-ink)] hover:bg-[var(--bg-surface-2)]"
            >
              <span className="material-symbols-outlined text-[22px]">arrow_back</span>
            </button>
            <h1 className="text-[17px] font-bold text-[var(--text-ink)]">Jual Barang</h1>
          </div>
          {sesiWa && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)]">
              {sesiNama || "Aktif"}
            </span>
          )}
        </div>
      </header>

      <form onSubmit={handleSubmit} className="max-w-md lg:max-w-7xl mx-auto px-4 lg:px-6 py-4 lg:py-6 pb-28 lg:pb-16">
        {showCampusWarning && (
          <div className="mb-4 p-4 rounded-2xl border border-amber-300 bg-amber-50 dark:border-amber-800/60 dark:bg-amber-950/30 text-amber-950 dark:text-amber-100 space-y-3">
            <div className="flex items-start gap-2.5 text-xs font-semibold">
              <span className="material-symbols-outlined text-[20px] shrink-0 text-amber-700 dark:text-amber-300">warning</span>
              <div>
                <p className="font-bold">Pilih kampus acuan sebelum memasang iklan</p>
                <p className="mt-0.5 font-normal text-amber-800 dark:text-amber-200/90">
                  Pilih langsung di sini tanpa meninggalkan halaman (foto &amp; draft tetap aman), atau atur di{" "}
                  <Link href="/dashboard?tab=profil" className="underline font-bold">
                    Profil
                  </Link>
                  .
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                aria-label="Pilih kampus acuan"
                value={selectedInlineCampus}
                onChange={(e) => {
                  setCampusSaveError("");
                  setSelectedInlineCampus(e.target.value);
                }}
                disabled={savingInlineCampus || campuses.length === 0}
                className="flex-1 min-h-10 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-[var(--bg-surface-1)] px-3 py-2 text-xs font-semibold text-[var(--text-ink)] outline-none focus:ring-2 focus:ring-[#134e35]"
              >
                {campuses.length === 0 ? (
                  <option value="">{loadingCampuses ? "Memuat daftar kampus…" : (campusListError || "Daftar kampus belum termuat")}</option>
                ) : (
                  campuses.map((c) => (
                    <option key={c.id || c.shortName} value={c.shortName}>
                      {c.shortName} — {c.name}
                    </option>
                  ))
                )}
              </select>
              {campuses.length === 0 && !loadingCampuses ? (
                <button
                  type="button"
                  onClick={loadCampusesForWarning}
                  className="min-h-10 px-4 py-2 rounded-xl border border-amber-400 bg-white text-amber-900 text-xs font-bold shrink-0"
                >
                  Muat Ulang
                </button>
              ) : (
                <button
                  type="button"
                  onClick={saveInlineCampus}
                  disabled={savingInlineCampus || !selectedInlineCampus}
                  className="min-h-10 px-4 py-2 rounded-xl bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-bold transition-colors disabled:opacity-50 shrink-0"
                >
                  {savingInlineCampus ? "Menyimpan…" : "Simpan Kampus"}
                </button>
              )}
            </div>
            {campusSaveError ? (
              <p role="alert" className="text-xs font-semibold text-[#ba1a1a] dark:text-rose-300">
                {campusSaveError}
              </p>
            ) : null}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT SIDEBAR (Desktop Only) */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-5 sticky top-24">
            <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-3xl p-5 shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)] space-y-4">
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-ink)]"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                Kembali
              </button>
              <div>
                <h1 className="text-[22px] font-extrabold text-[var(--text-ink)] leading-tight">
                  Jual Barang
                </h1>
                <p className="text-xs text-[var(--text-subtle)] mt-1 leading-relaxed">
                  Pasang barangmu dan jangkau pembeli di lingkungan kampus.
                </p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#e6f8e8] to-[#ceeb7a]/40 p-5 flex flex-col items-center justify-center text-center gap-2">
                <div className="w-12 h-12 rounded-full bg-[#134e35] text-[#34d399] flex items-center justify-center shadow-sm">
                  <span className="material-symbols-outlined text-[24px]">photo_camera</span>
                </div>
                <span className="text-[10px] font-extrabold tracking-wider text-[var(--text-ink)] uppercase">
                  CEPAT & TERVERIFIKASI
                </span>
              </div>
            </div>

            <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-3xl p-5 shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)] space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-[#134e35] text-white flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px]">lightbulb</span>
                </span>
                <h2 className="text-sm font-bold text-[var(--text-ink)]">Tips Jual Barang</h2>
              </div>
              <ul className="space-y-2.5 text-xs text-[var(--text-subtle)]">
                {[
                  "Gunakan foto yang jelas dan asli.",
                  "Tulis deskripsi lengkap dan jujur.",
                  "Tentukan harga yang wajar.",
                  "Pilih metode transaksi yang sesuai.",
                ].map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399] shrink-0">
                      check_circle
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* CENTER FORM */}
          <div className="lg:col-span-6 bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-3xl p-4 sm:p-6 shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)] space-y-5">
            {/* Mobile Info Banner */}
            <div className="lg:hidden rounded-2xl bg-[var(--bg-surface-2)] p-3.5 flex items-center gap-3 border border-[var(--border-hairline)]">
              <div className="w-9 h-9 rounded-xl bg-white text-[var(--text-ink)] flex items-center justify-center shrink-0 shadow-xs">
                <span className="material-symbols-outlined text-[20px]">deployed_code</span>
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--text-ink)]">Pasang barangmu dengan mudah</p>
                <p className="text-[11px] text-[var(--text-muted)]">Lengkapi data berikut, lalu terbitkan langsung.</p>
              </div>
            </div>

            <div className="hidden lg:block">
              <h2 className="text-[20px] font-extrabold text-[var(--text-ink)]">Form Jual Barang</h2>
              <p className="text-xs text-[var(--text-subtle)] mt-0.5">
                Lengkapi informasi barangmu, lalu terbitkan langsung.
              </p>
            </div>

            {/* Foto Barang */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[var(--text-ink)]">
                  Foto Barang <span className="text-[#ba1a1a]">*</span>{" "}
                  <span className="font-normal text-[var(--text-subtle)]">(maks. 5 foto)</span>
                </label>
                <span className="text-[11px] font-bold text-[var(--text-muted)]">{media.length}/5 foto</span>
              </div>
              <MediaUploader
                media={media}
                setMedia={setMedia}
                max={5}
                error={fileError}
                setError={setFileError}
              />
            </div>

            {/* Nama Barang & Kategori */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="form-title" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Nama Barang <span className="text-[#ba1a1a]">*</span>
                </label>
                <input
                  id="form-title"
                  value={form.title}
                  onChange={set("title")}
                  required
                  placeholder="Contoh: Tas Kuliah Eiger 20L"
                  className="w-full rounded-xl bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-sm text-[var(--text-ink)] outline-none focus:ring-2 focus:ring-[#134e35]"
                />
              </div>

              <div>
                <label htmlFor="form-category" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Kategori <span className="text-[#ba1a1a]">*</span>
                </label>
                <select
                  id="form-category"
                  value={form.category}
                  onChange={handleCategoryChange}
                  className="w-full rounded-xl bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-sm text-[var(--text-ink)] outline-none focus:ring-2 focus:ring-[#134e35]"
                >
                  {cats.map((c) => (
                    <option key={c.slug} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Harga & Kondisi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="form-price" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Harga <span className="text-[#ba1a1a]">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-sm font-bold text-[var(--text-ink)]">Rp</span>
                  <input
                    id="form-price"
                    type="text"
                    inputMode="numeric"
                    required
                    value={form.price ? Number(form.price).toLocaleString("id-ID") : ""}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/\D/g, "");
                      setForm((f) => ({ ...f, price: cleaned }));
                    }}
                    placeholder="75.000"
                    className="w-full rounded-xl bg-[var(--bg-surface-2)] pl-10 pr-3.5 py-2.5 text-sm font-bold text-[var(--text-ink)] outline-none focus:ring-2 focus:ring-[#134e35]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Kondisi <span className="text-[#ba1a1a]">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, condition: "new" }))}
                    className={cn(
                      "py-2.5 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5",
                      form.condition === "new"
                        ? "bg-[#134e35] text-white dark:bg-[#10b981] border-[#134e35] text-[var(--text-ink)]"
                        : "bg-[var(--bg-surface-2)] border-transparent text-[var(--text-muted)]"
                    )}
                  >
                    <span>Baru</span>
                    {form.condition === "new" && <span className="material-symbols-outlined text-[15px]">check_circle</span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, condition: "used" }))}
                    className={cn(
                      "py-2.5 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5",
                      form.condition === "used"
                        ? "bg-[#134e35] text-white dark:bg-[#10b981] border-[#134e35] text-[var(--text-ink)]"
                        : "bg-[var(--bg-surface-2)] border-transparent text-[var(--text-muted)]"
                    )}
                  >
                    <span>Bekas</span>
                    {form.condition === "used" && <span className="material-symbols-outlined text-[15px]">check_circle</span>}
                  </button>
                </div>
              </div>
            </div>

            {/* Deskripsi Barang */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="form-description" className="block text-xs font-bold text-[var(--text-ink)]">
                  Deskripsi Barang <span className="text-[#ba1a1a]">*</span>
                </label>
                <button
                  type="button"
                  onClick={applyCategoryTemplate}
                  className="text-[11px] font-bold text-[var(--text-ink)] hover:underline"
                >
                  Isi Template
                </button>
              </div>
              <textarea
                id="form-description"
                rows={4}
                maxLength={500}
                value={form.description}
                onChange={set("description")}
                placeholder="Ceritakan kondisi barang, kelengkapan, ukuran, dan alasan dijual..."
                className="w-full rounded-xl bg-[var(--bg-surface-2)] p-3.5 text-sm text-[var(--text-ink)] outline-none focus:ring-2 focus:ring-[#134e35]"
              />
              <div className="text-right text-[11px] text-[var(--text-subtle)] mt-1">{descLen} / 500</div>
            </div>

            {/* Stok & Tipe */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Stok <span className="text-[#ba1a1a]">*</span>
                </label>
                <div className="flex items-center justify-between bg-[var(--bg-surface-2)] rounded-xl px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, stock: Math.max(1, Number(f.stock || 1) - 1) }))}
                    className="w-8 h-8 rounded-full bg-white text-[var(--text-ink)] font-bold flex items-center justify-center shadow-xs"
                  >
                    -
                  </button>
                  <span className="text-sm font-bold text-[var(--text-ink)]">{form.stock || 1}</span>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, stock: Number(f.stock || 1) + 1 }))}
                    className="w-8 h-8 rounded-full bg-white text-[var(--text-ink)] font-bold flex items-center justify-center shadow-xs"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="form-type" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Jenis Listing
                </label>
                <select
                  id="form-type"
                  value={form.type}
                  onChange={set("type")}
                  className="w-full rounded-xl bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-sm text-[var(--text-ink)] outline-none focus:ring-2 focus:ring-[#134e35]"
                >
                  <option value="barang">Jual Barang</option>
                  <option value="sewa">Sewa Barang</option>
                  <option value="poster">Poster / Info</option>
                </select>
              </div>
            </div>

            {/* Lokasi COD & Kontak */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="form-area" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Lokasi COD <span className="font-normal text-[var(--text-subtle)]">(opsional)</span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-[var(--text-ink)] text-[18px]">
                    location_on
                  </span>
                  <input
                    id="form-area"
                    value={form.area}
                    onChange={set("area")}
                    placeholder="Opsional — default area kampus (mis. FISIP USU, Gerbang Utama)"
                    className="w-full rounded-xl bg-[var(--bg-surface-2)] pl-9 pr-3.5 py-2.5 text-sm text-[var(--text-ink)] outline-none focus:ring-2 focus:ring-[#134e35]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="form-seller-name" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Nama Penjual <span className="text-[#ba1a1a]">*</span>
                </label>
                <input
                  id="form-seller-name"
                  required
                  value={form.seller_name}
                  onChange={set("seller_name")}
                  placeholder="Nama kamu"
                  className="w-full rounded-xl bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-sm text-[var(--text-ink)] outline-none focus:ring-2 focus:ring-[#134e35]"
                />
              </div>

              <div>
                <label htmlFor="form-seller-wa" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  WhatsApp <span className="text-[#ba1a1a]">*</span>
                </label>
                <input
                  id="form-seller-wa"
                  type="tel"
                  inputMode="tel"
                  required
                  maxLength={15}
                  value={form.seller_wa}
                  onChange={handleWaChange}
                  placeholder="0812xxxxxxxx"
                  className="w-full rounded-xl bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-sm text-[var(--text-ink)] outline-none focus:ring-2 focus:ring-[#134e35]"
                />
              </div>
            </div>

            {specConfig?.fields?.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-hairline)] space-y-3">
                <h3 className="text-xs font-bold text-[var(--text-ink)]">Spesifikasi Tambahan ({form.category})</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {specConfig.fields.map((field) => (
                    <div key={field.key}>
                      <label htmlFor={`spec-${field.key}`} className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                        {field.label}
                      </label>
                      <input
                        id={`spec-${field.key}`}
                        value={form.specs?.[field.key] || ""}
                        onChange={handleSpecChange(field.key)}
                        placeholder={field.placeholder}
                        className="w-full rounded-xl bg-[var(--bg-surface-2)] px-3 py-2 text-xs text-[#101f15] outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {msg && <p className="text-xs font-semibold text-[#ba1a1a]">{msg}</p>}

            {/* Desktop Action Buttons */}
            <div className="hidden lg:flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => toast.success("Draft tersimpan di browser")}
                className="px-5 py-2.5 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] text-xs font-bold hover:bg-[var(--bg-surface-3)] transition-colors"
              >
                Simpan Draft
              </button>
              <button
                type="submit"
                disabled={busy || !!fileError || showCampusWarning}
                className="px-6 py-2.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] dark:hover:bg-[#059669] text-white text-xs font-bold shadow-md flex items-center gap-2 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[16px]">send</span>
                <span>{busy ? "Memproses..." : gratis ? "Terbitkan Barang" : `Bayar & Terbitkan (${rupiah(totalBiaya)})`}</span>
              </button>
            </div>
          </div>

          {/* RIGHT SIDEBAR: PRATINJAU LISTING (Desktop Only) */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-4 sticky top-24">
            <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-3xl p-4 shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-ink)]">
                <span className="material-symbols-outlined text-[18px] text-[var(--text-ink)]">visibility</span>
                <span>Pratinjau Listing</span>
              </div>

              <div className="rounded-2xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-canvas)] dark:bg-[var(--bg-surface-2)]">
                <div className="relative aspect-square w-full bg-[var(--bg-surface-2)]">
                  {media[0]?.preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={media[0].preview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[var(--text-subtle)] gap-1">
                      <span className="material-symbols-outlined text-[32px]">image</span>
                      <span className="text-[11px]">Belum ada foto</span>
                    </div>
                  )}
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-[#134e35] text-white text-[10px] font-bold">
                    {form.condition === "new" ? "Baru" : "Preloved"}
                  </span>
                </div>
                <div className="p-3.5 space-y-1.5">
                  <h3 className="text-sm font-bold text-[var(--text-ink)] line-clamp-1">
                    {form.title.trim() || "Nama Barang Kamu"}
                  </h3>
                  <p className="text-lg font-extrabold text-[#134e35] dark:text-[#34d399]">
                    {form.price ? rupiah(Number(form.price)) : "Rp0"}
                  </p>
                  <p className="text-[11px] text-[var(--text-subtle)] flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">location_on</span>
                    COD: {form.area.trim() || "Sekitar Kampus"}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 pt-1">
                    {form.description.trim() || "Deskripsi barang akan tampil di sini."}
                  </p>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] text-[10px] font-bold mt-1">
                    {form.category}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--bg-surface-2)] p-3 text-[11px] text-[var(--text-muted)] flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-[var(--text-ink)] shrink-0">info</span>
                <span>Tampilan ini serupa dengan yang dilihat pembeli di beranda Kampus Kita.</span>
              </div>
            </div>
          </aside>
        </div>

        {/* Mobile Sticky Bottom Action Bar */}
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[var(--bg-surface-1)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] px-4 py-3 pb-safe">
          <div className="max-w-md mx-auto grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => toast.success("Draft tersimpan di browser")}
              className="py-3 rounded-full border border-[#134e35]/20 bg-white text-[var(--text-ink)] text-xs font-bold"
            >
              Simpan Draft
            </button>
            <button
              type="submit"
              disabled={busy || !!fileError || showCampusWarning}
              className="py-3 rounded-full bg-[#134e35] text-white text-xs font-bold shadow-md disabled:opacity-50"
            >
              {busy ? "Memproses..." : gratis ? "Terbitkan Barang" : `Bayar (${rupiah(totalBiaya)})`}
            </button>
          </div>
        </div>
      </form>

      {/* Modal QRIS */}
      {showQRISModal && createdListing && qrisUrl && (
        <QRISModal
          qrisUrl={qrisUrl}
          fee={qrisFinalAmount ?? fee}
          transactionId={createdOrderId}
          onClose={() => {
            setShowQRISModal(false);
            const waParam = encodeURIComponent(sesiWa || form.seller_wa || "");
            router.push(`/dashboard?pending=1&wa=${waParam}`);
          }}
          onSuccess={() => {
            setShowQRISModal(false);
            const waParam = encodeURIComponent(sesiWa || form.seller_wa || "");
            router.push(`/dashboard?paid=1&wa=${waParam}`);
          }}
        />
      )}

      {/* Modal Auth OTP */}
      <OTPModal
        isOpen={showAuthModal}
        onClose={() => {
          setShowAuthModal(false);
          setAuthIntent(null);
        }}
        initialWa={formatWa(form.seller_wa) || ""}
        onSuccess={(verifiedWa) => {
          setShowAuthModal(false);
          const verifiedNumber = formatWa(verifiedWa || "");
          if (!verifiedNumber) {
            toast.error("Nomor WhatsApp terverifikasi tidak valid. Silakan coba lagi.");
            return;
          }
          if (formatWa(form.seller_wa) !== verifiedNumber) {
            setForm((f) => ({ ...f, seller_wa: verifiedNumber }));
          }
          segarkanSesi();
          const intent = authIntent;
          setAuthIntent(null);
          if (intent === "submit") {
            processListing(verifiedNumber);
          }
        }}
      />
    </div>
  );
}
