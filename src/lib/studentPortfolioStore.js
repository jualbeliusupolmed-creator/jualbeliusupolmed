import { getAdminClient } from "@/lib/supabaseAdmin";

export const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "auth",
  "blog",
  "berita",
  "c",
  "cara-bergabung",
  "cari-teman",
  "chat",
  "chat-wa",
  "daftar-harga",
  "dashboard",
  "dicari",
  "distributor",
  "edit",
  "faq",
  "favorit",
  "gabung-admin",
  "jasa",
  "jelajahi",
  "jual",
  "jual-beli",
  "kebijakan-privasi",
  "keranjang",
  "linusku",
  "login",
  "mading",
  "menfess",
  "offline",
  "open-po",
  "oprec",
  "organisasi",
  "panduan-aman",
  "penjual",
  "portofolio",
  "produk",
  "profil",
  "progres",
  "refund-policy",
  "return-policy",
  "sosial",
  "swap",
  "syarat-ketentuan",
  "teman",
  "toko",
  "_next",
  "favicon.ico",
  "manifest.json",
  "robots.txt",
  "sitemap.xml",
]);

export function normalizeUsername(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");
}

export function normalizeWa(raw) {
  const digits = String(raw || "").replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("8")) return "62" + digits;
  return digits;
}

export function isReservedUsername(username) {
  const clean = normalizeUsername(username);
  return !clean || clean.length < 3 || RESERVED_USERNAMES.has(clean);
}

