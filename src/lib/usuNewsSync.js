const USU_NEWS_INDEX_URL = "https://www.usu.ac.id/id/berita";
const USU_NEWS_BASE_URL = "https://www.usu.ac.id/id/berita";
const RELEVANT_QUERY_KEYS = new Set([
  "headline",
  "berita",
  "artikel-penelitian",
  "pengabdian",
  "diktisaintek-berdampak",
  "pengumuman",
]);

function decodeHtmlEntities(text) {
  return String(text || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&lsquo;|&rsquo;/gi, "'")
    .replace(/&ndash;/gi, "-")
    .replace(/&mdash;/gi, "—")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

export function htmlToCleanMarkdown(html) {
  let md = String(html || "").trim();
  if (!md) return "";

  md = md
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "\n\n## $1\n\n")
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n\n## $1\n\n")
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n\n### $1\n\n")
    .replace(/<h[4-6][^>]*>([\s\S]*?)<\/h[4-6]>/gi, "\n\n#### $1\n\n")
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner) => {
      const clean = inner.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      return clean ? `\n\n> ${clean}\n\n` : "";
    })
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
    .replace(/<\/(ul|ol)>/gi, "\n\n")
    .replace(/<ul[^>]*>|<ol[^>]*>/gi, "\n")
    .replace(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, label) => {
      const cleanLabel = label.replace(/<[^>]+>/g, "").trim();
      if (!cleanLabel) return "";
      return /^https?:\/\//i.test(href) ? `[${cleanLabel}](${href})` : cleanLabel;
    })
    .replace(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi, (_, src) => {
      return /^https:\/\//i.test(src) ? `\n\n![Dokumentasi USU](${src})\n\n` : "";
    })
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**")
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<p[^>]*>/gi, "")
    .replace(/<[^>]+>/g, "");

  md = decodeHtmlEntities(md)
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\*\*\s+\*\*/g, " ")
    .trim();

  return md;
}

