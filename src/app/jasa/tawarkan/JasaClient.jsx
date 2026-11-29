"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { adFeeFrom, rupiah } from "@/lib/fees";
import { uploadMedia } from "@/lib/upload";
import MediaUploader from "@/components/MediaUploader";
import QRISModal from "@/components/QRISModal";
import { CATEGORIES, MARKETPLACE_WA, formatWa } from "@/lib/constants";
import { buildSlug } from "@/lib/slug";
import { toast } from "sonner";
import Link from "next/link";
import { useSesi } from "@/components/SesiProvider";

const JASA_CATEGORIES = [
  "Tugas & Akademik",
  "Desain & Video",
  "Service & IT",
  "Angkut & Pindahan",
  "Jastip",
  "Fotografi & Event",
  "Lainnya"
];

const WORK_SYSTEMS = [
  "Online / Remote",
  "Panggilan (Ke Lokasi Pembeli)",
  "Kunjungi Lokasi Jasa",
  "Bebas / Kesepakatan"
];

export default function JasaClient() {
  const { wa: sesiWa, nama: sesiNama, siap: sesiSiap } = useSesi();
  const router = useRouter();
  const [form, setForm] = useState({
    seller_name: "",
    seller_wa: "",
    title: "",
    description: "",
    price: "",
    category: JASA_CATEGORIES[0],
    type: "jasa",
    area: "",
  });
  const [media, setMedia] = useState([]);
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState("");
  const [msg, setMsg] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("manual");
  const [createdListing, setCreatedListing] = useState(null);
  const [showQRISModal, setShowQRISModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [areaOption, setAreaOption] = useState("");
  const [activeQrisUrl, setActiveQrisUrl] = useState("");
  const [activeQrisFee, setActiveQrisFee] = useState(0);
  const [activeQrisOrderId, setActiveQrisOrderId] = useState("");

  const [cfg, setCfg] = useState(null);

  // Prefill identitas: menunggu sesi, jadi efeknya terpisah dari pemuatan
  // config. Digabung, ia akan menarik ulang /api/config setiap kali sesi
  // selesai terbaca — satu permintaan tambahan tanpa alasan.
  useEffect(() => {
    if (!sesiSiap) return;
    const savedWa = sesiWa || "";
    const savedName = sesiNama || "";
    if (!savedWa && !savedName) return;
    setForm((f) => ({
      ...f,
      seller_wa: savedWa || f.seller_wa,
      seller_name: savedName || f.seller_name,
    }));
  }, [sesiSiap, sesiWa, sesiNama]);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((d) => setCfg(d))
      .catch(() => { });
  }, []);

  const cats = JASA_CATEGORIES;
  // Dulu ini memakai tarif poster (Rp10.000) untuk semua jasa, padahal server
  // menagih jasa lewat JENJANG HARGA seperti barang biasa — jasa Rp8.000
  // ditampilkan Rp10.000 tapi ditagih Rp2.000. Sekarang keduanya satu rumus.
  const adFeeFor = (type, price = 0) => adFeeFrom(cfg?.pricing, "jasa", price);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const fee = adFeeFor(form.type, form.price);

  const handleAreaOptionChange = (e) => {
    const val = e.target.value;
    setAreaOption(val);
    if (val !== "Lainnya") {
      setForm((f) => ({ ...f, area: val }));
    }
  };

  function handlePreviewClick(e) {
    e.preventDefault();
    const formattedWa = formatWa(form.seller_wa);
    if (!form.seller_name || !formattedWa || !form.title || !form.price) {
      toast.error("Lengkapi nama, WA, judul, dan harga.");
      return;
    }
    setShowPreviewModal(true);
  }

  async function submit() {
    const formattedWa = formatWa(form.seller_wa);
    if (!form.seller_name || !formattedWa || !form.title || !form.price) {
      toast.error("Lengkapi nama, WA, judul, dan harga.");
      return;
    }
    setShowPreviewModal(false);
    setBusy(true);
    try {
      const images = await uploadMedia(media);
      const image_url = images[0] || null;
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, seller_wa: formattedWa, image_url, images }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Gagal membuat listing");

      localStorage.setItem("seller_wa", formattedWa);
      localStorage.setItem("seller_name", form.seller_name);

      if (data.isPro) {
        toast.success("Jasa berhasil ditawarkan! (Gratis via Paket Pro)");
        const waParam = encodeURIComponent(formattedWa);
        router.push(`/dashboard?wa=${waParam}`);
        return;
      }

      if (data.paymentUrl) {
        setActiveQrisUrl(data.paymentUrl);
        setActiveQrisFee(data.amount || fee);
        setActiveQrisOrderId(data.orderId || "");
      } else {
        toast.error("Gagal membuat link pembayaran.");
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-28 lg:pb-14">
      <div className="mx-auto max-w-4xl px-4 py-6">

        {activeQrisUrl && (
          <QRISModal
            qrisUrl={activeQrisUrl}
            fee={activeQrisFee}
            transactionId={activeQrisOrderId}
            onClose={() => {
              setActiveQrisUrl("");
              const waParam = encodeURIComponent(form.seller_wa || "");
              router.push(`/dashboard?pending=1&wa=${waParam}`);
            }}
            onSuccess={() => {
              setActiveQrisUrl("");
              const waParam = encodeURIComponent(form.seller_wa || "");
              router.push(`/dashboard?paid=1&wa=${waParam}`);
            }}
          />
        )}

        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface-2)] dark:bg-[#134e35]/40 px-3 py-1 text-xs font-bold text-[var(--text-ink)] dark:text-[#34d399] mb-2">
            <span className="material-symbols-outlined text-[15px]">work</span>
            <span>Jasa Mahasiswa</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-ink)]">Tawarkan Jasa</h1>
          <p className="mt-1 text-sm text-[var(--text-subtle)]">
            Isi detail jasa yang kamu tawarkan kepada mahasiswa lintas kampus.
          </p>
        </div>

        <form onSubmit={handlePreviewClick} className="mt-6 grid gap-6 lg:grid-cols-12 items-start">
          {/* Column 1: Upload Foto (3 cols) */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-3xl bg-[var(--bg-surface-1)] border-[var(--border-hairline)] p-5 border border-[var(--border-hairline)] shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)]">
              <div className="flex items-center gap-2 mb-3">
                <span className="material-symbols-outlined text-[var(--text-ink)] dark:text-[#34d399] text-[20px]">add_a_photo</span>
                <label className="text-sm font-extrabold text-[var(--text-ink)]">Foto / Portofolio Jasa</label>
              </div>
              <MediaUploader
                media={media}
                setMedia={setMedia}
                max={5}
                error={fileError}
                setError={setFileError}
              />
              <p className="mt-2.5 text-[11px] text-[var(--text-subtle)]">
                Unggah contoh hasil kerja, poster jasa, atau portofolio terbaikmu (maks. 5 foto).
              </p>
            </div>
          </div>

          {/* Column 2: Form Detail Jasa (5 cols) */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-3xl bg-[var(--bg-surface-1)] border-[var(--border-hairline)] p-5 sm:p-6 border border-[var(--border-hairline)] shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)] grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="jasa-category" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Kategori Jasa
                </label>
                <select
                  id="jasa-category"
                  className="w-full rounded-xl bg-[var(--bg-canvas)] dark:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-ink)] focus:outline-none focus:ring-2 focus:ring-[#003622]"
                  value={form.category}
                  onChange={set("category")}
                >
                  {cats.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="jasa-work-system" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Sistem Kerja
                </label>
                <select
                  id="jasa-work-system"
                  className="w-full rounded-xl bg-[var(--bg-canvas)] dark:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-ink)] focus:outline-none focus:ring-2 focus:ring-[#003622]"
                  value={areaOption}
                  onChange={handleAreaOptionChange}
                >
                  <option value="">Pilih Sistem Kerja</option>
                  {WORK_SYSTEMS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                  <option value="Lainnya">Lainnya (Ketik Manual)</option>
                </select>
              </div>
              {areaOption === "Lainnya" && (
                <div className="sm:col-span-2">
                  <label htmlFor="form-area" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                    Ketik Manual Sistem Kerja
                  </label>
                  <input
                    id="form-area"
                    className="w-full rounded-xl bg-[var(--bg-canvas)] dark:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3.5 py-2.5 text-xs text-[var(--text-ink)] focus:outline-none focus:ring-2 focus:ring-[#003622]"
                    value={form.area}
                    onChange={set("area")}
                    placeholder="Contoh: COD Fakultas Teknik / Online"
                    required
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label htmlFor="form-title" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Nama / Judul Jasa
                </label>
                <input
                  id="form-title"
                  className="w-full rounded-xl bg-[var(--bg-canvas)] dark:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3.5 py-2.5 text-xs text-[var(--text-ink)] focus:outline-none focus:ring-2 focus:ring-[#003622]"
                  value={form.title}
                  onChange={set("title")}
                  placeholder="Contoh: Jasa Desain Poster & Feed IG Organisasi"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="form-description" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Deskripsi Lengkap (cakupan layanan, revisi, estimasi selesai)
                </label>
                <textarea
                  id="form-description"
                  className="w-full rounded-xl bg-[var(--bg-canvas)] dark:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3.5 py-2.5 text-xs text-[var(--text-ink)] min-h-28 focus:outline-none focus:ring-2 focus:ring-[#003622]"
                  value={form.description}
                  onChange={set("description")}
                  placeholder="Jelaskan detail layanan yang kamu berikan..."
                />
              </div>

              <div>
                <label htmlFor="form-price" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Mulai dari Harga (Rp)
                </label>
                <input
                  id="form-price"
                  type="text"
                  className="w-full rounded-xl bg-[var(--bg-canvas)] dark:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-ink)] dark:text-[#34d399] focus:outline-none focus:ring-2 focus:ring-[#003622]"
                  value={form.price ? Number(form.price).toLocaleString("id-ID") : ""}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, "");
                    setForm((f) => ({ ...f, price: cleaned }));
                  }}
                  placeholder="25.000"
                  required
                />
              </div>

              <div>
                <label htmlFor="form-seller-name" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Nama Penyedia Jasa
                </label>
                <input
                  id="form-seller-name"
                  className="w-full rounded-xl bg-[var(--bg-canvas)] dark:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3.5 py-2.5 text-xs text-[var(--text-ink)] focus:outline-none focus:ring-2 focus:ring-[#003622]"
                  value={form.seller_name}
                  onChange={set("seller_name")}
                  placeholder="Nama lengkap / panggilan"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="form-seller-wa" className="block text-xs font-bold text-[var(--text-ink)] mb-1.5">
                  Nomor WhatsApp Aktif
                </label>
                <input
                  id="form-seller-wa"
                  className="w-full rounded-xl bg-[var(--bg-canvas)] dark:bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3.5 py-2.5 text-xs text-[var(--text-ink)] focus:outline-none focus:ring-2 focus:ring-[#003622]"
                  value={form.seller_wa}
                  onChange={set("seller_wa")}
                  placeholder="08xxxxxxxxxx"
                  required
                />
              </div>
            </div>
          </div>

          {/* Column 3: Ringkasan & Tips (3 cols) */}
          <div className="space-y-4 lg:col-span-3">
            <div className="rounded-3xl bg-[var(--bg-surface-1)] border-[var(--border-hairline)] p-5 border border-[var(--border-hairline)] shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)]">
              <h3 className="text-sm font-extrabold text-[var(--text-ink)]">Ringkasan Tayang</h3>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[var(--text-subtle)]">Tipe Listing</dt>
                  <dd className="font-bold capitalize text-[var(--text-ink)]">{form.type}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-subtle)]">Metode</dt>
                  <dd className="font-bold capitalize text-[var(--text-ink)]">{paymentMethod}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-subtle)]">Biaya tayang</dt>
                  <dd className="font-bold text-[var(--text-ink)]">{rupiah(fee)}</dd>
                </div>
                <div className="my-2 border-t border-[var(--border-hairline)]" />
                <div className="flex justify-between text-sm">
                  <dt className="font-bold text-[var(--text-ink)]">Total bayar</dt>
                  <dd className="font-extrabold text-[var(--text-ink)] dark:text-[#34d399]">{rupiah(fee)}</dd>
                </div>
              </dl>
              <button
                type="submit"
                disabled={busy || !!fileError}
                className="rounded-full bg-[#134e35] hover:bg-[#0b3826] dark:hover:bg-[#059669] text-white font-extrabold text-xs py-3 px-5 mt-4 w-full transition-colors disabled:opacity-50 shadow-sm"
              >
                Preview Jasa
              </button>
              {msg && <p className="mt-3 text-xs text-rose-600">{msg}</p>}
            </div>

            <div className="rounded-3xl p-5 text-xs text-[var(--text-ink)] bg-[var(--bg-surface-2)] dark:bg-[#134e35]/30 dark:text-[#34d399] border border-[#c8ecd0] dark:border-[var(--border-hairline)]0">
              <p className="font-extrabold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">verified</span>
                <span>GRATIS 7 Hari (Postingan Pertama)</span>
              </p>
              <p className="mt-1.5 leading-relaxed text-[var(--text-subtle)]">
                Jika ini adalah tawaran jasa pertamamu, penayangan 100% GRATIS untuk 7 hari pertama.
              </p>
            </div>
          </div>
        </form>



        {/* Modal Preview */}
        {showPreviewModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4" onClick={() => setShowPreviewModal(false)}>
            <div className="card w-full max-w-2xl bg-white p-6 shadow-xl dark:bg-slate-900 dark:border-slate-800 motion-safe:animate-fade-in motion-reduce:animate-none max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Preview Jasa
                </h2>
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  aria-label="Tutup preview jasa"
                  className="text-slate-500 hover:bg-slate-100 p-2 rounded-full dark:hover:bg-slate-800 transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:opacity-50"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="inline-block h-[1em] w-[1em] shrink-0 align-[-0.125em] fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
                </button>
              </div>

              <div className="border border-gray-200 dark:border-slate-800 rounded-xl overflow-hidden mb-6">
                {media.length > 0 ? (
                  <div className="aspect-video w-full bg-gray-100 dark:bg-slate-800 relative">
                    {/* For preview, we use objectURL of the first file if available */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={media[0].preview || media[0].url} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="aspect-video w-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center">
                    <span className="text-gray-400">Tidak ada foto</span>
                  </div>
                )}
                <div className="p-4">
                  <div className="flex justify-between items-start gap-4">
                    <h3 className="font-bold text-lg dark:text-white line-clamp-2">{form.title}</h3>
                    <div className="text-xl font-black text-primary flex-shrink-0">{rupiah(form.price)}</div>
                  </div>
                  <div className="mt-2 text-sm text-gray-500 line-clamp-3">
                    {form.description || "Tidak ada deskripsi"}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="badge badge-primary">{form.category}</span>
                    <span className="badge badge-outline">Provinsi sesuai profil</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="btn-outline flex-1"
                  disabled={busy}
                >
                  Edit Kembali
                </button>
                <button
                  type="button"
                  onClick={submit}
                  disabled={busy}
                  className="btn-primary flex-1"
                >
                  {busy ? "Memproses…" : `Konfirmasi & Bayar ${rupiah(fee)}`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
