"use client";

import { useState, useEffect, useId } from "react";
import Link from "next/link";
import { useSesi } from "@/components/SesiProvider";
import { compressImage, validateImageFile } from "@/lib/image";

const THEME_OPTIONS = [
  {
    id: "ituaku-dark",
    name: "Editorial Mosaic Dark (Gaya ituAku)",
    previewBg: "bg-[#18181B]",
    accent: "bg-[#E63946]",
  },
  {
    id: "linear-clean",
    name: "Minimalist Clean Light",
    previewBg: "bg-[#F8FAFC] border border-slate-300",
    accent: "bg-[#0F172A]",
  },
  {
    id: "emerald-campus",
    name: "Forest Emerald Executive",
    previewBg: "bg-[#06281B]",
    accent: "bg-[#10B981]",
  },
  {
    id: "ocean-breeze",
    name: "Ocean Midnight Blue",
    previewBg: "bg-[#0B192C]",
    accent: "bg-[#38BDF8]",
  },
  {
    id: "sunset-studio",
    name: "Sunset Creative Studio",
    previewBg: "bg-[#1F1216]",
    accent: "bg-[#F97316]",
  },
  {
    id: "royal-violet",
    name: "Royal Violet Tech",
    previewBg: "bg-[#151026]",
    accent: "bg-[#A855F7]",
  },
];

const ACCENT_PRESETS = [
  { label: "Crimson ituAku", hex: "#E63946" },
  { label: "Forest Emerald", hex: "#134e35" },
  { label: "Vibrant Emerald", hex: "#10B981" },
  { label: "Royal Blue", hex: "#2563EB" },
  { label: "Sunset Orange", hex: "#F97316" },
  { label: "Violet Studio", hex: "#8B5CF6" },
  { label: "Gold Executive", hex: "#D97706" },
];

