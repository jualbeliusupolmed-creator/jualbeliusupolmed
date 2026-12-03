"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { compressImage, validateImageFile } from "@/lib/image";
import { parseVideoEmbed } from "@/lib/videoEmbed";

const NADA = {
  published: "bg-[var(--bg-surface-2)] text-[#134e35] dark:bg-[#134e35]/40 dark:text-[#bef264]",
  menunggu: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  ditolak: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
  draft: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};
const LABEL = { published: "Terbit", menunggu: "Menunggu Review", ditolak: "Ditolak", draft: "Draft" };
const JELAS = {
  published: "Tayang di halaman berita/blog dan bisa dibaca siapa saja.",
  menunggu: "Sudah masuk antrean editor. Belum tampil di halaman publik.",
  ditolak: "Perbaiki sesuai catatan editor, lalu ajukan kembali.",
  draft: "Belum dikirim. Hanya kamu yang bisa melihatnya.",
};

const KOSONG = {
  id: null,
  title: "",
  content_markdown: "",
  excerpt: "",
  keywords: "",
  image_url: "",
  status: "draft",
};

export default function BlogPenulisPanel() {
  const [muat, setMuat] = useState(true);
  const [berbadge, setBerbadge] = useState(false);
  const [artikel, setArtikel] = useState([]);
  const [form, setForm] = useState({ ...KOSONG });
  const [activeFilter, setActiveFilter] = useState("tulis"); // tulis | draft | menunggu | published | ditolak
  const [pubMode, setPubMode] = useState("kirim"); // kirim | simpan
  const [tagInput, setTagInput] = useState("");
  const [videoInput, setVideoInput] = useState("");
  const [extraImages, setExtraImages] = useState([]);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingExtra, setUploadingExtra] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");

  async function ambil() {
    setMuat(true);
    try {
      const r = await fetch("/api/blog/penulis");
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Gagal memuat artikel");
      setBerbadge(!!d.berbadge);
      setArtikel(d.artikel || []);
      setGalat("");
    } catch (e) {
      setGalat(e.message);
    } finally {
      setMuat(false);
    }
  }

  useEffect(() => {
    ambil();
  }, []);

  const isiCukup =
    (form?.content_markdown || "").trim().length >= 200 &&
    (form?.title || "").trim().length >= 5;
  const menyuntingYangTerbit = form?.id && form?.status === "published";
  const wordCount = (form?.content_markdown || "").trim()
    ? (form?.content_markdown || "").trim().split(/\s+/).length
    : 0;

  const counts = {
    draft: artikel.filter((a) => a.status === "draft").length,
    menunggu: artikel.filter((a) => a.status === "menunggu").length,
    published: artikel.filter((a) => a.status === "published").length,
    ditolak: artikel.filter((a) => a.status === "ditolak").length,
  };

  const tagsList = (form?.keywords || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const RECOMMENDED_TAGS = ["USU", "POLMED", "Beasiswa", "Prestasi", "Event Kampus", "LINUSKU", "Opini"];
  const titleLen = (form?.title || "").trim().length;
  const excerptLen = (form?.excerpt || "").trim().length;
  const perfChecks = [
    { label: "Judul artikel, 5–75 karakter", ok: titleLen >= 5 && titleLen <= 75 },
    { label: "Teaser artikel, maks. 150 karakter", ok: excerptLen >= 10 && excerptLen <= 150 },
    { label: "Tagging sesuai dengan keyword", ok: tagsList.length >= 1 },
    { label: "Foto Artikel (URL Sampul)", ok: Boolean((form?.image_url || "").trim()) },
    { label: "Panjang artikel, min. 150 kata", ok: wordCount >= 150 },
  ];

  function addTag(customTag) {
    const clean = (typeof customTag === "string" ? customTag : tagInput).trim().replace(/^#/, "");
    if (!clean) return;
    const next = Array.from(new Set([...tagsList, clean])).join(", ");
    setForm((prev) => ({ ...prev, keywords: next }));
    if (typeof customTag !== "string") setTagInput("");
  }

  function removeTag(tag) {
    const next = tagsList.filter((t) => t !== tag).join(", ");
    setForm((prev) => ({ ...prev, keywords: next }));
  }

  async function uploadSingleWebp(file) {
    const err = validateImageFile(file);
    if (err) throw new Error(err);
    const webpFile = await compressImage(file, { maxSizePx: 1400, quality: 0.82 });
    const fd = new FormData();
    fd.append("file", webpFile);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) throw new Error(data.error || "Gagal mengunggah gambar.");
    return data.url;
  }

  async function handleCoverUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadSingleWebp(file);
      setForm((prev) => ({ ...prev, image_url: url }));
      toast.success("Gambar utama dikonversi ke WebP & diunggah.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal unggah gambar.");
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleExtraImagesUpload(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    setUploadingExtra(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const url = await uploadSingleWebp(file);
        uploaded.push(url);
      }
      setExtraImages((prev) => [...prev, ...uploaded]);
      const snippets = uploaded.map((u) => `![Foto tambahan](${u})`).join("\n\n");
      insertMarkdown(snippets);
      toast.success(`${uploaded.length} gambar tambahan dikonversi ke WebP & disisipkan.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal unggah gambar tambahan.");
    } finally {
      setUploadingExtra(false);
    }
  }

  function handleInsertVideo() {
    const parsed = parseVideoEmbed(videoInput);
    if (!parsed) {
      toast.error("Hanya menerima tautan video YouTube, Google Drive, atau Vimeo.");
      return;
    }
    insertMarkdown(`\n${videoInput.trim()}\n`);
    toast.success(`Video ${parsed.provider} disisipkan ke artikel.`);
    setVideoInput("");
  }

  function insertMarkdown(snippet) {
    setForm((prev) => ({
      ...prev,
      content_markdown: prev.content_markdown
        ? `${prev.content_markdown}\n${snippet}`
        : snippet,
    }));
  }

  async function simpan(aksi) {
    if (!form) return;
    setSibuk(true);
    try {
      const r = await fetch("/api/blog/penulis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, aksi }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Gagal menyimpan");
      toast.success(d.pesan || "Tersimpan");
      setForm({ ...KOSONG });
      setActiveFilter(aksi === "simpan" ? "draft" : berbadge ? "published" : "menunggu");
      ambil();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSibuk(false);
    }
  }

  async function hapus(a) {
    if (!confirm(`Hapus artikel "${a.title}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    setSibuk(true);
    try {
      const r = await fetch(`/api/blog/penulis?id=${encodeURIComponent(a.id)}`, { method: "DELETE" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Gagal menghapus");
      toast.success("Artikel dihapus");
      ambil();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSibuk(false);
    }
  }

  if (muat) {
    return (
      <div className="py-16 text-center text-sm text-[#404943] dark:text-slate-400">
        Memuat Ruang Penulis…
      </div>
    );
  }

  if (galat) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-900/20 dark:text-rose-300">
        {galat}
      </div>
    );
  }

  const filteredArticles =
    activeFilter === "tulis"
      ? artikel
      : artikel.filter((a) => a.status === activeFilter);

  const renderArticleList = () => (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-[#003622] dark:text-white">
          Daftar Artikel ({filteredArticles.length})
        </h3>
        <button
          type="button"
          onClick={() => {
            setForm({ ...KOSONG });
            setActiveFilter("tulis");
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#134e35] text-white text-xs font-bold"
        >
          <span className="material-symbols-outlined text-[15px]">add</span>
          Tulis Baru
        </button>
      </div>

      {filteredArticles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#c0c9c1] dark:border-white/15 bg-white dark:bg-[var(--bg-surface-1)] py-12 px-4 text-center text-xs text-[#59645c] dark:text-slate-400">
          Belum ada artikel di kategori ini. Mulai tulis artikel pertamamu seputar kehidupan kampus!
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredArticles.map((a) => (
            <div
              key={a.id}
              className="rounded-2xl bg-white dark:bg-[var(--bg-surface-1)] border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[#101f15] dark:text-white">{a.title}</p>
                  <p className="text-[11px] text-[#59645c]">
                    {new Date(a.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${NADA[a.status] || NADA.draft}`}>
                  {LABEL[a.status] || a.status}
                </span>
              </div>
              <p className="text-xs text-[#404943] dark:text-slate-400">{JELAS[a.status]}</p>
              {a.status === "ditolak" && a.reject_note && (
                <p className="rounded-xl bg-rose-50 dark:bg-rose-900/20 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                  Catatan editor: {a.reject_note}
                </p>
              )}
              <div className="flex flex-wrap gap-3 pt-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      id: a.id,
                      title: a.title || "",
                      content_markdown: a.content_markdown || "",
                      excerpt: a.excerpt || "",
                      keywords: a.keywords || "",
                      image_url: a.image_url || "",
                      status: a.status,
                    });
                    setActiveFilter("tulis");
                  }}
                  className="text-[#134e35] dark:text-[#bef264] hover:underline"
                >
                  Sunting
                </button>
                {a.url && (
                  <a href={a.url} target="_blank" rel="noreferrer" className="text-[#404943] dark:text-slate-300 hover:underline">
                    Lihat di blog
                  </a>
                )}
                <button type="button" onClick={() => hapus(a)} className="text-rose-600 hover:underline">
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderEditor = () => (
    <div className="space-y-3.5">
      {/* Top Action Strip (Kompasiana-style) */}
      <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl border border-[#e2f0e6] dark:border-white/10 px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold ${berbadge ? "bg-[var(--bg-surface-2)] text-[#134e35]" : "bg-amber-50 text-amber-800"}`}>
            <span className="material-symbols-outlined text-[14px]">
              {berbadge ? "verified" : "schedule"}
            </span>
            {berbadge ? "Penulis Terverifikasi (Langsung Terbit)" : "Review Editor"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => simpan("simpan")}
            disabled={sibuk || !form.title.trim()}
            className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 transition"
          >
            Simpan ke Draft
          </button>
          <button
            type="button"
            onClick={() => simpan("kirim")}
            disabled={sibuk || !isiCukup}
            className="px-3.5 py-1.5 rounded-lg bg-[#134e35] hover:bg-[#0a2e1f] text-xs font-bold text-white disabled:opacity-40 transition"
          >
            {berbadge ? "Publish" : "Ajukan"}
          </button>
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            disabled={!form.title.trim() && !form.content_markdown.trim()}
            className="px-3.5 py-1.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-xs font-bold text-white disabled:opacity-40 transition"
          >
            Preview
          </button>
        </div>
      </div>

      {/* Judul Berita */}
      <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-bold text-[#59645c]">Judul Artikel *</span>
          <span className={`text-[11px] font-semibold ${titleLen > 75 ? "text-amber-600" : "text-[#59645c]"}`}>
            {titleLen}/120
          </span>
        </div>
        <input
          type="text"
          maxLength={120}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Judul"
          className="w-full bg-transparent border-0 border-b border-[#e2f0e6] dark:border-white/10 px-0 py-2 text-xl font-extrabold text-[#101f15] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-0 focus:border-[#134e35]"
        />
      </div>

      {/* Editor Isi Artikel */}
      <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl border border-[#e2f0e6] dark:border-white/10 overflow-hidden shadow-xs">
        {/* Markdown Toolbar */}
        <div className="flex flex-wrap items-center gap-1 px-3 py-2 bg-[#f8faf9] dark:bg-white/5 border-b border-[#e2f0e6] dark:border-white/10">
          <button
            type="button"
            onClick={() => insertMarkdown("**teks tebal**")}
            className="px-2.5 py-1 rounded text-xs font-extrabold text-[#101f15] dark:text-white hover:bg-white dark:hover:bg-white/10"
            title="Bold"
          >
            B
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown("*teks miring*")}
            className="px-2.5 py-1 rounded text-xs italic font-semibold text-[#101f15] dark:text-white hover:bg-white dark:hover:bg-white/10"
            title="Italic"
          >
            I
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown("## Subjudul Baru")}
            className="px-2.5 py-1 rounded text-xs font-bold text-[#101f15] dark:text-white hover:bg-white dark:hover:bg-white/10"
            title="Subjudul H2"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown("### Subjudul Kecil")}
            className="px-2.5 py-1 rounded text-xs font-bold text-[#101f15] dark:text-white hover:bg-white dark:hover:bg-white/10"
            title="Subjudul H3"
          >
            H3
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown("- Poin daftar")}
            className="p-1.5 rounded text-[#404943] dark:text-slate-300 hover:bg-white dark:hover:bg-white/10"
            title="Daftar Bullet"
          >
            <span className="material-symbols-outlined text-[16px]">format_list_bulleted</span>
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown("1. Poin bernomor")}
            className="p-1.5 rounded text-[#404943] dark:text-slate-300 hover:bg-white dark:hover:bg-white/10"
            title="Daftar Bernomor"
          >
            <span className="material-symbols-outlined text-[16px]">format_list_numbered</span>
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown("> Kutipan narasumber")}
            className="p-1.5 rounded text-[#404943] dark:text-slate-300 hover:bg-white dark:hover:bg-white/10"
            title="Kutipan"
          >
            <span className="material-symbols-outlined text-[16px]">format_quote</span>
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown("[Teks Tautan](https://www.kampuskita.my.id)")}
            className="p-1.5 rounded text-[#404943] dark:text-slate-300 hover:bg-white dark:hover:bg-white/10"
            title="Tautan"
          >
            <span className="material-symbols-outlined text-[16px]">link</span>
          </button>
        </div>

        <textarea
          rows={13}
          maxLength={20000}
          value={form.content_markdown}
          onChange={(e) => setForm({ ...form, content_markdown: e.target.value })}
          placeholder="Tulis artikel atau berita kampus di sini (minimal 200 karakter)..."
          className="w-full border-0 bg-transparent p-4 text-sm text-[#101f15] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-0"
        />
        <div className="px-4 py-2 border-t border-[#e2f0e6] dark:border-white/10 flex items-center justify-between text-[11px] text-[#59645c]">
          <span className={form.content_markdown.trim().length < 200 ? "text-amber-600 font-semibold" : "text-[#134e35] dark:text-[#bef264] font-semibold"}>
            Min. 200 karakter ({Math.min(200, form.content_markdown.trim().length)}/200)
          </span>
          <span className="font-semibold">{wordCount} kata</span>
        </div>
      </div>

      {/* Teaser Artikel */}
      <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs space-y-1.5">
        <div className="flex justify-between items-center">
          <label className="text-xs font-bold text-[#101f15] dark:text-white">
            Tulis teaser untuk menarik pembaca:
          </label>
          <span className={`text-[11px] font-semibold ${excerptLen > 150 ? "text-amber-600" : "text-[#59645c]"}`}>
            {excerptLen}/150
          </span>
        </div>
        <textarea
          rows={3}
          maxLength={220}
          value={form.excerpt}
          onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
          placeholder="Ringkasan singkat yang membuat pembaca penasaran..."
          className="w-full rounded-xl bg-[#f8faf9] dark:bg-white/5 border border-[#e2f0e6] dark:border-white/10 p-3 text-xs text-[#101f15] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#134e35]"
        />
      </div>

      {/* Tag Input (Add tag and press Enter) */}
      <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTag();
              }
            }}
            placeholder="Add tag and press Enter (contoh: PKKMB, USU, Beasiswa)"
            className="flex-1 min-w-0 border-0 bg-transparent px-0 py-1 text-xs text-[#101f15] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-0"
          />
          <span className="text-[11px] font-bold text-[#59645c]">{tagsList.length}</span>
        </div>
        {tagsList.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {tagsList.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-surface-2)] dark:bg-[#134e35]/40 text-[#134e35] dark:text-[#bef264] text-[11px] font-bold"
              >
                #{tag}
                <button type="button" onClick={() => removeTag(tag)} className="hover:text-rose-600">
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Gambar Utama & Gambar Tambahan (Upload -> Auto WebP) */}
      <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold text-[#101f15] dark:text-white">
              Gambar Utama <span className="text-[#59645c] font-normal">(Upload bebas format → otomatis WebP)</span>
            </label>
            {form.image_url && (
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, image_url: "" }))}
                className="text-[11px] font-bold text-rose-600 hover:underline"
              >
                Hapus Sampul
              </button>
            )}
          </div>
          {form.image_url ? (
            <div className="relative rounded-xl overflow-hidden border border-[#e2f0e6] dark:border-white/10 bg-slate-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={form.image_url} alt="Sampul artikel" width={640} height={360} className="w-full max-h-56 object-cover" />
            </div>
          ) : null}
          <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border-2 border-dashed border-[#86efac] dark:border-[#134e35] bg-[#f8faf9] dark:bg-white/5 hover:bg-[var(--bg-surface-2)]/60 cursor-pointer text-xs font-bold text-[#134e35] dark:text-[#bef264] transition">
            <span className="material-symbols-outlined text-[18px]">upload</span>
            <span>{uploadingCover ? "Mengonversi & mengunggah ke WebP..." : form.image_url ? "Ganti Gambar Utama" : "Upload Gambar Utama (JPG/PNG/HEIC/WebP)"}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleCoverUpload}
              disabled={uploadingCover}
              className="hidden"
            />
          </label>
        </div>

        <div className="pt-3 border-t border-[#e2f0e6] dark:border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#101f15] dark:text-white">
              Gambar Tambahan <span className="text-[#59645c] font-normal">(Bebas jumlah → otomatis WebP)</span>
            </span>
          </div>
          <label className="inline-flex items-center gap-2 py-2 px-3.5 rounded-xl bg-[var(--bg-surface-2)] hover:bg-[#d5f2da] dark:bg-[#134e35]/40 text-xs font-bold text-[#134e35] dark:text-[#bef264] cursor-pointer transition">
            <span className="material-symbols-outlined text-[17px]">add_photo_alternate</span>
            <span>{uploadingExtra ? "Mengunggah..." : "+ Upload Gambar Tambahan (Bisa Banyak Sekaligus)"}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleExtraImagesUpload}
              disabled={uploadingExtra}
              className="hidden"
            />
          </label>
          {extraImages.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {extraImages.map((url, idx) => (
                <div key={`${url}-${idx}`} className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#e2f0e6]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={`Tambahan ${idx + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Video Link Only (YouTube / Google Drive / Vimeo) + Preview Otomatis */}
        <div className="pt-3 border-t border-[#e2f0e6] dark:border-white/10 space-y-2">
          <label className="text-xs font-extrabold text-[#101f15] dark:text-white block">
            Sisipkan Video <span className="text-[#59645c] font-normal">(Hanya link YouTube / Google Drive / Vimeo)</span>
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              value={videoInput}
              onChange={(e) => setVideoInput(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... atau https://drive.google.com/file/d/..."
              className="flex-1 min-w-0 rounded-xl bg-[#f8faf9] dark:bg-[var(--bg-canvas)] border border-[#e2f0e6] dark:border-white/10 px-3 py-2 text-xs text-[#101f15] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#134e35]"
            />
            <button
              type="button"
              onClick={handleInsertVideo}
              disabled={!videoInput.trim()}
              className="px-3.5 py-2 rounded-xl bg-[#134e35] text-white text-xs font-bold disabled:opacity-40 shrink-0"
            >
              Sisipkan Video
            </button>
          </div>
          {parseVideoEmbed(videoInput) && (
            <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#e2f0e6] bg-black mt-2">
              <iframe
                src={parseVideoEmbed(videoInput).embedUrl}
                title="Preview video"
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
        </div>
      </div>

      {menyuntingYangTerbit && !berbadge && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-900/20 p-3.5 text-xs text-amber-800 dark:text-amber-300">
          <b>Perhatian:</b> Artikel ini sudah tayang. Karena kamu belum punya badge penulis, menyimpan perubahannya akan mengembalikannya ke antrean editor.
        </div>
      )}
    </div>
  );

  const renderSettingsPanel = () => (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#101f15] dark:text-white flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px]">tune</span>
            Pengaturan Artikel
          </h3>
          {isiCukup && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--bg-surface-2)] text-[#134e35] text-[10px] font-bold">
              Lengkap
            </span>
          )}
        </div>

        <div>
          <div className="flex justify-between mb-1">
            <label className="text-xs font-bold text-[#101f15] dark:text-white">Ringkasan / Lead</label>
            <span className="text-[11px] text-[#59645c]">{form.excerpt.length}/220</span>
          </div>
          <textarea
            rows={3}
            maxLength={220}
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            placeholder="Tulis ringkasan singkat artikel (±20-30 kata)..."
            className="w-full rounded-xl bg-[var(--bg-canvas)] dark:bg-white/5 border border-[#e2f0e6] dark:border-white/10 p-3 text-xs text-[#101f15] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#134e35]"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-[#101f15] dark:text-white block mb-1">
            Tag <span className="text-[#59645c] font-normal">(Opsional)</span>
          </label>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                }
              }}
              placeholder="# Tambah tag, contoh: PKKMB, USU..."
              className="flex-1 min-w-0 rounded-xl bg-[var(--bg-canvas)] dark:bg-white/5 border border-[#e2f0e6] dark:border-white/10 px-3 py-2 text-xs text-[#101f15] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#134e35]"
            />
            <button
              type="button"
              onClick={addTag}
              className="px-3 py-2 rounded-xl bg-[var(--bg-surface-2)] text-[#134e35] text-xs font-bold"
            >
              Tambah
            </button>
          </div>
          {tagsList.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {tagsList.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-surface-2)] dark:bg-[#134e35]/40 text-[#134e35] dark:text-[#bef264] text-[11px] font-bold"
                >
                  {tag}
                  <button type="button" onClick={() => removeTag(tag)} className="hover:text-rose-600">
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Opsi Publikasi */}
      <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs space-y-3">
        <h3 className="text-xs font-extrabold text-[#101f15] dark:text-white flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[16px]">publish</span>
          Opsi Publikasi
        </h3>

        <button
          type="button"
          onClick={() => setPubMode("kirim")}
          className={`w-full text-left p-3 rounded-xl border transition ${
            pubMode === "kirim"
              ? "border-[#134e35] bg-[var(--bg-surface-2)]/70 dark:bg-[#134e35]/30"
              : "border-[#e2f0e6] dark:border-white/10"
          }`}
        >
          <p className="text-xs font-extrabold text-[#003622] dark:text-white">
            {berbadge ? "Terbitkan Sekarang" : "Ajukan untuk Diterbitkan"}
          </p>
          <p className="text-[11px] text-[#404943] dark:text-slate-400 mt-0.5">
            {berbadge ? "Artikel langsung tayang di halaman blog." : "Artikel akan direviu oleh tim editor sebelum tayang."}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setPubMode("simpan")}
          className={`w-full text-left p-3 rounded-xl border transition ${
            pubMode === "simpan"
              ? "border-[#134e35] bg-[var(--bg-surface-2)]/70 dark:bg-[#134e35]/30"
              : "border-[#e2f0e6] dark:border-white/10"
          }`}
        >
          <p className="text-xs font-extrabold text-[#003622] dark:text-white">Simpan sebagai Draft</p>
          <p className="text-[11px] text-[#404943] dark:text-slate-400 mt-0.5">
            Simpan draf pribadi, lanjutkan menulis nanti.
          </p>
        </button>

        <div className="pt-1 space-y-2">
          <button
            type="button"
            onClick={() => simpan("kirim")}
            disabled={sibuk || !isiCukup}
            className="w-full py-2.5 rounded-full bg-[#134e35] hover:bg-[#134e35] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40 transition"
          >
            <span className="material-symbols-outlined text-[16px]">send</span>
            {berbadge ? "Terbitkan Artikel" : "Ajukan Artikel"}
          </button>
          <button
            type="button"
            onClick={() => simpan("simpan")}
            disabled={sibuk || !form.title.trim()}
            className="w-full py-2.5 rounded-full border border-[#c0c9c1] dark:border-white/15 text-[#101f15] dark:text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 hover:bg-[var(--bg-canvas)] dark:hover:bg-white/5 transition"
          >
            <span className="material-symbols-outlined text-[16px]">save</span>
            Simpan Draft
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Mobile Filter Pills */}
      <div className="flex lg:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setActiveFilter("tulis")}
          className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1 ${
            activeFilter === "tulis"
              ? "bg-[#134e35] text-white"
              : "bg-white dark:bg-white/10 text-[#404943] dark:text-slate-300 border border-[#e2f0e6] dark:border-white/10"
          }`}
        >
          <span>+ Tulis Berita</span>
        </button>
        {[
          { key: "draft", label: "Draft", count: counts.draft },
          { key: "menunggu", label: "Menunggu Review", count: counts.menunggu },
          { key: "published", label: "Terbit", count: counts.published },
          { key: "ditolak", label: "Ditolak", count: counts.ditolak },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveFilter(tab.key)}
            className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 ${
              activeFilter === tab.key
                ? "bg-[#134e35] text-white"
                : "bg-white dark:bg-white/10 text-[#404943] dark:text-slate-300 border border-[#e2f0e6] dark:border-white/10"
            }`}
          >
            <span>{tab.label}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#134e35] text-white dark:bg-[#10b981] text-[#003622] text-[10px]">
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Mobile Content */}
      <div className="lg:hidden space-y-5">
        {activeFilter === "tulis" ? (
          <>
            {renderEditor()}
            {renderSettingsPanel()}
          </>
        ) : (
          renderArticleList()
        )}
      </div>

      {/* Desktop 3-Col Layout */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar */}
        <aside className="col-span-3 space-y-4">
          <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-3xl border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs space-y-2">
            <div className="px-2 pb-2">
              <div className="w-9 h-9 rounded-xl bg-[var(--bg-surface-2)] dark:bg-[#134e35]/40 text-[#134e35] dark:text-[#bef264] flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-[20px]">edit_document</span>
              </div>
              <h2 className="font-extrabold text-sm text-[#003622] dark:text-white">Ruang Penulis</h2>
              <p className="text-[11px] text-[#59645c]">Kelola dan tulis artikel untuk Berita Kampus Kita.</p>
            </div>

            {[
              { key: "tulis", label: "Tulis Berita", icon: "add", count: null },
              { key: "draft", label: "Draft", icon: "draft", count: counts.draft },
              { key: "menunggu", label: "Menunggu Reviu", icon: "schedule", count: counts.menunggu },
              { key: "published", label: "Terbit", icon: "check_circle", count: counts.published },
              { key: "ditolak", label: "Ditolak", icon: "cancel", count: counts.ditolak },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveFilter(item.key)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                  activeFilter === item.key
                    ? "bg-[var(--bg-surface-2)] dark:bg-[#134e35]/40 text-[#003622] dark:text-[#bef264]"
                    : "text-[#404943] dark:text-slate-300 hover:bg-[var(--bg-canvas)] dark:hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[17px]">{item.icon}</span>
                  {item.label}
                </span>
                {item.count !== null && (
                  <span className="px-2 py-0.5 rounded-full bg-[var(--bg-canvas)] dark:bg-white/10 text-[10px]">
                    {item.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-3xl border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs space-y-2.5">
            <h3 className="text-xs font-extrabold text-[#003622] dark:text-white">
              Kelengkapan Performa Artikel
            </h3>
            <p className="text-[11px] text-[#59645c]">
              Kelengkapan ini membantu artikelmu lebih rapi &amp; mudah dibaca.
            </p>
            <ul className="space-y-2 pt-1">
              {perfChecks.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#404943] dark:text-slate-300">{item.label}</span>
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                      item.ok
                        ? "bg-[var(--bg-surface-2)] text-[#134e35]"
                        : "border border-amber-400 text-amber-500"
                    }`}
                  >
                    {item.ok ? "✓" : "!"}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-3xl border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs space-y-2">
            <h3 className="text-xs font-extrabold text-[#003622] dark:text-white">Rekomendasi Tag</h3>
            <div className="flex flex-wrap gap-1.5">
              {RECOMMENDED_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => addTag(tag)}
                  className="px-2.5 py-1 rounded-full bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-2)] text-[#134e35] text-[11px] font-bold border border-[#e2f0e6] transition"
                >
                  + {tag}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Center Main */}
        <div className="col-span-6">
          {activeFilter === "tulis" ? renderEditor() : renderArticleList()}
        </div>

        {/* Right Settings */}
        <aside className="col-span-3 space-y-4">
          {renderSettingsPanel()}
          <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs space-y-2">
            <h3 className="text-xs font-extrabold text-[#101f15] dark:text-white">
              Syarat &amp; Ketentuan Konten
            </h3>
            <p className="text-[11px] text-[#59645c] leading-relaxed">
              Hindari plagiarisme, berita hoaks, promosi barang terlarang, atau doxxing civitas akademika.
            </p>
          </div>
          <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl border border-[#e2f0e6] dark:border-white/10 p-4 shadow-xs space-y-2">
            <h3 className="text-xs font-extrabold text-[#101f15] dark:text-white">
              Optimasi Konten
            </h3>
            <p className="text-[11px] text-[#59645c] leading-relaxed">
              Gunakan prinsip 5W+1H, tambahkan subjudul H2 setiap 2–3 paragraf, dan lengkapi teaser 150 karakter.
            </p>
          </div>
        </aside>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Preview Artikel"
        >
          <div className="bg-white dark:bg-[var(--bg-surface-1)] rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#134e35] dark:text-[#bef264]">
                Preview Artikel
              </span>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-xs font-bold"
              >
                Tutup
              </button>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white leading-tight">
              {form.title || "(Judul belum diisi)"}
            </h2>
            {form.excerpt && (
              <p className="text-xs text-slate-500 italic">{form.excerpt}</p>
            )}
            {form.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.image_url}
                alt="Preview sampul"
                className="w-full max-h-72 object-cover rounded-xl"
              />
            )}
            <div className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
              {form.content_markdown || "(Belum ada isi artikel)"}
            </div>
            {tagsList.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-white/10">
                {tagsList.map((t) => (
                  <span key={t} className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-2)] text-[#134e35] text-xs font-semibold">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
