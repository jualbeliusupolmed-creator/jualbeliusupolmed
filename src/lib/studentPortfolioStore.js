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

export function isReservedUsername(username) {
  const clean = normalizeUsername(username);
  return !clean || clean.length < 3 || RESERVED_USERNAMES.has(clean);
}

const SEED_PORTFOLIOS = {
  budi: {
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
    is_published: true,
    updated_at: new Date().toISOString(),
  },
};

const memoryPortfolios = new Map(Object.entries(SEED_PORTFOLIOS));

export async function getPortfolioByUsername(rawUsername) {
  const username = normalizeUsername(rawUsername);
  if (!username || RESERVED_USERNAMES.has(username)) return null;

  try {
    const supabase = getAdminClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("student_portfolios")
        .select("*")
        .eq("username", username)
        .eq("is_published", true)
        .single();
      if (!error && data) {
        return data;
      }
    }
  } catch {
    // fallback to memory store
  }

  return memoryPortfolios.get(username) || null;
}

export async function getPortfolioByOwnerWa(ownerWa) {
  const cleanWa = String(ownerWa || "").trim();
  if (!cleanWa) return null;

  try {
    const supabase = getAdminClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("student_portfolios")
        .select("*")
        .eq("owner_wa", cleanWa)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!error && data) {
        return data;
      }
    }
  } catch {
    // fallback
  }

  for (const item of memoryPortfolios.values()) {
    if (item.owner_wa === cleanWa) return item;
  }
  return null;
}

export async function upsertStudentPortfolio(payload) {
  const username = normalizeUsername(payload.username);
  if (isReservedUsername(username)) {
    throw new Error("Username tersebut tidak tersedia atau merupakan alamat sistem. Pilih username lain (min. 3 karakter).");
  }

  const base = SEED_PORTFOLIOS.budi;
  const record = {
    username,
    owner_wa: String(payload.owner_wa || "").trim(),
    theme: ["ituaku-dark", "linear-clean", "emerald-campus"].includes(payload.theme)
      ? payload.theme
      : "ituaku-dark",
    full_name: String(payload.full_name || "").trim().slice(0, 80) || username,
    headline: String(payload.headline || "").trim().slice(0, 140) || "Mahasiswa & Profesional Muda",
    university: String(payload.university || "Universitas Sumatera Utara").trim().slice(0, 100),
    faculty: String(payload.faculty || "").trim().slice(0, 100),
    bio: String(payload.bio || "").trim().slice(0, 800),
    avatar_url: String(payload.avatar_url || base.avatar_url).trim(),
    cv_url: String(payload.cv_url || "#contact").trim(),
    mosaic: payload.mosaic && typeof payload.mosaic === "object" ? { ...base.mosaic, ...payload.mosaic } : base.mosaic,
    expertise: Array.isArray(payload.expertise) && payload.expertise.length > 0 ? payload.expertise : base.expertise,
    experiences: Array.isArray(payload.experiences) && payload.experiences.length > 0 ? payload.experiences : base.experiences,
    projects: Array.isArray(payload.projects) && payload.projects.length > 0 ? payload.projects : base.projects,
    services: Array.isArray(payload.services) && payload.services.length > 0 ? payload.services : base.services,
    gallery: Array.isArray(payload.gallery) && payload.gallery.length > 0 ? payload.gallery : base.gallery,
    socials: payload.socials && typeof payload.socials === "object" ? { ...base.socials, ...payload.socials } : base.socials,
    is_published: payload.is_published !== false,
    updated_at: new Date().toISOString(),
  };

  try {
    const supabase = getAdminClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("student_portfolios")
        .upsert(record, { onConflict: "username" })
        .select("*")
        .single();
      if (!error && data) {
        memoryPortfolios.set(username, data);
        return { portfolio: data, source: "supabase" };
      }
    }
  } catch {
    // fallback to memory store
  }

  memoryPortfolios.set(username, record);
  return { portfolio: record, source: "memory" };
}