const SEED_PORTFOLIOS = {
  budi: {
    is_demo: true,
    username: "budi",
    owner_wa: "",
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
      },
      {
        role: "Ketua Divisi Riset & Teknologi",
        org: "Himpunan Mahasiswa Teknologi Informasi USU",
        period: "2024 - 2025",
        location: "Kampus USU Padang Bulan",
        desc: "Memimpin pelatihan bootcamp web development dan kompetisi hackathon internal kampus.",
      },
      {
        role: "Juara 2 Nasional Hackathon Mahasiswa",
        org: "Gemastik / Kompetisi Inovasi Digital",
        period: "2024",
        location: "Nasional",
        desc: "Membangun prototipe pelacak transportasi kampus berbasis crowdsourcing GPS.",
      },
    ],
    projects: [
      {
        title: "Sistem Analitik Penjualan UMKM Kampus",
        category: "Data Dashboard",
        summary: "Dashboard analitik real-time untuk memantau tren pesanan pre-order mahasiswa dan proyeksi stok mingguan.",
        metrics: "+35% efisiensi stok",
        link: "#contact",
      },
      {
        title: "Landing Page & Portal Registrasi Event Fakultas",
        category: "Web Development",
        summary: "Website registrasi tiket seminar dan workshop terintegrasi QR Code check-in untuk 800 peserta.",
        metrics: "800+ peserta terdaftar",
        link: "#contact",
      },
      {
        title: "Redesign UI/UX Aplikasi Koperasi Mahasiswa",
        category: "UI/UX Design",
        summary: "Studi kasus perancangan ulang alur pemesanan dan katalog produk agar ramah pengguna di perangkat mobile.",
        metrics: "SUS Score 86/100",
        link: "#contact",
      },
    ],
    services: [
      {
        title: "Pembuatan Website Portofolio & Landing Page",
        price: "Mulai Rp 350.000",
        desc: "Desain responsif, cepat, SEO-friendly, dan siap dihubungkan ke domain kustom atau WhatsApp bisnis.",
      },
      {
        title: "Pembuatan Dashboard Data & Olah Data Skripsi",
        price: "Mulai Rp 250.000",
        desc: "Visualisasi data menggunakan Looker Studio, Excel/Sheets, Python, atau SQL beserta interpretasi laporan.",
      },
      {
        title: "Mentoring & Review Kode Web (React / Next.js)",
        price: "Mulai Rp 100.000 / sesi",
        desc: "Sesi 1-on-1 bedah proyek kuliah, tugas akhir, atau persiapan portofolio magang.",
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
      {
        title: "Sertifikat Data Analytics & SQL Professional",
        issuer: "Google Career Certificates • 2024",
        image: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80",
      },
      {
        title: "Dokumentasi Workshop & Speaker Kampus",
        issuer: "Aula Fakultas USU • 2025",
        image: "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=800&q=80",
      },
    ],
    socials: {
      whatsapp: "6281234567890",
      instagram: "https://instagram.com",
      linkedin: "https://linkedin.com",
      email: "budi.pratama@students.usu.ac.id",
    },
    is_published: false,
    updated_at: new Date().toISOString(),
  },
  ridhopasii: {
    username: "ridhopasii",
    owner_wa: "6282381118520",
    theme: "ituaku-dark",
    full_name: "Ridho Pasi",
    headline: "Full-Stack Developer & Digital Entrepreneur",
    university: "Universitas Sumatera Utara",
    faculty: "Fasilkom-TI • Ilmu Komputer",
    bio: "Mahasiswa & pengembang aplikasi web modern yang membangun ekosistem digital untuk mahasiswa dan UMKM kampus di Medan.",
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
        role: "Founder & Lead Developer",
        org: "Kampus Kita Ecosystem",
        period: "2024 - Sekarang",
        location: "Medan, Sumatera Utara",
        desc: "Membangun platform super-app mahasiswa USU & POLMED yang mencakup marketplace, pelacak bus kampus LINUSKU, dan portofolio digital.",
      },
      {
        role: "Ketua Divisi Riset & Teknologi",
        org: "Komunitas Teknologi Kampus USU",
        period: "2024 - 2025",
        location: "Kampus USU Padang Bulan",
        desc: "Memimpin pelatihan pengembangan aplikasi web dan inovasi digital mahasiswa.",
      },
    ],
    projects: [
      {
        title: "Kampus Kita — Super-App Mahasiswa USU & POLMED",
        category: "Full-Stack Platform",
        summary: "Ekosistem marketplace, Open PO, informasi transportasi kampus LINUSKU, dan halaman portofolio mahasiswa mandiri.",
        metrics: " ribuan pengguna aktif",
        link: "#contact",
      },
      {
        title: "Sistem Analitik Penjualan UMKM Kampus",
        category: "Data Dashboard",
        summary: "Dashboard analitik real-time untuk memantau tren pesanan pre-order mahasiswa dan proyeksi stok mingguan.",
        metrics: "+35% efisiensi stok",
        link: "#contact",
      },
    ],
    services: [
      {
        title: "Pembuatan Website Portofolio & Aplikasi Web",
        price: "Mulai Rp 350.000",
        desc: "Desain responsif, cepat, SEO-friendly, dan siap dihubungkan ke domain kustom atau WhatsApp bisnis.",
      },
      {
        title: "Pembuatan Dashboard Data & Olah Data",
        price: "Mulai Rp 250.000",
        desc: "Visualisasi data menggunakan Looker Studio, Excel/Sheets, Python, atau SQL beserta interpretasi laporan.",
      },
    ],
    gallery: [
      {
        title: "Sertifikat Kompetensi Full-Stack Web Developer",
        issuer: "Dicoding Indonesia • 2025",
        image: "https://images.unsplash.com/photo-1589330694653-ded6df03f754?auto=format&fit=crop&w=800&q=80",
      },
      {
        title: "Penghargaan Inovasi Digital Kampus",
        issuer: "Festival Teknologi Kampus • 2024",
        image: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80",
      },
    ],
    socials: {
      whatsapp: "6282381118520",
      instagram: "https://instagram.com",
      linkedin: "https://linkedin.com",
      email: "ridhopasii@students.usu.ac.id",
    },
    is_published: true,
    updated_at: new Date().toISOString(),
  },
};

const memoryPortfolios = new Map(
  Object.entries(SEED_PORTFOLIOS).filter(([, portfolio]) => portfolio.is_demo !== true)
);

