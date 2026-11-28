"use client";

import Image from "next/image";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import BlogArticleTools from "../BlogArticleTools";

const ARTICLE_FIELDS =
  "id, title, slug, image_url, author, created_at, updated_at, excerpt, keywords, content_markdown";

function getDescription(blog) {
  const content = blog.excerpt || (blog.content_markdown || "")
    .replace(/#{1,6}\s/g, "")
    .replace(/[*_`~\[\]()]/g, "")
    .replace(/\n+/g, " ")
    .trim()
    .slice(0, 155);
  return content || `Baca artikel ${blog.title} di Kampus Kita.`;
}

function getTags(keywords) {
  return (keywords || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function formatDate(value, options = { day: "numeric", month: "long", year: "numeric" }) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("id-ID", options).format(date);
}

function formatViews(value) {
  if (value === null || value === undefined || value === "") return "0";
  const views = Number(value);
  if (!Number.isFinite(views) || views < 0) return "0";
  return new Intl.NumberFormat("id-ID", { notation: views >= 1000 ? "compact" : "standard" }).format(views);
}

function getReadingMinutes(content) {
  const words = (content || "")
    .replace(/[#*_`~\[\]()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function ArticleSuggestion({ article }) {
  return (
    <Link href={`/blog/${article.slug}`}>
      {article.image_url ? (
        <Image
          src={article.image_url}
          alt=""
          width={400}
          height={225}
          sizes="(max-width: 768px) 25vw, 100px"
        />
      ) : (
        <span className="blog-suggestion-mark" aria-hidden="true">KK</span>
      )}
      <span className="blog-suggestion-copy">
        <strong>{article.title}</strong>
        <span>{formatDate(article.created_at, { day: "numeric", month: "short", year: "numeric" }) || "Artikel terbit"}</span>
      </span>
    </Link>
  );
}

export default function BlogArticleContent({
  blog,
  related,
  popular,
  relatedError,
  popularError,
}) {
  const tags = getTags(blog.keywords);
  const publishedDate = formatDate(blog.created_at);
  const updatedDate = blog.updated_at && blog.updated_at !== blog.created_at
    ? formatDate(blog.updated_at)
    : null;
  const views = formatViews(blog.views);
  const readingMinutes = getReadingMinutes(blog.content_markdown);

  return (
    <>
      <div className="blog-listing">
        <article className="blog-article-page">
          <nav className="blog-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Beranda</Link>
            <span aria-hidden="true">/</span>
            <Link href="/blog">Berita Kampus</Link>
            {tags[0] && (
              <>
                <span aria-hidden="true">/</span>
                <span>{tags[0]}</span>
              </>
            )}
          </nav>

          <header className="blog-article-header">
            {tags.length > 0 && (
              <span className="blog-article-category">{tags[0]}</span>
            )}
            <h1>{blog.title}</h1>
            {blog.excerpt && <p className="blog-article-lead">{blog.excerpt}</p>}

            <div className="blog-article-info">
              <div className="blog-article-byline">
                {blog.author && (
                  <span className="blog-author-mark" aria-hidden="true">
                    {blog.author.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}
                  </span>
                )}
                <div>
                  {blog.author && <strong>{blog.author}</strong>}
                  <p>
                    {publishedDate && <time dateTime={blog.created_at}>Terbit {publishedDate}</time>}
                    {updatedDate && <> · Diperbarui {updatedDate}</>}
                    {views !== null && <> · {views} dibaca</>}
                    {" · "}Perkiraan {readingMinutes} menit baca
                  </p>
                </div>
              </div>
            </div>
          </header>

          <div className="blog-article-layout">
            <div className="blog-article-body">
              {blog.image_url && (
                <figure className="blog-article-cover">
                  <Image
                    src={blog.image_url}
                    alt={blog.title}
                    width={1200}
                    height={675}
                    sizes="(max-width: 768px) 100vw, 66vw"
                    priority
                  />
                </figure>
              )}

              <BlogArticleTools slug={blog.slug} title={blog.title}>
                <div className="blog-article-copy">
                  <ReactMarkdown>{blog.content_markdown || ""}</ReactMarkdown>
                </div>
              </BlogArticleTools>

              {tags.length > 0 && (
                <div className="blog-article-tags" aria-label="Topik artikel">
                  {tags.map((tag) => <span key={tag}>{tag}</span>)}
                </div>
              )}

              <section className="blog-related-section" aria-labelledby="blog-related-title">
                <div className="blog-section-heading">
                  <h2 id="blog-related-title">Berita Terkait</h2>
                  <Link href="/blog">Semua berita</Link>
                </div>
                {relatedError ? (
                  <p className="blog-related-state" role="alert">Berita terkait belum dapat dimuat.</p>
                ) : related.length ? (
                  <div className="blog-related-list is-cards">
                    {related.map((article) => <ArticleSuggestion key={article.id} article={article} />)}
                  </div>
                ) : (
                  <p className="blog-related-state">Belum ada artikel terkait lainnya.</p>
                )}
              </section>
            </div>

            <aside className="blog-article-aside" aria-label="Bacaan lain">
              {blog.author && (
                <section>
                  <h2>Penulis</h2>
                  <p>{blog.author}</p>
                </section>
              )}
              <section>
                <h2>Berita populer</h2>
                {popularError ? (
                  <p role="alert">Daftar populer belum dapat dimuat.</p>
                ) : popular.length ? (
                  <div className="blog-related-list">
                    {popular.map((article) => (
                      <Link key={article.id} href={`/blog/${article.slug}`}>
                        <strong>{article.title}</strong>
                        <span>
                          {formatViews(article.views) !== null && `${formatViews(article.views)} dibaca`}
                          {formatDate(article.created_at, { day: "numeric", month: "short", year: "numeric" }) &&
                            ` · ${formatDate(article.created_at, { day: "numeric", month: "short", year: "numeric" })}`}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p>Belum ada data artikel populer.</p>
                )}
              </section>
              <section>
                <h2>Tulis cerita kampus</h2>
                <p>Ajukan artikel melalui Ruang Penulis. Artikel akan ditinjau sebelum diterbitkan.</p>
                <Link href="/dashboard?tab=blog">Buka Ruang Penulis</Link>
              </section>
              <section>
                <h2>Mading mahasiswa</h2>
                <p>Telusuri pengumuman dan kiriman komunitas mahasiswa.</p>
                <Link href="/mading">Buka Mading</Link>
              </section>
            </aside>
          </div>
        </article>
      </div>
    </>
  );
}