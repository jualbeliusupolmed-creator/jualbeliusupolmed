"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import { toast } from "sonner";
import imageCompression from "browser-image-compression";
import { compressImage } from "@/lib/image";
import { AKSEN, statusToko } from "@/lib/toko";
import { normalizeTemanIntent } from "@/lib/temanIntents";
import StudentVerificationModal from "@/components/student/StudentVerificationModal";
import AccountAccessMethods from "@/components/dashboard/AccountAccessMethods";
import { useSesi } from "@/components/SesiProvider";

/*
 * Satu pintu untuk profil.
 *
 * Sebelum ini, "profil" disunting dari empat formulir yang tidak saling kenal:
 * panel ini (biodata), /dashboard/toko, formulir pendaftaran organisasi, dan
 * modal foto Cari Teman. Keempatnya menulis ke tabel yang sama, masing-masing
 * dengan aturannya sendiri.
 *
 * Yang membedakan pemakai sekarang bukan pintunya, melainkan LAPISAN yang
 * menyala untuknya — dan lapisan itu datang dari server (`profil.peran`), bukan
 * ditebak di sini. Punya toko → seksi Toko muncul. Akun organisasi → seksi
 * Organisasi muncul, dan kolom yang tidak masuk akal untuk sebuah lembaga
 * (angkatan, tujuan berkenalan) tidak ditawarkan sama sekali.
 *
 * Formulir ini tidak menjaga batas itu sendirian: server menyaring ulang setiap
 * field lewat `saringIsian()`. Menyembunyikan input hanya soal kerapian; yang
 * benar-benar menghalangi ada di lib/profil.js.
 */

const INTENTS = [
  { id: "Teman Santai", label: "Teman Santai", icon: Icon.Coffee },
  { id: "Belajar Bareng", label: "Belajar Bareng", icon: Icon.BookOpen },
  { id: "Teman Olahraga", label: "Teman Olahraga", icon: Icon.Dumbbell },
  { id: "Teman Event / Konser", label: "Teman Event / Konser", icon: Icon.Ticket },
  { id: "Ngobrol Seru", label: "Ngobrol Seru", icon: Icon.MessageCircle },
  { id: "Cari Relasi Karir", label: "Cari Relasi Karir", icon: Icon.Briefcase },
];

const KATEGORI_UKM = [
  { id: "bem_hima", label: "BEM & Himpunan" },
  { id: "olahraga", label: "Olahraga" },
  { id: "seni_budaya", label: "Seni & Budaya" },
  { id: "riset_teknologi", label: "Riset & Teknologi" },
  { id: "keagamaan", label: "Kerohanian" },
  { id: "media_pers", label: "Pers & Media" },
  { id: "sosial_lingkungan", label: "Sosial & Lingkungan" },
];

// Satu jalur unggah cepat untuk foto profil, logo, dan sampul. Dipampatkan di
// peramban lebih dulu dengan hardware-accelerated canvas ke format WebP.
async function unggahGambar(berkas, { maks = 0.4, sisi = 900 } = {}) {
  let kecil;
  try {
    kecil = await compressImage(berkas, { maxSizePx: sisi, quality: 0.8 });
  } catch {
    kecil = await imageCompression(berkas, { maxSizeMB: maks, maxWidthOrHeight: sisi, useWebWorker: true });
  }
  const fd = new FormData();
  fd.append("file", kecil, berkas.name);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const data = await res.json();
  if (!res.ok || !data.url) throw new Error(data.error || "Gagal mengunggah gambar");
  return data.url;
}

function GambarToko({ label, nilai, ubah, bulat = false }) {
  const rujuk = useRef(null);
  const [sibuk, setSibuk] = useState(false);
  async function pilih(e) {
    const berkas = e.target.files?.[0];
    if (!berkas) return;
    try {
      setSibuk(true);
      ubah(await unggahGambar(berkas, bulat ? {} : { maks: 0.6, sisi: 1600 }));
      toast.success(label + " siap. Jangan lupa Simpan.");
    } catch (err) {
      toast.error(err.message || "Gagal mengunggah " + label.toLowerCase());
    } finally {
      setSibuk(false);
      if (rujuk.current) rujuk.current.value = "";
    }
  }
  return (
    <div className="flex-1 space-y-1.5">
      <p className="text-[13px] text-slate-900 dark:text-white">{label}</p>
      <button type="button" onClick={() => rujuk.current?.click()} aria-label={`Unggah ${label}`}
        className={`relative block cursor-pointer overflow-hidden bg-black/[0.05] transition-opacity hover:opacity-80 dark:bg-white/[0.1] ${bulat ? "h-16 w-16 rounded-full" : "h-16 w-full rounded-lg"}`}>
        {nilai
          ? <Image src={nilai} alt={label} fill className="object-cover" />
          : <div className="flex h-full w-full items-center justify-center text-[11px] text-gray-600 dark:text-gray-300">{sibuk ? "…" : "Pilih"}</div>}
      </button>
      <input ref={rujuk} type="file" accept="image/*" className="hidden" onChange={pilih} />
    </div>
  );
}

