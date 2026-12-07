import { getAdminClient } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const searchParams = new URL(request.url).searchParams;
    const slug = searchParams.get("slug")?.trim();
    const isPaginated = searchParams.has("page") || searchParams.has("limit");
    const requestedPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const requestedLimit = Number.parseInt(searchParams.get("limit") || "20", 10);
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const limit = Number.isSafeInteger(requestedLimit) ? Math.min(50, Math.max(1, requestedLimit)) : 20;
    if (slug !== undefined && (!slug || slug.length > 200)) {
      return Response.json({ success: false, error: "Slug artikel tidak valid." }, { status: 400 });
    }

    const supa = getAdminClient();
    const baseColumns = "id, title, slug, image_url, author, created_at, excerpt, keywords, content_markdown";

    if (slug !== undefined) {
      const buildArticleQuery = (columns) =>
        supa.from("blogs").select(columns).eq("slug", slug).eq("status", "published").maybeSingle();

      let { data: blog, error } = await buildArticleQuery(`${baseColumns}, views`);
      if (error && /views/i.test(error.message || "")) {
        ({ data: blog, error } = await buildArticleQuery(baseColumns));
      }

      if (error) {
        console.error("API Blog article error:", error);
        return Response.json({ success: false, error: "Gagal mengambil artikel." }, { status: 500 });
      }
      if (!blog) {
        return Response.json({ success: false, error: "Artikel tidak ditemukan." }, { status: 404 });
      }

      return Response.json({ success: true, blog });
    }

    const buildQuery = (columns) => {
      let q = supa
        .from("blogs")
        .select(columns, isPaginated ? { count: "exact" } : undefined)
        .eq("status", "published")
        .order("created_at", { ascending: false });
      if (isPaginated) {
        const offset = (page - 1) * limit;
        q = q.range(offset, offset + limit - 1);
      }
      return q;
    };

    let { data: blogs, count, error } = await buildQuery(`${baseColumns}, views`);

    if (error && /views/i.test(error.message || "")) {
      ({ data: blogs, count, error } = await buildQuery(baseColumns));
    }

    if (error) {
      console.error("API Blog Error:", error);
      return Response.json({ success: false, error: "Gagal mengambil data blog" }, { status: 500 });
    }

    return Response.json({
      success: true,
      blogs,
      ...(isPaginated && {
        page,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      }),
    });
  } catch (error) {
    console.error("API Blog Error:", error);
    return Response.json({ success: false, error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
