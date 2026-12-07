import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import Markdown, { MarkdownIt } from "react-native-markdown-display";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiFetch, BASE_URL, resolveImageUrl } from "@/lib/api";
import { THEME } from "@/theme";

interface BlogArticle {
  id: string;
  title: string;
  slug: string;
  image_url?: string | null;
  author?: string | null;
  excerpt?: string | null;
  content_markdown?: string | null;
  keywords?: string | null;
  created_at?: string | null;
}

function articleTags(article: BlogArticle): string[] {
  return String(article.keywords || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function formatPublishedDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const markdownStyles = StyleSheet.create({
  body: { color: THEME.textMuted, fontSize: 15, lineHeight: 24 },
  paragraph: { marginTop: 0, marginBottom: 14 },
  heading1: { color: THEME.textInk, fontSize: 25, fontWeight: "700", lineHeight: 32, marginTop: 12, marginBottom: 8 },
  heading2: { color: THEME.textInk, fontSize: 21, fontWeight: "700", lineHeight: 28, marginTop: 12, marginBottom: 7 },
  heading3: { color: THEME.textInk, fontSize: 18, fontWeight: "700", lineHeight: 25, marginTop: 10, marginBottom: 6 },
  strong: { color: THEME.textInk, fontWeight: "700" },
  link: { color: THEME.emerald, textDecorationLine: "underline" },
  blockquote: {
    backgroundColor: THEME.bgSurface1,
    borderLeftColor: THEME.emerald,
    borderLeftWidth: 3,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bullet_list: { marginBottom: 12 },
  ordered_list: { marginBottom: 12 },
  code_inline: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.sm,
    color: THEME.textInk,
    fontFamily: "monospace",
    paddingHorizontal: 4,
  },
  fence: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.md,
    color: THEME.textInk,
    padding: 12,
  },
  image: {
    borderRadius: THEME.radius.md,
    height: 220,
    marginVertical: 8,
    width: "100%",
  },
});

const markdownParser = new MarkdownIt({
  html: false,
  linkify: false,
  typographer: true,
});

export default function BeritaDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ slug?: string; payload?: string }>();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const initialArticle = (() => {
    if (!params.payload || typeof params.payload !== "string") return null;
    try {
      return JSON.parse(params.payload) as BlogArticle;
    } catch {
      return null;
    }
  })();
  const [article, setArticle] = useState<BlogArticle | null>(initialArticle);
  const [recommendations, setRecommendations] = useState<BlogArticle[]>([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
  const [recommendationsError, setRecommendationsError] = useState("");
  const [loading, setLoading] = useState(!initialArticle);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const recommendationsRequest = useRef(0);

  const loadArticle = useCallback(async () => {
    if (!slug) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    if (!initialArticle) setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const response = await apiFetch<{ blog?: BlogArticle; blogs?: BlogArticle[] }>(
        `/api/blog?slug=${encodeURIComponent(slug)}`
      );
      if (response?.blog) {
        setArticle(response.blog);
        return;
      }
      const fromArray = Array.isArray(response?.blogs)
        ? response.blogs.find((item) => item.slug === slug)
        : null;
      if (fromArray) {
        setArticle(fromArray);
        return;
      }
      // Fallback scan up to 50 published blogs if server ignored ?slug=
      const listRes = await apiFetch<{ blogs?: BlogArticle[] }>("/api/blog?page=1&limit=50");
      const matched = Array.isArray(listRes?.blogs)
        ? listRes.blogs.find((item) => item.slug === slug)
        : null;
      if (matched) {
        setArticle(matched);
        return;
      }
      if (!initialArticle) {
        throw new Error("Artikel tidak ditemukan.");
      }
    } catch (loadError) {
      if (!initialArticle) {
        const message = loadError instanceof Error ? loadError.message : "Artikel belum dapat dimuat.";
        setNotFound(message.includes("tidak ditemukan"));
        setError(message);
        setArticle(null);
      }
    } finally {
      setLoading(false);
    }
  }, [initialArticle, slug]);

  useEffect(() => {
    void loadArticle();
  }, [loadArticle]);

  const loadRecommendations = useCallback(async (currentArticle: BlogArticle) => {
    const requestId = ++recommendationsRequest.current;
    setRecommendationsLoading(true);
    setRecommendationsError("");

    try {
      const response = await apiFetch<{ blogs?: BlogArticle[] }>("/api/blog?page=1&limit=20");
      if (!Array.isArray(response.blogs)) {
        throw new Error("Daftar artikel terkait tidak valid.");
      }

      const candidates = response.blogs.filter((item) => item.slug !== currentArticle.slug);
      const tags = new Set(articleTags(currentArticle).map((tag) => tag.toLocaleLowerCase("id")));
      const matching = candidates.filter((item) =>
        articleTags(item).some((tag) => tags.has(tag.toLocaleLowerCase("id")))
      );
      const nextRecommendations = (matching.length >= 3 ? matching : candidates).slice(0, 6);

      if (requestId === recommendationsRequest.current) {
        setRecommendations(nextRecommendations);
      }
    } catch (recommendationLoadError) {
      if (requestId === recommendationsRequest.current) {
        setRecommendationsError(
          recommendationLoadError instanceof Error
            ? recommendationLoadError.message
            : "Artikel terkait belum dapat dimuat."
        );
        setRecommendations([]);
      }
    } finally {
      if (requestId === recommendationsRequest.current) {
        setRecommendationsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (article) void loadRecommendations(article);
    return () => {
      recommendationsRequest.current += 1;
    };
  }, [article, loadRecommendations]);

  const handleLinkPress = useCallback((url: string) => {
    if (!/^https?:\/\//i.test(url)) {
      Alert.alert("Tautan tidak didukung", "Artikel hanya dapat membuka tautan web.");
      return false;
    }
    void Linking.openURL(url).catch(() => {
      Alert.alert("Tautan tidak dapat dibuka", "Periksa koneksi lalu coba lagi.");
    });
    return false;
  }, []);

  const shareArticle = useCallback(async () => {
    if (!article) return;
    const url = `${BASE_URL}/blog/${encodeURIComponent(article.slug)}`;
    try {
      await Share.share({
        title: article.title,
        message: `${article.title}\n${url}`,
        url,
      });
    } catch {
      Alert.alert("Artikel belum dapat dibagikan", "Coba bagikan lagi sebentar.");
    }
  }, [article]);

  if (loading) {
    return (
      <SafeAreaView style={styles.center} edges={["bottom"]}>
        <ActivityIndicator size="large" color={THEME.emerald} />
        <Text style={styles.stateText}>Memuat artikel…</Text>
      </SafeAreaView>
    );
  }

  if (error || notFound || !article) {
    return (
      <SafeAreaView style={styles.center} edges={["bottom"]}>
        <Ionicons name={notFound ? "newspaper-outline" : "cloud-offline-outline"} size={34} color={THEME.textSubtle} />
        <Text style={styles.stateTitle}>{notFound ? "Artikel tidak ditemukan" : "Artikel belum dapat dimuat"}</Text>
        <Text style={styles.stateText}>{notFound ? "Artikel ini mungkin sudah tidak diterbitkan." : error}</Text>
        {!notFound && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Coba muat artikel lagi"
            onPress={() => void loadArticle()}
            style={styles.retryButton}
          >
            <Text style={styles.retryLabel}>Coba lagi</Text>
          </Pressable>
        )}
      </SafeAreaView>
    );
  }

  const cover = resolveImageUrl(article.image_url);
  const content = String(article.content_markdown || article.excerpt || "").trim();
  const publishedDate = formatPublishedDate(article.created_at);

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        accessibilityLabel={`Artikel: ${article.title}`}
      >
        {cover ? (
          <Image
            source={{ uri: cover }}
            style={styles.cover}
            contentFit="cover"
            accessibilityLabel={`Sampul artikel ${article.title}`}
          />
        ) : null}
        <View style={styles.body}>
          <Text style={styles.title}>{article.title}</Text>
          <Text style={styles.meta}>
            {[article.author || "Redaksi Kampus Kita", publishedDate].filter(Boolean).join(" · ")}
          </Text>
          <Pressable
            style={styles.shareButton}
            onPress={() => void shareArticle()}
            accessibilityRole="button"
            accessibilityLabel="Bagikan artikel"
          >
            <Ionicons name="share-outline" size={18} color={THEME.emerald} />
            <Text style={styles.shareLabel}>Bagikan artikel</Text>
          </Pressable>
          {content ? (
            <Markdown markdownit={markdownParser} onLinkPress={handleLinkPress} style={markdownStyles}>
              {content}
            </Markdown>
          ) : (
            <Text style={styles.emptyText}>Isi artikel belum tersedia.</Text>
          )}
        </View>
        <View style={styles.recommendationSection}>
          <Text style={styles.recommendationHeading}>Artikel terkait</Text>
          {recommendationsLoading ? (
            <View style={styles.recommendationState}>
              <ActivityIndicator size="small" color={THEME.emerald} />
              <Text style={styles.recommendationStateText}>Memuat artikel terkait</Text>
            </View>
          ) : recommendationsError ? (
            <View style={styles.recommendationState}>
              <Text style={styles.recommendationStateText}>Artikel terkait belum dapat dimuat.</Text>
              <Pressable
                onPress={() => void loadRecommendations(article)}
                accessibilityRole="button"
                accessibilityLabel="Coba muat artikel terkait lagi"
              >
                <Text style={styles.recommendationRetry}>Coba lagi</Text>
              </Pressable>
            </View>
          ) : recommendations.length ? (
            recommendations.map((item) => {
              const imageUrl = resolveImageUrl(item.image_url);
              return (
                <Pressable
                  key={item.id}
                  style={styles.recommendationItem}
                  onPress={() =>
                    router.push({
                      pathname: "/berita/[slug]",
                      params: { slug: item.slug, payload: JSON.stringify(item) },
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Buka artikel ${item.title}`}
                >
                  {imageUrl ? (
                    <Image source={{ uri: imageUrl }} style={styles.recommendationImage} contentFit="cover" />
                  ) : (
                    <View style={[styles.recommendationImage, styles.imagePlaceholder]}>
                      <Ionicons name="newspaper-outline" size={20} color={THEME.textSubtle} />
                    </View>
                  )}
                  <View style={styles.recommendationCopy}>
                    <Text style={styles.recommendationTitle} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <Text style={styles.recommendationMeta} numberOfLines={1}>
                      {item.author || "Redaksi Kampus Kita"}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={17} color={THEME.textSubtle} />
                </Pressable>
              );
            })
          ) : (
            <Text style={styles.recommendationStateText}>Belum ada artikel lain untuk ditampilkan.</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.bgCanvas },
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { paddingBottom: 40 },
  cover: { width: "100%", height: 220, backgroundColor: THEME.bgSurface1 },
  body: { padding: 20, gap: 12 },
  shareButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emeraldSoft,
  },
  shareLabel: { color: THEME.emerald, fontSize: 13, fontWeight: "700" },
  title: {
    color: THEME.textInk,
    fontSize: 26,
    fontWeight: "700",
    lineHeight: 34,
  },
  meta: { color: THEME.emerald, fontSize: 13, fontWeight: "600" },
  emptyText: { color: THEME.textMuted, fontSize: 15, lineHeight: 24 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  stateTitle: {
    color: THEME.textInk,
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  stateText: {
    color: THEME.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  retryButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    backgroundColor: THEME.emerald,
    borderRadius: THEME.radius.md,
    marginTop: 4,
  },
  retryLabel: { color: THEME.textInverse, fontSize: 14, fontWeight: "700" },
  recommendationSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: THEME.borderHairline,
  },
  recommendationHeading: {
    color: THEME.textInk,
    fontSize: 18,
    fontWeight: "700",
  },
  recommendationState: {
    minHeight: 64,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface1,
  },
  recommendationStateText: {
    color: THEME.textSubtle,
    fontSize: 13,
    textAlign: "center",
  },
  recommendationRetry: { color: THEME.emerald, fontSize: 13, fontWeight: "700" },
  recommendationItem: {
    minHeight: 78,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface1,
  },
  recommendationImage: {
    width: 58,
    height: 58,
    borderRadius: THEME.radius.sm,
    backgroundColor: THEME.bgSurface2,
  },
  imagePlaceholder: { alignItems: "center", justifyContent: "center" },
  recommendationCopy: { flex: 1, gap: 4 },
  recommendationTitle: {
    color: THEME.textInk,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18,
  },
  recommendationMeta: { color: THEME.textSubtle, fontSize: 11 },
});
