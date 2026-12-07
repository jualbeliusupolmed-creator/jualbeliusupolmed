import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { apiFetch, resolveImageUrl } from "@/lib/api";
import { THEME, formatRupiah } from "@/theme";

interface PublicStore {
  slug: string;
  name?: string | null;
  bio?: string | null;
  store_name?: string | null;
  tagline?: string | null;
  logo_url?: string | null;
  banner_url?: string | null;
  campus?: string | null;
  store_area?: string | null;
  store_hours?: string | null;
  store_instagram?: string | null;
  store_open?: boolean | null;
  store_announcement?: string | null;
  trusted_seller?: boolean | null;
  student_verified?: boolean | null;
}

interface StoreListing {
  id: string;
  listing_code?: string | null;
  title: string;
  price: number;
  image_url?: string | null;
  images?: string[] | null;
  campus?: string | null;
  condition?: string | null;
}

interface StoreRatingSummary {
  avg: number | null;
  count: number;
  reviews: Array<{
    id: string;
    rating: number;
    comment?: string | null;
    buyer_name?: string | null;
  }>;
}

export default function PublicStoreScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const [store, setStore] = useState<PublicStore | null>(null);
  const [listings, setListings] = useState<StoreListing[]>([]);
  const [ratingSummary, setRatingSummary] = useState<StoreRatingSummary>({
    avg: null,
    count: 0,
    reviews: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const storeSlug = String(slug || "").trim();
    if (!storeSlug) {
      setError("Slug toko tidak ditemukan.");
      setLoading(false);
      return;
    }

    let mounted = true;
    apiFetch<{
      store: PublicStore;
      listings: StoreListing[];
      ratingSummary: StoreRatingSummary;
    }>(`/api/toko/public?slug=${encodeURIComponent(storeSlug)}`)
      .then((res) => {
        if (!mounted) return;
        setStore(res.store);
        setListings(Array.isArray(res.listings) ? res.listings : []);
        if (res.ratingSummary) setRatingSummary(res.ratingSummary);
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : "Toko tidak ditemukan.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={THEME.emerald} />
        <Text style={styles.muted}>Memuat etalase toko...</Text>
      </View>
    );
  }

  if (error || !store) {
    return (
      <View style={styles.center}>
        <Image
          source={require("../../assets/img_empty_state_campus.jpg")}
          style={styles.emptyImg}
          contentFit="cover"
        />
        <Text style={styles.muted}>{error || "Toko tidak ditemukan."}</Text>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  const bannerUrl = resolveImageUrl(store.banner_url);
  const logoUrl = resolveImageUrl(store.logo_url);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        {bannerUrl ? (
          <Image source={{ uri: bannerUrl }} style={styles.bannerImg} contentFit="cover" />
        ) : (
          <Image
            source={require("../../assets/img_hero_campus_banner.jpg")}
            style={styles.bannerImg}
            contentFit="cover"
          />
        )}
        <View style={styles.profileRow}>
          <View style={styles.logoWrap}>
            {logoUrl ? (
              <Image source={{ uri: logoUrl }} style={styles.logoImg} contentFit="cover" />
            ) : (
              <Ionicons name="storefront" size={26} color={THEME.emerald} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.storeName}>{store.store_name || store.name || "Toko Kampus"}</Text>
              {store.trusted_seller || store.student_verified ? (
                <Ionicons name="checkmark-circle" size={16} color={THEME.emerald} />
              ) : null}
            </View>
            {store.tagline ? <Text style={styles.tagline}>{store.tagline}</Text> : null}
            <View style={styles.metaRow}>
              <View style={[styles.statusBadge, store.store_open === false && styles.statusClosed]}>
                <Text style={[styles.statusText, store.store_open === false && styles.statusClosedText]}>
                  {store.store_open === false ? "Sedang Tutup" : "Buka"}
                </Text>
              </View>
              {store.campus ? <Text style={styles.metaText}>{store.campus}</Text> : null}
              {ratingSummary.avg !== null ? (
                <Text style={styles.metaText}>
                  ★ {ratingSummary.avg} ({ratingSummary.count})
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        {store.store_hours || store.store_area ? (
          <View style={styles.infoBox}>
            {store.store_area ? (
              <Text style={styles.infoLine}>Lokasi COD: {store.store_area}</Text>
            ) : null}
            {store.store_hours ? (
              <Text style={styles.infoLine}>Jam Operasional: {store.store_hours}</Text>
            ) : null}
          </View>
        ) : null}

        {store.store_announcement ? (
          <View style={styles.announcement}>
            <Ionicons name="megaphone-outline" size={16} color={THEME.emerald} />
            <Text style={styles.announcementText}>{store.store_announcement}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Etalase Produk ({listings.length})</Text>
      </View>

      {listings.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.muted}>Toko ini belum memiliki produk aktif saat ini.</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {listings.map((item) => {
            const img = resolveImageUrl(item.image_url || item.images?.[0]);
            const productSlug = item.listing_code || item.id;
            return (
              <Pressable
                key={item.id}
                style={styles.card}
                onPress={() => router.push(`/produk/${encodeURIComponent(productSlug)}`)}
              >
                {img ? (
                  <Image source={{ uri: img }} style={styles.cardImg} contentFit="cover" />
                ) : (
                  <View style={[styles.cardImg, styles.placeholder]}>
                    <Ionicons name="image-outline" size={26} color={THEME.textSubtle} />
                  </View>
                )}
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.cardPrice}>{formatRupiah(item.price)}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      {ratingSummary.reviews.length > 0 ? (
        <View style={styles.reviewCard}>
          <Text style={styles.sectionTitle}>Ulasan Pelanggan</Text>
          {ratingSummary.reviews.map((rev) => (
            <View key={rev.id} style={styles.reviewRow}>
              <View style={styles.reviewTop}>
                <Text style={styles.reviewAuthor}>{rev.buyer_name || "Mahasiswa"}</Text>
                <Text style={styles.reviewStars}>{"★".repeat(Math.max(1, Math.min(5, rev.rating)))}</Text>
              </View>
              {rev.comment ? <Text style={styles.reviewText}>{rev.comment}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 14, gap: 14, paddingBottom: 40 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  emptyImg: { width: 130, height: 130, borderRadius: 18 },
  muted: { fontSize: 13, color: THEME.textSubtle, textAlign: "center" },
  backBtn: {
    backgroundColor: THEME.emerald,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: THEME.radius.pill,
  },
  backBtnText: { color: THEME.textInverse, fontWeight: "700" },
  heroCard: {
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    overflow: "hidden",
  },
  bannerImg: { width: "100%", height: 120 },
  profileRow: { flexDirection: "row", gap: 12, padding: 14, alignItems: "center" },
  logoWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: THEME.emeraldSoft,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logoImg: { width: "100%", height: "100%" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  storeName: { fontSize: 17, fontWeight: "800", color: THEME.textInk },
  tagline: { fontSize: 12, color: THEME.textSubtle, marginTop: 2 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6, flexWrap: "wrap" },
  statusBadge: {
    backgroundColor: THEME.emeraldLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radius.pill,
  },
  statusClosed: { backgroundColor: THEME.rose100 },
  statusText: { fontSize: 10.5, fontWeight: "700", color: THEME.emerald },
  statusClosedText: { color: THEME.rose600 },
  metaText: { fontSize: 11.5, fontWeight: "600", color: THEME.textMuted },
  infoBox: {
    paddingHorizontal: 14,
    paddingBottom: 12,
    gap: 3,
  },
  infoLine: { fontSize: 12, color: THEME.textMuted },
  announcement: {
    margin: 14,
    marginTop: 0,
    padding: 10,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emeraldSoft,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  announcementText: { flex: 1, fontSize: 12, color: THEME.emerald, fontWeight: "600" },
  sectionHeader: { paddingHorizontal: 2 },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: THEME.textInk },
  emptyBox: {
    padding: 24,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  card: {
    width: "48.3%",
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    overflow: "hidden",
  },
  cardImg: { width: "100%", aspectRatio: 1 },
  placeholder: { alignItems: "center", justifyContent: "center", backgroundColor: THEME.bgSurface2 },
  cardBody: { padding: 10, gap: 4 },
  cardTitle: { fontSize: 12.5, fontWeight: "600", color: THEME.textInk, lineHeight: 17 },
  cardPrice: { fontSize: 13.5, fontWeight: "800", color: THEME.emerald },
  reviewCard: {
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    padding: 14,
    gap: 8,
  },
  reviewRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: THEME.borderHairline,
    gap: 3,
  },
  reviewTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  reviewAuthor: { fontSize: 12.5, fontWeight: "700", color: THEME.textInk },
  reviewStars: { fontSize: 12, color: THEME.amber600 },
  reviewText: { fontSize: 12.5, color: THEME.textMuted },
});
