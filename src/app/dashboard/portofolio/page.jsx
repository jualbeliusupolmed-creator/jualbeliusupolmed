"use client";

import { useState, useEffect, useId, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSesi } from "@/components/SesiProvider";
import { compressImage, validateImageFile } from "@/lib/image";

const THEME_OPTIONS = [
  {
    id: "ituaku-dark",
    name: "Mosaik editorial gelap",
    previewBg: "bg-[#18181B]",
    accent: "bg-[#E63946]",
  },
  {
    id: "linear-clean",
    name: "Minimalis terang",
    previewBg: "bg-[#F8FAFC] border border-slate-300",
    accent: "bg-[#0F172A]",
  },
  {
    id: "emerald-campus",
    name: "Hijau hutan",
    previewBg: "bg-[#06281B]",
    accent: "bg-[#10B981]",
  },
  {
    id: "ocean-breeze",
    name: "Biru malam",
    previewBg: "bg-[#0B192C]",
    accent: "bg-[#38BDF8]",
  },
  {
    id: "sunset-studio",
    name: "Oranye hangat",
    previewBg: "bg-[#1F1216]",
    accent: "bg-[#F97316]",
  },
  {
    id: "royal-violet",
    name: "Ungu gelap",
    previewBg: "bg-[#151026]",
    accent: "bg-[#A855F7]",
  },
];

const ACCENT_PRESETS = [
  { label: "Merah", hex: "#E63946" },
  { label: "Hijau hutan", hex: "#134e35" },
  { label: "Hijau cerah", hex: "#10B981" },
  { label: "Biru", hex: "#2563EB" },
  { label: "Oranye", hex: "#F97316" },
  { label: "Ungu", hex: "#8B5CF6" },
  { label: "Emas", hex: "#D97706" },
];

const DEFAULT_FORM = {
  username: "",
  is_published: false,
  theme: "emerald-campus",
  full_name: "",
  headline: "",
  university: "",
  faculty: "",
  bio: "",
  avatar_url: "",
  cv_url: "",
  mosaic: {
    showInDirectory: true,
    photoTopLeft: "",
    captionTopLeft: "",
    collageTopRight: "",
    eyebrowTopRight: "",
    titleTopRight: "",
    collageBottomLeft: "",
    eyebrowBottomLeft: "",
    titleBottomLeft: "",
    photoBottomRight: "",
    captionBottomRight: "",
    brandPrefix: "",
    brandName: "",
    heroGreeting: "",
    availabilityBadge: "",
    primaryCtaText: "",
    accentColor: "#134e35",
    fontStyle: "sans",
    heroLayout: "split-right",
    stats: [],
    education: [],
    testimonials: [],
    sectionsVisibility: {
      mosaic: true,
      stats: true,
      expertise: true,
      experience: true,
      education: true,
      projects: true,
      gallery: true,
      services: true,
      storefront: true,
      testimonials: true,
    },
  },
  expertise: [],
  experiences: [],
  projects: [],
  services: [],
  gallery: [],
  socials: {
    whatsapp: "",
    instagram: "",
    linkedin: "",
    github: "",
    tiktok: "",
    youtube: "",
    behance: "",
    website: "",
    email: "",
  },
};

function PhotoUploadCard({
  label,
  hint,
  value,
  onChange,
  ownerWa,
  aspect = "aspect-video",
  accept = "image/*",
  isPdfAllowed = false,
}) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState("");

  const handleFileChange = async (e) => {
    const rawFile = e.target.files?.[0];
    e.target.value = "";
    if (!rawFile) return;

    setUploadErr("");
    setUploading(true);

    try {
      let fileToUpload = rawFile;
      const isPdf = rawFile.type === "application/pdf" || rawFile.name?.toLowerCase().endsWith(".pdf");

      if (!isPdf) {
        const vErr = validateImageFile(rawFile);
        if (vErr) {
          setUploadErr(vErr);
          setUploading(false);
          return;
        }
        try {
          fileToUpload = await compressImage(rawFile, { maxSizePx: 1400, quality: 0.82 });
        } catch {
          fileToUpload = rawFile;
        }
      } else if (!isPdfAllowed) {
        setUploadErr("Hanya file foto/gambar yang diizinkan di bagian ini.");
        setUploading(false);
        return;
      }

      const fd = new FormData();
      fd.append("file", fileToUpload);
      fd.append("folder", "portfolios");
      if (ownerWa) fd.append("owner_wa", ownerWa);

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Gagal mengunggah file.");
      }
      onChange(data.url);
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : "Gagal mengunggah file.");
    } finally {
      setUploading(false);
    }
  };

  const isPdfUrl = typeof value === "string" && value.toLowerCase().endsWith(".pdf");

  return (
    <div className="portfolio-photo-upload group space-y-1.5">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={inputId} className="text-[11px] font-semibold text-[var(--text-ink)]">
            {label}
          </label>
          {hint && <span className="text-[11px] text-[var(--text-subtle)]">{hint}</span>}
        </div>
      )}

      <div
        className={`relative rounded-xl border border-dashed border-[var(--portfolio-control-border)] bg-[var(--bg-surface-2)] overflow-hidden transition-colors hover:border-[#134e35] ${
          isPdfAllowed ? "p-3" : aspect
        }`}
      >
        {isPdfAllowed ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#134e35]/15 text-[#134e35] dark:text-[#34d399] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">description</span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">
                  {isPdfUrl
                    ? "CV tersimpan sebagai PDF"
                    : value && value !== "#contact"
                    ? "Dokumen CV Tersimpan"
                    : "Belum ada file CV diunggah"}
                </p>
                <p className="text-[11px] text-[var(--text-subtle)] truncate">
                  {uploading ? "Sedang mengunggah file..." : "PDF atau gambar, maksimal 20 MB"}
                </p>
              </div>
            </div>
            <label
              htmlFor={inputId}
              className="inline-flex min-h-11 items-center px-3 py-1.5 rounded-lg bg-[#134e35] hover:bg-[#0b3826] text-white text-[11px] font-semibold cursor-pointer shrink-0 transition-colors"
            >
              {uploading ? "Mengunggah..." : "Unggah CV"}
            </label>
          </div>
        ) : value ? (
          <div className="relative w-full h-full min-h-[120px] group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt={label || "Preview Foto"}
              width={400}
              height={300}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex justify-end p-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <label
                htmlFor={inputId}
                className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-semibold cursor-pointer hover:bg-slate-100"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">photo_camera</span>
                <span>{uploading ? "Mengunggah..." : "Ganti Foto"}</span>
              </label>
            </div>
            {uploading && (
              <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-1.5 text-white">
                <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                <span className="text-[11px] font-semibold">Mengunggah foto...</span>
              </div>
            )}
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className="w-full h-full min-h-[120px] flex flex-col items-center justify-center gap-1.5 p-4 cursor-pointer text-center"
          >
            {uploading ? (
              <>
                <span className="w-5 h-5 rounded-full border-2 border-[#134e35] border-t-transparent animate-spin" />
                <span className="text-xs font-semibold text-[#134e35] dark:text-[#34d399]">
                  Mengompres &amp; Mengunggah...
                </span>
              </>
            ) : (
              <>
                <div className="w-9 h-9 rounded-full bg-[#134e35]/10 text-[#134e35] dark:text-[#34d399] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add_a_photo</span>
                </div>
                <span className="text-xs font-semibold">Klik untuk upload foto</span>
                <span className="text-[11px] text-[var(--text-subtle)]">
                  JPG, PNG, atau WebP. Foto diperkecil bila memungkinkan.
                </span>
              </>
            )}
          </label>
        )}

        <input
          id={inputId}
          type="file"
          accept={accept}
          disabled={uploading}
          onChange={handleFileChange}
          className="sr-only"
        />
      </div>

      {uploadErr && <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">{uploadErr}</p>}
    </div>
  );
}

const BUILDER_TABS = [
  { id: "identity", label: "Profil", icon: "palette" },
  { id: "mosaic", label: "Tampilan & angka", icon: "grid_view" },
  { id: "expertise", label: "Keahlian & studi", icon: "school" },
  { id: "projects", label: "Karya & galeri", icon: "workspace_premium" },
  { id: "services", label: "Layanan & kontak", icon: "handshake" },
];