/*
 * Status pengajuan toko.
 *
 * Ini yang selama ini tidak pernah tampil: `store_status` dibuang oleh cadangan
 * di /api/toko yang selalu aktif, jadi penjual tidak pernah tahu tokonya sedang
 * menunggu, ditolak, atau kenapa. Sekarang kolomnya ada dan statusnya terbaca.
 */
function StatusToko({ profil }) {
  const [mengajukan, setMengajukan] = useState(false);
  const [status, setStatus] = useState(statusToko(profil));
  const siap = Boolean(profil?.slug && profil?.store_name);

  const rupa = {
    draf:     { warna: "text-gray-500 dark:text-slate-400", teks: "Belum diajukan" },
    menunggu: { warna: "text-amber-600 dark:text-amber-400", teks: "Menunggu ditinjau admin" },
    aktif:    { warna: "text-emerald-600 dark:text-emerald-400", teks: "Aktif: tokomu tayang" },
    ditolak:  { warna: "text-red-600 dark:text-red-400", teks: "Ditolak" },
  }[status] || { warna: "text-gray-500", teks: status };

  async function ajukan() {
    try {
      setMengajukan(true);
      const res = await fetch("/api/toko/ajukan", { method: "POST" });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Gagal mengajukan");
      setStatus("menunggu");
      toast.success("Toko diajukan. Admin akan meninjaunya.");
    } catch (e) {
      toast.error(e.message || "Gagal mengajukan");
    } finally {
      setMengajukan(false);
    }
  }

  return (
    <Kartu judul="Status toko" catatan="Toko hanya tayang di alamatnya setelah ditinjau admin.">
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className={`text-[15px] font-semibold ${rupa.warna}`}>{rupa.teks}</p>
          {status === "ditolak" && profil.store_reject_note && (
            <p className="text-[11px] leading-relaxed text-red-600 dark:text-red-400">
              Alasannya: “{profil.store_reject_note}”. Perbaiki dulu, lalu ajukan lagi.
            </p>
          )}
          {!siap && (
            <p className="text-[11px] text-gray-400 dark:text-slate-500">
              Isi nama toko dan alamatnya dulu, simpan, baru bisa diajukan.
            </p>
          )}
          {profil?.slug && status === "aktif" && (
            <Link href={`/toko/${profil.slug}`} target="_blank" className="text-[11px] font-semibold text-primary underline">
              Lihat halaman tokomu
            </Link>
          )}
        </div>
        {status !== "menunggu" && status !== "aktif" && (
          <button type="button" onClick={ajukan} disabled={mengajukan || !siap}
            className="shrink-0 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:opacity-50">
            {mengajukan ? "Mengajukan…" : "Ajukan toko"}
          </button>
        )}
      </div>
    </Kartu>
  );
}

// ── Potongan tampilan bersama ────────────────────────────────────────────────
function Kartu({ judul, catatan, children }) {
  return (
    <section className="space-y-2">
      <div className="px-1">
        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">{judul}</h3>
        {catatan && <p className="mt-0.5 text-[11px] leading-relaxed text-gray-400 dark:text-slate-500">{catatan}</p>}
      </div>
      <div className="overflow-hidden rounded-[12px] border border-black/[0.05] bg-white shadow-xs dark:border-white/[0.08] dark:bg-slate-900">
        {children}
      </div>
    </section>
  );
}

function Baris({ label, children }) {
  return (
    <div className="flex items-center gap-3 border-b border-black/[0.05] px-4 py-3 last:border-b-0 dark:border-white/[0.08]">
      <label className="w-1/3 shrink-0 text-[15px] text-slate-900 dark:text-white">{label}</label>
      {children}
    </div>
  );
}

const gayaInput =
  "flex-1 min-w-0 bg-transparent text-[15px] text-slate-500 text-right outline-none dark:text-slate-400 placeholder:text-gray-300 dark:placeholder:text-gray-600";

function Teks({ nilai, ubah, ...sisa }) {
  return <input type="text" value={nilai ?? ""} onChange={(e) => ubah(e.target.value)} className={gayaInput} {...sisa} />;
}

function Pilih({ nilai, ubah, opsi, disabled = false }) {
  return (
    <select value={nilai ?? ""} onChange={(e) => ubah(e.target.value)} disabled={disabled} className={`${gayaInput} disabled:cursor-not-allowed disabled:opacity-60`}>
      {opsi.map((o) => (
        <option key={o.id ?? o} value={o.id ?? o}>{o.label ?? o}</option>
      ))}
    </select>
  );
}

