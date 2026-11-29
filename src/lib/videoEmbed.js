/**
 * Ekstrak URL embed aman dari tautan YouTube, Google Drive, atau Vimeo.
 * Mengembalikan { provider, embedUrl } atau null jika bukan link video yang didukung.
 */
export function parseVideoEmbed(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  let url;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.replace(/^www\./, "").toLowerCase();

  // YouTube (watch, youtu.be, shorts, embed)
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    if (id && /^[A-Za-z0-9_-]{6,20}$/.test(id)) {
      return {
        provider: "YouTube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      };
    }
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    let id = url.searchParams.get("v");
    if (!id) {
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") {
        id = parts[1];
      }
    }
    if (id && /^[A-Za-z0-9_-]{6,20}$/.test(id)) {
      return {
        provider: "YouTube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      };
    }
  }

  // Google Drive (/file/d/<id>/view atau ?id=<id>)
  if (host === "drive.google.com") {
    const fileMatch = url.pathname.match(/\/file\/d\/([A-Za-z0-9_-]{10,})/);
    const id = fileMatch?.[1] || url.searchParams.get("id");
    if (id && /^[A-Za-z0-9_-]{10,}$/.test(id)) {
      return {
        provider: "Google Drive",
        embedUrl: `https://drive.google.com/file/d/${id}/preview`,
      };
    }
  }

  // Vimeo
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    const id = parts[parts.length - 1];
    if (id && /^\d{5,15}$/.test(id)) {
      return {
        provider: "Vimeo",
        embedUrl: `https://player.vimeo.com/video/${id}`,
      };
    }
  }

  return null;
}
