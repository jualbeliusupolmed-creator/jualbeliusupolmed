"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSesi } from "@/components/SesiProvider";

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
  },
  socials: {
    whatsapp: "6281234567890",
    instagram: "https://instagram.com",
    linkedin: "https://linkedin.com",
    email: "budi.pratama@students.usu.ac.id",
  },
};

export default function DashboardPortofolioBuilderPage() {
  const { wa: sesiWa, nama: sesiNama } = useSesi();
  const [form, setForm] = useState(DEFAULT_FORM);
  const [skillsText, setSkillsText] = useState(
    "Software Engineering: Next.js & React, TypeScript, Node.js, PostgreSQL\nData & Analytics: Python, SQL, Looker Studio, A/B Testing\nProduct & UI/UX: Figma, Design System, Agile Scrum"
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const applyPortfolio = (p) => {
      if (!p) return;
      setForm({
        username: p.username || "budi",
        theme: p.theme || "ituaku-dark",
        full_name: p.full_name || sesiNama || "Mahasiswa USU",
        headline: p.headline || "",
        university: p.university || "Universitas Sumatera Utara",
        faculty: p.faculty || "",
        bio: p.bio || "",
        avatar_url: p.avatar_url || DEFAULT_FORM.avatar_url,
        cv_url: p.cv_url || "#contact",
        mosaic: { ...DEFAULT_FORM.mosaic, ...(p.mosaic || {}) },
        socials: { ...DEFAULT_FORM.socials, ...(p.socials || {}) },
      });
      if (Array.isArray(p.expertise) && p.expertise.length > 0) {
        setSkillsText(
          p.expertise
            .map((g) => `${g.category}: ${(g.skills || []).join(", ")}`)
            .join("\n")
        );
      }
    };

    const urlUsername = new URLSearchParams(window.location.search).get("username")?.trim();
    const savedUsername = window.localStorage.getItem("kk_my_portfolio_username")?.trim();
    const effectiveWa = (sesiWa || window.localStorage.getItem("seller_wa") || "").trim();
    const effectiveName = (sesiNama || window.localStorage.getItem("seller_name") || "").trim();

    // Instant hydration from localStorage cache if available and matches
    try {
      const cachedRaw = window.localStorage.getItem("kk_my_portfolio_cache");
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && (!urlUsername || cached.username === urlUsername)) {
          applyPortfolio(cached);
        }
      }
    } catch {
      // ignore cache parse errors
    }

    let query = "";
    if (urlUsername) {
      query = `?username=${encodeURIComponent(urlUsername)}`;
    } else if (effectiveWa) {
      query = `?wa=${encodeURIComponent(effectiveWa)}`;
    } else if (savedUsername) {
      query = `?username=${encodeURIComponent(savedUsername)}`;
    }

    if (!query) {
      if (effectiveName) {
        const slugFromName = effectiveName.toLowerCase().replace(/[^a-z0-9]/g, "");
        setForm((prev) => ({
          ...prev,
          username: prev.username === "budi" && slugFromName.length >= 3 ? slugFromName : prev.username,
          full_name: prev.full_name === "Budi Pratama" ? effectiveName : prev.full_name,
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
            // ignore storage quota
          }
          return;
        }
        // If WA lookup returned null but the user has a saved username locally, load by savedUsername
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
        // Brand new user who hasn't created a portfolio yet: pre-fill their own name & WA instead of Budi
        if (effectiveName || effectiveWa) {
          const slugFromName = effectiveName.toLowerCase().replace(/[^a-z0-9]/g, "");
          setForm((prev) => ({
            ...prev,
            username:
              prev.username === "budi"
                ? slugFromName.length >= 3
                  ? slugFromName
                  : savedUsername || "portofolioku"
                : prev.username,
            full_name:
              prev.full_name === "Budi Pratama" && effectiveName ? effectiveName : prev.full_name,
            socials: {
              ...prev.socials,
              whatsapp: effectiveWa || prev.socials.whatsapp,
            },
          }));
        }
      })
      .catch(() => {});
  }, [sesiWa, sesiNama]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    setError("");

    const parsedExpertise = skillsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [cat, rest] = line.includes(":") ? line.split(":") : ["Keahlian", line];
        return {
          category: cat.trim(),
          skills: (rest || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        };
      });

    const effectiveWa =
      sesiWa ||
      (typeof window !== "undefined" ? window.localStorage.getItem("seller_wa") : "") ||
      form.socials?.whatsapp ||
      "";

    try {
      const res = await fetch("/api/portofolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          owner_wa: effectiveWa,
          expertise: parsedExpertise,
        }),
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
      setNotice(`Web Portofolio berhasil disimpan! Buka di /${data.portfolio.username}`);
    } catch {
      setError("Terjadi gangguan jaringan.");
    } finally {
      setSaving(false);
    }
  };

  const cleanSlug = String(form.username || "budi")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-28 lg:pb-16">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Header */}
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
                Builder Web Portofolio Pribadi
              </h1>
              <p className="text-xs text-[var(--text-subtle)]">
                Kustomisasi halaman portofolio mandiri tanpa header/footer Kampus Kita di{" "}
                <code className="font-mono text-[#134e35] dark:text-[#34d399]">
                  kampuskita.my.id/{cleanSlug || "username"}
                </code>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/${cleanSlug || "budi"}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--bg-surface-1)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs font-semibold"
            >
              <span className="material-symbols-outlined text-[16px]">open_in_new</span>
              <span>Lihat Live (/{cleanSlug || "budi"})</span>
            </Link>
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

        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Identity, Bio, Skills */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-semibold">1. URL Username &amp; Tema Desain</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                    Username URL (kampuskita.my.id/...)
                  </label>
                  <div className="flex items-center rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs">
                    <span className="text-[var(--text-subtle)] select-none">/</span>
                    <input
                      type="text"
                      required
                      value={form.username}
                      onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                      placeholder="budi"
                      className="w-full bg-transparent text-[var(--text-ink)] font-mono font-semibold outline-none pl-0.5"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                    Tema Visual Portofolio
                  </label>
                  <select
                    value={form.theme}
                    onChange={(e) => setForm((f) => ({ ...f, theme: e.target.value }))}
                    className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                  >
                    <option value="ituaku-dark">Editorial Mosaic Dark (Gaya ituAku)</option>
                    <option value="linear-clean">Minimalist Clean Light</option>
                    <option value="emerald-campus">Forest Emerald Executive</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-semibold">2. Profil Utama &amp; Positioning</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-subtle)]">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                    className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                    Headline Profesi / Keahlian
                  </label>
                  <input
                    type="text"
                    required
                    value={form.headline}
                    onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
                    placeholder="Performance Marketing & Data Analyst"
                    className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-subtle)]">Kampus</label>
                  <input
                    type="text"
                    value={form.university}
                    onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))}
                    className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                    Fakultas / Program Studi
                  </label>
                  <input
                    type="text"
                    value={form.faculty}
                    onChange={(e) => setForm((f) => ({ ...f, faculty: e.target.value }))}
                    placeholder="Fasilkom-TI • Ilmu Komputer"
                    className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                  Ringkasan Tentang Saya (Bio)
                </label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                  className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                    URL Foto Profil
                  </label>
                  <input
                    type="text"
                    value={form.avatar_url}
                    onChange={(e) => setForm((f) => ({ ...f, avatar_url: e.target.value }))}
                    className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                    Link CV / Resume (PDF / Google Drive)
                  </label>
                  <input
                    type="text"
                    value={form.cv_url}
                    onChange={(e) => setForm((f) => ({ ...f, cv_url: e.target.value }))}
                    className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold">3. Expertise &amp; Tech Stack</h2>
              <p className="text-[11px] text-[var(--text-subtle)]">
                Format per baris: <code>Kategori: Skill 1, Skill 2, Skill 3</code>
              </p>
              <textarea
                rows={4}
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-mono text-[var(--text-ink)] outline-none"
              />
            </div>
          </div>

          {/* Right 5 Cols: 2x2 Mosaic Photos & Social Links */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-3.5">
              <h2 className="text-sm font-semibold">4. Grid Papan Catur 2x2 (Mosaic Foto &amp; Sertifikat)</h2>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                  Foto Kegiatan Kiri-Atas (URL)
                </label>
                <input
                  type="text"
                  value={form.mosaic.photoTopLeft}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      mosaic: { ...f.mosaic, photoTopLeft: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                  Watermark Caption Kiri-Atas
                </label>
                <input
                  type="text"
                  value={form.mosaic.captionTopLeft}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      mosaic: { ...f.mosaic, captionTopLeft: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                  Foto Latar &ldquo;Tentang Saya&rdquo; Kanan-Atas (URL)
                </label>
                <input
                  type="text"
                  value={form.mosaic.collageTopRight}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      mosaic: { ...f.mosaic, collageTopRight: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                  Foto Latar Sertifikat &ldquo;Behind My Work&rdquo; Kiri-Bawah (URL)
                </label>
                <input
                  type="text"
                  value={form.mosaic.collageBottomLeft}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      mosaic: { ...f.mosaic, collageBottomLeft: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                  Foto Kegiatan Kanan-Bawah (URL)
                </label>
                <input
                  type="text"
                  value={form.mosaic.photoBottomRight}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      mosaic: { ...f.mosaic, photoBottomRight: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                />
              </div>
            </div>

            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-3.5">
              <h2 className="text-sm font-semibold">5. Kontak &amp; Media Sosial</h2>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                  Nomor WhatsApp (628...)
                </label>
                <input
                  type="text"
                  value={form.socials.whatsapp}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      socials: { ...f.socials, whatsapp: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                  Email Akademik / Profesional
                </label>
                <input
                  type="email"
                  value={form.socials.email}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      socials: { ...f.socials, email: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                    URL Instagram
                  </label>
                  <input
                    type="text"
                    value={form.socials.instagram}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        socials: { ...f.socials, instagram: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-subtle)]">
                    URL LinkedIn
                  </label>
                  <input
                    type="text"
                    value={form.socials.linkedin}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        socials: { ...f.socials, linkedin: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-lg bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {saving ? "Menyimpan Portofolio..." : "Simpan & Publikasikan Portofolio"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
