import { describe, it, expect } from "vitest";
import { optimizeSupabaseImageUrl } from "../src/lib/imageUrl";

describe("optimizeSupabaseImageUrl", () => {
  it("mengubah URL public Supabase Storage menjadi endpoint render/image dengan width dan quality", () => {
    const raw =
      "https://autgrnrqeqdpqwkbolyh.supabase.co/storage/v1/object/public/listings/listings/1795970104378-6u2v4g6dlo2.png";
    const result = optimizeSupabaseImageUrl(raw, { width: 400, quality: 75 });
    expect(result).toBe(
      "https://autgrnrqeqdpqwkbolyh.supabase.co/storage/v1/render/image/public/listings/listings/1795970104378-6u2v4g6dlo2.png?width=400&quality=75"
    );
  });

  it("mempertahankan URL non-Supabase apa adanya", () => {
    const external = "https://example.com/photo.jpg";
    expect(optimizeSupabaseImageUrl(external)).toBe(external);
  });

  it("menangani nilai kosong atau bukan string dengan aman", () => {
    expect(optimizeSupabaseImageUrl("")).toBe("");
    expect(optimizeSupabaseImageUrl(null)).toBe(null);
    expect(optimizeSupabaseImageUrl(undefined)).toBe(undefined);
  });
});