export async function getPortfolioByUsername(rawUsername, { includeUnpublished = false } = {}) {
  const username = normalizeUsername(rawUsername);
  if (!username || RESERVED_USERNAMES.has(username)) return null;

  try {
    const supabase = getAdminClient();
    if (supabase) {
      // Check settings first because it stores the full extended customization payload
      const { data: settingRow, error: settingErr } = await supabase
        .from("settings")
        .select("value")
        .eq("key", `student_portfolio:${username}`)
        .maybeSingle();

      const { data, error } = await supabase
        .from("student_portfolios")
        .select("*")
        .eq("username", username)
        .maybeSingle();

      if (!settingErr && settingRow?.value && typeof settingRow.value === "object") {
        const sVal = settingRow.value;
        const merged = data
          ? {
              ...data,
              ...sVal,
              mosaic: { ...(data.mosaic || {}), ...(sVal.mosaic || {}) },
              socials: { ...(data.socials || {}), ...(sVal.socials || {}) },
              theme: sVal.mosaic?.customTheme || sVal.theme || data.mosaic?.customTheme || data.theme || "ituaku-dark",
            }
          : sVal;
        memoryPortfolios.set(username, merged);
        if (!includeUnpublished && merged.is_published === false) return null;
        return merged;
      }

      if (!error && data) {
        const merged = {
          ...data,
          theme: data.mosaic?.customTheme || data.theme || "ituaku-dark",
        };
        memoryPortfolios.set(username, merged);
        if (!includeUnpublished && merged.is_published === false) return null;
        return merged;
      }
    }
  } catch {
    // fallback to memory store
  }

  const mem = memoryPortfolios.get(username) || null;
  if (mem && !includeUnpublished && mem.is_published === false) return null;
  return mem;
}

export async function getPortfolioByOwnerWa(ownerWa) {
  const rawWa = String(ownerWa || "").trim();
  const normWa = normalizeWa(rawWa);
  if (!rawWa && !normWa) return null;

  try {
    const supabase = getAdminClient();
    if (supabase) {
      // Check settings index by normalized WA first so we return the full merged record
      if (normWa) {
        const { data: waIndexRow } = await supabase
          .from("settings")
          .select("value")
          .eq("key", `student_portfolio_wa:${normWa}`)
          .maybeSingle();
        const indexedUsername =
          typeof waIndexRow?.value === "string"
            ? waIndexRow.value
            : waIndexRow?.value?.username;
        if (indexedUsername) {
          const found = await getPortfolioByUsername(indexedUsername, { includeUnpublished: true });
          if (found) return found;
        }
      }

      const candidates = Array.from(new Set([rawWa, normWa, normWa.replace(/^62/, "0")].filter(Boolean)));
      const { data, error } = await supabase
        .from("student_portfolios")
        .select("*")
        .in("owner_wa", candidates)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!error && data?.username) {
        const fullRecord = await getPortfolioByUsername(data.username, { includeUnpublished: true });
        if (fullRecord) return fullRecord;
        const merged = {
          ...data,
          theme: data.mosaic?.customTheme || data.theme || "ituaku-dark",
        };
        memoryPortfolios.set(data.username, merged);
        return merged;
      }
    }
  } catch {
    // fallback
  }

  for (const item of memoryPortfolios.values()) {
    if (
      item.owner_wa === rawWa ||
      (normWa && normalizeWa(item.owner_wa) === normWa) ||
      (normWa && normalizeWa(item.socials?.whatsapp) === normWa)
    ) {
      return item;
    }
  }
  return null;
}

