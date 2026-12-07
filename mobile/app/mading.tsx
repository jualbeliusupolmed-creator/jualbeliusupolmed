import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { apiFetch, resolveImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { THEME } from "@/theme";

interface MadingPost {
  id: string;
  type: string;
  sender_name?: string | null;
  faculty?: string | null;
  title: string;
  content: string;
  image_url?: string | null;
  likes_count?: number;
  comments_count?: number;
}

interface MadingComment {
  id: string;
  sender_name?: string | null;
  content: string;
  is_op?: boolean;
}

const MADING_USER_ID_KEY = "mading_user_id";
const MADING_LIKED_POSTS_KEY = "mading_liked_posts";

const TYPES = [
  { key: "all", label: "Semua" },
  { key: "menfess", label: "Menfess" },
  { key: "info", label: "Info Kampus" },
  { key: "organisasi", label: "Organisasi" },
] as const;

const POST_TYPES = [
  { key: "menfess", label: "Menfess" },
  { key: "info", label: "Info Kampus" },
] as const;

export default function MadingScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [selectedType, setSelectedType] = useState<string>("all");
  const [composerVisible, setComposerVisible] = useState(false);
  const [posting, setPosting] = useState(false);
  const [draftType, setDraftType] = useState<"menfess" | "info">("menfess");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [madingUserId, setMadingUserId] = useState("");
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [engagementError, setEngagementError] = useState("");
  const [engagementActionId, setEngagementActionId] = useState("");
  const [activeCommentPost, setActiveCommentPost] = useState<MadingPost | null>(null);
  const [comments, setComments] = useState<MadingComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState("");
  const [commentDraft, setCommentDraft] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [posts, setPosts] = useState<MadingPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadErrorMode, setLoadErrorMode] = useState<"initial" | "refresh" | "more">(
    "initial"
  );
  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);
  const loadingMoreRef = useRef(false);
  const requestGenerationRef = useRef(0);

  useEffect(() => {
    let active = true;
    const loadEngagementIdentity = async () => {
      try {
        let identifier = await AsyncStorage.getItem(MADING_USER_ID_KEY);
        if (!identifier) {
          identifier = `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
          await AsyncStorage.setItem(MADING_USER_ID_KEY, identifier);
        }
        const storedLikes = await AsyncStorage.getItem(MADING_LIKED_POSTS_KEY);
        const parsedLikes = storedLikes ? JSON.parse(storedLikes) : [];
        if (!Array.isArray(parsedLikes) || !parsedLikes.every((id) => typeof id === "string")) {
          throw new Error("Status interaksi Mading tersimpan tidak valid.");
        }
        if (active) {
          setMadingUserId(identifier);
          setLikedPostIds(parsedLikes);
          setEngagementError("");
        }
      } catch (error) {
        if (active) {
          setEngagementError(
            error instanceof Error
              ? error.message
              : "Identitas interaksi Mading tidak dapat dimuat."
          );
        }
      }
    };
    void loadEngagementIdentity();
    return () => {
      active = false;
    };
  }, []);

  const openComposer = () => {
    if (authLoading) return;
    if (!user.loggedIn) {
      Alert.alert("Masuk diperlukan", "Silakan masuk sebelum membuat postingan.", [
        { text: "Nanti", style: "cancel" },
        { text: "Masuk", onPress: () => router.push("/akun") },
      ]);
      return;
    }
    setComposerVisible(true);
  };

  const publishPost = async () => {
    const content = draftContent.trim();
    const title = draftTitle.trim();
    if (content.length < 5) {
      Alert.alert("Isi postingan belum cukup", "Tulis minimal 5 karakter.");
      return;
    }
    if (content.length > 1000) {
      Alert.alert("Isi postingan terlalu panjang", "Maksimal 1.000 karakter.");
      return;
    }
    if (title.length > 150) {
      Alert.alert("Judul terlalu panjang", "Maksimal 150 karakter.");
      return;
    }

    setPosting(true);
    try {
      await apiFetch("/api/mading", {
        method: "POST",
        body: JSON.stringify({
          type: draftType,
          title: title || undefined,
          content,
          faculty: "Umum",
        }),
      });
      setComposerVisible(false);
      setDraftTitle("");
      setDraftContent("");
      await loadPosts("refresh");
      Alert.alert("Postingan terkirim", "Mading telah menerima postinganmu.");
    } catch (error) {
      Alert.alert(
        "Gagal mengirim postingan",
        error instanceof Error ? error.message : "Coba lagi beberapa saat."
      );
    } finally {
      setPosting(false);
    }
  };

  const confirmPublish = () => {
    Alert.alert(
      "Publikasikan postingan?",
      "Postingan dapat diteruskan ke Instagram dan Status WhatsApp yang terhubung.",
      [
        { text: "Batal", style: "cancel" },
        { text: "Publikasikan", onPress: () => void publishPost() },
      ]
    );
  };

  const toggleLike = async (post: MadingPost) => {
    if (!madingUserId) {
      Alert.alert(
        "Interaksi belum siap",
        engagementError || "Coba muat ulang aplikasi sebelum menyukai postingan."
      );
      return;
    }
    if (engagementActionId) return;
    setEngagementActionId(post.id);
    try {
      const result = await apiFetch<{
        success?: boolean;
        liked?: boolean;
        likes_count?: number;
      }>(`/api/mading/${encodeURIComponent(post.id)}/like`, {
        method: "POST",
        body: JSON.stringify({ user_identifier: madingUserId }),
      });
      if (!result.success || typeof result.liked !== "boolean") {
        throw new Error("Respons like Mading tidak valid.");
      }
      const nextLikedIds = result.liked
        ? Array.from(new Set([...likedPostIds, post.id]))
        : likedPostIds.filter((id) => id !== post.id);
      setLikedPostIds(nextLikedIds);
      setPosts((previous) =>
        previous.map((item) =>
          item.id === post.id
            ? {
                ...item,
                likes_count:
                  typeof result.likes_count === "number"
                    ? result.likes_count
                    : item.likes_count,
              }
            : item
        )
      );
      try {
        await AsyncStorage.setItem(MADING_LIKED_POSTS_KEY, JSON.stringify(nextLikedIds));
      } catch {
        setEngagementError("Like tersimpan, tetapi statusnya tidak dapat disimpan di perangkat.");
        Alert.alert(
          "Like tersimpan",
          "Status like tidak dapat disimpan di perangkat. Interaksi berikutnya mungkin tidak tersinkron."
        );
      }
    } catch (error) {
      Alert.alert(
        "Gagal menyukai postingan",
        error instanceof Error ? error.message : "Coba lagi beberapa saat."
      );
    } finally {
      setEngagementActionId("");
    }
  };

  const loadComments = async (post: MadingPost) => {
    setCommentsLoading(true);
    setCommentsError("");
    try {
      const result = await apiFetch<{ comments?: MadingComment[] }>(
        `/api/mading/${encodeURIComponent(post.id)}/comments`
      );
      if (!Array.isArray(result.comments)) {
        throw new Error("Respons komentar Mading tidak valid.");
      }
      setComments(result.comments);
    } catch (error) {
      setComments([]);
      setCommentsError(
        error instanceof Error ? error.message : "Komentar gagal dimuat."
      );
    } finally {
      setCommentsLoading(false);
    }
  };

  const openComments = (post: MadingPost) => {
    setActiveCommentPost(post);
    setComments([]);
    setCommentDraft("");
    void loadComments(post);
  };

  const submitComment = async () => {
    if (!activeCommentPost) return;
    if (!user.loggedIn) {
      Alert.alert("Masuk diperlukan", "Silakan masuk untuk menulis komentar.", [
        { text: "Nanti", style: "cancel" },
        { text: "Masuk", onPress: () => router.push("/akun") },
      ]);
      return;
    }
    const content = commentDraft.trim();
    if (content.length < 2) {
      Alert.alert("Komentar belum cukup", "Tulis minimal 2 karakter.");
      return;
    }
    setCommentSubmitting(true);
    try {
      const result = await apiFetch<{
        success?: boolean;
        comment?: MadingComment;
      }>(`/api/mading/${encodeURIComponent(activeCommentPost.id)}/comments`, {
        method: "POST",
        body: JSON.stringify({ content, faculty: "Umum" }),
      });
      const newComment = result.comment;
      if (!result.success || !newComment) {
        throw new Error("Komentar tidak berhasil disimpan.");
      }
      setComments((previous) => [...previous, newComment]);
      setCommentDraft("");
      setPosts((previous) =>
        previous.map((item) =>
          item.id === activeCommentPost.id
            ? { ...item, comments_count: (item.comments_count || 0) + 1 }
            : item
        )
      );
    } catch (error) {
      Alert.alert(
        "Gagal mengirim komentar",
        error instanceof Error ? error.message : "Coba lagi beberapa saat."
      );
    } finally {
      setCommentSubmitting(false);
    }
  };

  const reportPost = (post: MadingPost) => {
    if (!madingUserId) {
      Alert.alert(
        "Interaksi belum siap",
        engagementError || "Coba muat ulang aplikasi sebelum melaporkan postingan."
      );
      return;
    }
    Alert.alert(
      "Laporkan postingan?",
      "Gunakan laporan hanya jika konten melanggar panduan komunitas.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Kirim laporan",
          style: "destructive",
          onPress: () => void sendReport(post),
        },
      ]
    );
  };

  const sendReport = async (post: MadingPost) => {
    try {
      const result = await apiFetch<{ success?: boolean; pesan?: string; disembunyikan?: boolean }>(
        `/api/mading/${encodeURIComponent(post.id)}/report`,
        {
          method: "POST",
          body: JSON.stringify({ user_identifier: madingUserId }),
        }
      );
      if (!result.success) throw new Error("Laporan tidak berhasil dikirim.");
      if (result.disembunyikan) {
        setPosts((previous) => previous.filter((item) => item.id !== post.id));
      }
      Alert.alert("Laporan diterima", result.pesan || "Terima kasih atas laporannya.");
    } catch (error) {
      Alert.alert(
        "Gagal melaporkan postingan",
        error instanceof Error ? error.message : "Coba lagi beberapa saat."
      );
    }
  };

  const loadPosts = useCallback(
    async (
      mode: "initial" | "refresh" | "more" = "initial",
      generation = requestGenerationRef.current
    ) => {
      if (mode === "more" && (loadingMoreRef.current || !hasMoreRef.current)) return;
      const append = mode === "more";
      const nextPage = append ? pageRef.current + 1 : 1;
      if (append) {
        loadingMoreRef.current = true;
        setLoadingMore(true);
      } else if (mode === "refresh") {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setLoadError("");
      try {
        const res = await apiFetch<{
          posts?: MadingPost[];
          page?: number;
          totalPages?: number;
        }>(
          `/api/mading?type=${encodeURIComponent(selectedType)}&page=${nextPage}&limit=20`
        );
        const loadedPosts = res?.posts;
        if (!Array.isArray(loadedPosts)) {
          throw new Error("Respons feed Mading tidak valid.");
        }
        if (generation !== requestGenerationRef.current) return;
        const loadedPage =
          typeof res.page === "number" && Number.isSafeInteger(res.page)
            ? res.page
            : nextPage;
        const moreAvailable =
          typeof res.totalPages === "number" && Number.isFinite(res.totalPages)
            ? loadedPage < res.totalPages
            : loadedPosts.length === 20;
        pageRef.current = loadedPage;
        hasMoreRef.current = moreAvailable;
        setHasMore(moreAvailable);
        setPosts((previous) => {
          if (!append) return loadedPosts;
          const knownIds = new Set(previous.map((post) => post.id));
          const uniquePosts = loadedPosts.filter((post) => {
            if (knownIds.has(post.id)) return false;
            knownIds.add(post.id);
            return true;
          });
          return [...previous, ...uniquePosts];
        });
      } catch (error) {
        if (generation === requestGenerationRef.current) {
          setLoadErrorMode(mode);
          setLoadError(
            error instanceof Error ? error.message : "Postingan Mading gagal dimuat."
          );
        }
      } finally {
        if (generation === requestGenerationRef.current) {
          if (append) {
            loadingMoreRef.current = false;
            setLoadingMore(false);
          } else {
            setLoading(false);
            setRefreshing(false);
          }
        }
      }
    },
    [selectedType]
  );

  useEffect(() => {
    requestGenerationRef.current += 1;
    const generation = requestGenerationRef.current;
    pageRef.current = 1;
    hasMoreRef.current = true;
    loadingMoreRef.current = false;
    setLoadingMore(false);
    setPosts([]);
    setHasMore(true);
    void loadPosts("initial", generation);
  }, [loadPosts]);

  return (
    <View style={styles.container}>
      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {TYPES.map((item) => {
            const active = selectedType === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setSelectedType(item.key)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.emerald} />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Pressable
              onPress={openComposer}
              style={styles.createPostButton}
              accessibilityRole="button"
              accessibilityLabel="Buat postingan Mading"
            >
              <Ionicons name="create-outline" size={18} color={THEME.textInverse} />
              <Text style={styles.createPostText}>Buat postingan</Text>
            </Pressable>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadPosts("refresh")}
              tintColor={THEME.emerald}
            />
          }
          ListEmptyComponent={
            loadError ? (
              <View style={styles.center} accessibilityRole="alert">
                <Text style={styles.emptyText}>{loadError}</Text>
                <Pressable
                  onPress={() => void loadPosts()}
                  accessibilityRole="button"
                >
                  <Text style={styles.retryText}>Coba lagi</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.center}>
                <Ionicons name="newspaper-outline" size={36} color={THEME.textSubtle} />
                <Text style={styles.emptyText}>Belum ada postingan mading.</Text>
              </View>
            )
          }
          ListFooterComponent={
            loadError && posts.length > 0 ? (
              <Pressable
                style={styles.loadMoreButton}
                onPress={() =>
                  void loadPosts(loadErrorMode === "more" ? "more" : "refresh")
                }
                accessibilityRole="button"
              >
                <Text style={styles.retryText}>Gagal memuat. Coba lagi</Text>
              </Pressable>
            ) : hasMore ? (
              <Pressable
                style={styles.loadMoreButton}
                disabled={loadingMore}
                onPress={() => void loadPosts("more")}
                accessibilityRole="button"
              >
                {loadingMore ? (
                  <ActivityIndicator color={THEME.emerald} />
                ) : (
                  <Text style={styles.retryText}>Muat postingan lainnya</Text>
                )}
              </Pressable>
            ) : null
          }
          onEndReached={() => void loadPosts("more")}
          onEndReachedThreshold={0.45}
          renderItem={({ item }) => {
            const img = resolveImageUrl(item.image_url);
            return (
              <View style={styles.card}>
                <View style={styles.badgeRow}>
                  <View style={styles.typeBadge}>
                    <Text style={styles.typeText}>{String(item.type || "info").toUpperCase()}</Text>
                  </View>
                  {item.faculty ? <Text style={styles.facultyText}>{item.faculty}</Text> : null}
                </View>

                <Pressable onPress={() => router.push(`/mading/${encodeURIComponent(item.id)}` as never)}>
                  {item.title ? <Text style={styles.cardTitle}>{item.title}</Text> : null}
                  <Text style={styles.cardContent}>{item.content}</Text>
                </Pressable>

                {img ? (
                  <Image source={{ uri: img }} style={styles.postImage} contentFit="cover" />
                ) : null}

                <View style={styles.metaRow}>
                  <Text style={styles.senderText}>
                    Oleh {item.sender_name || "Anonim Kampus"}
                  </Text>
                  <View style={styles.statsRow}>
                    <Pressable
                      onPress={() => void toggleLike(item)}
                      disabled={engagementActionId === item.id}
                      style={styles.engagementButton}
                      accessibilityRole="button"
                      accessibilityLabel={
                        likedPostIds.includes(item.id)
                          ? "Batalkan suka"
                          : "Sukai postingan"
                      }
                      accessibilityState={{
                        disabled: engagementActionId === item.id,
                        selected: likedPostIds.includes(item.id),
                      }}
                    >
                      <Ionicons
                        name={likedPostIds.includes(item.id) ? "heart" : "heart-outline"}
                        size={16}
                        color={
                          likedPostIds.includes(item.id) ? THEME.rose600 : THEME.textSubtle
                        }
                      />
                      <Text style={styles.statText}>{item.likes_count || 0}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => openComments(item)}
                      style={styles.engagementButton}
                      accessibilityRole="button"
                      accessibilityLabel={`Buka ${item.comments_count || 0} komentar`}
                    >
                      <Ionicons name="chatbubble-outline" size={15} color={THEME.textSubtle} />
                      <Text style={styles.statText}>{item.comments_count || 0}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => reportPost(item)}
                      style={styles.engagementButton}
                      accessibilityRole="button"
                      accessibilityLabel="Laporkan postingan"
                    >
                      <Ionicons name="flag-outline" size={15} color={THEME.textSubtle} />
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}
      <Modal
        visible={composerVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setComposerVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Posting ke Mading</Text>
              <Pressable
                onPress={() => setComposerVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Tutup form"
                hitSlop={8}
              >
                <Text style={styles.closeText}>Tutup</Text>
              </Pressable>
            </View>
            <Text style={styles.fieldLabel}>Jenis postingan</Text>
            <View style={styles.typeOptions}>
              {POST_TYPES.map((item) => {
                const active = draftType === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setDraftType(item.key)}
                    style={[styles.typeOption, active && styles.typeOptionActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.typeOptionText, active && styles.typeOptionTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.fieldLabel}>Judul (opsional)</Text>
            <TextInput
              value={draftTitle}
              onChangeText={setDraftTitle}
              maxLength={150}
              placeholder="Judul postingan"
              placeholderTextColor={THEME.textSubtle}
              style={styles.input}
              accessibilityLabel="Judul postingan, opsional"
            />
            <Text style={styles.fieldLabel}>Isi postingan</Text>
            <TextInput
              value={draftContent}
              onChangeText={setDraftContent}
              maxLength={1000}
              multiline
              textAlignVertical="top"
              placeholder="Tulis informasi untuk komunitas kampus"
              placeholderTextColor={THEME.textSubtle}
              style={[styles.input, styles.contentInput]}
              accessibilityLabel="Isi postingan"
            />
            <Pressable
              onPress={confirmPublish}
              disabled={posting}
              style={[styles.publishButton, posting && styles.buttonDisabled]}
              accessibilityRole="button"
              accessibilityState={{ disabled: posting }}
            >
              {posting ? (
                <ActivityIndicator color={THEME.textInverse} />
              ) : (
                <Text style={styles.publishText}>Lanjutkan publikasi</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        visible={activeCommentPost !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setActiveCommentPost(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.commentsModalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                Komentar
              </Text>
              <Pressable
                onPress={() => setActiveCommentPost(null)}
                accessibilityRole="button"
                accessibilityLabel="Tutup komentar"
                hitSlop={8}
              >
                <Text style={styles.closeText}>Tutup</Text>
              </Pressable>
            </View>
            {activeCommentPost ? (
              <Text style={styles.commentPostTitle} numberOfLines={2}>
                {activeCommentPost.title}
              </Text>
            ) : null}
            {commentsLoading ? (
              <ActivityIndicator color={THEME.emerald} />
            ) : commentsError ? (
              <View style={styles.commentsState}>
                <Text style={styles.emptyText} accessibilityRole="alert">
                  {commentsError}
                </Text>
                {activeCommentPost ? (
                  <Pressable
                    onPress={() => void loadComments(activeCommentPost)}
                    accessibilityRole="button"
                  >
                    <Text style={styles.retryText}>Coba lagi</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : comments.length ? (
              <ScrollView
                style={styles.commentsList}
                contentContainerStyle={styles.commentsContent}
              >
                {comments.map((comment) => (
                  <View key={comment.id} style={styles.commentItem}>
                    <Text style={styles.commentSender}>
                      {comment.sender_name || "Anonim"}
                      {comment.is_op ? " · Penulis" : ""}
                    </Text>
                    <Text style={styles.commentText}>{comment.content}</Text>
                  </View>
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.emptyText}>Belum ada komentar. Jadilah yang pertama.</Text>
            )}
            <Text style={styles.fieldLabel}>Tulis komentar</Text>
            <TextInput
              value={commentDraft}
              onChangeText={setCommentDraft}
              maxLength={500}
              multiline
              textAlignVertical="top"
              placeholder="Komentar minimal 2 karakter"
              placeholderTextColor={THEME.textSubtle}
              style={[styles.input, styles.commentInput]}
              accessibilityLabel="Tulis komentar"
            />
            <Pressable
              onPress={() => void submitComment()}
              disabled={commentSubmitting}
              style={[styles.publishButton, commentSubmitting && styles.buttonDisabled]}
              accessibilityRole="button"
              accessibilityState={{ disabled: commentSubmitting }}
            >
              {commentSubmitting ? (
                <ActivityIndicator color={THEME.textInverse} />
              ) : (
                <Text style={styles.publishText}>
                  {user.loggedIn ? "Kirim komentar" : "Masuk untuk berkomentar"}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  filterWrap: {
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  filterScroll: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgSurface1,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
  },
  pillActive: { backgroundColor: THEME.textInk, borderColor: THEME.textInk },
  pillText: { fontSize: 12, fontWeight: "600", color: THEME.textSubtle },
  pillTextActive: { color: THEME.textInverse },
  list: { padding: 12, gap: 10, flexGrow: 1 },
  createPostButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: THEME.emerald,
    borderRadius: THEME.radius.md,
    marginBottom: 10,
  },
  createPostText: { color: THEME.textInverse, fontSize: 13, fontWeight: "700" },
  card: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 14,
    gap: 8,
  },
  badgeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  typeBadge: {
    backgroundColor: THEME.emeraldLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radius.pill,
  },
  typeText: { color: THEME.emerald, fontSize: 10, fontWeight: "800" },
  facultyText: { fontSize: 11, color: THEME.textSubtle, fontWeight: "600" },
  cardTitle: { fontSize: 14.5, fontWeight: "700", color: THEME.textInk },
  cardContent: { fontSize: 13, color: THEME.textMuted, lineHeight: 19 },
  postImage: { width: "100%", height: 180, borderRadius: THEME.radius.md },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: THEME.borderHairline,
  },
  senderText: { fontSize: 11, color: THEME.textSubtle },
  statsRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  engagementButton: { minHeight: 32, flexDirection: "row", alignItems: "center", gap: 4 },
  statText: { fontSize: 11, color: THEME.textSubtle, marginRight: 6 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 8 },
  emptyText: { color: THEME.textSubtle, fontSize: 13 },
  retryText: { color: THEME.emerald, fontSize: 12, fontWeight: "700" },
  loadMoreButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  modalCard: {
    gap: 10,
    padding: 16,
    borderRadius: THEME.radius.card,
    backgroundColor: THEME.bgSurface1,
  },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  modalTitle: { color: THEME.textInk, fontSize: 17, fontWeight: "800" },
  closeText: { color: THEME.textSubtle, fontSize: 13, fontWeight: "700" },
  fieldLabel: { color: THEME.textMuted, fontSize: 12, fontWeight: "700" },
  typeOptions: { flexDirection: "row", gap: 8 },
  typeOption: {
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  typeOptionActive: { backgroundColor: THEME.textInk, borderColor: THEME.textInk },
  typeOptionText: { color: THEME.textSubtle, fontSize: 12, fontWeight: "600" },
  typeOptionTextActive: { color: THEME.textInverse },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
    paddingHorizontal: 12,
    backgroundColor: THEME.bgCanvas,
    color: THEME.textInk,
    fontSize: 14,
  },
  contentInput: { minHeight: 120, paddingTop: 10 },
  publishButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
  },
  publishText: { color: THEME.textInverse, fontSize: 13, fontWeight: "700" },
  buttonDisabled: { opacity: 0.6 },
  commentsModalCard: {
    maxHeight: "90%",
    gap: 10,
    padding: 16,
    borderRadius: THEME.radius.card,
    backgroundColor: THEME.bgSurface1,
  },
  commentPostTitle: { color: THEME.textSubtle, fontSize: 12, fontWeight: "600" },
  commentsState: { gap: 8, minHeight: 60, justifyContent: "center" },
  commentsList: { maxHeight: 300 },
  commentsContent: { gap: 10, paddingVertical: 4 },
  commentItem: { gap: 4, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: THEME.borderHairline },
  commentSender: { color: THEME.textMuted, fontSize: 11, fontWeight: "700" },
  commentText: { color: THEME.textInk, fontSize: 13, lineHeight: 19 },
  commentInput: { minHeight: 76, paddingTop: 10 },
});
