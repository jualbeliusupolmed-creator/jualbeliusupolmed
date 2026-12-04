export function getBaseUrl() {
  return (process.env.NEXT_PUBLIC_BASE_URL || "https://www.kampuskita.my.id").trim().replace(/\/+$/, "");
}

export function buildOgImageUrl({
  title = "Kampus Kita",
  subtitle = "",
  price = "",
  seller = "",
  category = "",
  type = "jual",
  image = "",
} = {}) {
  const baseUrl = getBaseUrl();
  const params = new URLSearchParams();
  if (title) params.set("title", String(title).slice(0, 90));
  if (subtitle) params.set("subtitle", String(subtitle).slice(0, 110));
  if (price) params.set("price", String(price));
  if (seller) params.set("seller", String(seller).slice(0, 40));
  if (category) params.set("category", String(category).slice(0, 30));
  if (type) params.set("type", String(type));
  if (image) {
    const rawImg = String(image).trim();
    if (/^https:\/\//i.test(rawImg)) {
      params.set("image", rawImg);
    } else if (rawImg.startsWith("/") && !rawImg.startsWith("//")) {
      params.set("image", `${baseUrl}${rawImg}`);
    }
  }
  return `${baseUrl}/api/og?${params.toString()}`;
}
