import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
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
import { SafeAreaView } from "react-native-safe-area-context";
import { TopNavbar } from "@/components/TopNavbar";
import { apiFetch, resolveImageUrl } from "@/lib/api";
import { THEME } from "@/theme";

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  image_url?: string | null;
  author?: string | null;
  excerpt?: string | null;
  content_markdown?: string | null;
  keywords?: string | null;
  views?: number | null;
  created_at?: string;
}

const PAGE_SIZE = 20;

function getArticleTags(article: BlogPost) {
  return String(article.keywords || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export default function BeritaScreen() {
  const router = useRouter();
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "popular">("newest");
  const [featuredIndex, setFeaturedIndex] = useState(0);

  const loadBlogs = useCallback(async (targetPage = 1, append = false, isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ blogs: BlogPost[]; total?: number }>(
        `/api/blog?page=${targetPage}&limit=${PAGE_SIZE}`
      );
      if (!Array.isArray(res?.blogs)) {
        throw new Error("Data berita dari server tidak valid.");
      }
      setBlogs((current) => {
        if (!append) return res.blogs;
        const knownIds = new Set(current.map((article) => article.id));
        return [...current, ...res.blogs.filter((article) => !knownIds.has(article.id))];
      });
      setPage(targetPage);
      setTotal(Number(res.total) || 0);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Berita belum dapat dimuat. Coba lagi.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadBlogs();
  }, [loadBlogs]);

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const article of blogs) {
      for (const tag of getArticleTags(article)) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return [...counts]
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0], "id"))
      .slice(0, 7)
      .map(([tag]) => tag);
  }, [blogs]);

  const filteredBlogs = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("id");
    const filtered = blogs.filter((article) => {
      const articleTags = getArticleTags(article);
      if (selectedTag && !articleTags.includes(selectedTag)) return false;
      if (!needle) return true;
      return [article.title, article.author, article.excerpt, article.content_markdown, article.keywords]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("id")
        .includes(needle);
    });
    return filtered.sort((left, right) =>
      sortBy === "popular"
        ? Number(right.views || 0) - Number(left.views || 0)
        : new Date(right.created_at || 0).getTime() - new Date(left.created_at || 0).getTime()
    );
  }, [blogs, query, selectedTag, sortBy]);

  const carouselArticles = filteredBlogs.slice(0, 3);
  const activeFeaturedIndex = featuredIndex % Math.max(carouselArticles.length, 1);
  const featuredArticle = carouselArticles[activeFeaturedIndex];
  const listArticles = filteredBlogs.slice(Math.min(carouselArticles.length, 3));
  const popularArticles = [...blogs]
    .filter((article) => Number(article.views) > 0)
    .sort((left, right) => Number(right.views) - Number(left.views))
    .slice(0, 3);
  const hasMore = blogs.length < total;

  const openArticle = (article: BlogPost) => {
    router.push({
      pathname: "/berita/[slug]",
      params: { slug: article.slug, payload: JSON.stringify(article) },
    });
  };

  const loadMore = () => {
    if (!loading && hasMore) void loadBlogs(page + 1, true);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <TopNavbar title="Berita Kampus" subtitle="Informasi dan kabar terbaru seputar kampus" />

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.emerald} />
        </View>
      ) : (
        <FlatList
          data={listArticles}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadBlogs(1, false, true)}
              tintColor={THEME.emerald}
            />
          }
          ListHeaderComponent={
            <View style={styles.headerContent}>
              <View style={styles.pageIntro}>
                <Text style={styles.pageTitle}>Berita Kampus Kita</Text>
                <Text style={styles.pageDescription}>
                  Informasi, kegiatan, prestasi, dan kabar terbaru seputar kampus.
                </Text>
              </View>
              <View style={styles.searchField}>
                <Ionicons name="search" size={18} color={THEME.textSubtle} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Judul, topik, atau penulis"
                  placeholderTextColor={THEME.textSubtle}
                  style={styles.searchInput}
                  accessibilityLabel="Cari berita"
                  returnKeyType="search"
                />
              </View>
              {tags.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                  accessibilityLabel="Kategori berita"
                >
                  {["", ...tags].map((tag) => {
                    const selected = selectedTag === tag;
                    return (
                      <Pressable
                        key={tag || "all"}
                        style={[styles.chip, selected && styles.chipSelected]}
                        onPress={() => setSelectedTag(tag)}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        accessibilityLabel={tag || "Semua kategori"}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{tag || "Semua"}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
              {error && (
                <View style={styles.errorCard} accessibilityRole="alert">
                  <Text style={styles.errorTitle}>Berita belum dapat dimuat</Text>
                  <Text style={styles.excerpt}>{error}</Text>
                  <Pressable
                    style={styles.actionButton}
                    onPress={() => loadBlogs(blogs.length ? page + 1 : 1, blogs.length > 0)}
                    accessibilityRole="button"
                    accessibilityLabel="Coba muat berita lagi"
                  >
                    <Text style={styles.actionButtonText}>Coba lagi</Text>
                  </Pressable>
                </View>
              )}
              {filteredBlogs.length === 0 && blogs.length > 0 && (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>Tidak ada berita yang cocok</Text>
                  <Text style={styles.excerpt}>Ubah kata pencarian atau pilih kategori lain.</Text>
                  <Pressable
                    style={styles.actionButton}
                    onPress={() => {
                      setQuery("");
                      setSelectedTag("");
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Hapus filter berita"
                  >
                    <Text style={styles.actionButtonText}>Hapus filter</Text>
                  </Pressable>
                </View>
              )}
              {featuredArticle && (
                <View style={styles.featureSection}>
                  <Pressable
                    style={styles.featureCard}
                    onPress={() => openArticle(featuredArticle)}
                    accessibilityRole="button"
                    accessibilityLabel={`Baca berita pilihan: ${featuredArticle.title}`}
                  >
                    {featuredArticle.image_url ? (
                      <Image
                        source={{ uri: resolveImageUrl(featuredArticle.image_url) || undefined }}
                        style={styles.featureCover}
                        contentFit="cover"
                        accessibilityLabel={featuredArticle.title}
                      />
                    ) : (
                      <View style={[styles.featureCover, styles.coverPlaceholder]}>
                        <Ionicons name="newspaper-outline" size={32} color={THEME.emerald} />
                      </View>
                    )}
                    <View style={styles.featureBody}>
                      {getArticleTags(featuredArticle)[0] && (
                        <Text style={styles.featureTag}>{getArticleTags(featuredArticle)[0]}</Text>
                      )}
                      <Text style={styles.featureTitle} numberOfLines={3}>
                        {featuredArticle.title}
                      </Text>
                      <Text style={styles.meta}>
                        {featuredArticle.author || "Redaksi Kampus Kita"}
                        {featuredArticle.views ? ` · ${featuredArticle.views} dibaca` : ""}
                      </Text>
                    </View>
                  </Pressable>
                  {carouselArticles.length > 1 && (
                    <View style={styles.carouselControls}>
                      <Pressable
                        style={styles.carouselButton}
                        onPress={() =>
                          setFeaturedIndex((index) => (index - 1 + carouselArticles.length) % carouselArticles.length)
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Berita pilihan sebelumnya"
                      >
                        <Ionicons name="chevron-back" size={18} color={THEME.textInk} />
                      </Pressable>
                      <Text style={styles.carouselPosition}>
                        {activeFeaturedIndex + 1} / {carouselArticles.length}
                      </Text>
                      <Pressable
                        style={styles.carouselButton}
                        onPress={() => setFeaturedIndex((index) => (index + 1) % carouselArticles.length)}
                        accessibilityRole="button"
                        accessibilityLabel="Berita pilihan berikutnya"
                      >
                        <Ionicons name="chevron-forward" size={18} color={THEME.textInk} />
                      </Pressable>
                    </View>
                  )}
                </View>
              )}
              <View style={styles.sectionHeading}>
                <View>
                  <Text style={styles.sectionTitle}>Berita terbaru</Text>
                  <Text style={styles.resultCount}>{filteredBlogs.length} artikel dimuat</Text>
                </View>
                <Pressable
                  style={styles.sortButton}
                  onPress={() => setSortBy((current) => (current === "newest" ? "popular" : "newest"))}
                  accessibilityRole="button"
                  accessibilityLabel={`Urutkan berita: ${sortBy === "newest" ? "Terbaru" : "Populer"}`}
                >
                  <Ionicons name="swap-vertical" size={14} color={THEME.emerald} />
                  <Text style={styles.sortText}>{sortBy === "newest" ? "Terbaru" : "Populer"}</Text>
                </Pressable>
              </View>
            </View>
          }
          ListEmptyComponent={
            filteredBlogs.length === 0 && blogs.length === 0 && !error ? (
              <View style={styles.emptyCard}>
                <Ionicons name="newspaper-outline" size={36} color={THEME.textSubtle} />
                <Text style={styles.emptyTitle}>Belum ada artikel terbit</Text>
                <Text style={styles.excerpt}>
                  Artikel akan muncul di sini setelah diterbitkan melalui Ruang Penulis.
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => {
            const img = resolveImageUrl(item.image_url);
            return (
              <Pressable
                style={styles.card}
                onPress={() => openArticle(item)}
                accessibilityRole="button"
                accessibilityLabel={`Baca ${item.title}`}
              >
                {img ? (
                  <Image
                    source={{ uri: img }}
                    style={styles.cover}
                    contentFit="cover"
                    accessibilityLabel={item.title}
                  />
                ) : null}
                <View style={styles.cardBody}>
                  <Text style={styles.title} numberOfLines={2}>
                    {item.title}
                  </Text>
                  {item.excerpt ? (
                    <Text style={styles.excerpt} numberOfLines={2}>
                      {item.excerpt}
                    </Text>
                  ) : null}
                  <Text style={styles.meta}>{item.author || "Redaksi Kampus Kita"}</Text>
                  {getArticleTags(item)[0] && <Text style={styles.tagMeta}>{getArticleTags(item)[0]}</Text>}
                </View>
              </Pressable>
            );
          }}
          ListFooterComponent={
            <View style={styles.footerContent}>
              {popularArticles.length > 0 && (
                <View style={styles.popularSection}>
                  <Text style={styles.sectionTitle}>Artikel populer</Text>
                  {popularArticles.map((article, index) => (
                    <Pressable
                      key={article.id}
                      style={styles.popularRow}
                      onPress={() => openArticle(article)}
                      accessibilityRole="button"
                      accessibilityLabel={`Baca artikel populer ${index + 1}: ${article.title}`}
                    >
                      <Text style={styles.popularRank}>{index + 1}</Text>
                      <View style={styles.popularCopy}>
                        <Text style={styles.popularTitle} numberOfLines={2}>
                          {article.title}
                        </Text>
                        <Text style={styles.meta}>{Number(article.views).toLocaleString("id-ID")} dibaca</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={16} color={THEME.textSubtle} />
                    </Pressable>
                  ))}
                </View>
              )}
              {hasMore && (
                <Pressable
                  style={[styles.actionButton, loading && styles.actionButtonDisabled]}
                  onPress={loadMore}
                  disabled={loading}
                  accessibilityRole="button"
                  accessibilityLabel="Muat berita berikutnya"
                >
                  <Text style={styles.actionButtonText}>{loading ? "Memuat..." : "Muat berita berikutnya"}</Text>
                </Pressable>
              )}
              {total > 0 && (
                <Text style={styles.resultCount}>
                  Menampilkan {blogs.length} dari {total} artikel
                </Text>
              )}
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F4FAF5" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { backgroundColor: "#F4FAF5", padding: 14, paddingBottom: 120, gap: 12, flexGrow: 1 },
  headerContent: { gap: 14, marginBottom: 8 },
  pageIntro: { gap: 5, paddingVertical: 5 },
  pageTitle: { fontSize: 23, fontWeight: "800", color: THEME.textInk, letterSpacing: -0.5 },
  pageDescription: { fontSize: 12.5, color: THEME.textSubtle, lineHeight: 18 },
  searchField: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  searchInput: { flex: 1, minHeight: 44, padding: 0, color: THEME.textInk, fontSize: 13 },
  chipRow: { alignItems: "center", gap: 7 },
  chip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  chipSelected: { borderColor: THEME.emerald, backgroundColor: THEME.emeraldLight },
  chipText: { fontSize: 11.5, fontWeight: "600", color: THEME.textSubtle },
  chipTextSelected: { color: THEME.emerald, fontWeight: "700" },
  errorCard: {
    gap: 8,
    padding: 14,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  errorTitle: { fontSize: 13.5, fontWeight: "700", color: THEME.textInk },
  featureSection: { gap: 8 },
  featureCard: {
    overflow: "hidden",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#E5EEE7",
    backgroundColor: "#FFFFFF",
    shadowColor: "#174A2D",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  featureCover: { width: "100%", height: 190, backgroundColor: THEME.bgSurface2 },
  coverPlaceholder: { alignItems: "center", justifyContent: "center" },
  featureBody: { padding: 14, gap: 6 },
  featureTag: { color: THEME.emerald, fontSize: 11, fontWeight: "700" },
  featureTitle: { color: THEME.textInk, fontSize: 17, fontWeight: "800", lineHeight: 23 },
  carouselControls: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16 },
  carouselButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  carouselPosition: { minWidth: 44, textAlign: "center", color: THEME.textSubtle, fontSize: 12 },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: THEME.textInk },
  resultCount: { fontSize: 11, color: THEME.textSubtle, marginTop: 2 },
  sortButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  sortText: { color: THEME.textInk, fontSize: 11, fontWeight: "600" },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5EEE7",
    overflow: "hidden",
    shadowColor: "#174A2D",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cover: { width: "100%", height: 165, backgroundColor: THEME.bgSurface2 },
  cardBody: { padding: 12, gap: 5 },
  title: { fontSize: 15, fontWeight: "700", color: THEME.textInk, lineHeight: 20 },
  excerpt: { fontSize: 12.5, color: THEME.textSubtle, lineHeight: 18 },
  meta: { fontSize: 11, fontWeight: "600", color: THEME.emerald, marginTop: 2 },
  tagMeta: { color: THEME.textSubtle, fontSize: 10.5, fontWeight: "600" },
  footerContent: { gap: 12, paddingTop: 8 },
  popularSection: { gap: 6 },
  popularRow: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  popularRank: { width: 28, color: THEME.emerald, fontSize: 18, fontWeight: "800" },
  popularCopy: { flex: 1, gap: 2 },
  popularTitle: { color: THEME.textInk, fontSize: 12.5, fontWeight: "600" },
  actionButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
  },
  actionButtonText: { color: THEME.textInverse, fontSize: 12, fontWeight: "700" },
  actionButtonDisabled: { opacity: 0.6 },
  emptyCard: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 28,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: { fontSize: 13.5, fontWeight: "600", color: THEME.textInk },
});
