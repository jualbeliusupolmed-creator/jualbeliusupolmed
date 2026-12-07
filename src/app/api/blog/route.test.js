import { beforeEach, describe, expect, it, vi } from "vitest";

const { getAdminClient } = vi.hoisted(() => ({ getAdminClient: vi.fn() }));
vi.mock("@/lib/supabaseAdmin", () => ({ getAdminClient }));

import { GET } from "./route";

describe("GET /api/blog", () => {
  let query;

  beforeEach(() => {
    getAdminClient.mockClear();
    const result = {
      data: [{ id: "article-6", title: "Halaman kedua" }],
      count: 13,
      error: null,
    };
    query = {
      select: vi.fn(),
      eq: vi.fn(),
      order: vi.fn(),
      range: vi.fn(),
      maybeSingle: vi.fn(async () => ({ data: null, error: null })),
      then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
    };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.order.mockReturnValue(query);
    query.range.mockReturnValue(query);
    getAdminClient.mockReturnValue({ from: vi.fn(() => query) });
  });

  it("returns the requested page with pagination metadata", async () => {
    const response = await GET(new Request("http://localhost/api/blog?page=2&limit=5"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.blogs).toEqual([{ id: "article-6", title: "Halaman kedua" }]);
    expect(body).toMatchObject({ page: 2, total: 13, totalPages: 3 });
    expect(query.range).toHaveBeenCalledWith(5, 9);
    expect(query.select).toHaveBeenCalledWith(expect.any(String), { count: "exact" });
  });

  it("returns only published articles that match the requested slug", async () => {
    const article = {
      id: "article-1",
      slug: "kampus-hijau",
      title: "Kampus Hijau",
      content_markdown: "Isi artikel",
    };
    query.maybeSingle.mockResolvedValue({ data: article, error: null });

    const response = await GET(new Request("http://localhost/api/blog?slug=kampus-hijau"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ success: true, blog: article });
    expect(query.eq).toHaveBeenNthCalledWith(1, "slug", "kampus-hijau");
    expect(query.eq).toHaveBeenNthCalledWith(2, "status", "published");
  });

  it("does not return drafts or missing articles", async () => {
    const response = await GET(new Request("http://localhost/api/blog?slug=unpublished"));
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error).toBe("Artikel tidak ditemukan.");
  });

  it("falls back when the optional views column is not available", async () => {
    const article = { id: "article-2", slug: "kampus-hijau" };
    query.maybeSingle
      .mockResolvedValueOnce({
        data: null,
        error: { message: "column blogs.views does not exist" },
      })
      .mockResolvedValueOnce({ data: article, error: null });

    const response = await GET(new Request("http://localhost/api/blog?slug=kampus-hijau"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.blog).toEqual(article);
    expect(query.maybeSingle).toHaveBeenCalledTimes(2);
  });

  it("returns an explicit server error when the article query fails", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    query.maybeSingle.mockResolvedValue({
      data: null,
      error: { message: "database unavailable" },
    });

    const response = await GET(new Request("http://localhost/api/blog?slug=kampus-hijau"));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("Gagal mengambil artikel.");
    logError.mockRestore();
  });

  it("rejects empty or excessively long slugs", async () => {
    const emptyResponse = await GET(new Request("http://localhost/api/blog?slug=%20"));
    const longResponse = await GET(new Request(`http://localhost/api/blog?slug=${"a".repeat(201)}`));

    expect(emptyResponse.status).toBe(400);
    expect(longResponse.status).toBe(400);
    expect(query.select).not.toHaveBeenCalled();
  });
});