export function extractNextDataFromHtml(html) {
  const match = String(html || "").match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

function normalizeImageUrl(raw) {
  const val = String(raw || "").trim();
  if (!val) return null;
  try {
    const parsed = new URL(val);
    if (parsed.protocol === "https:") return parsed.toString();
  } catch {
    return null;
  }
  return null;
}

function normalizePublishedAt(raw) {
  if (!raw) return new Date().toISOString();
  const str = String(raw).trim();
  const isoCandidate = str.includes("T") ? str : str.replace(" ", "T") + "+07:00";
  const date = new Date(isoCandidate);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function buildKeywords(post) {
  const categoryNames = Array.isArray(post?.categories)
    ? post.categories.map((c) => String(c?.name || "").trim()).filter(Boolean)
    : [];
  const lower = categoryNames.join(" ").toLowerCase();
  const tags = [];
  if (lower.includes("penelitian") || lower.includes("riset")) tags.push("Penelitian");
  else if (lower.includes("pengumuman")) tags.push("Pengumuman");
  else if (lower.includes("diktisaintek")) tags.push("Kabar Nasional");
  else tags.push("Kabar Kampus");

  for (const name of categoryNames) {
    if (!tags.includes(name)) tags.push(name);
  }
  if (!tags.includes("USU")) tags.push("USU");
  return tags.slice(0, 5).join(", ");
}

function extractArticleDetail(nextData) {
  const queries = nextData?.props?.pageProps?.dehydratedState?.queries || [];
  for (const q of queries) {
    const candidate = q?.state?.data?.data || q?.state?.data;
    if (candidate && typeof candidate === "object" && !Array.isArray(candidate) && candidate.slug) {
      return candidate;
    }
  }
  return null;
}

async function fetchJsonText(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "KampusKitaBot/1.0 (+https://www.kampuskita.my.id)",
      Accept: "text/html,application/xhtml+xml",
    },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat mengambil ${url}`);
  }
  return res.text();
}

export async function fetchUsuNewsIndex(limit = 24) {
  const html = await fetchJsonText(USU_NEWS_INDEX_URL);
  const nextData = extractNextDataFromHtml(html);
  const queries = nextData?.props?.pageProps?.dehydratedState?.queries || [];
  const bySlug = new Map();

  for (const q of queries) {
    const keyName = Array.isArray(q?.queryKey) ? String(q.queryKey[0] || "") : "";
    if (!RELEVANT_QUERY_KEYS.has(keyName)) continue;
    const items = q?.state?.data?.data || q?.state?.data?.items || q?.state?.data;
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      const slug = String(item?.slug || "").trim().toLowerCase();
      if (!slug || !item?.title || bySlug.has(slug)) continue;
      if (!/^[a-z0-9-]+$/.test(slug)) continue;
      bySlug.set(slug, item);
    }
  }

  return Array.from(bySlug.values())
    .sort((a, b) => new Date(normalizePublishedAt(b.published_at || b.created_at)).getTime() - new Date(normalizePublishedAt(a.published_at || a.created_at)).getTime())
    .slice(0, Math.max(1, Math.min(40, Number(limit) || 24)));
}

export async function syncUsuNews({ limit = 24, supabase } = {}) {
  const supa = supabase || (await import("@/lib/supabaseAdmin")).getAdminClient();
  const candidates = await fetchUsuNewsIndex(limit);
  if (!candidates.length) {
    return { fetched: 0, inserted: 0, skipped: 0, failed: 0, titles: [] };
  }

  const slugs = candidates.map((c) => c.slug.trim().toLowerCase());
  const { data: existingRows, error: existingErr } = await supa
    .from("blogs")
    .select("slug")
    .in("slug", slugs);
  if (existingErr) {
    throw new Error(`Gagal memeriksa artikel yang sudah ada: ${existingErr.message}`);
  }

  const existingSet = new Set((existingRows || []).map((r) => String(r.slug || "").toLowerCase()));
  const toImport = candidates.filter((c) => !existingSet.has(c.slug.trim().toLowerCase()));

  let inserted = 0;
  let failed = 0;
  const titles = [];

  for (const summary of toImport) {
    const slug = summary.slug.trim().toLowerCase().slice(0, 180);
    const sourceUrl = `${USU_NEWS_BASE_URL}/${slug}`;
    try {
      const detailHtml = await fetchJsonText(sourceUrl);
      const detailData = extractNextDataFromHtml(detailHtml);
      const detail = extractArticleDetail(detailData) || summary;

      const bodyMd = htmlToCleanMarkdown(detail.content || summary.short_content || detail.excerpt || "");
      const excerpt = String(detail.excerpt || summary.excerpt || bodyMd.replace(/[#*_`>\[\]()]/g, " ").replace(/\s+/g, " ").trim())
        .trim()
        .slice(0, 480);

      const contentMarkdown = [
        bodyMd || excerpt || detail.title,
        "",
        "---",
        "",
        `**Sumber:** Website Resmi Universitas Sumatera Utara ([usu.ac.id/id/berita/${slug}](${sourceUrl}))`,
      ]
        .join("\n")
        .slice(0, 99000);

      const writerName = String(detail?.writer?.name || summary?.writer?.name || "").trim();
      const author = writerName ? `${writerName} (Humas USU)`.slice(0, 120) : "Humas USU";
      const imageUrl = normalizeImageUrl(detail.thumbnail_url || detail.thumbnail || summary.thumbnail_url || summary.thumbnail);
      const createdAt = normalizePublishedAt(detail.published_at || summary.published_at || detail.created_at);

      const { error: insertErr } = await supa.from("blogs").insert({
        title: String(detail.title || summary.title).trim().slice(0, 180),
        slug,
        excerpt: excerpt || null,
        content_markdown: contentMarkdown,
        image_url: imageUrl,
        author,
        keywords: buildKeywords(detail.categories?.length ? detail : summary),
        status: "published",
        created_at: createdAt,
        updated_at: new Date().toISOString(),
      });

      if (insertErr) {
        failed += 1;
      } else {
        inserted += 1;
        titles.push(String(detail.title || summary.title).trim());
      }
    } catch {
      failed += 1;
    }
  }

  return {
    fetched: candidates.length,
    inserted,
    skipped: candidates.length - toImport.length,
    failed,
    titles,
  };
}
