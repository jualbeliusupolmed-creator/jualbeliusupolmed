import { describe, expect, it, vi } from "vitest";
import { extractNextDataFromHtml, htmlToCleanMarkdown, syncUsuNews } from "./usuNewsSync";

describe("usuNewsSync", () => {
  it("converts USU article HTML into clean Markdown", () => {
    const html = `
      <p style="text-align:justify;"><strong>MEDAN - &nbsp;HUMAS USU:</strong> Universitas Sumatera Utara (USU) meraih <em>predikat A</em>.</p>
      <h2>Capaian Strategis</h2>
      <ul><li>Peningkatan arsip digital</li><li><a href="https://www.usu.ac.id">Portal USU</a></li></ul>
    `;
    const md = htmlToCleanMarkdown(html);
    expect(md).toContain("**MEDAN - HUMAS USU:** Universitas Sumatera Utara (USU) meraih *predikat A*.");
    expect(md).toContain("## Capaian Strategis");
    expect(md).toContain("- Peningkatan arsip digital");
    expect(md).toContain("- [Portal USU](https://www.usu.ac.id)");
  });

  it("extracts __NEXT_DATA__ JSON safely", () => {
    const parsed = extractNextDataFromHtml('<html><script id="__NEXT_DATA__" type="application/json">{"props":{"ok":true}}</script></html>');
    expect(parsed).toEqual({ props: { ok: true } });
    expect(extractNextDataFromHtml("<html></html>")).toBeNull();
  });

  it("syncs only new USU articles with source attribution", async () => {
    const indexHtml = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
      props: {
        pageProps: {
          dehydratedState: {
            queries: [
              {
                queryKey: ["berita", { lang: "id" }],
                state: {
                  data: {
                    data: [
                      {
                        slug: "berita-sudah-ada",
                        title: "Sudah Ada",
                        published_at: "2026-12-08 10:00:00",
                      },
                      {
                        slug: "berita-baru-usu",
                        title: "Berita Baru USU",
                        excerpt: "Ringkasan baru",
                        thumbnail_url: "https://konten.usu.ac.id/img.webp",
                        published_at: "2026-12-09 12:00:00",
                        categories: [{ name: "Berita" }],
                        writer: { name: "Renny" },
                      },
                    ],
                  },
                },
              },
            ],
          },
        },
      },
    })}</script>`;

    const detailHtml = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
      props: {
        pageProps: {
          dehydratedState: {
            queries: [
              {
                queryKey: ["berita-berita-baru-usu"],
                state: {
                  data: {
                    data: {
                      slug: "berita-baru-usu",
                      title: "Berita Baru USU",
                      excerpt: "Ringkasan baru",
                      thumbnail_url: "https://konten.usu.ac.id/img.webp",
                      published_at: "2026-12-09 12:00:00",
                      categories: [{ name: "Berita" }],
                      writer: { name: "Renny" },
                      content: "<p>Isi lengkap berita USU.</p>",
                    },
                  },
                },
              },
            ],
          },
        },
      },
    })}</script>`;

    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => ({
      ok: true,
      status: 200,
      text: async () => (String(url).endsWith("/berita-baru-usu") ? detailHtml : indexHtml),
    }));

    const insertedRows = [];
    const supa = {
      from: () => ({
        select: () => ({
          in: async () => ({ data: [{ slug: "berita-sudah-ada" }], error: null }),
        }),
        insert: async (row) => {
          insertedRows.push(row);
          return { error: null };
        },
      }),
    };

    const result = await syncUsuNews({ limit: 10, supabase: supa });
    fetchMock.mockRestore();

    expect(result).toEqual({
      fetched: 2,
      inserted: 1,
      skipped: 1,
      failed: 0,
      titles: ["Berita Baru USU"],
    });
    expect(insertedRows).toHaveLength(1);
    expect(insertedRows[0].status).toBe("published");
    expect(insertedRows[0].author).toBe("Renny (Humas USU)");
    expect(insertedRows[0].content_markdown).toContain("Isi lengkap berita USU.");
    expect(insertedRows[0].content_markdown).toContain("https://www.usu.ac.id/id/berita/berita-baru-usu");
  });
});
