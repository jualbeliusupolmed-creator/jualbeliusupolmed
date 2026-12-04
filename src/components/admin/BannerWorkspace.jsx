"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CircleAlert,
  ExternalLink,
  LoaderCircle,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import WebpImageField from "@/components/WebpImageField";

const THEME_STYLES = {
  default: {
    label: "Netral (Surface)",
    preview: "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-ink)]",
  },
  emerald: {
    label: "Emerald Forest",
    preview: "bg-[#0a2e1f] border border-emerald-800 text-white",
  },
  dark: {
    label: "Gelap Minimalis",
    preview: "bg-slate-900 border border-slate-700 text-white",
  },
  amber: {
    label: "Hangat Promo",
    preview: "bg-amber-50 border border-amber-200 text-amber-950",
  },
};

function createEmptySlide(index) {
  return {
    id: `slide-${Date.now()}-${index}`,
    enabled: true,
    badge: "Promo",
    title: "",
    subtitle: "",
    cta: "Lihat Detail",
    href: "/jual-beli",
    imageUrl: "",
    theme: "default",
  };
}

export default function BannerWorkspace() {
  const [slides, setSlides] = useState([]);
  const [shortLinks, setShortLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/settings", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Gagal memuat pengaturan banner.");
      setSlides(Array.isArray(data.promoSlides) ? data.promoSlides : []);
      setShortLinks(Array.isArray(data.shortLinks) ? data.shortLinks : []);
    } catch (cause) {
      setError(cause.message || "Gagal memuat pengaturan banner.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function updateSlide(index, patch) {
    setSlides((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function moveSlide(index, delta) {
    setSlides((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }

  function removeSlide(index) {
    setSlides((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const resSlides = await fetch("/api/admin/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_settings",
          key: "promoSlides",
          value: slides,
        }),
      });
      const dataSlides = await resSlides.json().catch(() => ({}));
      if (!resSlides.ok) throw new Error(dataSlides.error || "Gagal menyimpan slide banner.");

      const resLinks = await fetch("/api/admin/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_settings",
          key: "shortLinks",
          value: shortLinks,
        }),
      });
      const dataLinks = await resLinks.json().catch(() => ({}));
      if (!resLinks.ok) throw new Error(dataLinks.error || "Gagal menyimpan direct link kustom.");

      setNotice("Semua banner beranda dan direct link kustom berhasil disimpan.");
      await load();
    } catch (cause) {
      setError(cause.message || "Gagal menyimpan banner.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-500/10";

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-black tracking-tight">Banner &amp; Direct Link Kustom</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500">
            Atur slide banner beranda (Mobile &amp; Desktop) sebebasnya: tambah, kurangi, ubah urutan, upload foto WebP, atau buat banner teks dengan tema khusus, plus kelola direct link kustom.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSlides((prev) => [...prev, createEmptySlide(prev.length + 1)])}
          disabled={loading || slides.length >= 20}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-emerald-800 px-4 text-xs font-extrabold text-white hover:bg-emerald-900 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Tambah Slide Banner
        </button>
      </header>

      {notice ? (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <CircleAlert className="h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid min-h-64 place-items-center text-slate-400">
          <LoaderCircle className="h-5 w-5 animate-spin" />
        </div>
      ) : (
        <>
          {/* SECTION 1: SLIDE BANNER BERANDA */}
          <section className="space-y-4">
            {slides.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="text-sm font-bold text-slate-700">Tidak ada slide banner beranda.</p>
                <p className="mt-1 text-xs text-slate-500">
                  Jika disimpan kosong, area banner di beranda akan disembunyikan.
                </p>
              </div>
            ) : (
              slides.map((slide, index) => {
                const theme = THEME_STYLES[slide.theme] || THEME_STYLES.default;
                return (
                  <article
                    key={slide.id || index}
                    className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-xs font-black text-emerald-800">
                          {index + 1}
                        </span>
                        <span className="text-sm font-extrabold text-slate-900">
                          {slide.title || (slide.imageUrl ? "Banner Gambar" : `Slide #${index + 1}`)}
                        </span>
                        <label className="ml-2 inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={slide.enabled !== false}
                            onChange={(e) => updateSlide(index, { enabled: e.target.checked })}
                            className="h-4 w-4 accent-emerald-700"
                          />
                          Aktif
                        </label>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => moveSlide(index, -1)}
                          disabled={index === 0}
                          title="Geser ke atas"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSlide(index, 1)}
                          disabled={index === slides.length - 1}
                          title="Geser ke bawah"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSlide(index)}
                          title="Hapus slide"
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 px-2.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </div>

                    {/* Mini Live Preview */}
                    <div className={`rounded-2xl overflow-hidden ${slide.imageUrl ? "border border-slate-200" : `${theme.preview} px-4 py-3.5`}`}>
                      {slide.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={slide.imageUrl}
                          alt={slide.title || "Preview banner"}
                          className="h-28 w-full object-cover block"
                        />
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            {slide.badge ? (
                              <span className="inline-block rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                {slide.badge}
                              </span>
                            ) : null}
                            <p className="text-sm font-bold truncate">
                              {slide.title || "Judul banner akan tampil di sini"}
                            </p>
                            {slide.subtitle ? (
                              <p className="text-xs opacity-75 truncate">{slide.subtitle}</p>
                            ) : null}
                          </div>
                          {slide.cta ? (
                            <span className="shrink-0 rounded-full bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white">
                              {slide.cta}
                            </span>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <label className="text-xs font-bold text-slate-700">
                        Badge Label
                        <input
                          maxLength={32}
                          value={slide.badge || ""}
                          onChange={(e) => updateSlide(index, { badge: e.target.value })}
                          placeholder="Open PO / Promo / Event"
                          className={inputClass}
                        />
                      </label>
                      <label className="text-xs font-bold text-slate-700">
                        Teks Tombol (CTA)
                        <input
                          maxLength={40}
                          value={slide.cta || ""}
                          onChange={(e) => updateSlide(index, { cta: e.target.value })}
                          placeholder="Lihat Selengkapnya"
                          className={inputClass}
                        />
                      </label>
                      <label className="text-xs font-bold text-slate-700 md:col-span-2">
                        Judul Banner
                        <input
                          maxLength={120}
                          value={slide.title || ""}
                          onChange={(e) => updateSlide(index, { title: e.target.value })}
                          placeholder="Judul utama banner"
                          className={inputClass}
                        />
                      </label>
                      <label className="text-xs font-bold text-slate-700 md:col-span-2">
                        Deskripsi Singkat
                        <input
                          maxLength={240}
                          value={slide.subtitle || ""}
                          onChange={(e) => updateSlide(index, { subtitle: e.target.value })}
                          placeholder="Keterangan singkat banner"
                          className={inputClass}
                        />
                      </label>
                      <label className="text-xs font-bold text-slate-700">
                        Link Tujuan (/path atau https://...)
                        <input
                          maxLength={500}
                          value={slide.href || ""}
                          onChange={(e) => updateSlide(index, { href: e.target.value })}
                          placeholder="/open-po atau /saluranwa"
                          className={inputClass}
                        />
                      </label>
                      <label className="text-xs font-bold text-slate-700">
                        Tema Kartu (jika tanpa gambar)
                        <select
                          value={slide.theme || "default"}
                          onChange={(e) => updateSlide(index, { theme: e.target.value })}
                          className={inputClass}
                        >
                          {Object.entries(THEME_STYLES).map(([key, item]) => (
                            <option key={key} value={key}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="md:col-span-2">
                        <WebpImageField
                          label="Upload Gambar Banner Kustom (Opsional — otomatis WebP; jika diisi akan tampil full gambar)"
                          value={slide.imageUrl || ""}
                          onChange={(url) => updateSlide(index, { imageUrl: url })}
                          alt={slide.title || "Preview banner"}
                        />
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </section>

          {/* SECTION 2: DIRECT LINK KUSTOM */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black">Direct Link Kustom (/slug → Tujuan)</h3>
                <p className="mt-1 text-[11px] text-slate-500">
                  Contoh: isi slug <code className="font-mono">saluranwa</code> → ketika <code className="font-mono">kampuskita.my.id/saluranwa</code> dibuka langsung mengarah ke URL tujuan.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setShortLinks((prev) => [...prev, { slug: "", url: "", label: "", active: true }])
                }
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-emerald-200 px-3 text-[11px] font-extrabold text-emerald-800 hover:bg-emerald-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Direct Link
              </button>
            </div>

            {shortLinks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                Belum ada direct link kustom.
              </p>
            ) : (
              <div className="space-y-2.5">
                {shortLinks.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <label className="text-[11px] font-bold text-slate-600 sm:col-span-3">
                      Slug (tanpa /)
                      <input
                        type="text"
                        value={item.slug || ""}
                        onChange={(e) => {
                          const val = e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, "");
                          setShortLinks((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, slug: val } : row))
                          );
                        }}
                        placeholder="saluranwa"
                        className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs outline-none focus:border-emerald-600"
                      />
                    </label>
                    <label className="text-[11px] font-bold text-slate-600 sm:col-span-5">
                      URL Tujuan
                      <input
                        type="url"
                        value={item.url || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setShortLinks((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, url: val } : row))
                          );
                        }}
                        placeholder="https://whatsapp.com/channel/..."
                        className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-emerald-600"
                      />
                    </label>
                    <label className="text-[11px] font-bold text-slate-600 sm:col-span-2">
                      Label
                      <input
                        type="text"
                        value={item.label || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setShortLinks((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, label: val } : row))
                          );
                        }}
                        placeholder="Saluran WA"
                        className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-emerald-600"
                      />
                    </label>
                    <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:justify-end">
                      <label className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.active !== false}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setShortLinks((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, active: checked } : row))
                            );
                          }}
                          className="h-4 w-4 accent-emerald-700"
                        />
                        Aktif
                      </label>
                      {item.slug ? (
                        <a
                          href={`/${item.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          title={`Uji /${item.slug}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-emerald-800"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setShortLinks((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="sticky bottom-3 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-emerald-800 px-6 text-xs font-extrabold text-white shadow-lg shadow-emerald-950/10 hover:bg-emerald-900 disabled:opacity-60"
            >
              {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "Menyimpan…" : "Simpan Banner & Direct Link"}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
