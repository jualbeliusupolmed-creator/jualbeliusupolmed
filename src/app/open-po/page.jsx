import { fetchOpenPoBatches } from "@/lib/openPo";
import OpenPoClient from "./OpenPoClient";
import { getSellerSessionAsync } from "@/lib/auth";
import { buildOgImageUrl } from "@/lib/og";
import { rupiah } from "@/lib/fees";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const targetId = typeof sp?.batch === "string" ? sp.batch : typeof sp?.po === "string" ? sp.po : null;

  if (targetId) {
    const batches = await fetchOpenPoBatches().catch(() => []);
    const batch = batches.find((b) => String(b.id) === String(targetId));
    if (batch) {
      const title = `${batch.title || batch.name} — Open PO Kampus Kita`;
      const subtitleParts = [
        batch.pickup_point ? `Pickup: ${batch.pickup_point}` : "",
        batch.campus || "",
      ].filter(Boolean);
      const description = `${rupiah(batch.price)}${subtitleParts.length ? ` · ${subtitleParts.join(" · ")}` : ""}`;
      const ogImageUrl = buildOgImageUrl({
        title: batch.title || batch.name || "Open PO Kampus",
        subtitle: subtitleParts.join(" · "),
        price: String(batch.price || ""),
        category: batch.category || "Open PO",
        seller: batch.seller_name || "",
        type: "open-po",
        image: batch.image_url || "",
      });
      return {
        title,
        description,
        alternates: { canonical: `/open-po?batch=${encodeURIComponent(batch.id)}` },
        openGraph: {
          title,
          description,
          url: `/open-po?batch=${encodeURIComponent(batch.id)}`,
          siteName: "Kampus Kita",
          locale: "id_ID",
          type: "website",
          images: [{ url: ogImageUrl, width: 1200, height: 630, alt: batch.title || "Open PO" }],
        },
        twitter: {
          card: "summary_large_image",
          title,
          description,
          images: [ogImageUrl],
        },
      };
    }
  }

  const defaultOg = buildOgImageUrl({
    title: "Etalase Open PO Kampus",
    subtitle: "Kuliner, jastip & merchandise sesama mahasiswa.",
    category: "Open PO",
    type: "open-po",
  });

  return {
    title: "Etalase Open PO Kampus | Kuliner, Jastip & Merchandise Mahasiswa",
    description:
      "Etalase Open Pre-Order (PO) mahasiswa lintas kampus. Pesan makanan, minuman, merchandise, dan jastip langsung dari sesama mahasiswa dengan titik pickup yang disepakati.",
    alternates: { canonical: "/open-po" },
    openGraph: {
      title: "Etalase Open PO Kampus — Kuliner, Jastip & Merchandise",
      description: "Pesan batch kuliner dan jastip mahasiswa. Kuota transparan dan titik pickup disepakati bersama.",
      url: "/open-po",
      siteName: "Kampus Kita",
      locale: "id_ID",
      type: "website",
      images: [{ url: defaultOg, width: 1200, height: 630, alt: "Etalase Open PO Kampus" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Etalase Open PO Mahasiswa",
      description: "Pesan batch kuliner dan jastip mahasiswa lintas kampus. Kuota transparan dan titik pickup disepakati bersama.",
      images: [defaultOg],
    },
  };
}

export default async function OpenPoPage({ searchParams }) {
  const sp = await searchParams;
  const initialPoId =
    typeof sp?.batch === "string"
      ? sp.batch
      : typeof sp?.po === "string"
        ? sp.po
        : null;
  let batches = [];
  let initialError = "";
  try {
    batches = await fetchOpenPoBatches();
  } catch {
    initialError = "Open PO belum tersedia karena database baru belum disiapkan.";
  }

  return (
    <OpenPoClient
      initialBatches={batches || []}
      isAuthenticated={!!await getSellerSessionAsync()}
      initialError={initialError}
      initialPoId={initialPoId}
    />
  );
}