export async function upsertStudentPortfolio(payload) {
  const username = normalizeUsername(payload.username);
  if (isReservedUsername(username)) {
    throw new Error("Username tersebut tidak tersedia atau merupakan alamat sistem. Pilih username lain (min. 3 karakter).");
  }

  const existing = (await getPortfolioByUsername(username, { includeUnpublished: true })) || {};
  const normWa = normalizeWa(payload.owner_wa || payload.socials?.whatsapp || existing.owner_wa || "");
  const validThemes = [
    "ituaku-dark",
    "linear-clean",
    "emerald-campus",
    "ocean-breeze",
    "sunset-studio",
    "royal-violet",
  ];
  const theme = validThemes.includes(payload.theme)
    ? payload.theme
    : existing.theme || "emerald-campus";

  const incomingMosaic =
    payload.mosaic && typeof payload.mosaic === "object"
      ? { ...(existing.mosaic || {}), ...payload.mosaic }
      : { ...(existing.mosaic || {}) };

  const record = {
    username,
    owner_wa: normWa || String(payload.owner_wa || existing.owner_wa || "").trim(),
    theme,
    full_name: String(payload.full_name ?? existing.full_name ?? username).trim().slice(0, 80),
    headline: String(payload.headline ?? existing.headline ?? "").trim().slice(0, 140),
    university: String(payload.university ?? existing.university ?? "").trim().slice(0, 100),
    faculty: String(payload.faculty ?? existing.faculty ?? "").trim().slice(0, 100),
    bio: String(payload.bio ?? existing.bio ?? "").trim().slice(0, 1500),
    avatar_url: String(payload.avatar_url ?? existing.avatar_url ?? "").trim(),
    cv_url: String(payload.cv_url ?? existing.cv_url ?? "").trim(),
    mosaic: incomingMosaic,
    expertise: Array.isArray(payload.expertise) ? payload.expertise : existing.expertise || [],
    experiences: Array.isArray(payload.experiences) ? payload.experiences : existing.experiences || [],
    projects: Array.isArray(payload.projects) ? payload.projects : existing.projects || [],
    services: Array.isArray(payload.services) ? payload.services : existing.services || [],
    gallery: Array.isArray(payload.gallery) ? payload.gallery : existing.gallery || [],
    socials: payload.socials && typeof payload.socials === "object" ? { ...existing.socials, ...payload.socials } : existing.socials,
    is_published:
      typeof payload.is_published === "boolean"
        ? payload.is_published
        : existing.is_published === true,
    updated_at: new Date().toISOString(),
  };

  try {
    const supabase = getAdminClient();
    if (supabase) {
      // Persist in settings table so it always survives across Cloudflare Worker isolates
      const { error: settingsError } = await supabase
        .from("settings")
        .upsert({ key: `student_portfolio:${username}`, value: record }, { onConflict: "key" });
      if (settingsError) throw settingsError;

      if (normWa) {
        await supabase
          .from("settings")
          .upsert(
            { key: `student_portfolio_wa:${normWa}`, value: { username, updated_at: record.updated_at } },
            { onConflict: "key" }
          );
      }

      memoryPortfolios.set(username, record);

      // Map only valid columns for student_portfolios table
      const dbRow = {
        username: record.username,
        owner_wa: record.owner_wa,
        theme: ["ituaku-dark", "linear-clean", "emerald-campus"].includes(record.theme)
          ? record.theme
          : "ituaku-dark",
        full_name: record.full_name,
        headline: record.headline,
        university: record.university,
        faculty: record.faculty,
        bio: record.bio,
        avatar_url: record.avatar_url,
        cv_url: record.cv_url,
        mosaic: { ...record.mosaic, customTheme: record.theme },
        expertise: record.expertise,
        experiences: record.experiences,
        projects: record.projects,
        services: record.services,
        gallery: record.gallery,
        socials: record.socials,
        is_published: record.is_published,
        updated_at: record.updated_at,
      };

      const { data, error } = await supabase
        .from("student_portfolios")
        .upsert(dbRow, { onConflict: "username" })
        .select("*")
        .single();
      if (!error && data) {
        const merged = {
          ...data,
          theme: data.mosaic?.customTheme || record.theme || data.theme,
        };
        memoryPortfolios.set(username, merged);
        return { portfolio: merged, source: "supabase" };
      }
      return { portfolio: record, source: "supabase_settings" };
    }
  } catch {
    // fallback to memory store
  }

  return { portfolio: record, source: "memory" };
}