export default function DashboardPortofolioBuilderPage() {
  const router = useRouter();
  const { wa: sesiWa, nama: sesiNama, siap: sesiSiap } = useSesi();
  const [activeTab, setActiveTab] = useState("identity");
  const [form, setForm] = useState(DEFAULT_FORM);
  const [savedVisibility, setSavedVisibility] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [bulkUploadingGallery, setBulkUploadingGallery] = useState(false);
  const draftReadyRef = useRef(false);
  const skipNextDraftSaveRef = useRef(false);

  const effectiveWa =
    sesiWa ||
    (typeof window !== "undefined" ? window.localStorage.getItem("seller_wa") : "") ||
    form.socials?.whatsapp ||
    "";

  useEffect(() => {
    if (!sesiSiap) return;
    if (!sesiWa) {
      router.replace("/dashboard/login?next=%2Fdashboard%2Fportofolio");
    }
  }, [sesiSiap, sesiWa, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!sesiSiap || !sesiWa) return;

    const applyPortfolio = (p) => {
      if (!p || p.is_demo === true) return;
      skipNextDraftSaveRef.current = true;
      const mergedMosaic = {
        ...DEFAULT_FORM.mosaic,
        ...(p.mosaic || {}),
        showInDirectory: p.mosaic?.showInDirectory !== false,
        stats:
          Array.isArray(p.mosaic?.stats)
            ? p.mosaic.stats
            : [],
        education:
          Array.isArray(p.mosaic?.education)
            ? p.mosaic.education
            : [],
        testimonials:
          Array.isArray(p.mosaic?.testimonials)
            ? p.mosaic.testimonials
            : [],
        sectionsVisibility: {
          ...DEFAULT_FORM.mosaic.sectionsVisibility,
          ...(p.mosaic?.sectionsVisibility || {}),
        },
      };

      setForm({
        username: p.username || "",
        is_published: p.is_published === true,
        theme: p.mosaic?.customTheme || p.theme || "emerald-campus",
        full_name: p.full_name || sesiNama || "",
        headline: p.headline || "",
        university: p.university || "",
        faculty: p.faculty || "",
        bio: p.bio || "",
        avatar_url: p.avatar_url || "",
        cv_url: p.cv_url || "",
        mosaic: mergedMosaic,
        expertise: Array.isArray(p.expertise)
          ? p.expertise.map((g) => ({
              category: g.category || "",
              skills: Array.isArray(g.skills) ? g.skills : [],
            }))
          : [],
        experiences: Array.isArray(p.experiences) ? p.experiences : [],
        projects: Array.isArray(p.projects)
          ? p.projects.map((pr) => ({
              title: pr.title || "",
              category: pr.category || "",
              summary: pr.summary || "",
              metrics: pr.metrics || "",
              link: pr.link || "",
              image: pr.image || "",
              tags: Array.isArray(pr.tags) ? pr.tags : [],
            }))
          : [],
        services: Array.isArray(p.services)
          ? p.services.map((sv) => ({
              title: sv.title || "",
              price: sv.price || "",
              desc: sv.desc || "",
              features: Array.isArray(sv.features) ? sv.features : [],
            }))
          : [],
        gallery: Array.isArray(p.gallery) ? p.gallery : [],
        socials: { ...DEFAULT_FORM.socials, ...(p.socials || {}) },
      });
      setSavedVisibility(p.is_published === true);
    };

    const urlUsername = new URLSearchParams(window.location.search).get("username")?.trim();
    const savedUsername = window.localStorage.getItem("kk_my_portfolio_username")?.trim();
    const localWa = (sesiWa || window.localStorage.getItem("seller_wa") || "").trim();
    const localName = (sesiNama || window.localStorage.getItem("seller_name") || "").trim();
    let ignoredDemoCache = false;
    let restoredLocalDraft = false;

    try {
      const draftRaw = window.localStorage.getItem("kk_my_portfolio_draft");
      if (draftRaw) {
        const parsedDraft = JSON.parse(draftRaw);
        const draftOwner = String(parsedDraft?.owner_wa || "").trim();
        const draftForm = parsedDraft?.form;
        if (
          draftForm &&
          draftForm.is_demo !== true &&
          (!draftOwner || draftOwner === localWa) &&
          (!urlUsername || draftForm.username === urlUsername)
        ) {
          applyPortfolio(draftForm);
          restoredLocalDraft = true;
        }
      }
    } catch {
      // ignore
    }

    if (!restoredLocalDraft) {
      try {
        const cachedRaw = window.localStorage.getItem("kk_my_portfolio_cache");
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached?.is_demo === true) {
            ignoredDemoCache = true;
          } else if (cached && (!urlUsername || cached.username === urlUsername)) {
            applyPortfolio(cached);
          }
        }
      } catch {
        // ignore
      }
    }

    let query = "";
    if (urlUsername) {
      query = `?username=${encodeURIComponent(urlUsername)}&include_draft=1`;
    } else if (localWa) {
      query = `?wa=${encodeURIComponent(localWa)}`;
    } else if (savedUsername && !ignoredDemoCache) {
      query = `?username=${encodeURIComponent(savedUsername)}&include_draft=1`;
    }

    if (!query) {
      if (!restoredLocalDraft && localName) {
        const slugFromName = localName.toLowerCase().replace(/[^a-z0-9]/g, "");
        skipNextDraftSaveRef.current = true;
        setForm((prev) => ({
          ...prev,
          username: !prev.username && slugFromName.length >= 3 ? slugFromName : prev.username,
          full_name: prev.full_name || localName,
        }));
      }
      draftReadyRef.current = true;
      return;
    }

    setLoadingInitial(true);
    setLoadError("");
    fetch(`/api/portofolio${query}`, { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(async (data) => {
        if (data?.portfolio && data.portfolio.is_demo !== true) {
          if (!restoredLocalDraft) {
            applyPortfolio(data.portfolio);
          }
          try {
            window.localStorage.setItem("kk_my_portfolio_username", data.portfolio.username);
            window.localStorage.setItem("kk_my_portfolio_cache", JSON.stringify(data.portfolio));
          } catch {
            // ignore
          }
          return;
        }
        if (!urlUsername && savedUsername && !ignoredDemoCache) {
          const fallbackRes = await fetch(
            `/api/portofolio?username=${encodeURIComponent(savedUsername)}&include_draft=1`,
            { cache: "no-store" }
          ).catch(() => null);
          const fallbackData = fallbackRes?.ok ? await fallbackRes.json().catch(() => null) : null;
          if (fallbackData?.portfolio && fallbackData.portfolio.is_demo !== true) {
            if (!restoredLocalDraft) {
              applyPortfolio(fallbackData.portfolio);
            }
            return;
          }
        }
        if (!restoredLocalDraft && (localName || localWa)) {
          const slugFromName = localName.toLowerCase().replace(/[^a-z0-9]/g, "");
          skipNextDraftSaveRef.current = true;
          setForm((prev) => ({
            ...prev,
            username:
              prev.username ||
              urlUsername ||
              (ignoredDemoCache ? "" : savedUsername) ||
              (slugFromName.length >= 3 ? slugFromName : ""),
            full_name: prev.full_name || localName,
            socials: {
              ...prev.socials,
              whatsapp: localWa || prev.socials.whatsapp,
            },
          }));
        }
      })
      .catch(() => {
        setLoadError("Gagal memuat data portofolio dari server. Perubahan lokal tetap aman.");
      })
      .finally(() => {
        draftReadyRef.current = true;
        setLoadingInitial(false);
      });
  }, [sesiSiap, sesiWa, sesiNama]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!sesiSiap || !sesiWa || !draftReadyRef.current) return;
    if (skipNextDraftSaveRef.current) {
      skipNextDraftSaveRef.current = false;
      return;
    }
    try {
      window.localStorage.setItem(
        "kk_my_portfolio_draft",
        JSON.stringify({ owner_wa: sesiWa, form })
      );
    } catch {
      // ignore
    }
  }, [form, sesiSiap, sesiWa]);

  const handleBulkGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    setBulkUploadingGallery(true);
    setError("");
    try {
      const uploadedItems = [];
      for (const rawFile of files.slice(0, 12)) {
        const vErr = validateImageFile(rawFile);
        if (vErr) continue;
        let fileToUpload = rawFile;
        try {
          fileToUpload = await compressImage(rawFile, { maxSizePx: 1400, quality: 0.82 });
        } catch {
          fileToUpload = rawFile;
        }
        const fd = new FormData();
        fd.append("file", fileToUpload);
        fd.append("folder", "portfolios");
        if (effectiveWa) fd.append("owner_wa", effectiveWa);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.url) {
          const cleanTitle = (rawFile.name || "Sertifikat & Dokumentasi")
            .replace(/\.[^/.]+$/, "")
            .replace(/[-_]+/g, " ");
          uploadedItems.push({
            title: cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1),
            issuer: "",
            image: data.url,
          });
        }
      }
      if (uploadedItems.length > 0) {
        setForm((prev) => ({
          ...prev,
          gallery: [...uploadedItems, ...(prev.gallery || [])],
        }));
      }
    } catch {
      setError("Sebagian foto gagal diunggah. Silakan coba lagi.");
    } finally {
      setBulkUploadingGallery(false);
    }
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    setSaving(true);
    setNotice("");
    setError("");

    const slugCheck = String(form.username || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "");
    if (!slugCheck || slugCheck.length < 3) {
      setSaving(false);
      setActiveTab("identity");
      setError("Username URL minimal 3 karakter. Periksa bagian Profil.");
      return;
    }

    if (!String(form.full_name || "").trim()) {
      setSaving(false);
      setActiveTab("identity");
      setError("Isi nama lengkap sebelum menyimpan portofolio.");
      return;
    }

    if (form.is_published && !String(form.headline || "").trim()) {
      setSaving(false);
      setActiveTab("identity");
      setError("Isi bidang atau peran sebelum memublikasikan portofolio.");
      return;
    }

    try {
      const payload = {
        ...form,
        username: slugCheck,
        owner_wa: effectiveWa,
        mosaic: {
          ...form.mosaic,
          customTheme: form.theme,
        },
      };

      const res = await fetch("/api/portofolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.portfolio) {
        setError(data.error || "Gagal menyimpan portofolio.");
        return;
      }
      const isPublished = data.portfolio.is_published === true;
      setForm((f) => ({
        ...f,
        username: data.portfolio.username,
        is_published: isPublished,
      }));
      setSavedVisibility(isPublished);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem("kk_my_portfolio_username", data.portfolio.username);
          window.localStorage.setItem("kk_my_portfolio_cache", JSON.stringify(data.portfolio));
          window.localStorage.removeItem("kk_my_portfolio_draft");
        } catch {
          // ignore
        }
      }
      setNotice(
        isPublished
          ? `Portofolio publik tersimpan di kampuskita.my.id/${data.portfolio.username}.`
          : `Portofolio tersimpan sebagai privat. Halaman /${data.portfolio.username} tidak dapat dibuka publik.`
      );
    } catch {
      setError("Terjadi gangguan jaringan saat menyimpan.");
    } finally {
      setSaving(false);
    }
  };

  const cleanSlug = String(form.username || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");

  const updateMosaic = (patch) =>
    setForm((prev) => ({
      ...prev,
      mosaic: { ...prev.mosaic, ...patch },
    }));

  const toggleSectionVisibility = (key) =>
    setForm((prev) => ({
      ...prev,
      mosaic: {
        ...prev.mosaic,
        sectionsVisibility: {
          ...(prev.mosaic.sectionsVisibility || {}),
          [key]: !(prev.mosaic.sectionsVisibility?.[key] ?? true),
        },
      },
    }));

  if (!sesiSiap || !sesiWa) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-1)] p-6 text-center shadow-xs space-y-3">
          <div className="mx-auto h-8 w-8 rounded-full border-2 border-[#134e35] dark:border-[#34d399] border-t-transparent animate-spin" />
          <p className="text-sm font-semibold text-[var(--text-ink)]">
            {!sesiSiap ? "Memeriksa sesi masuk..." : "Mengarahkan ke halaman login..."}
          </p>
          {sesiSiap && !sesiWa && (
            <Link
              href="/dashboard/login?next=%2Fdashboard%2Fportofolio"
              className="inline-flex min-h-10 items-center justify-center rounded-full bg-[#134e35] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0b3826] transition-colors"
            >
              Masuk untuk Edit Portofolio
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="portfolio-editor min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-32 lg:pb-20">
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              aria-label="Kembali ke dashboard"
              className="w-11 h-11 shrink-0 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] flex items-center justify-center hover:bg-[var(--bg-surface-2)]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em]">
                Editor portofolio
              </h1>
              <p className="text-xs text-[var(--text-subtle)]">
                Isi profil, pilih tampilannya, lalu atur akses publik.
                {" · "}
                {cleanSlug ? (
                  <>
                    <span>Alamat publik: </span>
                    <code className="font-mono font-semibold text-[#134e35] dark:text-[#34d399]">
                      kampuskita.my.id/{cleanSlug}
                    </code>
                  </>
                ) : (
                  <span>Alamat publik muncul setelah username diisi.</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/portofolio"
              className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-1)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs font-semibold"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">groups</span>
              <span>Direktori Talenta</span>
            </Link>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {BUILDER_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                aria-pressed={active}
                className={`inline-flex min-h-11 items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                  active
                    ? "bg-[#1d1d1f] text-white border-[#1d1d1f] dark:bg-white dark:text-[#1d1d1f] dark:border-white"
                    : "bg-[var(--bg-surface-1)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:bg-[var(--bg-surface-2)]"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{t.icon}</span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {loadingInitial && (
          <div className="rounded-xl bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-4 py-3 text-xs font-medium text-[var(--text-subtle)]">
            Memuat data portofolio...
          </div>
        )}
        {loadError && (
          <div role="alert" className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {loadError}
          </div>
        )}

        <form onSubmit={handleSave} noValidate className="space-y-6">
          {/* TAB 1: IDENTITY, THEME, DESIGN & VISIBILITY */}
          {activeTab === "identity" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-5">
                {/* URL & Brand Header */}
                <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                  <h2 className="text-sm font-semibold">Alamat dan nama situs</h2>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-1 space-y-1">
                      <label htmlFor="portfolio-username" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Username URL
                      </label>
                      <div className="flex items-center rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-0 text-xs">
                        <span className="text-[var(--text-subtle)] select-none">/</span>
                        <input
                          id="portfolio-username"
                          type="text"
                          required
                          value={form.username}
                          onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                          placeholder="nama-pengguna"
                          className="w-full bg-transparent text-[var(--text-ink)] font-mono font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] pl-0.5"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="portfolio-brand-prefix" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Awalan logo (opsional)
                      </label>
                      <input
                        id="portfolio-brand-prefix"
                        type="text"
                        value={form.mosaic.brandPrefix || ""}
                        onChange={(e) => updateMosaic({ brandPrefix: e.target.value })}
                        placeholder="Nama atau inisial"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="portfolio-brand-name" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Nama di logo
                      </label>
                      <input
                        id="portfolio-brand-name"
                        type="text"
                        value={form.mosaic.brandName || ""}
                        onChange={(e) => updateMosaic({ brandName: e.target.value })}
                        placeholder={form.full_name?.split(" ")[0] || "Nama panggilan"}
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-2)] p-4">
                    <div className="min-w-0">
                      <label
                        htmlFor="portfolio-public-toggle"
                        className="cursor-pointer text-xs font-semibold"
                      >
                        Tampilkan web portofolio secara publik
                      </label>
                      <p
                        id="portfolio-public-description"
                        className="mt-1 text-[11px] leading-relaxed text-[var(--text-subtle)]"
                      >
                        {form.is_published
                          ? `Halaman /${cleanSlug || "username"} dapat dibuka siapa saja setelah disimpan.`
                          : `Halaman /${cleanSlug || "username"} disembunyikan dari publik setelah disimpan.`}
                      </p>
                      <p
                        className="mt-1 text-[11px] font-semibold"
                        aria-live="polite"
                      >
                        {form.is_published ? "Status pilihan: Publik" : "Status pilihan: Privat"}
                        {form.is_published !== savedVisibility && " · Belum disimpan"}
                      </p>
                    </div>
                    <label className="relative inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center">
                      <input
                        id="portfolio-public-toggle"
                        type="checkbox"
                        role="switch"
                        checked={form.is_published === true}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            is_published: event.target.checked,
                          }))
                        }
                        aria-describedby="portfolio-public-description"
                        className="peer sr-only cursor-pointer"
                      />
                      <span
                        aria-hidden="true"
                        className={`relative h-6 w-11 rounded-full border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#134e35] dark:peer-focus-visible:outline-[#34d399] ${
                          form.is_published
                            ? "border-[#134e35] bg-[#134e35]"
                            : "border-[var(--portfolio-control-border)] bg-[var(--bg-surface-3)]"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                            form.is_published ? "translate-x-5" : "translate-x-0.5"
                          }`}
                        />
                      </span>
                    </label>
                  </div>

                  {/* Directory Visibility Toggle (/portofolio) */}
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-2)] p-4">
                    <div className="min-w-0">
                      <label
                        htmlFor="portfolio-directory-toggle"
                        className="cursor-pointer text-xs font-semibold"
                      >
                        Tampilkan di direktori talenta (/portofolio)
                      </label>
                      <p
                        id="portfolio-directory-description"
                        className="mt-1 text-[11px] leading-relaxed text-[var(--text-subtle)]"
                      >
                        {form.mosaic.showInDirectory !== false
                          ? "Kartu profilmu ikut muncul di halaman direktori /portofolio (jika status Publik aktif)."
                          : "Hanya bisa diakses lewat link langsung /username, tidak tampil di daftar /portofolio."}
                      </p>
                    </div>
                    <label className="relative inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center">
                      <input
                        id="portfolio-directory-toggle"
                        type="checkbox"
                        role="switch"
                        checked={form.mosaic.showInDirectory !== false}
                        onChange={(event) =>
                          updateMosaic({ showInDirectory: event.target.checked })
                        }
                        aria-describedby="portfolio-directory-description"
                        className="peer sr-only cursor-pointer"
                      />
                      <span
                        aria-hidden="true"
                        className={`relative h-6 w-11 rounded-full border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#134e35] dark:peer-focus-visible:outline-[#34d399] ${
                          form.mosaic.showInDirectory !== false
                            ? "border-[#134e35] bg-[#134e35]"
                            : "border-[var(--portfolio-control-border)] bg-[var(--bg-surface-3)]"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                            form.mosaic.showInDirectory !== false
                              ? "translate-x-5"
                              : "translate-x-0.5"
                          }`}
                        />
                      </span>
                    </label>
                  </div>

                  {/* Theme Grid */}
                  <div className="space-y-2 pt-1">
                    <span id="portfolio-theme-label" className="block text-[11px] font-medium text-[var(--text-subtle)]">
                      Tema portofolio
                    </span>
                    <div role="group" aria-labelledby="portfolio-theme-label" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {THEME_OPTIONS.map((t) => {
                        const selected = form.theme === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, theme: t.id }))}
                            aria-pressed={selected}
                            className={`flex min-h-11 items-center gap-3 p-3 rounded-xl border text-left transition-colors ${
                              selected
                                ? "border-[#134e35] bg-[#134e35]/10 ring-1 ring-[#134e35] dark:ring-[#34d399]"
                                : "border-[var(--border-hairline)] bg-[var(--bg-surface-2)] hover:border-slate-400"
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-lg ${t.previewBg} flex items-center justify-center shrink-0`}>
                              <span className={`w-3.5 h-3.5 rounded-full ${t.accent}`} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{t.name}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Accent Color, Font & Hero Layout */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div className="space-y-1.5">
                      <span id="portfolio-accent-label" className="block text-[11px] font-medium text-[var(--text-subtle)]">
                        Warna aksen
                      </span>
                      <div role="group" aria-labelledby="portfolio-accent-label" className="flex items-center gap-1.5 flex-wrap">
                        {ACCENT_PRESETS.map((ac) => {
                          const selected = form.mosaic.accentColor === ac.hex;
                          return (
                            <button
                              key={ac.hex}
                              type="button"
                              title={ac.label}
                              aria-label={`Gunakan warna ${ac.label}`}
                              aria-pressed={selected}
                              onClick={() => updateMosaic({ accentColor: ac.hex })}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-full"
                            >
                              <span
                                aria-hidden="true"
                                className={`h-6 w-6 rounded-full border-2 ${
                                  selected
                                    ? "border-white ring-2 ring-[#134e35] dark:ring-[#34d399]"
                                    : "border-[var(--portfolio-control-border)]"
                                }`}
                                style={{ backgroundColor: ac.hex }}
                              />
                            </button>
                          );
                        })}
                        <input
                          type="color"
                          value={form.mosaic.accentColor || "#134e35"}
                          onChange={(e) => updateMosaic({ accentColor: e.target.value })}
                          className="h-11 w-11 rounded cursor-pointer bg-transparent border-0"
                          aria-label="Pilih warna aksen lain"
                          title="Pilih warna aksen lain"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="portfolio-theme-font" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Tipografi
                      </label>
                      <select
                        id="portfolio-theme-font"
                        value={form.mosaic.fontStyle || "sans"}
                        onChange={(e) => updateMosaic({ fontStyle: e.target.value })}
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      >
                        <option value="sans">Sans serif</option>
                        <option value="serif">Serif editorial</option>
                        <option value="mono">Monospace</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="portfolio-hero-layout" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Tata letak pembuka
                      </label>
                      <select
                        id="portfolio-hero-layout"
                        value={form.mosaic.heroLayout || "split-right"}
                        onChange={(e) => updateMosaic({ heroLayout: e.target.value })}
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      >
                        <option value="split-right">Foto di Kanan, Teks di Kiri</option>
                        <option value="split-left">Foto di Kiri, Teks di Kanan</option>
                        <option value="centered">Teks dan foto di tengah</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Personal Profile Details */}
                <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                  <h2 className="text-sm font-semibold">Profil mahasiswa</h2>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="portfolio-hero-caption" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Keterangan singkat
                      </label>
                      <input
                        id="portfolio-hero-caption"
                        type="text"
                        value={form.mosaic.heroGreeting || ""}
                        onChange={(e) => updateMosaic({ heroGreeting: e.target.value })}
                        placeholder="Fokus atau peranmu"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="portfolio-availability" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Ketersediaan (opsional)
                      </label>
                      <input
                        id="portfolio-availability"
                        type="text"
                        value={form.mosaic.availabilityBadge || ""}
                        onChange={(e) => updateMosaic({ availabilityBadge: e.target.value })}
                        placeholder="Misalnya, siap menerima proyek"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="portfolio-primary-cta" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Teks tombol utama
                      </label>
                      <input
                        id="portfolio-primary-cta"
                        type="text"
                        value={form.mosaic.primaryCtaText || ""}
                        onChange={(e) => updateMosaic({ primaryCtaText: e.target.value })}
                        placeholder="Contoh: Hubungi saya"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="portfolio-full-name" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Nama lengkap
                      </label>
                      <input
                        id="portfolio-full-name"
                        type="text"
                        required
                        value={form.full_name}
                        onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                        placeholder="Nama sesuai profil"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="portfolio-headline" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Bidang atau peran
                      </label>
                      <input
                        id="portfolio-headline"
                        type="text"
                        required
                        value={form.headline}
                        onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
                        placeholder="Bidang atau peran yang kamu tekuni"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="portfolio-university" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Universitas atau kampus
                      </label>
                      <input
                        id="portfolio-university"
                        type="text"
                        value={form.university}
                        onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))}
                        placeholder="Nama kampus"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="portfolio-faculty" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Fakultas dan program studi
                      </label>
                      <input
                        id="portfolio-faculty"
                        type="text"
                        value={form.faculty}
                        onChange={(e) => setForm((f) => ({ ...f, faculty: e.target.value }))}
                        placeholder="Fakultas dan program studi"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="portfolio-bio" className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Tentang saya
                    </label>
                    <textarea
                      id="portfolio-bio"
                      rows={4}
                      value={form.bio}
                      onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                      placeholder="Ceritakan minat, fokus, atau pengalamanmu secara singkat"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>
                </div>
              </div>

              {/* Right 5 Cols: Direct Photo Upload for Avatar, CV File, and Section Toggles */}
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                  <h2 className="text-sm font-semibold">Foto profil dan CV</h2>
                  <PhotoUploadCard
                    label="Foto profil"
                    hint="Foto persegi (1:1)"
                    value={form.avatar_url}
                    ownerWa={effectiveWa}
                    aspect="aspect-square max-h-[260px]"
                    onChange={(url) => setForm((f) => ({ ...f, avatar_url: url }))}
                  />

                  <PhotoUploadCard
                    label="CV atau resume (PDF atau gambar)"
                    value={form.cv_url}
                    ownerWa={effectiveWa}
                    accept="application/pdf,image/*"
                    isPdfAllowed
                    onChange={(url) => setForm((f) => ({ ...f, cv_url: url }))}
                  />
                </div>

                {/* Section Visibility Toggles */}
                <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-3">
                  <h2 className="text-sm font-semibold">Bagian di halaman</h2>
                  <p className="text-[11px] text-[var(--text-subtle)]">
                    Pilih bagian yang ingin kamu tampilkan.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: "mosaic", label: "Kolase foto" },
                      { key: "stats", label: "Statistik" },
                      { key: "expertise", label: "Keahlian dan teknologi" },
                      { key: "experience", label: "Pengalaman dan organisasi" },
                      { key: "education", label: "Pendidikan" },
                      { key: "projects", label: "Proyek" },
                      { key: "gallery", label: "Foto dan sertifikat" },
                      { key: "services", label: "Layanan" },
                      { key: "storefront", label: "Etalase dan Open PO" },
                      { key: "testimonials", label: "Rekomendasi" },
                    ].map((sec) => {
                      const enabled = form.mosaic.sectionsVisibility?.[sec.key] ?? true;
                      return (
                        <label
                          key={sec.key}
                          className="flex min-h-11 items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] cursor-pointer text-xs"
                        >
                          <span className="font-medium">{sec.label}</span>
                          <input
                            type="checkbox"
                            checked={enabled}
                            onChange={() => toggleSectionVisibility(sec.key)}
                            className="w-4 h-4 accent-[#134e35] rounded"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 2x2 MOSAIC PHOTO UPLOADERS & HIGHLIGHT STATS */}
          {activeTab === "mosaic" && (
            <div className="space-y-6">
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold">
                    Kolase foto
                  </h2>
                  <p className="text-xs text-[var(--text-subtle)]">
                    Tambahkan foto kegiatan, organisasi, atau sertifikat yang ingin kamu tampilkan.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Quadrant 1: Top-Left */}
                  <div className="rounded-xl border border-[var(--border-hairline)] p-4 space-y-3 bg-[var(--bg-surface-2)]/40">
                    <PhotoUploadCard
                      label="Foto kiri atas"
                      value={form.mosaic.photoTopLeft}
                      ownerWa={effectiveWa}
                      onChange={(url) => updateMosaic({ photoTopLeft: url })}
                    />
                    <div className="space-y-1">
                      <label htmlFor="mosaic-caption-top-left" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Keterangan foto kiri atas
                      </label>
                      <input
                        id="mosaic-caption-top-left"
                        type="text"
                        value={form.mosaic.captionTopLeft || ""}
                        onChange={(e) => updateMosaic({ captionTopLeft: e.target.value })}
                        placeholder="Nama kegiatan atau organisasi"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                  </div>

                  {/* Quadrant 2: Top-Right */}
                  <div className="rounded-xl border border-[var(--border-hairline)] p-4 space-y-3 bg-[var(--bg-surface-2)]/40">
                    <PhotoUploadCard
                      label="Foto latar tentang saya"
                      value={form.mosaic.collageTopRight}
                      ownerWa={effectiveWa}
                      onChange={(url) => updateMosaic({ collageTopRight: url })}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label htmlFor="mosaic-eyebrow-top-right" className="text-[11px] font-medium text-[var(--text-subtle)]">
                          Keterangan
                        </label>
                        <input
                          id="mosaic-eyebrow-top-right"
                          type="text"
                          value={form.mosaic.eyebrowTopRight || ""}
                          onChange={(e) => updateMosaic({ eyebrowTopRight: e.target.value })}
                          placeholder="Keterangan singkat"
                          className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="mosaic-title-top-right" className="text-[11px] font-medium text-[var(--text-subtle)]">
                          Judul
                        </label>
                        <input
                          id="mosaic-title-top-right"
                          type="text"
                          value={form.mosaic.titleTopRight || ""}
                          onChange={(e) => updateMosaic({ titleTopRight: e.target.value })}
                          placeholder="Judul bagian"
                          className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Quadrant 3: Bottom-Left */}
                  <div className="rounded-xl border border-[var(--border-hairline)] p-4 space-y-3 bg-[var(--bg-surface-2)]/40">
                    <PhotoUploadCard
                      label="Foto untuk galeri"
                      value={form.mosaic.collageBottomLeft}
                      ownerWa={effectiveWa}
                      onChange={(url) => updateMosaic({ collageBottomLeft: url })}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label htmlFor="mosaic-eyebrow-bottom-left" className="text-[11px] font-medium text-[var(--text-subtle)]">
                          Keterangan
                        </label>
                        <input
                          id="mosaic-eyebrow-bottom-left"
                          type="text"
                          value={form.mosaic.eyebrowBottomLeft || ""}
                          onChange={(e) => updateMosaic({ eyebrowBottomLeft: e.target.value })}
                          placeholder="Keterangan singkat"
                          className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="mosaic-title-bottom-left" className="text-[11px] font-medium text-[var(--text-subtle)]">
                          Judul
                        </label>
                        <input
                          id="mosaic-title-bottom-left"
                          type="text"
                          value={form.mosaic.titleBottomLeft || ""}
                          onChange={(e) => updateMosaic({ titleBottomLeft: e.target.value })}
                          placeholder="Judul bagian"
                          className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Quadrant 4: Bottom-Right */}
                  <div className="rounded-xl border border-[var(--border-hairline)] p-4 space-y-3 bg-[var(--bg-surface-2)]/40">
                    <PhotoUploadCard
                      label="Foto kanan bawah"
                      value={form.mosaic.photoBottomRight}
                      ownerWa={effectiveWa}
                      onChange={(url) => updateMosaic({ photoBottomRight: url })}
                    />
                    <div className="space-y-1">
                      <label htmlFor="mosaic-caption-bottom-right" className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Keterangan foto kanan bawah
                      </label>
                      <input
                        id="mosaic-caption-bottom-right"
                        type="text"
                        value={form.mosaic.captionBottomRight || ""}
                        onChange={(e) => updateMosaic({ captionBottomRight: e.target.value })}
                        placeholder="Aktivitas, tim, atau hasil karya"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Highlight Stats Bar */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">Bar Angka Pencapaian (Highlight Stats)</h2>
                    <p className="text-xs text-[var(--text-subtle)]">
                      Tampilkan angka yang benar dan dapat diverifikasi. Bagian kosong tidak muncul di halaman publik.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateMosaic({
                        stats: [...(form.mosaic.stats || []), { value: "", label: "" }],
                      })
                    }
                    className="inline-flex min-h-11 items-center px-3.5 py-2 rounded-lg bg-[#134e35]/10 text-[#134e35] dark:text-[#34d399] text-xs font-semibold shrink-0"
                  >
                    + Tambah Angka
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {(form.mosaic.stats || []).map((st, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] space-y-2 relative"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          updateMosaic({
                            stats: form.mosaic.stats.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label={`Hapus angka ${idx + 1}`}
                        className="absolute top-1 right-1 min-w-11 min-h-11 flex items-center justify-center rounded-lg text-rose-700 dark:text-rose-300 hover:text-rose-800 dark:hover:text-rose-200 text-xs"
                        title="Hapus"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                      </button>
                      <div className="space-y-1">
                        <label htmlFor={`stat-value-${idx}`} className="text-[11px] text-[var(--text-subtle)]">Angka / nilai</label>
                        <input
                          id={`stat-value-${idx}`}
                          type="text"
                          value={st.value}
                          onChange={(e) => {
                            const copy = [...form.mosaic.stats];
                            copy[idx] = { ...copy[idx], value: e.target.value };
                            updateMosaic({ stats: copy });
                          }}
                          placeholder="Masukkan nilai terverifikasi"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor={`stat-label-${idx}`} className="text-[11px] text-[var(--text-subtle)]">Keterangan</label>
                        <input
                          id={`stat-label-${idx}`}
                          type="text"
                          value={st.label}
                          onChange={(e) => {
                            const copy = [...form.mosaic.stats];
                            copy[idx] = { ...copy[idx], label: e.target.value };
                            updateMosaic({ stats: copy });
                          }}
                          placeholder="IPK / Proyek Selesai"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: EXPERTISE, EXPERIENCE & EDUCATION */}
          {activeTab === "expertise" && (
            <div className="space-y-6">
              {/* Visual Expertise Category Builder */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">1. Kategori Expertise &amp; Tech Stack</h2>
                    <p className="text-xs text-[var(--text-subtle)]">
                      Kelompokkan keahlianmu (misal: Software Engineering, Data Analytics, Desain, Public Speaking).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        expertise: [
                          ...(prev.expertise || []),
                          { category: "", skills: [] },
                        ],
                      }))
                    }
                    className="inline-flex min-h-11 items-center px-3.5 py-2 rounded-full bg-[#134e35] text-white text-xs font-semibold shrink-0"
                  >
                    + Tambah Kategori Skill
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(form.expertise || []).map((group, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={group.category}
                          onChange={(e) => {
                            const copy = [...form.expertise];
                            copy[idx] = { ...copy[idx], category: e.target.value };
                            setForm((f) => ({ ...f, expertise: copy }));
                          }}
                          aria-label={`Nama kategori keahlian ${idx + 1}`}
                          placeholder="Nama Kategori"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              expertise: f.expertise.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label={`Hapus kategori skill ${idx + 1}`}
                          className="min-w-11 min-h-11 flex items-center justify-center rounded-lg text-rose-700 dark:text-rose-300 hover:text-rose-800 dark:hover:text-rose-200 shrink-0"
                          title="Hapus Kategori"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
                        </button>
                      </div>

                      <div className="space-y-1">
                        <label htmlFor={`expertise-skills-${idx}`} className="text-[11px] text-[var(--text-subtle)]">
                          Daftar Skill (pisahkan dengan koma)
                        </label>
                        <textarea
                          id={`expertise-skills-${idx}`}
                          rows={3}
                          value={(group.skills || []).join(", ")}
                          onChange={(e) => {
                            const skills = e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean);
                            const copy = [...form.expertise];
                            copy[idx] = { ...copy[idx], skills };
                            setForm((f) => ({ ...f, expertise: copy }));
                          }}
                          placeholder="React, Next.js, Python, Figma"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Experience, Organization & Achievements Editor */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">
                      2. Pengalaman Kerja, Magang, Organisasi &amp; Prestasi
                    </h2>
                    <p className="text-xs text-[var(--text-subtle)]">
                      Tambahkan pengalaman magang, kepanitiaan kampus, organisasi, atau juara lomba beserta foto/logo.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        experiences: [
                          {
                            role: "",
                            org: "",
                            period: "",
                            location: "",
                            desc: "",
                            logo: "",
                          },
                          ...(prev.experiences || []),
                        ],
                      }))
                    }
                    className="inline-flex min-h-11 items-center px-3.5 py-2 rounded-full bg-[#134e35] text-white text-xs font-semibold shrink-0"
                  >
                    + Tambah Pengalaman
                  </button>
                </div>

                <div className="space-y-4">
                  {(form.experiences || []).map((exp, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
                    >
                      <div className="lg:col-span-3">
                        <PhotoUploadCard
                          label="Foto / Logo Instansi (Opsional)"
                          value={exp.logo || ""}
                          ownerWa={effectiveWa}
                          aspect="aspect-video max-h-[130px]"
                          onChange={(url) => {
                            const copy = [...form.experiences];
                            copy[idx] = { ...copy[idx], logo: url };
                            setForm((f) => ({ ...f, experiences: copy }));
                          }}
                        />
                      </div>

                      <div className="lg:col-span-9 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#134e35] dark:text-[#34d399]">
                            Pengalaman #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                experiences: f.experiences.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label={`Hapus pengalaman ${idx + 1}`}
                            className="inline-flex min-h-11 items-center gap-1 px-2 text-xs text-rose-700 dark:text-rose-300 hover:text-rose-800 dark:hover:text-rose-200 font-semibold"
                          >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                            <span>Hapus</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            aria-label={`Jabatan atau peran pengalaman ${idx + 1}`}
                            value={exp.role}
                            onChange={(e) => {
                              const copy = [...form.experiences];
                              copy[idx] = { ...copy[idx], role: e.target.value };
                              setForm((f) => ({ ...f, experiences: copy }));
                            }}
                            placeholder="Jabatan / Peran (misal: Lead Frontend Intern)"
                            className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                          />
                          <input
                            type="text"
                            value={exp.org}
                            onChange={(e) => {
                              const copy = [...form.experiences];
                              copy[idx] = { ...copy[idx], org: e.target.value };
                              setForm((f) => ({ ...f, experiences: copy }));
                            }}
                            placeholder="Perusahaan / Himpunan / Penyelenggara"
                            className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={exp.period}
                            onChange={(e) => {
                              const copy = [...form.experiences];
                              copy[idx] = { ...copy[idx], period: e.target.value };
                              setForm((f) => ({ ...f, experiences: copy }));
                            }}
                            placeholder="Contoh: 2024-2025"
                            className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                          />
                          <input
                            type="text"
                            value={exp.location}
                            onChange={(e) => {
                              const copy = [...form.experiences];
                              copy[idx] = { ...copy[idx], location: e.target.value };
                              setForm((f) => ({ ...f, experiences: copy }));
                            }}
                            placeholder="Lokasi (misal: Medan, Sumatera Utara)"
                            className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={exp.desc}
                          onChange={(e) => {
                            const copy = [...form.experiences];
                            copy[idx] = { ...copy[idx], desc: e.target.value };
                            setForm((f) => ({ ...f, experiences: copy }));
                          }}
                          placeholder="Deskripsi singkat tanggung jawab & pencapaian..."
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Education Timeline Editor */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">3. Riwayat Pendidikan &amp; Akademik</h2>
                    <p className="text-xs text-[var(--text-subtle)]">
                      Cantumkan kampus, jurusan, IPK, beasiswa, atau aktivitas akademik.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateMosaic({
                        education: [
                          ...(form.mosaic.education || []),
                          {
                            school: "",
                            degree: "",
                            period: "",
                            gpa: "",
                            notes: "",
                          },
                        ],
                      })
                    }
                    className="inline-flex min-h-11 items-center px-3.5 py-2 rounded-full bg-[#134e35] text-white text-xs font-semibold shrink-0"
                  >
                    + Tambah Pendidikan
                  </button>
                </div>

                <div className="space-y-3">
                  {(form.mosaic.education || []).map((ed, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#134e35] dark:text-[#34d399]">
                          Pendidikan #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateMosaic({
                              education: form.mosaic.education.filter((_, i) => i !== idx),
                            })
                          }
                          aria-label={`Hapus pendidikan ${idx + 1}`}
                          className="inline-flex min-h-11 items-center px-2 text-xs text-rose-700 dark:text-rose-300 font-semibold"
                        >
                          Hapus
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <input
                          type="text"
                          value={ed.school}
                          onChange={(e) => {
                            const copy = [...form.mosaic.education];
                            copy[idx] = { ...copy[idx], school: e.target.value };
                            updateMosaic({ education: copy });
                          }}
                          placeholder="Nama Universitas / Sekolah"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                        <input
                          type="text"
                          value={ed.degree}
                          onChange={(e) => {
                            const copy = [...form.mosaic.education];
                            copy[idx] = { ...copy[idx], degree: e.target.value };
                            updateMosaic({ education: copy });
                          }}
                          placeholder="Gelar & Jurusan (misal: S1 Ilmu Komputer)"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                        <input
                          type="text"
                          value={ed.period}
                          onChange={(e) => {
                            const copy = [...form.mosaic.education];
                            copy[idx] = { ...copy[idx], period: e.target.value };
                            updateMosaic({ education: copy });
                          }}
                          placeholder="Tahun (misal: 2022 - 2026)"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                        <input
                          type="text"
                          value={ed.gpa}
                          onChange={(e) => {
                            const copy = [...form.mosaic.education];
                            copy[idx] = { ...copy[idx], gpa: e.target.value };
                            updateMosaic({ education: copy });
                          }}
                          placeholder="IPK / Predikat"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={ed.notes}
                        onChange={(e) => {
                          const copy = [...form.mosaic.education];
                          copy[idx] = { ...copy[idx], notes: e.target.value };
                          updateMosaic({ education: copy });
                        }}
                        placeholder="Catatan aktivitas kampus, beasiswa, atau topik riset..."
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PROJECTS / CASE STUDIES & CERTIFICATES GALLERY (WITH PHOTO UPLOAD) */}
          {activeTab === "projects" && (
            <div className="space-y-6">
              {/* Projects Builder */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">
                      1. Karya &amp; Proyek Portofolio (Dengan Upload Foto Sampul)
                    </h2>
                    <p className="text-xs text-[var(--text-subtle)]">
                      Tampilkan studi kasus proyek kuliah, freelance, riset, atau produk yang pernah kamu kerjakan.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        projects: [
                          {
                            title: "",
                            category: "",
                            summary: "",
                            metrics: "",
                            link: "",
                            image: "",
                            tags: [],
                          },
                          ...(prev.projects || []),
                        ],
                      }))
                    }
                    className="inline-flex min-h-11 items-center px-3.5 py-2 rounded-full bg-[#134e35] text-white text-xs font-semibold shrink-0"
                  >
                    + Tambah Proyek
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(form.projects || []).map((proj, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#134e35] dark:text-[#34d399]">
                          Proyek #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              projects: f.projects.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label={`Hapus proyek ${idx + 1}`}
                          className="inline-flex min-h-11 items-center gap-1 px-2 text-xs text-rose-700 dark:text-rose-300 font-semibold"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                          <span>Hapus</span>
                        </button>
                      </div>

                      <PhotoUploadCard
                        label="Upload Foto Sampul Proyek"
                        value={proj.image || ""}
                        ownerWa={effectiveWa}
                        onChange={(url) => {
                          const copy = [...form.projects];
                          copy[idx] = { ...copy[idx], image: url };
                          setForm((f) => ({ ...f, projects: copy }));
                        }}
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          aria-label={`Nama proyek ${idx + 1}`}
                          value={proj.title}
                          onChange={(e) => {
                            const copy = [...form.projects];
                            copy[idx] = { ...copy[idx], title: e.target.value };
                            setForm((f) => ({ ...f, projects: copy }));
                          }}
                          placeholder="Nama Proyek"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                        <input
                          type="text"
                          value={proj.category}
                          onChange={(e) => {
                            const copy = [...form.projects];
                            copy[idx] = { ...copy[idx], category: e.target.value };
                            setForm((f) => ({ ...f, projects: copy }));
                          }}
                          placeholder="Kategori (misal: Web App / Riset)"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={proj.metrics || ""}
                          onChange={(e) => {
                            const copy = [...form.projects];
                            copy[idx] = { ...copy[idx], metrics: e.target.value };
                            setForm((f) => ({ ...f, projects: copy }));
                          }}
                          placeholder="Dampak terverifikasi (opsional)"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                        <input
                          type="text"
                          value={(proj.tags || []).join(", ")}
                          onChange={(e) => {
                            const tags = e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean);
                            const copy = [...form.projects];
                            copy[idx] = { ...copy[idx], tags };
                            setForm((f) => ({ ...f, projects: copy }));
                          }}
                          placeholder="Tech / Tag (pisahkan koma)"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>

                      <textarea
                        rows={2}
                        value={proj.summary}
                        onChange={(e) => {
                          const copy = [...form.projects];
                          copy[idx] = { ...copy[idx], summary: e.target.value };
                          setForm((f) => ({ ...f, projects: copy }));
                        }}
                        placeholder="Ringkasan studi kasus proyek..."
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Gallery & Certificates Uploader */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">
                      2. Galeri Sertifikat &amp; Dokumentasi (&ldquo;Behind My Work&rdquo;)
                    </h2>
                    <p className="text-xs text-[var(--text-subtle)]">
                      Upload banyak foto sertifikat, piagam lomba, atau dokumentasi kepanitiaan sekaligus.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label htmlFor="bulk-gallery-upload" className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold cursor-pointer">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">upload_file</span>
                      <span>
                        {bulkUploadingGallery ? "Mengunggah Foto..." : "+ Upload Banyak Foto Sekaligus"}
                      </span>
                      <input
                        id="bulk-gallery-upload"
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={bulkUploadingGallery}
                        onChange={handleBulkGalleryUpload}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          gallery: [
                            {
                              title: "",
                              issuer: "",
                              image: "",
                            },
                            ...(prev.gallery || []),
                          ],
                        }))
                      }
                      className="inline-flex min-h-11 items-center px-3 py-2 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs font-semibold"
                    >
                      + Tambah Slot
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(form.gallery || []).map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-subtle)]">
                          Sertifikat / Foto #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              gallery: f.gallery.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label={`Hapus foto galeri ${idx + 1}`}
                          className="inline-flex min-h-11 items-center px-2 text-rose-700 dark:text-rose-300 hover:text-rose-800 dark:hover:text-rose-200 text-xs font-semibold"
                        >
                          Hapus
                        </button>
                      </div>

                      <PhotoUploadCard
                        label=""
                        value={item.image}
                        ownerWa={effectiveWa}
                        aspect="aspect-[4/3]"
                        onChange={(url) => {
                          const copy = [...form.gallery];
                          copy[idx] = { ...copy[idx], image: url };
                          setForm((f) => ({ ...f, gallery: copy }));
                        }}
                      />

                      <input
                        type="text"
                        aria-label={`Judul sertifikat atau kegiatan ${idx + 1}`}
                        value={item.title}
                        onChange={(e) => {
                          const copy = [...form.gallery];
                          copy[idx] = { ...copy[idx], title: e.target.value };
                          setForm((f) => ({ ...f, gallery: copy }));
                        }}
                        placeholder="Judul Sertifikat / Kegiatan"
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />

                      <input
                        type="text"
                        value={item.issuer}
                        onChange={(e) => {
                          const copy = [...form.gallery];
                          copy[idx] = { ...copy[idx], issuer: e.target.value };
                          setForm((f) => ({ ...f, gallery: copy }));
                        }}
                        placeholder="Penerbit & Tahun (misal: Dicoding • 2025)"
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SERVICES, TESTIMONIALS & SOCIAL CHANNELS */}
          {activeTab === "services" && (
            <div className="space-y-6">
              {/* Services Offered */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">1. Paket Layanan &amp; Jasa Freelance</h2>
                    <p className="text-xs text-[var(--text-subtle)]">
                      Tawarkan keahlianmu kepada klien, UMKM, atau sesama mahasiswa.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        services: [
                          ...(prev.services || []),
                          {
                            title: "",
                            price: "",
                            desc: "",
                            features: [],
                          },
                        ],
                      }))
                    }
                    className="inline-flex min-h-11 items-center px-3.5 py-2 rounded-full bg-[#134e35] text-white text-xs font-semibold shrink-0"
                  >
                    + Tambah Layanan
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(form.services || []).map((svc, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#134e35] dark:text-[#34d399]">
                          Layanan #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              services: f.services.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label={`Hapus layanan ${idx + 1}`}
                          className="inline-flex min-h-11 items-center px-2 text-xs text-rose-700 dark:text-rose-300 font-semibold"
                        >
                          Hapus
                        </button>
                      </div>

                      <input
                        type="text"
                        aria-label={`Judul layanan ${idx + 1}`}
                        value={svc.title}
                        onChange={(e) => {
                          const copy = [...form.services];
                          copy[idx] = { ...copy[idx], title: e.target.value };
                          setForm((f) => ({ ...f, services: copy }));
                        }}
                        placeholder="Judul Layanan"
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />

                      <input
                        type="text"
                        value={svc.price}
                        onChange={(e) => {
                          const copy = [...form.services];
                          copy[idx] = { ...copy[idx], price: e.target.value };
                          setForm((f) => ({ ...f, services: copy }));
                        }}
                        placeholder="Harga / Tarif (misal: Mulai Rp 250.000)"
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />

                      <textarea
                        rows={2}
                        value={svc.desc}
                        onChange={(e) => {
                          const copy = [...form.services];
                          copy[idx] = { ...copy[idx], desc: e.target.value };
                          setForm((f) => ({ ...f, services: copy }));
                        }}
                        placeholder="Deskripsi layanan..."
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />

                      <input
                        type="text"
                        value={(svc.features || []).join(", ")}
                        onChange={(e) => {
                          const features = e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean);
                          const copy = [...form.services];
                          copy[idx] = { ...copy[idx], features };
                          setForm((f) => ({ ...f, services: copy }));
                        }}
                        placeholder="Keunggulan paket (pisahkan dengan koma)"
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-1.5 text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Testimonials Builder */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">2. Testimoni Dosen, Klien &amp; Rekan Tim</h2>
                    <p className="text-xs text-[var(--text-subtle)]">
                      Tambahkan kutipan rekomendasi beserta foto pemberi testimoni.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateMosaic({
                        testimonials: [
                          ...(form.mosaic.testimonials || []),
                          {
                            name: "",
                            role: "",
                            quote: "",
                            avatar: "",
                          },
                        ],
                      })
                    }
                    className="inline-flex min-h-11 items-center px-3.5 py-2 rounded-full bg-[#134e35] text-white text-xs font-semibold shrink-0"
                  >
                    + Tambah Testimoni
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(form.mosaic.testimonials || []).map((tm, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start"
                    >
                      <div className="sm:col-span-4">
                        <PhotoUploadCard
                          label="Foto (Opsional)"
                          value={tm.avatar || ""}
                          ownerWa={effectiveWa}
                          aspect="aspect-square max-h-[120px]"
                          onChange={(url) => {
                            const copy = [...(form.mosaic.testimonials || [])];
                            copy[idx] = { ...copy[idx], avatar: url };
                            updateMosaic({ testimonials: copy });
                          }}
                        />
                      </div>
                      <div className="sm:col-span-8 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase text-[var(--text-subtle)]">
                            Testimoni #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateMosaic({
                                testimonials: (form.mosaic.testimonials || []).filter((_, i) => i !== idx),
                              })
                            }
                            aria-label={`Hapus testimoni ${idx + 1}`}
                            className="inline-flex min-h-11 items-center px-2 text-xs text-rose-700 dark:text-rose-300 font-semibold"
                          >
                            Hapus
                          </button>
                        </div>
                        <input
                          type="text"
                          aria-label={`Nama pemberi testimoni ${idx + 1}`}
                          value={tm.name}
                          onChange={(e) => {
                            const copy = [...(form.mosaic.testimonials || [])];
                            copy[idx] = { ...copy[idx], name: e.target.value };
                            updateMosaic({ testimonials: copy });
                          }}
                          placeholder="Nama Lengkap"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                        <input
                          type="text"
                          value={tm.role}
                          onChange={(e) => {
                            const copy = [...(form.mosaic.testimonials || [])];
                            copy[idx] = { ...copy[idx], role: e.target.value };
                            updateMosaic({ testimonials: copy });
                          }}
                          placeholder="Jabatan / Dosen / Klien"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                        <textarea
                          rows={2}
                          value={tm.quote}
                          onChange={(e) => {
                            const copy = [...(form.mosaic.testimonials || [])];
                            copy[idx] = { ...copy[idx], quote: e.target.value };
                            updateMosaic({ testimonials: copy });
                          }}
                          placeholder="Kutipan testimoni..."
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Social & Contact Links (Username based, no mandatory long URLs) */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold">3. Kontak &amp; Akun Media Sosial</h2>
                  <p className="text-xs text-[var(--text-subtle)]">
                    Masukkan username akun, nomor WhatsApp, atau email.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="social-whatsapp" className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Nomor WhatsApp
                    </label>
                    <input
                      id="social-whatsapp"
                      type="text"
                      value={form.socials.whatsapp || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, whatsapp: e.target.value },
                        }))
                      }
                      placeholder="08xxxxxxxxxx"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="social-email" className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Email Akademik / Bisnis
                    </label>
                    <input
                      id="social-email"
                      type="email"
                      value={form.socials.email || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, email: e.target.value },
                        }))
                      }
                      placeholder="nama@students.usu.ac.id"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="social-instagram" className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Username Instagram
                    </label>
                    <input
                      id="social-instagram"
                      type="text"
                      value={form.socials.instagram || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, instagram: e.target.value },
                        }))
                      }
                      placeholder="@username"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="social-linkedin" className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Username LinkedIn
                    </label>
                    <input
                      id="social-linkedin"
                      type="text"
                      value={form.socials.linkedin || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, linkedin: e.target.value },
                        }))
                      }
                      placeholder="username-linkedin"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="social-github" className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Username GitHub
                    </label>
                    <input
                      id="social-github"
                      type="text"
                      value={form.socials.github || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, github: e.target.value },
                        }))
                      }
                      placeholder="username-github"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="social-tiktok" className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Username TikTok
                    </label>
                    <input
                      id="social-tiktok"
                      type="text"
                      value={form.socials.tiktok || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, tiktok: e.target.value },
                        }))
                      }
                      placeholder="@username"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="social-youtube" className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Channel YouTube
                    </label>
                    <input
                      id="social-youtube"
                      type="text"
                      value={form.socials.youtube || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, youtube: e.target.value },
                        }))
                      }
                      placeholder="@channel"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="social-behance" className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Behance / Dribbble
                    </label>
                    <input
                      id="social-behance"
                      type="text"
                      value={form.socials.behance || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, behance: e.target.value },
                        }))
                      }
                      placeholder="username"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Floating / Sticky Save Bar */}
          <div className="sticky bottom-20 sm:bottom-4 z-30 rounded-[18px] bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-4 space-y-2.5">
            {notice && (
              <div role="status" aria-live="polite" className="rounded-xl bg-[#134e35]/10 border border-[#134e35]/30 px-3.5 py-2 text-xs font-semibold text-[#134e35] dark:text-[#34d399] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">check_circle</span>
                  <span>{notice}</span>
                </div>
              </div>
            )}
            {error && (
              <div role="alert" className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">error</span>
                <span>{error}</span>
              </div>
            )}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    savedVisibility ? "bg-[#134e35]" : "bg-[#6e6e73]"
                  }`}
                />
                <span className="font-medium">
                  {savedVisibility
                    ? <>Portofolio publik di <strong className="font-mono">kampuskita.my.id/{cleanSlug || "username"}</strong></>
                    : "Portofolio saat ini privat"}
                  {form.is_published !== savedVisibility && " · Perubahan belum disimpan"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {savedVisibility && (
                  <Link
                    href={`/${cleanSlug}`}
                    target="_blank"
                    className="inline-flex min-h-11 items-center px-4 py-2 rounded-full bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs font-semibold"
                  >
                    Lihat halaman publik
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex min-h-11 items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {saving ? "sync" : "check_circle"}
                  </span>
                  <span>
                    {saving
                      ? "Menyimpan..."
                      : form.is_published
                        ? "Simpan & publikasikan"
                        : "Simpan sebagai Privat"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