export default function UnifiedProfilePanel({ onProfileUpdated }) {
  const { segarkan: segarkanSesi } = useSesi();
  const [profil, setProfil] = useState(null);
  const [f, setF] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [galatMuatProfil, setGalatMuatProfil] = useState("");
  const [ulangMuatProfil, setUlangMuatProfil] = useState(0);
  const [menyimpan, setMenyimpan] = useState(false);
  const [memampatkan, setMemampatkan] = useState(false);
  const [bukaToko, setBukaToko] = useState(false);
  const [daftarOrg, setDaftarOrg] = useState(false);
  const [modalVerifikasi, setModalVerifikasi] = useState(false);
  const [kampusTersedia, setKampusTersedia] = useState([]);
  const [provinsiTersedia, setProvinsiTersedia] = useState([]);
  const [selectedProvince, setSelectedProvince] = useState("semua");
  const inputFoto = useRef(null);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const setTeman = (k, v) => setF((p) => ({ ...p, teman: { ...p.teman, [k]: v } }));

  useEffect(() => {
    let hidup = true;
    setMemuat(true);
    setGalatMuatProfil("");
    (async () => {
      try {
        // Tanpa `?wa=` dan tanpa header identitas: sesi yang menentukan siapa
        // ini. Endpoint profil yang menerima nomor dari peramban selalu berakhir
        // dipakai membaca profil orang lain — itu yang terjadi di /api/teman/profiles.
        const res = await fetch("/api/profil", { cache: "no-store" });
        const data = await res.json();
        if (!hidup) return;
        if (!res.ok || !data.ok || !data.profil) throw new Error(data.error || "Profil belum tersedia untuk sesi ini.");
        setProfil(data.profil);
        setKampusTersedia((current) => current.length || !data.profil.campus
          ? current
          : [{ shortName: data.profil.campus, name: data.profil.campus, id: data.profil.home_university_id || data.profil.campus.toLowerCase() }]);
        setF({
          avatar_url: data.profil.avatar_url || "",
          name: data.profil.name || "",
          anonymous_name: data.profil.anonymous_name || "",
          bio: data.profil.bio || "",
          campus: data.profil.campus || "",
          home_university_id: data.profil.home_university_id || "",
          home_unit_id: data.profil.home_unit_id || "",
          faculty: data.profil.faculty || "",
          fyp_province_id: data.profil.marketplace_province_id || data.profil.fyp_province_id || "sumatera-utara",
          fyp_scope: data.profil.fyp_scope === "all" ? "province" : (data.profil.fyp_scope || "campus"),
          fyp_universities: Array.isArray(data.profil.fyp_universities) ? data.profil.fyp_universities : [],
          store_name: data.profil.store_name || "",
          tagline: data.profil.tagline || "",
          store_area: data.profil.store_area || "",
          store_hours: data.profil.store_hours || "",
          store_instagram: data.profil.store_instagram || "",
          store_gmaps: data.profil.store_gmaps || "",
          store_announcement: data.profil.store_announcement || "",
          store_accent: data.profil.store_accent || "emerald",
          store_open: data.profil.store_open !== false,
          slug: data.profil.slug || "",
          logo_url: data.profil.logo_url || "",
          banner_url: data.profil.banner_url || "",
          ukm_name: data.profil.ukm_name || "",
          ukm_category: data.profil.ukm_category || "bem_hima",
          ukm_instagram: data.profil.ukm_instagram || "",
          teman: {
            aktif: Boolean(data.profil.teman?.is_active),
            ada: Boolean(data.profil.teman),
            batch: data.profil.teman?.batch || "2024",
            intent: normalizeTemanIntent(data.profil.teman?.intent || INTENTS[0].id),
            instagram: data.profil.teman?.instagram || "",
          },
        });
      } catch (e) {
        if (hidup) setGalatMuatProfil(e.message || "Gagal memuat profil");
      } finally {
        if (hidup) setMemuat(false);
      }
    })();
    return () => { hidup = false; };
  }, [ulangMuatProfil]);

  useEffect(() => {
    fetch("/api/kampus", { cache: "no-store" })
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (Array.isArray(data?.campuses) && data.campuses.length) {
          setKampusTersedia(data.campuses);
          if (Array.isArray(data?.provinces) && data.provinces.length) {
            setProvinsiTersedia(data.provinces);
          }
          setF((current) => {
            if (!current) return current;
            const activeCampusName = current?.campus;
            const matchedCampus = data.campuses.find((c) => c.shortName === activeCampusName || c.id === current?.home_university_id);
            const provId = current?.fyp_province_id || matchedCampus?.provinceId || data.campuses[0]?.provinceId || "sumatera-utara";
            setSelectedProvince(provId);
            if (!activeCampusName || !data.campuses.some((campus) => campus.shortName === activeCampusName)) {
              const fallbackCampus = matchedCampus || data.campuses[0];
              return {
                ...current,
                campus: fallbackCampus.shortName,
                home_university_id: fallbackCampus.id,
                fyp_province_id: fallbackCampus.provinceId || provId,
                faculty: matchedCampus ? current.faculty : "",
              };
            }
            return {
              ...current,
              fyp_province_id: provId,
            };
          });
        }
      })
      .catch(() => {});
  }, []);

  async function unggahFoto(e) {
    const berkas = e.target.files?.[0];
    if (!berkas) return;
    try {
      setMemampatkan(true);
      set("avatar_url", await unggahGambar(berkas));
      toast.success("Foto siap. Jangan lupa Simpan.");
    } catch (err) {
      toast.error(err.message || "Gagal mengunggah foto");
    } finally {
      setMemampatkan(false);
      if (inputFoto.current) inputFoto.current.value = "";
    }
  }

  async function simpan(e) {
    e.preventDefault();
    if (!f.name.trim()) return toast.error("Nama wajib diisi");
    if (!f.campus || !kampusTersedia.some((kampus) => kampus.shortName === f.campus)) {
      return toast.error("Pilih kampus yang tersedia terlebih dahulu");
    }
    if (f.slug) {
      const cleanSlug = f.slug.toLowerCase().trim();
      if (cleanSlug.length < 3) return toast.error("Username minimal 3 karakter");
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(cleanSlug)) {
        return toast.error("Username hanya boleh huruf kecil, angka, dan tanda hubung (-)");
      }
    }
    if ((hasToko || bukaToko) && !f.store_name?.trim()) return toast.error("Nama toko wajib diisi");
    if ((peran.organisasi || daftarOrg) && !f.ukm_name.trim()) return toast.error("Nama organisasi wajib diisi");

    try {
      setMenyimpan(true);
      const res = await fetch("/api/profil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const data = await res.json();
      // Galatnya diperiksa. Versi lama menelan kegagalan sinkronisasi lalu tetap
      // menampilkan tanda centang — profil tidak pernah tersimpan dan tidak ada
      // yang tahu.
      if (!res.ok || !data.ok || !data.profil) throw new Error(data.error || "Profil tidak dapat disimpan.");

      setProfil(data.profil);
      onProfileUpdated?.(data.profil);
      void segarkanSesi?.();
      try {
        const provToSave = f.fyp_province_id || selectedProvince || "sumatera-utara";
        localStorage.setItem("preferred_campus", f.campus);
        localStorage.setItem("preferred_province", provToSave);
        localStorage.setItem("fyp_scope", f.fyp_scope || "campus");
        localStorage.setItem("fyp_universities", JSON.stringify(f.fyp_universities || []));
        localStorage.setItem("onboarding_seen", "1");
        window.dispatchEvent(
          new CustomEvent("campus:change", {
            detail: {
              campus: f.campus,
              province: provToSave,
              scope: f.fyp_scope || "campus",
              universities: f.fyp_universities || [],
            },
          })
        );
      } catch {}
      toast.success("Profil & preferensi FYP berhasil disimpan.");
    } catch (err) {
      toast.error(err.message || "Gagal menyimpan profil");
    } finally {
      setMenyimpan(false);
    }
  }

  if (memuat) {
    return (
      <div className="space-y-6 motion-safe:animate-pulse motion-reduce:animate-none">
        <div className="h-24 rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.08] dark:bg-slate-900" />
        <div className="h-96 rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.08] dark:bg-slate-900" />
      </div>
    );
  }

  if (!profil || !f) {
    return (
      <section role="alert" className="rounded-[22px] border border-amber-200 bg-amber-50 p-5 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-100">
        <h2 className="text-base font-extrabold">Profil belum bisa dimuat</h2>
        <p className="mt-2 text-sm leading-relaxed">{galatMuatProfil || "Masuk ke akunmu untuk membuka dan mengubah profil."}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard/login?next=%2Fdashboard%3Ftab%3Dprofil" className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-bold text-white">Masuk</Link>
          <button type="button" onClick={() => setUlangMuatProfil((value) => value + 1)} className="inline-flex min-h-10 items-center rounded-full border border-amber-300 px-4 text-sm font-bold hover:bg-amber-100 dark:border-amber-800 dark:hover:bg-amber-900/30">Coba lagi</button>
        </div>
      </section>
    );
  }

  const wilayahTerverifikasi = (profil.affiliation_status === "verified_student" || profil.student_verified) && Boolean(profil.verified_university_id);
  const peran = profil.peran || { organisasi: false, toko: false, tanpaNomor: false };
  const hasToko = Boolean(profil.store_name);
  // Sebuah lembaga tidak punya angkatan dan tidak sedang mencari teman nongkrong.
  const tawarkanCariTeman = !peran.organisasi && !daftarOrg;

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-[28px] border border-black/[0.06] bg-white shadow-sm dark:border-white/[0.08] dark:bg-slate-900">
        <div className="bg-gradient-to-r from-primary/[0.08] via-white to-emerald-500/[0.06] px-5 py-4 dark:from-primary/15 dark:via-slate-900 dark:to-emerald-500/10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-primary shadow-sm ring-1 ring-black/[0.05] dark:bg-white/[0.08] dark:ring-white/[0.08]">
                <Icon.User className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">Profil Satu Pintu</h2>
                  {peran.organisasi && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                      <Icon.Landmark className="h-3.5 w-3.5" />
                      {profil.ukm_verified ? "Organisasi Terverifikasi" : "Organisasi Kampus"}
                    </span>
                  )}
                  {hasToko && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2.5 py-1 text-[10px] font-bold text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                      <Icon.ShoppingBag className="h-3.5 w-3.5" />
                      Punya Toko
                    </span>
                  )}
                  {profil.student_verified || profil.affiliation_status === "verified_student" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                      <Icon.CheckCircle className="h-3.5 w-3.5" />
                      Mahasiswa {profil.student_campus || profil.campus || "Kampus"} Terverifikasi
                    </span>
                  ) : profil.affiliation_status === "alumni" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-2.5 py-1 text-[10px] font-bold text-purple-800 dark:bg-purple-950/40 dark:text-purple-300">
                      <Icon.GraduationCap className="h-3.5 w-3.5" />
                      Alumni {profil.campus || "Kampus"}
                    </span>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-medium text-sky-700 border border-sky-200/60 dark:bg-sky-950/30 dark:text-sky-300 dark:border-sky-800/40">
                        <Icon.Building className="h-3.5 w-3.5" />
                        Warga Komunitas {profil.campus || "Kampus"}
                      </span>
                      {profil.student_verification_status === "pending" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                          <Icon.Clock className="h-3.5 w-3.5" />
                          KTM Sedang Ditinjau Admin
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setModalVerifikasi(true)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white shadow-xs transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600"
                        >
                          <Icon.CheckCircle className="h-3.5 w-3.5" />
                          + Verifikasi Mahasiswa (Centang Biru)
                        </button>
                      )}
                    </>
                  )}
                </div>
                <p className="max-w-2xl text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                  Satu kali isi, tersebar ke <strong>Marketplace</strong>, <strong>Pusat Obrolan</strong>,{" "}
                  <strong>Menfess Kampus</strong>
                  {peran.toko && <>, <strong>halaman toko</strong></>}
                  {peran.organisasi && <>, <strong>direktori organisasi</strong></>}
                  {tawarkanCariTeman && <>, dan <strong>Cari Teman</strong></>}.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/dashboard/portofolio"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors"
              >
                <Icon.Briefcase className="h-3.5 w-3.5" />
                <span>Buat / Edit Web Portofolio</span>
                <Icon.ArrowRight className="h-3.5 w-3.5" />
              </Link>
              {peran.organisasi && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-white/80 px-3 py-1.5 text-xs font-bold text-primary shadow-sm dark:border-white/[0.08] dark:bg-white/[0.05]">
                  <Icon.Landmark className="h-4 w-4" />
                  Portal Organisasi
                </span>
              )}
              {hasToko && profil.slug && (
                <Link href={`/toko/${profil.slug}`} target="_blank" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600">
                  <Icon.Store className="h-4 w-4" />
                  <span>Lihat Toko</span>
                  <Icon.ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={simpan} className="space-y-6">
        <div className="flex flex-col items-center justify-center space-y-3 pb-2">
          <button type="button" onClick={() => inputFoto.current?.click()} aria-label="Unggah foto profil" className="relative h-24 w-24 cursor-pointer overflow-hidden rounded-full bg-black/[0.05] ring-4 ring-white shadow-lg transition-opacity hover:opacity-80 dark:bg-white/[0.1] dark:ring-slate-900">
            {f.avatar_url
              ? <Image src={f.avatar_url} alt="Foto profil" fill className="object-cover" />
              : <div className="flex h-full w-full items-center justify-center text-slate-600 dark:text-slate-300">{peran.organisasi ? <Icon.Landmark className="h-10 w-10" /> : <Icon.User className="h-10 w-10" />}</div>}
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-[11px] font-bold text-white opacity-0 transition-opacity hover:opacity-100">Edit</div>
          </button>
          <button type="button" onClick={() => inputFoto.current?.click()} disabled={memampatkan} className="text-[15px] font-medium text-primary transition-colors hover:text-primary/80">
            {memampatkan ? "Menyiapkan…" : f.avatar_url ? "Ganti Foto" : "Tambah Foto"}
          </button>
          <input ref={inputFoto} type="file" accept="image/*" className="hidden" onChange={unggahFoto} />
        </div>

        <AccountAccessMethods profil={profil} />

        <Kartu judul="Identitas" catatan="Dipakai di kartu barang jualan, URL profil penjual, obrolan, dan mading.">
          <Baris label={peran.organisasi ? "Nama pengurus" : "Nama"}>
            <Teks nilai={f.name} ubah={(v) => set("name", v)} required placeholder="Nama lengkap" />
          </Baris>
          <Baris label="Username">
            <div className="flex flex-1 items-center justify-end gap-1 text-[15px] text-slate-500 dark:text-slate-400">
              <span className="shrink-0 font-mono text-gray-400">@</span>
              <input
                type="text"
                value={f.slug ?? ""}
                onChange={(e) => {
                  const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
                  set("slug", val);
                  set("username", val);
                }}
                placeholder="username-kamu"
                className="w-full min-w-0 bg-transparent text-right font-mono outline-none placeholder:text-gray-300 dark:placeholder:text-gray-600"
              />
            </div>
          </Baris>
          <div className="flex items-center justify-between border-b border-black/[0.05] bg-black/[0.02] px-4 py-2 text-[11px] text-gray-500 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-slate-400">
            <span>Alamat Profil Publik:</span>
            <span className="max-w-[200px] truncate font-mono font-semibold text-primary sm:max-w-none">
              /penjual/{f.slug || "username"}
            </span>
          </div>
          <Baris label="Nama anonim">
            <Teks nilai={f.anonymous_name} ubah={(v) => set("anonymous_name", v)} placeholder="Dipakai di Menfess" />
          </Baris>
          <div className="px-4 py-3">
            <label className="mb-1.5 block text-[15px] text-slate-900 dark:text-white">Bio</label>
            <textarea rows={3} value={f.bio} onChange={(e) => set("bio", e.target.value)} placeholder="Ceritakan singkat tentangmu" className="w-full resize-none rounded-lg bg-black/[0.03] p-3 text-[15px] outline-none dark:bg-white/[0.06] dark:text-slate-300" />
          </div>
        </Kartu>

        <Kartu
          judul="Acuan Wilayah & Preferensi FYP Feed"
          catatan="Wajib ditentukan sebagai patokan lokasi jual-beli, COD, dan kurasi feed beranda FYP kamu."
        >
          {(!f.campus || f.campus === "Semua") && (
            <div className="mx-4 my-3 flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
              <Icon.AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <strong className="font-bold">Wajib Diisi!</strong> Tentukan kampus dan daerah acuanmu agar calon pembeli dan penjual mengetahui lokasi transaksi COD & pengiriman.
              </div>
            </div>
          )}

          <Baris label="Provinsi / Daerah">
            <Pilih
              nilai={f.fyp_province_id || selectedProvince || "sumatera-utara"}
              disabled={wilayahTerverifikasi}
              ubah={(pId) => {
                setSelectedProvince(pId);
                set("fyp_province_id", pId);
                const filtered = kampusTersedia.filter((k) => (k.provinceId || "sumatera-utara") === pId);
                if (filtered.length > 0 && !filtered.some((k) => k.shortName === f.campus)) {
                  const first = filtered[0];
                  set("campus", first.shortName);
                  set("home_university_id", first.id);
                  set("faculty", "");
                }
              }}
              opsi={provinsiTersedia.map((p) => ({ id: p.id, label: p.name }))}
            />
          </Baris>
          {wilayahTerverifikasi ? (
            <p className="px-4 pb-3 text-[11px] leading-relaxed text-emerald-800 dark:text-emerald-300">
              Wilayah transaksi mengikuti provinsi kampus terverifikasi: pilihan FYP tidak dapat memperluas jangkauan ke provinsi lain.
            </p>
          ) : null}

          <Baris label="Kampus Utama">
            <Pilih
              nilai={f.campus}
              ubah={(v) => {
                set("campus", v);
                set("faculty", "");
                const target = kampusTersedia.find((k) => k.shortName === v || k.id === v);
                if (target?.id) {
                  set("home_university_id", target.id);
                  if (target.provinceId) {
                    setSelectedProvince(target.provinceId);
                    set("fyp_province_id", target.provinceId);
                  }
                }
              }}
              opsi={(
                kampusTersedia.filter((k) => (k.provinceId || "sumatera-utara") === (f.fyp_province_id || selectedProvince || "sumatera-utara"))
                .length > 0
                  ? kampusTersedia.filter((k) => (k.provinceId || "sumatera-utara") === (f.fyp_province_id || selectedProvince || "sumatera-utara"))
                  : kampusTersedia
              ).map((kampus) => ({
                id: kampus.shortName,
                label: kampus.name && kampus.name !== kampus.shortName
                  ? `${kampus.shortName} · ${kampus.name}`
                  : kampus.shortName,
              }))}
            />
          </Baris>

          <Baris label="Fakultas / Prodi">
            <Teks nilai={f.faculty} ubah={(v) => set("faculty", v)} placeholder="Fakultas / program studi" />
          </Baris>

          <div className="border-t border-black/[0.05] p-4 dark:border-white/[0.08]">
            <label className="mb-1.5 block text-[14px] font-bold text-slate-900 dark:text-white">
              Jangkauan Feed FYP Beranda
            </label>
            <p className="mb-3 text-[12px] text-gray-500 dark:text-slate-400">
              Pilih cakupan barang jual-beli yang kamu prioritaskan muncul di beranda:
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[
                {
                  id: "campus",
                  title: "Kampus Utama",
                  desc: `Fokus barang di ${f.campus || "kampusmu"} (Paling aman & hemat COD)`,
                },
                {
                  id: "province",
                  title: "Satu Daerah / Provinsi",
                  desc: `Semua kampus di ${provinsiTersedia.find((p) => p.id === (f.fyp_province_id || selectedProvince))?.name || "Provinsi"}`,
                },
                {
                  id: "custom",
                  title: "Kustom Beberapa Kampus",
                  desc: "Pilih kampus di provinsi acuanmu untuk feed yang lebih fokus",
                },
              ].map((opt) => {
                const aktif = (f.fyp_scope || "campus") === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => set("fyp_scope", opt.id)}
                    className={`flex flex-col text-left rounded-xl border p-3 transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                      aktif
                        ? "border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/30"
                        : "border-black/[0.08] bg-black/[0.01] hover:border-black/20 dark:border-white/[0.08] dark:bg-white/[0.02] dark:hover:border-white/20"
                    }`}
                  >
                    <span className="text-[13px] font-bold text-slate-900 dark:text-white">{opt.title}</span>
                    <span className="mt-0.5 text-[11px] text-gray-500 dark:text-slate-400">{opt.desc}</span>
                  </button>
                );
              })}
            </div>

            {f.fyp_scope === "custom" && (
              <div className="mt-4 rounded-xl border border-black/[0.06] bg-black/[0.02] p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
                <p className="text-[12px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                  Pilih kampus yang ingin kamu sertakan di feed FYP:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {kampusTersedia.filter((k) => (k.provinceId || "sumatera-utara") === (f.fyp_province_id || selectedProvince || "sumatera-utara")).map((k) => {
                    const dipilih = (f.fyp_universities || []).includes(k.shortName) || (f.fyp_universities || []).includes(k.id);
                    return (
                      <button
                        key={k.id}
                        type="button"
                        onClick={() => {
                          const list = f.fyp_universities || [];
                          const targetKey = k.shortName;
                          if (dipilih) {
                            set("fyp_universities", list.filter((item) => item !== targetKey && item !== k.id));
                          } else {
                            set("fyp_universities", [...list, targetKey]);
                          }
                        }}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:opacity-50 ${
                          dipilih
                            ? "bg-emerald-700 text-white font-bold shadow-xs"
                            : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:border-white/10"
                        }`}
                      >
                        <span>{dipilih ? "✓" : "+"}</span>
                        <span>{k.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </Kartu>

        {(peran.organisasi || daftarOrg) && (
          <Kartu judul="Organisasi" catatan="Tampil di direktori /organisasi dan pada setiap oprec yang kamu buka.">
            <Baris label="Nama organisasi">
              <Teks nilai={f.ukm_name} ubah={(v) => set("ukm_name", v)} placeholder="mis. BEM Fakultas Teknik" />
            </Baris>
            <Baris label="Kategori">
              <Pilih nilai={f.ukm_category} ubah={(v) => set("ukm_category", v)} opsi={KATEGORI_UKM} />
            </Baris>
            <Baris label="Instagram">
              <Teks nilai={f.ukm_instagram} ubah={(v) => set("ukm_instagram", v)} placeholder="tanpa @" />
            </Baris>
            <div className="px-4 py-3 text-[11px] leading-relaxed text-gray-400 dark:text-slate-500">
              {/* Centang resmi sengaja tidak bisa disentuh dari sini. Ia diberikan
                  kode undangan saat mendaftar atau oleh admin — kalau formulir
                  pemiliknya sendiri bisa menyalakannya, lencananya berhenti
                  berarti apa pun. */}
              Status verifikasi:{" "}
              <strong className={profil.ukm_verified ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}>
                {profil.ukm_verified ? "Terverifikasi " : "Belum terverifikasi"}
              </strong>
              . Centang resmi hanya diberikan lewat kode undangan atau oleh admin, bukan dari halaman ini.
            </div>
          </Kartu>
        )}

        {(hasToko || bukaToko) && (
          <>
            <Kartu judul="Toko" catatan="Yang dibaca pembeli di halaman tokomu.">
              <Baris label="Nama toko">
                <Teks nilai={f.store_name} ubah={(v) => set("store_name", v)} placeholder="Nama yang dibaca pembeli" />
              </Baris>
              <Baris label="Alamat">
                <div className="flex flex-1 items-center justify-end gap-1 text-[15px] text-slate-500 dark:text-slate-400">
                  <span className="shrink-0 text-gray-400">/toko/</span>
                  <input type="text" value={f.slug} onChange={(e) => set("slug", e.target.value)} placeholder="warung-ridho" className="w-full min-w-0 bg-transparent text-right outline-none placeholder:text-gray-300 dark:placeholder:text-gray-600" />
                </div>
              </Baris>
              <Baris label="Tagline">
                <Teks nilai={f.tagline} ubah={(v) => set("tagline", v)} placeholder="Satu kalimat: kamu jualan apa" />
              </Baris>
              <Baris label="Area COD">
                <Teks nilai={f.store_area} ubah={(v) => set("store_area", v)} placeholder="mis. area sekitar kampus" />
              </Baris>
              <Baris label="Jam buka">
                <Teks nilai={f.store_hours} ubah={(v) => set("store_hours", v)} placeholder="mis. 09.00–21.00" />
              </Baris>
              <Baris label="Instagram toko">
                <Teks nilai={f.store_instagram} ubah={(v) => set("store_instagram", v)} placeholder="tanpa @" />
              </Baris>
              <Baris label="Google Maps">
                <Teks nilai={f.store_gmaps} ubah={(v) => set("store_gmaps", v)} placeholder="tautan Google Maps" />
              </Baris>
              <Baris label="Toko buka">
                <div className="flex flex-1 justify-end">
                  <input type="checkbox" checked={f.store_open} onChange={(e) => set("store_open", e.target.checked)} className="h-5 w-5 accent-primary" />
                </div>
              </Baris>
              <div className="px-4 py-3">
                <label className="mb-1.5 block text-[15px] text-slate-900 dark:text-white">Pengumuman</label>
                <textarea rows={2} value={f.store_announcement} onChange={(e) => set("store_announcement", e.target.value)} placeholder="mis. Libur Lebaran 3 hari" className="w-full resize-none rounded-lg bg-black/[0.03] p-3 text-[15px] outline-none dark:bg-white/[0.06] dark:text-slate-300" />
              </div>
            </Kartu>

            <Kartu judul="Tampilan toko" catatan="Logo, sampul, dan warna halaman tokomu.">
              <div className="flex items-center gap-4 border-b border-black/[0.05] px-4 py-4 dark:border-white/[0.08]">
                <GambarToko label="Logo" nilai={f.logo_url} ubah={(v) => set("logo_url", v)} bulat />
                <GambarToko label="Sampul" nilai={f.banner_url} ubah={(v) => set("banner_url", v)} />
              </div>
              <div className="px-4 py-3">
                <label className="mb-2 block text-[15px] text-slate-900 dark:text-white">Warna</label>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(AKSEN).map(([kunci, a]) => (
                    <button key={kunci} type="button" onClick={() => set("store_accent", kunci)}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:opacity-50 ${f.store_accent === kunci ? "ring-2 ring-offset-1 dark:ring-offset-slate-900" : "opacity-70 hover:opacity-100"}`}
                      style={{ background: a.muda, color: a.teks, ringColor: a.utama }}>
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: a.utama }} />
                      {a.nama}
                    </button>
                  ))}
                </div>
              </div>
            </Kartu>

            {hasToko && <StatusToko profil={profil} />}
          </>
        )}

        {!hasToko && !bukaToko && (
          <Kartu judul="Toko" catatan="Halaman toko sendiri dengan alamat yang bisa kamu sebar ke pembeli.">
            {/* Dulu satu-satunya jalan adalah menemukan sendiri /dashboard/toko —
                tidak ditawarkan dari mana pun, jadi fiturnya cuma ketemu kalau
                ada yang memberitahu. Sekarang tidak perlu pindah halaman:
                menekan ini membuka isiannya di tempat. */}
            <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] leading-relaxed text-gray-500 dark:text-slate-400">
                Belum punya toko. Kalau kamu berjualan rutin, halaman toko membuat semua
                semua barang jualanmu berkumpul di satu alamat yang bisa dibagikan.
              </p>
              <button type="button" onClick={() => setBukaToko(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-black/[0.08] px-4 py-2 text-center text-xs font-bold text-slate-900 transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-white/[0.12] dark:text-white dark:hover:bg-white/[0.06]">
                <Icon.Store className="h-4 w-4" />
                Buka Toko
              </button>
            </div>
          </Kartu>
        )}

        {!peran.organisasi && !daftarOrg && (
          <Kartu judul="Organisasi" catatan="Untuk BEM, himpunan, UKM, komunitas, dan pers kampus.">
            <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] leading-relaxed text-gray-500 dark:text-slate-400">
                Mengurus sebuah organisasi kampus? Daftarkan di sini supaya muncul di
                direktori dan bisa membuka oprec atas namanya.
              </p>
              <button type="button" onClick={() => setDaftarOrg(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-black/[0.08] px-4 py-2 text-center text-xs font-bold text-slate-900 transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-white/[0.12] dark:text-white dark:hover:bg-white/[0.06]">
                <Icon.Landmark className="h-4 w-4" />
                Daftarkan Organisasi
              </button>
            </div>
          </Kartu>
        )}

        {peran.tanpaNomor && (
          <p className="px-1 text-[11px] leading-relaxed text-amber-600 dark:text-amber-400">
            {/* Akun yang mendaftar lewat email tidak punya nomor — dan pengenal
                internalnya bukan nomor telepon, jadi tidak ada yang bisa dihubungi. */}
            Akunmu terdaftar lewat email, jadi belum punya nomor WhatsApp. Notifikasi WhatsApp
            dan tombol “chat penjual” tidak akan aktif sampai nomornya ditambahkan.
          </p>
        )}

        <div className="flex justify-end gap-3 pb-2">
          <button type="submit" disabled={menyimpan} className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-xs transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:opacity-60">
            {menyimpan ? "Menyimpan…" : "Simpan Profil"}
          </button>
        </div>
      </form>

      <StudentVerificationModal
        isOpen={modalVerifikasi}
        onClose={() => setModalVerifikasi(false)}
        initialData={profil}
        onVerified={(res) => {
          setProfil((prev) => ({
            ...prev,
            student_verified: res.is_verified,
            student_verification_status: res.status,
            affiliation_status: res.is_verified ? "verified_student" : (prev?.affiliation_status || "self_selected"),
            verified_university_id: res.verified_university_id || prev?.verified_university_id,
            home_university_id: res.home_university_id || prev?.home_university_id,
          }));
          onProfileUpdated?.(profil);
        }}
      />
    </div>
  );
}
