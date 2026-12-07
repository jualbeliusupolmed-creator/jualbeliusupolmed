import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch, resolveImageUrl } from "@/lib/api";
import { THEME, formatRupiah } from "@/theme";

interface JasaListing {
  id: string;
  listing_code?: string | null;
  title: string;
  price: number;
  image_url?: string | null;
  images?: string[] | null;
  campus?: string | null;
  seller_name?: string | null;
  category?: string | null;
  views?: number | null;
}

const SORTS = [
  { key: "bumped", label: "Relevan" },
  { key: "newest", label: "Terbaru" },
  { key: "views", label: "Populer" },
  { key: "price_asc", label: "Termurah" },
  { key: "price_desc", label: "Termahal" },
] as const;

export default function JasaScreen() {
  const router = useRouter();
  const [items, setItems] = useState<JasaListing[]>([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<(typeof SORTS)[number]["key"]>("bumped");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadJasa = useCallback(
    async (nextPage = 1, append = false, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        const params = new URLSearchParams({
          type: "jasa",
          page: String(nextPage),
          limit: "20",
          sort,
        });
        if (query.trim()) params.set("q", query.trim());
        const res = await apiFetch<{
          listings?: JasaListing[];
          hasMore?: boolean;
        }>(`/api/listings/browse?${params.toString()}`);

        const nextList = Array.isArray(res?.listings) ? res.listings : [];
        setItems((prev) => (append ? [...prev, ...nextList] : nextList));
        setHasMore(Boolean(res?.hasMore));
        setPage(nextPage);
      } catch {
        if (!append) setItems([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [query, sort]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadJasa(1, false, false);
    }, 220);
    return () => clearTimeout(timer);
  }, [loadJasa]);

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadJasa(1, false, true)}
            tintColor={THEME.emerald}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.heroCard}>
              <View style={styles.heroTop}>
                <View style={styles.heroIcon}>
                  <Ionicons name="briefcase" size={22} color={THEME.emerald} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroTitle}>Marketplace Jasa Mahasiswa</Text>
                  <Text style={styles.heroSub}>
                    Desain poster, editing video, les privat, jasa IT, dan layanan mahasiswa terpercaya.
                  </Text>
                </View>
              </View>
              <View style={styles.ctaRow}>
                <Pressable
                  style={styles.primaryCta}
                  onPress={() => router.push("/jual?type=jasa&category=Jasa")}
                >
                  <Ionicons name="add" size={16} color={THEME.textInverse} />
                  <Text style={styles.primaryCtaText}>Tawarkan Jasa</Text>
                </Pressable>
                <Pressable style={styles.secondaryCta} onPress={() => router.push("/dicari")}>
                  <Text style={styles.secondaryCtaText}>Cari Jasa (WTB)</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.searchBar}>
              <Ionicons name="search" size={17} color={THEME.textSubtle} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Cari jasa... desain, ketik, foto, les"
                placeholderTextColor={THEME.textSubtle}
                style={styles.searchInput}
                returnKeyType="search"
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {SORTS.map((s) => {
                const active = sort === s.key;
                return (
                  <Pressable
                    key={s.key}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setSort(s.key)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{s.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={THEME.emerald} />
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Ionicons name="briefcase-outline" size={38} color={THEME.emerald} />
              <Text style={styles.emptyTitle}>Belum ada jasa yang sesuai</Text>
              <Text style={styles.emptySub}>
                Jadilah yang pertama menawarkan keahlianmu kepada mahasiswa di kampusmu.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const thumb = resolveImageUrl(item.image_url || item.images?.[0]);
          const slug = item.listing_code || item.id;
          return (
            <Pressable
              style={styles.card}
              onPress={() => router.push(`/produk/${encodeURIComponent(slug)}`)}
            >
              {thumb ? (
                <Image source={{ uri: thumb }} style={styles.cardImg} contentFit="cover" />
              ) : (
                <View style={[styles.cardImg, styles.placeholder]}>
                  <Ionicons name="briefcase-outline" size={28} color={THEME.textSubtle} />
                </View>
              )}
              <View style={styles.cardBody}>
                {item.campus ? <Text style={styles.campusTag}>{item.campus}</Text> : null}
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.cardPrice}>{formatRupiah(item.price)}</Text>
                <Text style={styles.cardSeller} numberOfLines={1}>
                  {item.seller_name || "Penyedia Jasa"}
                </Text>
              </View>
            </Pressable>
          );
        }}
        ListFooterComponent={
          hasMore ? (
            <Pressable
              style={styles.loadMoreBtn}
              disabled={loadingMore}
              onPress={() => loadJasa(page + 1, true, false)}
            >
              {loadingMore ? (
                <ActivityIndicator color={THEME.emerald} />
              ) : (
                <Text style={styles.loadMoreText}>Muat Lebih Banyak</Text>
              )}
            </Pressable>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  listContent: { padding: 14, paddingBottom: 40, gap: 12 },
  gridRow: { gap: 10 },
  headerWrap: { gap: 12, marginBottom: 4 },
  heroCard: {
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    padding: 14,
    gap: 12,
  },
  heroTop: { flexDirection: "row", gap: 12, alignItems: "center" },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: THEME.emeraldSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: { fontSize: 16, fontWeight: "800", color: THEME.textInk },
  heroSub: { fontSize: 12, color: THEME.textSubtle, lineHeight: 17, marginTop: 2 },
  ctaRow: { flexDirection: "row", gap: 8 },
  primaryCta: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    height: 40,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
  },
  primaryCtaText: { color: THEME.textInverse, fontSize: 12.5, fontWeight: "700" },
  secondaryCta: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: 40,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  secondaryCtaText: { color: THEME.textInk, fontSize: 12.5, fontWeight: "700" },
  searchBar: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: THEME.textInk },
  chipRow: { gap: 8 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  chipActive: { backgroundColor: THEME.emerald, borderColor: THEME.emerald },
  chipText: { fontSize: 12, fontWeight: "600", color: THEME.textMuted },
  chipTextActive: { color: THEME.textInverse },
  center: { paddingVertical: 40, alignItems: "center" },
  emptyCard: {
    padding: 28,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: "800", color: THEME.textInk },
  emptySub: { fontSize: 12.5, color: THEME.textSubtle, textAlign: "center" },
  card: {
    flex: 1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    overflow: "hidden",
    marginBottom: 2,
  },
  cardImg: { width: "100%", aspectRatio: 1 },
  placeholder: { alignItems: "center", justifyContent: "center", backgroundColor: THEME.bgSurface2 },
  cardBody: { padding: 10, gap: 4 },
  campusTag: {
    alignSelf: "flex-start",
    fontSize: 10,
    fontWeight: "700",
    color: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: THEME.radius.pill,
  },
  cardTitle: { fontSize: 12.5, fontWeight: "700", color: THEME.textInk, lineHeight: 17 },
  cardPrice: { fontSize: 13.5, fontWeight: "800", color: THEME.emerald },
  cardSeller: { fontSize: 11, color: THEME.textSubtle },
  loadMoreBtn: {
    height: 42,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  loadMoreText: { fontSize: 13, fontWeight: "700", color: THEME.emerald },
});
