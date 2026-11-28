"use client";

import { useEffect, useState } from "react";
import { Bookmark, Share2 } from "lucide-react";

const MIN_FONT_SIZE = 14;
const MAX_FONT_SIZE = 22;
const DEFAULT_FONT_SIZE = 16;

export default function BlogArticleTools({ slug, title, children }) {
  const [saved, setSaved] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [fontSize, setFontSize] = useState(DEFAULT_FONT_SIZE);
  const [status, setStatus] = useState("");

  useEffect(() => {
    try {
      const savedSlugs = JSON.parse(localStorage.getItem("kampuskita:blog-bookmarks") || "[]");
      setSaved(Array.isArray(savedSlugs) && savedSlugs.includes(slug));
    } catch {
      setStatus("Penyimpanan lokal tidak tersedia di perangkat ini.");
    } finally {
      setIsReady(true);
    }
  }, [slug]);

  function toggleSaved() {
    try {
      const stored = JSON.parse(localStorage.getItem("kampuskita:blog-bookmarks") || "[]");
      const savedSlugs = Array.isArray(stored) ? stored : [];
      const next = saved
        ? savedSlugs.filter((savedSlug) => savedSlug !== slug)
        : [...new Set([...savedSlugs, slug])];
      localStorage.setItem("kampuskita:blog-bookmarks", JSON.stringify(next));
      setSaved(!saved);
      setStatus(saved ? "Artikel dihapus dari simpanan." : "Artikel disimpan di perangkat ini.");
    } catch {
      setStatus("Artikel tidak dapat disimpan di perangkat ini.");
    }
  }

  async function shareArticle() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        setStatus("Tautan artikel dibagikan.");
        return;
      }
      if (!navigator.clipboard?.writeText) {
        setStatus("Fitur berbagi tidak tersedia di browser ini.");
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("Tautan artikel disalin.");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setStatus("Tautan artikel belum dapat dibagikan.");
    }
  }

  return (
    <div className="blog-article-reader" style={{ "--reader-font-size": `${fontSize}px` }}>
      <div className="blog-article-tools" aria-label="Pengaturan artikel">
        <div className="blog-font-controls" role="group" aria-label="Ukuran teks artikel">
          <button
            type="button"
            onClick={() => setFontSize((size) => Math.max(MIN_FONT_SIZE, size - 1))}
            disabled={fontSize <= MIN_FONT_SIZE}
            aria-label="Perkecil ukuran teks"
          >
            A-
          </button>
          <span aria-hidden="true" />
          <button
            type="button"
            onClick={() => setFontSize((size) => Math.min(MAX_FONT_SIZE, size + 1))}
            disabled={fontSize >= MAX_FONT_SIZE}
            aria-label="Perbesar ukuran teks"
          >
            A+
          </button>
        </div>
        <button
          type="button"
          className="blog-article-tool-button"
          onClick={toggleSaved}
          disabled={!isReady}
          aria-pressed={saved}
        >
          <Bookmark aria-hidden="true" />
          <span>{saved ? "Tersimpan" : "Simpan"}</span>
        </button>
        <button type="button" className="blog-article-tool-button is-primary" onClick={shareArticle}>
          <Share2 aria-hidden="true" />
          <span>Bagikan</span>
        </button>
      </div>
      <p className="blog-reader-status" role="status" aria-live="polite">{status}</p>
      {children}
    </div>
  );
}
