"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Eye, Search, Tag } from "lucide-react";

const PAGE_SIZE = 20;

function getExcerpt(article) {
  const source = article.excerpt || article.content_markdown || "";
  return source
    .replace(/#{1,6}\s/g, "")
    .replace(/[*_`~\[\]()]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

function getTags(article) {
  return (article.keywords || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatViews(value) {
  if (value === null || value === undefined || value === "") return "0";
  const views = Number(value);
  if (!Number.isFinite(views) || views < 0) return "0";
  return new Intl.NumberFormat("id-ID", { notation: views >= 1000 ? "compact" : "standard" }).format(views);
}

function ArticleMetadata({ article, light = false }) {
  const date = formatDate(article.created_at);
  const views = formatViews(article.views);
  const tags = getTags(article);

  return (
    <div className={`blog-article-meta${light ? " is-light" : ""}`}>
      {article.author && <span className="blog-author">{article.author}</span>}
      {date && (
        <span className="blog-meta-item">
          <CalendarDays aria-hidden="true" />
          <time dateTime={article.created_at}>{date}</time>
        </span>
      )}
      {views !== null && (
        <span className="blog-meta-item">
          <Eye aria-hidden="true" />
          {views} dibaca
        </span>
      )}
      {!article.author && tags[0] && (
        <span className="blog-meta-item">
          <Tag aria-hidden="true" />
          {tags[0]}
        </span>
      )}
    </div>
  );
}

function ArticleImage({ article, featured = false }) {
  if (!article.image_url) {
    return (
      <div
        className={`blog-image-fallback${featured ? " is-featured" : ""}`}
        role="img"
        aria-label={`Gambar ${article.title} tidak tersedia`}
      >
        <span>{getTags(article)[0] || "Berita Kampus"}</span>
      </div>
    );
  }

  return (
    <div className={`blog-image-frame${featured ? " is-featured" : ""}`}>
      <Image
        src={article.image_url}
        alt={article.title}
        fill
        sizes={featured ? "(max-width: 1024px) 100vw, 42vw" : "(max-width: 640px) 35vw, 24vw"}
        className="blog-image"
        priority={featured}
        fetchPriority={featured ? "high" : "auto"}
      />
    </div>
  );
}

function ArticleCard({ article }) {
  const excerpt = getExcerpt(article);
  const tag = getTags(article)[0];

  return (
    <article className="blog-card">
      <Link href={`/blog/${article.slug}`} className="blog-card-image-link" aria-label={`Baca ${article.title}`}>
        <ArticleImage article={article} />
        {tag && <span className="blog-category-badge">{tag}</span>}
      </Link>
      <div className="blog-card-content">
        <h3>
          <Link href={`/blog/${article.slug}`}>{article.title}</Link>
        </h3>
        {excerpt && <p>{excerpt}</p>}
        <ArticleMetadata article={article} />
      </div>
    </article>
  );
}

function DigestItem({ article, index }) {
  return (
    <li>
      <span className="blog-popular-rank" aria-hidden="true">{index + 1}</span>
      <Link href={`/blog/${article.slug}`}>
        <strong>{article.title}</strong>
        {formatDate(article.created_at) && <span>{formatDate(article.created_at)}</span>}
      </Link>
    </li>
  );
}

function getUniqueArticles(current, incoming) {
  const knownIds = new Set(current.map((article) => article.id));
  return [...current, ...incoming.filter((article) => !knownIds.has(article.id))];
}

export default function BlogListing({
  initialArticles = [],
  initialTotal = 0,
  initialError = "",
}) {
  const [articles, setArticles] = useState(initialArticles);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialArticles.length ? 1 : 0);
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  const tags = useMemo(() => {
    const counts = new Map();
    for (const article of articles) {
      for (const tag of getTags(article)) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return [...counts]
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0], "id"))
      .slice(0, 7)
      .map(([tag]) => tag);
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id");
    const matching = articles.filter((article) => {
      const articleTags = getTags(article);
      if (selectedTag && !articleTags.includes(selectedTag)) return false;
      if (!normalizedQuery) return true;
      return [
        article.title,
        article.author,
        article.excerpt,
        article.content_markdown,
        article.keywords,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("id")
        .includes(normalizedQuery);
    });

    return matching.sort((left, right) => {
      if (sortBy === "popular") {
        return Number(right.views || 0) - Number(left.views || 0);
      }
      return new Date(right.created_at || 0).getTime() - new Date(left.created_at || 0).getTime();
    });
  }, [articles, query, selectedTag, sortBy]);

  const carouselArticles = filteredArticles.slice(0, 3);
  const featuredArticle = carouselArticles[featuredIndex % Math.max(carouselArticles.length, 1)];
  const middleArticles = filteredArticles.slice(1, 4);
  const latestDigest = filteredArticles.slice(4, 8);
  const latestArticles = filteredArticles.slice(3, 8);
  const archiveArticles = filteredArticles.slice(8);
  const popularArticles = [...articles]
    .filter((article) => {
      const views = formatViews(article.views);
      return views !== null && Number(article.views) > 0;
    })
    .sort((left, right) => Number(right.views) - Number(left.views))
    .slice(0, 3);
  const hasMore = articles.length < total;

  async function loadArticles() {
    if (loading) return;
    setLoading(true);
    setError("");

    try {
      const nextPage = page + 1;
      const response = await fetch(`/api/blog?page=${nextPage}&limit=${PAGE_SIZE}`, {
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true || !Array.isArray(result.blogs)) {
        throw new Error(result.error || "Berita berikutnya belum dapat dimuat.");
      }
      setArticles((current) => getUniqueArticles(current, result.blogs));
      setPage(nextPage);
      setTotal(Number(result.total) || 0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Berita berikutnya belum dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }

  async function retryFirstPage() {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/blog?page=1&limit=${PAGE_SIZE}`, { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true || !Array.isArray(result.blogs)) {
        throw new Error(result.error || "Berita belum dapat dimuat.");
      }
      setArticles(result.blogs);
      setPage(1);
      setTotal(Number(result.total) || 0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Berita belum dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="blog-listing">
      <header className="blog-page-hero">
        <div className="blog-page-hero-inner">
          <div className="blog-page-title">
            <h1>Berita <span>Kampus Kita</span></h1>
            <p>Informasi, kegiatan, prestasi, dan kabar terbaru seputar kampus.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/menfess" className="blog-writer-link">
              Curhat Anonim → Menfess
            </Link>
            <Link href="/dashboard?tab=blog" className="blog-writer-link">
              Ruang penulis
            </Link>
          </div>
          <div className="blog-search">
            <label htmlFor="blog-search-input">Cari berita</label>
            <div className="blog-search-field">
              <Search aria-hidden="true" />
              <input
                id="blog-search-input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Judul, topik, atau penulis"
              />
            </div>
          </div>
        </div>
      </header>

      <nav className="blog-category-nav" aria-label="Kategori berita">
        <button
          type="button"
          className={!selectedTag ? "is-selected" : ""}
          aria-pressed={!selectedTag}
          onClick={() => setSelectedTag("")}
        >
          Semua
        </button>
        {tags.map((tag) => (
          <button
            type="button"
            key={tag}
            className={selectedTag === tag ? "is-selected" : ""}
            aria-pressed={selectedTag === tag}
            onClick={() => setSelectedTag((current) => current === tag ? "" : tag)}
          >
            {tag}
          </button>
        ))}
      </nav>

      <div className="blog-content-grid">
        <section className="blog-main-column" aria-label="Berita kampus">
          {error && (
            <div className="blog-data-message is-error" role="alert">
              <div>
                <strong>Berita belum dapat dimuat</strong>
                <p>{error}</p>
              </div>
              <button type="button" onClick={articles.length ? loadArticles : retryFirstPage} disabled={loading}>
                {loading ? "Memuat..." : "Coba lagi"}
              </button>
            </div>
          )}

          {!articles.length && !error && (
            <div className="blog-data-message" role="status">
              <strong>Belum ada artikel terbit</strong>
              <p>Artikel akan muncul di sini setelah diterbitkan melalui Ruang Penulis.</p>
              <Link href="/dashboard?tab=blog">Buka Ruang Penulis</Link>
            </div>
          )}

          {articles.length > 0 && !filteredArticles.length && (
            <div className="blog-data-message" role="status">
              <strong>Tidak ada berita yang cocok</strong>
              <p>Ubah kata pencarian atau pilih kategori lain.</p>
              <button type="button" onClick={() => { setQuery(""); setSelectedTag(""); }}>
                Hapus filter
              </button>
            </div>
          )}

          {featuredArticle && (
            <section className="blog-mobile-feature" aria-label="Berita pilihan">
              <article className="blog-featured-card">
                <Link href={`/blog/${featuredArticle.slug}`} className="blog-featured-link">
                  <ArticleImage article={featuredArticle} featured />
                  {getTags(featuredArticle)[0] && (
                    <span className="blog-featured-tag">{getTags(featuredArticle)[0]}</span>
                  )}
                  <div className="blog-featured-content">
                    <h2>{featuredArticle.title}</h2>
                    <ArticleMetadata article={featuredArticle} light />
                  </div>
                </Link>
              </article>
              {carouselArticles.length > 1 && (
                <div className="blog-carousel-controls" aria-label="Pilih berita pilihan">
                  <button
                    type="button"
                    aria-label="Berita pilihan sebelumnya"
                    onClick={() => setFeaturedIndex((index) => (index - 1 + carouselArticles.length) % carouselArticles.length)}
                  >
                    <ChevronLeft aria-hidden="true" />
                  </button>
                  <div>
                    {carouselArticles.map((article, index) => (
                      <button
                        key={article.id}
                        type="button"
                        aria-label={`Tampilkan berita pilihan ${index + 1}: ${article.title}`}
                        aria-current={index === featuredIndex ? "true" : undefined}
                        className={index === featuredIndex ? "is-active" : ""}
                        onClick={() => setFeaturedIndex(index)}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label="Berita pilihan berikutnya"
                    onClick={() => setFeaturedIndex((index) => (index + 1) % carouselArticles.length)}
                  >
                    <ChevronRight aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}

          {filteredArticles.length > 0 && (
            <section className="blog-desktop-editorial" aria-label="Sorotan berita">
              {featuredArticle && (
                <article className="blog-desktop-featured">
                  <Link href={`/blog/${featuredArticle.slug}`} className="blog-desktop-featured-image">
                    <ArticleImage article={featuredArticle} featured />
                    {getTags(featuredArticle)[0] && (
                      <span className="blog-category-badge">{getTags(featuredArticle)[0]}</span>
                    )}
                  </Link>
                  <div className="blog-desktop-featured-content">
                    <ArticleMetadata article={featuredArticle} />
                    <h2><Link href={`/blog/${featuredArticle.slug}`}>{featuredArticle.title}</Link></h2>
                    {getExcerpt(featuredArticle) && <p>{getExcerpt(featuredArticle)}</p>}
                    <Link href={`/blog/${featuredArticle.slug}`} className="blog-read-link">Baca berita</Link>
                  </div>
                </article>
              )}

              {middleArticles.length > 0 && (
                <div className="blog-desktop-secondary">
                  {middleArticles.map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </div>
              )}

              {latestDigest.length > 0 && (
                <aside className="blog-latest-digest" aria-labelledby="blog-latest-digest-title">
                  <div className="blog-section-heading">
                    <h2 id="blog-latest-digest-title">Terbaru</h2>
                    <span>{formatDate(latestDigest[0]?.created_at) || "Artikel terbit"}</span>
                  </div>
                  <ol>
                    {latestDigest.map((article, index) => (
                      <DigestItem key={article.id} article={article} index={index} />
                    ))}
                  </ol>
                  <Link href="/dashboard?tab=blog" className="blog-digest-link">Kirim artikel kampus</Link>
                </aside>
              )}
            </section>
          )}

          {latestArticles.length > 0 && (
            <section className="blog-latest-section blog-mobile-latest" aria-labelledby="blog-latest-title">
              <div className="blog-section-heading">
                <h2 id="blog-latest-title">Berita terbaru</h2>
                <label htmlFor="blog-sort-select">
                  <span>Urutkan</span>
                  <select id="blog-sort-select" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                    <option value="newest">Terbaru</option>
                    <option value="popular">Populer</option>
                  </select>
                </label>
              </div>
              <div className="blog-article-grid">
                {latestArticles.map((article) => <ArticleCard key={article.id} article={article} />)}
              </div>
            </section>
          )}

          {archiveArticles.length > 0 && (
            <section className="blog-archive-section" aria-label="Arsip berita">
              {archiveArticles.map((article) => <ArticleCard key={article.id} article={article} />)}
            </section>
          )}

          {popularArticles.length > 0 && (
            <section className="blog-mobile-popular" aria-labelledby="blog-mobile-popular-title">
              <h2 id="blog-mobile-popular-title">Artikel populer</h2>
              <ol>
                {popularArticles.map((article, index) => (
                  <li key={article.id}>
                    <span className="blog-popular-rank" aria-hidden="true">{index + 1}</span>
                    <Link href={`/blog/${article.slug}`}>
                      <strong>{article.title}</strong>
                      <span>{formatViews(article.views)} dibaca</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="blog-mobile-writer" aria-labelledby="blog-mobile-writer-title">
            <h2 id="blog-mobile-writer-title">Punya kabar kampus?</h2>
            <p>Kirim tulisan melalui Ruang Penulis untuk ditinjau sebelum terbit.</p>
            <Link href="/dashboard?tab=blog">Buka Ruang Penulis</Link>
          </section>

          {hasMore && (
            <div className="blog-load-more">
              <button type="button" onClick={loadArticles} disabled={loading}>
                {loading ? "Memuat berita..." : "Lihat berita lainnya"}
              </button>
              <span>{articles.length} dari {total} artikel</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}