const DEFAULT_FORM = {
  username: "budi",
  theme: "ituaku-dark",
  full_name: "Budi Pratama",
  headline: "Full-Stack Developer & Data Analyst",
  university: "Universitas Sumatera Utara",
  faculty: "Fasilkom-TI • Ilmu Komputer",
  bio: "Mahasiswa tingkat akhir yang berfokus pada pengembangan aplikasi web modern, visualisasi data, dan solusi digital untuk UMKM serta komunitas kampus di Medan.",
  avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
  cv_url: "#contact",
  mosaic: {
    photoTopLeft: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80",
    captionTopLeft: "TIM INOVASI KAMPUS USU",
    collageTopRight: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1000&q=80",
    eyebrowTopRight: "Kenal lebih jauh",
    titleTopRight: "Tentang Saya",
    collageBottomLeft: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1000&q=80",
    eyebrowBottomLeft: "Galeri Foto & Sertifikat",
    titleBottomLeft: "Behind My Work",
    photoBottomRight: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80",
    captionBottomRight: "KOLABORASI & RISET",
    brandPrefix: "itu",
    brandName: "",
    heroGreeting: "Halo, Itu Aku —",
    availabilityBadge: "Open to Work & Freelance",
    primaryCtaText: "Hubungi & Kolaborasi",
    accentColor: "#E63946",
    fontStyle: "sans",
    heroLayout: "split-right",
    stats: [
      { value: "3.88", label: "IPK / GPA" },
      { value: "15+", label: "Proyek Selesai" },
      { value: "8+", label: "Sertifikasi & Penghargaan" },
      { value: "3 Thn", label: "Pengalaman" },
    ],
    education: [
      {
        school: "Universitas Sumatera Utara",
        degree: "S1 Ilmu Komputer (Fasilkom-TI)",
        period: "2022 - Sekarang",
        gpa: "IPK 3.88 / 4.00",
        notes: "Aktif di laboratorium riset rekayasa perangkat lunak, asisten praktikum pemrograman web, dan komunitas inovasi digital kampus.",
      },
    ],
    testimonials: [
      {
        name: "Dr. Andi Kurniawan, M.Kom",
        role: "Dosen Pembimbing & Kepala Lab Riset",
        quote: "Sangat disiplin, komunikatif, dan memiliki kemampuan eksekusi teknis yang melampaui rata-rata mahasiswa tingkat akhir.",
        avatar: "",
      },
    ],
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
  expertise: [
    {
      category: "Software Engineering",
      skills: ["Next.js & React", "TypeScript", "Node.js", "PostgreSQL & Supabase", "REST API Design"],
    },
    {
      category: "Data & Analytics",
      skills: ["Python (Pandas)", "SQL Querying", "Looker Studio", "A/B Testing", "Dashboard KPI"],
    },
    {
      category: "Product & UI/UX",
      skills: ["Figma Prototyping", "Design System", "Technical Writing", "Agile Scrum"],
    },
  ],
  experiences: [
    {
      role: "Lead Frontend Engineer (Intern)",
      org: "Startup EduTech Medan",
      period: "2025 - Sekarang",
      location: "Medan, Sumatera Utara",
      desc: "Merancang ulang antarmuka belajar interaktif untuk 12.000+ pelajar dan meningkatkan kecepatan muat halaman sebesar 40%.",
      logo: "",
    },
    {
      role: "Ketua Divisi Riset & Teknologi",
      org: "Himpunan Mahasiswa Teknologi Informasi USU",
      period: "2024 - 2025",
      location: "Kampus USU Padang Bulan",
      desc: "Memimpin pelatihan bootcamp web development dan kompetisi hackathon internal kampus.",
      logo: "",
    },
  ],
  projects: [
    {
      title: "Sistem Analitik Penjualan UMKM Kampus",
      category: "Data Dashboard",
      summary: "Dashboard analitik real-time untuk memantau tren pesanan pre-order mahasiswa dan proyeksi stok mingguan.",
      metrics: "+35% efisiensi stok",
      link: "#contact",
      image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80",
      tags: ["Next.js", "Supabase", "Looker Studio"],
    },
    {
      title: "Landing Page & Portal Registrasi Event Fakultas",
      category: "Web Development",
      summary: "Website registrasi tiket seminar dan workshop terintegrasi QR Code check-in untuk 800 peserta.",
      metrics: "800+ peserta terdaftar",
      link: "#contact",
      image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80",
      tags: ["React", "Tailwind CSS", "QR Check-In"],
    },
  ],
  services: [
    {
      title: "Pembuatan Website Portofolio & Landing Page",
      price: "Mulai Rp 350.000",
      desc: "Desain responsif, cepat, SEO-friendly, dan siap dihubungkan ke domain kustom atau WhatsApp bisnis.",
      features: ["Desain Custom Responsif", "Integrasi WhatsApp & Form", "Optimasi Kecepatan & SEO"],
    },
    {
      title: "Pembuatan Dashboard Data & Olah Data Skripsi",
      price: "Mulai Rp 250.000",
      desc: "Visualisasi data menggunakan Looker Studio, Excel/Sheets, Python, atau SQL beserta interpretasi laporan.",
      features: ["Cleaning & Validasi Data", "Visualisasi Grafik Interaktif", "Pendampingan Presentasi"],
    },
  ],
  gallery: [
    {
      title: "Sertifikat Kompetensi Full-Stack Web Developer",
      issuer: "Dicoding Indonesia • 2025",
      image: "https://images.unsplash.com/photo-1589330694653-ded6df03f754?auto=format&fit=crop&w=800&q=80",
    },
    {
      title: "Penghargaan 1st Runner Up Inovasi Digital",
      issuer: "Festival Teknologi Kampus • 2024",
      image: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80",
    },
  ],
  socials: {
    whatsapp: "6281234567890",
    instagram: "",
    linkedin: "",
    github: "",
    tiktok: "",
    youtube: "",
    behance: "",
    website: "",
    email: "budi.pratama@students.usu.ac.id",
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
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={inputId} className="text-[11px] font-semibold text-[var(--text-ink)]">
            {label}
          </label>
          {hint && <span className="text-[10px] text-[var(--text-subtle)]">{hint}</span>}
        </div>
      )}

      <div
        className={`relative rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface-2)] overflow-hidden transition-colors hover:border-[#134e35] ${
          isPdfAllowed ? "p-3" : aspect
        }`}
      >
        {isPdfAllowed ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#134e35]/15 text-[#134e35] dark:text-[#34d399] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">description</span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">
                  {isPdfUrl
                    ? "File CV / Resume PDF Terunggah"
                    : value && value !== "#contact"
                    ? "Dokumen CV Tersimpan"
                    : "Belum ada file CV diunggah"}
                </p>
                <p className="text-[10px] text-[var(--text-subtle)] truncate">
                  {uploading ? "Sedang mengunggah file..." : "Format PDF atau Gambar (Maks 20MB)"}
                </p>
              </div>
            </div>
            <label
              htmlFor={inputId}
              className="px-3 py-1.5 rounded-lg bg-[#134e35] hover:bg-[#0b3826] text-white text-[11px] font-semibold cursor-pointer shrink-0 transition-colors"
            >
              {uploading ? "Mengunggah..." : "Upload File CV"}
            </label>
          </div>
        ) : value ? (
          <div className="relative w-full h-full min-h-[120px] group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt={label || "Preview Foto"}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
              <label
                htmlFor={inputId}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-semibold cursor-pointer shadow-md hover:bg-slate-100"
              >
                <span className="material-symbols-outlined text-[15px]">photo_camera</span>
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
                  <span className="material-symbols-outlined text-[18px]">add_a_photo</span>
                </div>
                <span className="text-xs font-semibold">Klik untuk Upload Foto</span>
                <span className="text-[10px] text-[var(--text-subtle)]">
                  JPG, PNG, atau WebP (Otomatis dikompres HD)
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

      {uploadErr && <p className="text-[11px] font-medium text-rose-500">{uploadErr}</p>}
    </div>
  );
}

const BUILDER_TABS = [
  { id: "identity", label: "1. Profil, Tema & Desain", icon: "palette" },
  { id: "mosaic", label: "2. Foto Papan Catur 2x2 & Statistik", icon: "grid_view" },
  { id: "expertise", label: "3. Keahlian, Pengalaman & Pendidikan", icon: "school" },
  { id: "projects", label: "4. Proyek, Sertifikat & Galeri Foto", icon: "workspace_premium" },
  { id: "services", label: "5. Layanan, Testimoni & Kontak", icon: "handshake" },
];