export async function listPublishedPortfolios({ limit = 60 } = {}) {
  const byUsername = new Map();
  for (const [uname, item] of memoryPortfolios.entries()) {
    if (item && item.is_published !== false) {
      byUsername.set(uname, item);
    }
  }

  try {
    const supabase = getAdminClient();
    if (supabase) {
      const [{ data: dbRows }, { data: settingRows }] = await Promise.all([
        supabase
          .from("student_portfolios")
          .select("*")
          .eq("is_published", true)
          .order("updated_at", { ascending: false })
          .limit(limit),
        supabase
          .from("settings")
          .select("key, value")
          .like("key", "student_portfolio:%")
          .limit(limit),
      ]);

      if (Array.isArray(dbRows)) {
        for (const row of dbRows) {
          if (row?.username) {
            byUsername.set(row.username, {
              ...row,
              theme: row.mosaic?.customTheme || row.theme || "ituaku-dark",
            });
          }
        }
      }

      if (Array.isArray(settingRows)) {
        for (const sRow of settingRows) {
          const val = sRow?.value;
          if (val && typeof val === "object" && val.username) {
            if (val.is_published === false || val.mosaic?.showInDirectory === false) {
              byUsername.delete(val.username);
              continue;
            }
            const prev = byUsername.get(val.username) || {};
            byUsername.set(val.username, {
              ...prev,
              ...val,
              mosaic: { ...(prev.mosaic || {}), ...(val.mosaic || {}) },
              socials: { ...(prev.socials || {}), ...(val.socials || {}) },
              theme:
                val.mosaic?.customTheme ||
                val.theme ||
                prev.mosaic?.customTheme ||
                prev.theme ||
                "ituaku-dark",
            });
          }
        }
      }
    }
  } catch {
    // fallback to memory entries
  }

  return Array.from(byUsername.values())
    .filter((item) => item && item.is_published !== false && item.mosaic?.showInDirectory !== false)
    .sort((a, b) => {
      const tA = new Date(a.updated_at || 0).getTime();
      const tB = new Date(b.updated_at || 0).getTime();
      return tB - tA;
    });
}

export async function getPortfolioStorefrontByWa(rawOwnerWa) {
  const normWa = normalizeWa(rawOwnerWa);
  if (!normWa) return { listings: [], openPoBatches: [] };

  const localZeroWa = normWa.replace(/^62/, "0");
  const candidates = Array.from(new Set([String(rawOwnerWa || "").trim(), normWa, localZeroWa].filter(Boolean)));

  const result = { listings: [], openPoBatches: [] };

  try {
    const supabase = getAdminClient();
    if (!supabase) return result;

    const [{ data: listingsData }, { data: poData }] = await Promise.all([
      supabase
        .from("listings")
        .select("id, title, price, category, type, image_url, campus, status, views, created_at")
        .in("seller_wa", candidates)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("open_po_batches")
        .select(
          "id, seller_wa, title, price_idr, quota, reserved_count, closes_at, pickup_point, status, product:open_po_products(name, category, unit, image_url, campus)"
        )
        .in("seller_wa", candidates)
        .eq("status", "open")
        .order("closes_at", { ascending: true })
        .limit(6),
    ]);

    if (Array.isArray(listingsData)) {
      result.listings = listingsData;
    }
    if (Array.isArray(poData)) {
      result.openPoBatches = poData.map((b) => ({
        id: b.id,
        title: b.title || b.product?.name || "Pre-Order Kampus",
        name: b.product?.name || b.title,
        category: b.product?.category || "Open PO",
        unit: b.product?.unit || "pcs",
        price_idr: Number(b.price_idr || 0),
        quota: Number(b.quota || 0),
        reserved_count: Number(b.reserved_count || 0),
        closes_at: b.closes_at,
        pickup_point: b.pickup_point || "Kampus",
        image_url: b.product?.image_url || "",
      }));
    }
  } catch {
    // ignore
  }

  return result;
}