export default function DashboardPortofolioBuilderPage() {
  const { wa: sesiWa, nama: sesiNama } = useSesi();
  const [activeTab, setActiveTab] = useState("identity");
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [bulkUploadingGallery, setBulkUploadingGallery] = useState(false);

  const effectiveWa =
    sesiWa ||
    (typeof window !== "undefined" ? window.localStorage.getItem("seller_wa") : "") ||
    form.socials?.whatsapp ||
    "";

  useEffect(() => {
    if (typeof window === "undefined") return;

    const applyPortfolio = (p) => {
      if (!p) return;
      const mergedMosaic = {
        ...DEFAULT_FORM.mosaic,
        ...(p.mosaic || {}),
        stats:
          Array.isArray(p.mosaic?.stats) && p.mosaic.stats.length > 0
            ? p.mosaic.stats
            : DEFAULT_FORM.mosaic.stats,
        education:
          Array.isArray(p.mosaic?.education) && p.mosaic.education.length > 0
            ? p.mosaic.education
            : DEFAULT_FORM.mosaic.education,
        testimonials:
          Array.isArray(p.mosaic?.testimonials)
            ? p.mosaic.testimonials
            : DEFAULT_FORM.mosaic.testimonials,
        sectionsVisibility: {
          ...DEFAULT_FORM.mosaic.sectionsVisibility,
          ...(p.mosaic?.sectionsVisibility || {}),
        },
      };

      setForm({
        username: p.username || "budi",
        theme: p.mosaic?.customTheme || p.theme || "ituaku-dark",
        full_name: p.full_name || sesiNama || "Mahasiswa USU",
        headline: p.headline || "",
        university: p.university || "Universitas Sumatera Utara",
        faculty: p.faculty || "",
        bio: p.bio || "",
        avatar_url: p.avatar_url || DEFAULT_FORM.avatar_url,
        cv_url: p.cv_url || "#contact",
        mosaic: mergedMosaic,
        expertise:
          Array.isArray(p.expertise) && p.expertise.length > 0
            ? p.expertise.map((g) => ({
                category: g.category || "Keahlian",
                skills: Array.isArray(g.skills) ? g.skills : [],
              }))
            : DEFAULT_FORM.expertise,
        experiences:
          Array.isArray(p.experiences) && p.experiences.length > 0
            ? p.experiences
            : DEFAULT_FORM.experiences,
        projects:
          Array.isArray(p.projects) && p.projects.length > 0
            ? p.projects.map((pr) => ({
                title: pr.title || "",
                category: pr.category || "Proyek",
                summary: pr.summary || "",
                metrics: pr.metrics || "",
                link: pr.link || "#contact",
                image: pr.image || "",
                tags: Array.isArray(pr.tags) ? pr.tags : [],
              }))
            : DEFAULT_FORM.projects,
        services:
          Array.isArray(p.services) && p.services.length > 0
            ? p.services.map((sv) => ({
                title: sv.title || "",
                price: sv.price || "",
                desc: sv.desc || "",
                features: Array.isArray(sv.features) ? sv.features : [],
              }))
            : DEFAULT_FORM.services,
        gallery:
          Array.isArray(p.gallery) && p.gallery.length > 0
            ? p.gallery
            : DEFAULT_FORM.gallery,
        socials: { ...DEFAULT_FORM.socials, ...(p.socials || {}) },
      });
    };

    const urlUsername = new URLSearchParams(window.location.search).get("username")?.trim();
    const savedUsername = window.localStorage.getItem("kk_my_portfolio_username")?.trim();
    const localWa = (sesiWa || window.localStorage.getItem("seller_wa") || "").trim();
    const localName = (sesiNama || window.localStorage.getItem("seller_name") || "").trim();

    try {
      const cachedRaw = window.localStorage.getItem("kk_my_portfolio_cache");
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && (!urlUsername || cached.username === urlUsername)) {
          applyPortfolio(cached);
        }
      }
    } catch {
      // ignore
    }

    let query = "";
    if (urlUsername) {
      query = `?username=${encodeURIComponent(urlUsername)}`;
    } else if (localWa) {
      query = `?wa=${encodeURIComponent(localWa)}`;
    } else if (savedUsername) {
      query = `?username=${encodeURIComponent(savedUsername)}`;
    }

    if (!query) {
      if (localName) {
        const slugFromName = localName.toLowerCase().replace(/[^a-z0-9]/g, "");
        setForm((prev) => ({
          ...prev,
          username: prev.username === "budi" && slugFromName.length >= 3 ? slugFromName : prev.username,
          full_name: prev.full_name === "Budi Pratama" ? localName : prev.full_name,
        }));
      }
      return;
    }

    fetch(`/api/portofolio${query}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (data) => {
        if (data?.portfolio) {
          applyPortfolio(data.portfolio);
          try {
            window.localStorage.setItem("kk_my_portfolio_username", data.portfolio.username);
            window.localStorage.setItem("kk_my_portfolio_cache", JSON.stringify(data.portfolio));
          } catch {
            // ignore
          }
          return;
        }
        if (!urlUsername && savedUsername) {
          const fallbackRes = await fetch(
            `/api/portofolio?username=${encodeURIComponent(savedUsername)}`,
            { cache: "no-store" }
          ).catch(() => null);
          const fallbackData = fallbackRes?.ok ? await fallbackRes.json().catch(() => null) : null;
          if (fallbackData?.portfolio) {
            applyPortfolio(fallbackData.portfolio);
            return;
          }
        }
        if (localName || localWa) {
          const slugFromName = localName.toLowerCase().replace(/[^a-z0-9]/g, "");
          setForm((prev) => ({
            ...prev,
            username:
              prev.username === "budi"
                ? slugFromName.length >= 3
                  ? slugFromName
                  : savedUsername || "portofolioku"
                : prev.username,
            full_name:
              prev.full_name === "Budi Pratama" && localName ? localName : prev.full_name,
            socials: {
              ...prev.socials,
              whatsapp: localWa || prev.socials.whatsapp,
            },
          }));
        }
      })
      .catch(() => {});
  }, [sesiWa, sesiNama]);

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
            issuer: `${form.university || "Kampus"} • ${new Date().getFullYear()}`,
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
      setError("Username URL minimal 3 karakter (di Tab 1: Profil, Tema & Desain).");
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
      setForm((f) => ({ ...f, username: data.portfolio.username }));
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem("kk_my_portfolio_username", data.portfolio.username);
          window.localStorage.setItem("kk_my_portfolio_cache", JSON.stringify(data.portfolio));
        } catch {
          // ignore
        }
      }
      setNotice(`Tersimpan! Web Portofolio berhasil dipublikasikan di kampuskita.my.id/${data.portfolio.username}`);
    } catch {
      setError("Terjadi gangguan jaringan saat menyimpan.");
    } finally {
      setSaving(false);
    }
  };

  const cleanSlug = String(form.username || "budi")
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

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-32 lg:pb-20">
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="w-9 h-9 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] flex items-center justify-center hover:bg-[var(--bg-surface-2)]"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em]">
                Studio Kustomisasi Web Portofolio
              </h1>
              <p className="text-xs text-[var(--text-subtle)]">
                Semua foto langsung di-upload dari perangkatmu • Live di{" "}
                <code className="font-mono font-semibold text-[#134e35] dark:text-[#34d399]">
                  kampuskita.my.id/{cleanSlug || "username"}
                </code>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/portofolio"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-1)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs font-semibold"
            >
              <span className="material-symbols-outlined text-[16px]">groups</span>
              <span>Direktori Talenta</span>
            </Link>
            <Link
              href={`/${cleanSlug || "budi"}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--bg-surface-1)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs font-semibold"
            >
              <span className="material-symbols-outlined text-[16px]">open_in_new</span>
              <span>Lihat Live &amp; Cetak CV (/{cleanSlug || "budi"})</span>
            </Link>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]">publish</span>
              <span>{saving ? "Menyimpan..." : "Simpan & Publikasikan"}</span>
            </button>
          </div>
        </div>

        {notice && (
          <div className="rounded-xl bg-[#134e35]/10 border border-[#134e35]/30 px-4 py-3 text-xs font-medium text-[#134e35] dark:text-[#34d399] flex items-center justify-between">
            <span>{notice}</span>
            <Link href={`/${cleanSlug}`} target="_blank" className="underline font-bold">
              Buka Sekarang &rarr;
            </Link>
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs font-medium text-rose-600">
            {error}
          </div>
        )}

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {BUILDER_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
                  active
                    ? "bg-[#134e35] text-white border-[#134e35] shadow-xs"
                    : "bg-[var(--bg-surface-1)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:bg-[var(--bg-surface-2)]"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{t.icon}</span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSave} noValidate className="space-y-6">
          {/* TAB 1: IDENTITY, THEME, DESIGN & VISIBILITY */}
          {activeTab === "identity" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-5">
                {/* URL & Brand Header */}
                <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
                  <h2 className="text-sm font-semibold">1. Alamat URL &amp; Branding Header</h2>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-1 space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Username URL
                      </label>
                      <div className="flex items-center rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs">
                        <span className="text-[var(--text-subtle)] select-none">/</span>
                        <input
                          type="text"
                          required
                          value={form.username}
                          onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                          placeholder="ridhopasii"
                          className="w-full bg-transparent text-[var(--text-ink)] font-mono font-semibold outline-none pl-0.5"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Teks Awalan Logo (Default: itu)
                      </label>
                      <input
                        type="text"
                        value={form.mosaic.brandPrefix || "itu"}
                        onChange={(e) => updateMosaic({ brandPrefix: e.target.value })}
                        placeholder="itu / halo / by"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Nama Panggilan Logo Header
                      </label>
                      <input
                        type="text"
                        value={form.mosaic.brandName || ""}
                        onChange={(e) => updateMosaic({ brandName: e.target.value })}
                        placeholder={form.full_name?.split(" ")[0] || "Ridho"}
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>

                  {/* Theme Grid */}
                  <div className="space-y-2 pt-1">
                    <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Pilih Tema Visual Portofolio (6 Pilihan Tema)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {THEME_OPTIONS.map((t) => {
                        const selected = form.theme === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, theme: t.id }))}
                            className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                              selected
                                ? "border-[#134e35] bg-[#134e35]/10 ring-1 ring-[#134e35]"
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
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Warna Aksen Tombol &amp; Highlight
                      </label>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {ACCENT_PRESETS.map((ac) => (
                          <button
                            key={ac.hex}
                            type="button"
                            title={ac.label}
                            onClick={() => updateMosaic({ accentColor: ac.hex })}
                            className={`w-6 h-6 rounded-full border-2 transition-transform ${
                              form.mosaic.accentColor === ac.hex
                                ? "scale-110 border-white ring-2 ring-[#134e35]"
                                : "border-transparent"
                            }`}
                            style={{ backgroundColor: ac.hex }}
                          />
                        ))}
                        <input
                          type="color"
                          value={form.mosaic.accentColor || "#E63946"}
                          onChange={(e) => updateMosaic({ accentColor: e.target.value })}
                          className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                          title="Pilih warna bebas"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Gaya Tipografi (Font)
                      </label>
                      <select
                        value={form.mosaic.fontStyle || "sans"}
                        onChange={(e) => updateMosaic({ fontStyle: e.target.value })}
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      >
                        <option value="sans">Modern Sans-Serif (Clean)</option>
                        <option value="serif">Editorial Serif (Majalah)</option>
                        <option value="mono">Developer Tech Mono</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Tata Letak Hero Atas
                      </label>
                      <select
                        value={form.mosaic.heroLayout || "split-right"}
                        onChange={(e) => updateMosaic({ heroLayout: e.target.value })}
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      >
                        <option value="split-right">Foto di Kanan, Teks di Kiri</option>
                        <option value="split-left">Foto di Kiri, Teks di Kanan</option>
                        <option value="centered">Tengah Simetris (Centered Spotlight)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Personal Profile Details */}
                <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
                  <h2 className="text-sm font-semibold">2. Profil Utama, Status &amp; Bio</h2>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Sapaan Hero Atas
                      </label>
                      <input
                        type="text"
                        value={form.mosaic.heroGreeting || "Halo, Itu Aku —"}
                        onChange={(e) => updateMosaic({ heroGreeting: e.target.value })}
                        placeholder="Halo, Itu Aku —"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Badge Status Ketersediaan
                      </label>
                      <input
                        type="text"
                        value={form.mosaic.availabilityBadge ?? "Open to Work & Freelance"}
                        onChange={(e) => updateMosaic({ availabilityBadge: e.target.value })}
                        placeholder="Open to Work / Magang / Freelance"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Teks Tombol Utama Hero
                      </label>
                      <input
                        type="text"
                        value={form.mosaic.primaryCtaText || "Hubungi & Kolaborasi"}
                        onChange={(e) => updateMosaic({ primaryCtaText: e.target.value })}
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Nama Lengkap
                      </label>
                      <input
                        type="text"
                        required
                        value={form.full_name}
                        onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Headline Profesi / Spesialisasi
                      </label>
                      <input
                        type="text"
                        required
                        value={form.headline}
                        onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
                        placeholder="Full-Stack Developer & Data Analyst"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Universitas / Kampus
                      </label>
                      <input
                        type="text"
                        value={form.university}
                        onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))}
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Fakultas • Program Studi
                      </label>
                      <input
                        type="text"
                        value={form.faculty}
                        onChange={(e) => setForm((f) => ({ ...f, faculty: e.target.value }))}
                        placeholder="Fasilkom-TI • Ilmu Komputer"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Ringkasan Tentang Saya (Bio Lengkap)
                    </label>
                    <textarea
                      rows={4}
                      value={form.bio}
                      onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Right 5 Cols: Direct Photo Upload for Avatar, CV File, and Section Toggles */}
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
                  <h2 className="text-sm font-semibold">3. Upload Foto Profil &amp; File CV</h2>
                  <PhotoUploadCard
                    label="Foto Profil Utama (Hero)"
                    hint="Rasio 1:1 / Portrait"
                    value={form.avatar_url}
                    ownerWa={effectiveWa}
                    aspect="aspect-square max-h-[260px]"
                    onChange={(url) => setForm((f) => ({ ...f, avatar_url: url }))}
                  />

                  <PhotoUploadCard
                    label="Upload Dokumen CV / Resume (PDF atau Gambar)"
                    value={form.cv_url}
                    ownerWa={effectiveWa}
                    accept="application/pdf,image/*"
                    isPdfAllowed
                    onChange={(url) => setForm((f) => ({ ...f, cv_url: url }))}
                  />
                </div>

                {/* Section Visibility Toggles */}
                <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3">
                  <h2 className="text-sm font-semibold">4. Pengaturan Bagian yang Ditampilkan</h2>
                  <p className="text-[11px] text-[var(--text-subtle)]">
                    Aktifkan atau sembunyikan seksi tertentu di halaman portofoliomu.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: "mosaic", label: "Grid Papan Catur 2x2" },
                      { key: "stats", label: "Bar Statistik Angka" },
                      { key: "expertise", label: "Expertise & Tech Stack" },
                      { key: "experience", label: "Pengalaman & Organisasi" },
                      { key: "education", label: "Riwayat Pendidikan" },
                      { key: "projects", label: "Portofolio Proyek" },
                      { key: "gallery", label: "Galeri Foto & Sertifikat" },
                      { key: "services", label: "Layanan / Freelance" },
                      { key: "storefront", label: "Etalase Toko & Open PO Aktif" },
                      { key: "testimonials", label: "Testimoni & Rekomendasi" },
                    ].map((sec) => {
                      const enabled = form.mosaic.sectionsVisibility?.[sec.key] ?? true;
                      return (
                        <label
                          key={sec.key}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] cursor-pointer text-xs"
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
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold">
                    Grid Papan Catur 2x2 (Upload 4 Foto Unggulan)
                  </h2>
                  <p className="text-xs text-[var(--text-subtle)]">
                    Klik pada masing-masing kotak untuk langsung mengunggah foto kegiatan, organisasi, atau kolase sertifikat dari HP/laptopmu.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Quadrant 1: Top-Left */}
                  <div className="rounded-xl border border-[var(--border-hairline)] p-4 space-y-3 bg-[var(--bg-surface-2)]/40">
                    <PhotoUploadCard
                      label="Kuadran 1 (Kiri-Atas): Foto Kegiatan Utama"
                      value={form.mosaic.photoTopLeft}
                      ownerWa={effectiveWa}
                      onChange={(url) => updateMosaic({ photoTopLeft: url })}
                    />
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Watermark Caption Kiri-Atas
                      </label>
                      <input
                        type="text"
                        value={form.mosaic.captionTopLeft || ""}
                        onChange={(e) => updateMosaic({ captionTopLeft: e.target.value })}
                        placeholder="TIM INOVASI KAMPUS USU"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>

                  {/* Quadrant 2: Top-Right */}
                  <div className="rounded-xl border border-[var(--border-hairline)] p-4 space-y-3 bg-[var(--bg-surface-2)]/40">
                    <PhotoUploadCard
                      label="Kuadran 2 (Kanan-Atas): Foto Latar Tentang Saya"
                      value={form.mosaic.collageTopRight}
                      ownerWa={effectiveWa}
                      onChange={(url) => updateMosaic({ collageTopRight: url })}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                          Sub-judul Kanan-Atas
                        </label>
                        <input
                          type="text"
                          value={form.mosaic.eyebrowTopRight || ""}
                          onChange={(e) => updateMosaic({ eyebrowTopRight: e.target.value })}
                          placeholder="Kenal lebih jauh"
                          className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                          Judul Kanan-Atas
                        </label>
                        <input
                          type="text"
                          value={form.mosaic.titleTopRight || ""}
                          onChange={(e) => updateMosaic({ titleTopRight: e.target.value })}
                          placeholder="Tentang Saya"
                          className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Quadrant 3: Bottom-Left */}
                  <div className="rounded-xl border border-[var(--border-hairline)] p-4 space-y-3 bg-[var(--bg-surface-2)]/40">
                    <PhotoUploadCard
                      label="Kuadran 3 (Kiri-Bawah): Foto Latar Sertifikat / Behind My Work"
                      value={form.mosaic.collageBottomLeft}
                      ownerWa={effectiveWa}
                      onChange={(url) => updateMosaic({ collageBottomLeft: url })}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                          Sub-judul Kiri-Bawah
                        </label>
                        <input
                          type="text"
                          value={form.mosaic.eyebrowBottomLeft || ""}
                          onChange={(e) => updateMosaic({ eyebrowBottomLeft: e.target.value })}
                          placeholder="Galeri Foto & Sertifikat"
                          className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                          Judul Kiri-Bawah
                        </label>
                        <input
                          type="text"
                          value={form.mosaic.titleBottomLeft || ""}
                          onChange={(e) => updateMosaic({ titleBottomLeft: e.target.value })}
                          placeholder="Behind My Work"
                          className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Quadrant 4: Bottom-Right */}
                  <div className="rounded-xl border border-[var(--border-hairline)] p-4 space-y-3 bg-[var(--bg-surface-2)]/40">
                    <PhotoUploadCard
                      label="Kuadran 4 (Kanan-Bawah): Foto Aktivitas & Kolaborasi"
                      value={form.mosaic.photoBottomRight}
                      ownerWa={effectiveWa}
                      onChange={(url) => updateMosaic({ photoBottomRight: url })}
                    />
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                        Watermark Caption Kanan-Bawah
                      </label>
                      <input
                        type="text"
                        value={form.mosaic.captionBottomRight || ""}
                        onChange={(e) => updateMosaic({ captionBottomRight: e.target.value })}
                        placeholder="KOLABORASI & RISET"
                        className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Highlight Stats Bar */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">Bar Angka Pencapaian (Highlight Stats)</h2>
                    <p className="text-xs text-[var(--text-subtle)]">
                      Tampilkan metrik singkat seperti IPK, jumlah proyek, sertifikat, atau pengalaman.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateMosaic({
                        stats: [...(form.mosaic.stats || []), { value: "10+", label: "Pencapaian Baru" }],
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#134e35]/10 text-[#134e35] dark:text-[#34d399] text-xs font-semibold"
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
                        className="absolute top-2 right-2 text-rose-500 hover:text-rose-600 text-xs"
                        title="Hapus"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                      <div className="space-y-1">
                        <label className="text-[10px] text-[var(--text-subtle)]">Angka / Nilai</label>
                        <input
                          type="text"
                          value={st.value}
                          onChange={(e) => {
                            const copy = [...form.mosaic.stats];
                            copy[idx] = { ...copy[idx], value: e.target.value };
                            updateMosaic({ stats: copy });
                          }}
                          placeholder="3.92 / 20+"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-bold outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-[var(--text-subtle)]">Keterangan</label>
                        <input
                          type="text"
                          value={st.label}
                          onChange={(e) => {
                            const copy = [...form.mosaic.stats];
                            copy[idx] = { ...copy[idx], label: e.target.value };
                            updateMosaic({ stats: copy });
                          }}
                          placeholder="IPK / Proyek Selesai"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs outline-none"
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
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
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
                          { category: "Kategori Keahlian Baru", skills: ["Skill 1", "Skill 2"] },
                        ],
                      }))
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#134e35] text-white text-xs font-semibold"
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
                          placeholder="Nama Kategori"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-bold outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              expertise: f.expertise.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-rose-500 hover:text-rose-600 p-1"
                          title="Hapus Kategori"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-[var(--text-subtle)]">
                          Daftar Skill (pisahkan dengan koma)
                        </label>
                        <textarea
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
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Experience, Organization & Achievements Editor */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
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
                            role: "Posisi / Jabatan Baru",
                            org: "Nama Perusahaan / Organisasi",
                            period: "2025 - Sekarang",
                            location: "Medan",
                            desc: "Jelaskan dampak, tanggung jawab, atau pencapaian utamamu di sini.",
                            logo: "",
                          },
                          ...(prev.experiences || []),
                        ],
                      }))
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#134e35] text-white text-xs font-semibold"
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
                            className="inline-flex items-center gap-1 text-xs text-rose-500 hover:text-rose-600 font-semibold"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                            <span>Hapus</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={exp.role}
                            onChange={(e) => {
                              const copy = [...form.experiences];
                              copy[idx] = { ...copy[idx], role: e.target.value };
                              setForm((f) => ({ ...f, experiences: copy }));
                            }}
                            placeholder="Jabatan / Peran (misal: Lead Frontend Intern)"
                            className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold outline-none"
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
                            className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
                            placeholder="Periode (misal: Agu 2025 - Sekarang)"
                            className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
                            className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Education Timeline Editor */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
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
                            school: "Universitas Sumatera Utara",
                            degree: "Program Studi / Jurusan",
                            period: "2022 - Sekarang",
                            gpa: "IPK 3.85 / 4.00",
                            notes: "Fokus studi & kegiatan akademik.",
                          },
                        ],
                      })
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#134e35] text-white text-xs font-semibold"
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
                          className="text-xs text-rose-500 font-semibold"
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
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold outline-none"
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
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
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
                            title: "Judul Proyek Baru",
                            category: "Web Development",
                            summary: "Penjelasan singkat solusi yang dibuat dan hasil yang dicapai.",
                            metrics: "100% Selesai",
                            link: "#contact",
                            image: "",
                            tags: ["React", "UI/UX"],
                          },
                          ...(prev.projects || []),
                        ],
                      }))
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#134e35] text-white text-xs font-semibold"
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
                          className="inline-flex items-center gap-1 text-xs text-rose-500 font-semibold"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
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
                          value={proj.title}
                          onChange={(e) => {
                            const copy = [...form.projects];
                            copy[idx] = { ...copy[idx], title: e.target.value };
                            setForm((f) => ({ ...f, projects: copy }));
                          }}
                          placeholder="Nama Proyek"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold outline-none"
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
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
                          placeholder="Impact / Hasil (misal: 800+ Pengguna)"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Gallery & Certificates Uploader */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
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
                    <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold cursor-pointer">
                      <span className="material-symbols-outlined text-[16px]">upload_file</span>
                      <span>
                        {bulkUploadingGallery ? "Mengunggah Foto..." : "+ Upload Banyak Foto Sekaligus"}
                      </span>
                      <input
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
                              title: "Sertifikat / Dokumentasi Baru",
                              issuer: `${prev.university || "Kampus"} • ${new Date().getFullYear()}`,
                              image: "",
                            },
                            ...(prev.gallery || []),
                          ],
                        }))
                      }
                      className="px-3 py-2 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs font-semibold"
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
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-subtle)]">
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
                          className="text-rose-500 hover:text-rose-600 text-xs font-semibold"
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
                        value={item.title}
                        onChange={(e) => {
                          const copy = [...form.gallery];
                          copy[idx] = { ...copy[idx], title: e.target.value };
                          setForm((f) => ({ ...f, gallery: copy }));
                        }}
                        placeholder="Judul Sertifikat / Kegiatan"
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-semibold outline-none"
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
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-[11px] outline-none"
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
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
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
                            title: "Nama Layanan Baru",
                            price: "Mulai Rp 150.000",
                            desc: "Deskripsi layanan yang kamu tawarkan.",
                            features: ["Revisi Fleksibel", "Konsultasi Gratis"],
                          },
                        ],
                      }))
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#134e35] text-white text-xs font-semibold"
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
                          className="text-xs text-rose-500 font-semibold"
                        >
                          Hapus
                        </button>
                      </div>

                      <input
                        type="text"
                        value={svc.title}
                        onChange={(e) => {
                          const copy = [...form.services];
                          copy[idx] = { ...copy[idx], title: e.target.value };
                          setForm((f) => ({ ...f, services: copy }));
                        }}
                        placeholder="Judul Layanan"
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold outline-none"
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
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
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
                        className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-1.5 text-[11px] outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Testimonials Builder */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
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
                            name: "Nama Pemberi Testimoni",
                            role: "Jabatan / Instansi",
                            quote: "Kesan dan rekomendasi terhadap hasil kerjamu.",
                            avatar: "",
                          },
                        ],
                      })
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#134e35] text-white text-xs font-semibold"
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
                          <span className="text-[10px] font-bold uppercase text-[var(--text-subtle)]">
                            Testimoni #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateMosaic({
                                testimonials: (form.mosaic.testimonials || []).filter((_, i) => i !== idx),
                              })
                            }
                            className="text-xs text-rose-500 font-semibold"
                          >
                            Hapus
                          </button>
                        </div>
                        <input
                          type="text"
                          value={tm.name}
                          onChange={(e) => {
                            const copy = [...(form.mosaic.testimonials || [])];
                            copy[idx] = { ...copy[idx], name: e.target.value };
                            updateMosaic({ testimonials: copy });
                          }}
                          placeholder="Nama Lengkap"
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-semibold outline-none"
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
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs outline-none"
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
                          className="w-full rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Social & Contact Links (Username based, no mandatory long URLs) */}
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold">3. Kontak &amp; Akun Media Sosial</h2>
                  <p className="text-xs text-[var(--text-subtle)]">
                    Cukup ketik username akunmu (misal <code>@ridhopasii</code>) atau nomor/email.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Nomor WhatsApp
                    </label>
                    <input
                      type="text"
                      value={form.socials.whatsapp || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, whatsapp: e.target.value },
                        }))
                      }
                      placeholder="082381118520"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Email Akademik / Bisnis
                    </label>
                    <input
                      type="email"
                      value={form.socials.email || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, email: e.target.value },
                        }))
                      }
                      placeholder="nama@students.usu.ac.id"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Username Instagram
                    </label>
                    <input
                      type="text"
                      value={form.socials.instagram || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, instagram: e.target.value },
                        }))
                      }
                      placeholder="@username"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Username LinkedIn
                    </label>
                    <input
                      type="text"
                      value={form.socials.linkedin || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, linkedin: e.target.value },
                        }))
                      }
                      placeholder="username-linkedin"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Username GitHub
                    </label>
                    <input
                      type="text"
                      value={form.socials.github || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, github: e.target.value },
                        }))
                      }
                      placeholder="username-github"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Username TikTok
                    </label>
                    <input
                      type="text"
                      value={form.socials.tiktok || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, tiktok: e.target.value },
                        }))
                      }
                      placeholder="@username"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Channel YouTube
                    </label>
                    <input
                      type="text"
                      value={form.socials.youtube || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, youtube: e.target.value },
                        }))
                      }
                      placeholder="@channel"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                      Behance / Dribbble
                    </label>
                    <input
                      type="text"
                      value={form.socials.behance || ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          socials: { ...f.socials, behance: e.target.value },
                        }))
                      }
                      placeholder="username"
                      className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Floating / Sticky Save Bar */}
          <div className="sticky bottom-4 z-30 rounded-2xl bg-[var(--bg-surface-1)]/95 backdrop-blur-md border border-[var(--border-hairline)] shadow-xl p-4 space-y-2.5">
            {notice && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  <span>{notice}</span>
                </div>
                <Link
                  href={`/${cleanSlug}`}
                  target="_blank"
                  className="underline font-bold shrink-0"
                >
                  Lihat Halaman Live &rarr;
                </Link>
              </div>
            )}
            {error && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">error</span>
                <span>{error}</span>
              </div>
            )}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="font-medium">
                  Portofolio aktif di{" "}
                  <strong className="font-mono">kampuskita.my.id/{cleanSlug || "username"}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/${cleanSlug || "budi"}`}
                  target="_blank"
                  className="px-4 py-2 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs font-semibold"
                >
                  Pratinjau Live
                </Link>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {saving ? "sync" : "check_circle"}
                  </span>
                  <span>
                    {saving ? "Menyimpan Perubahan..." : "Simpan & Publikasikan Sekarang"}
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
