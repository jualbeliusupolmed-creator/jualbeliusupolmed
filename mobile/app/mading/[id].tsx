import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { BASE_URL, apiFetch, resolveImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { THEME, formatRupiah } from "@/theme";

interface MadingPostDetail {
  id: string;
  type: string;
  sender_name?: string | null;
  faculty?: string | null;
  title?: string | null;
  content: string;
  image_url?: string | null;
  likes_count?: number;
  comments_count?: number;
  views_count?: number;
  shares_count?: number;
  created_at?: string | null;
  listings?: {
    id: string;
    title: string;
    price: number;
    image_url?: string | null;
    campus?: string | null;
  } | null;
}

interface MadingComment {
  id: string;
  sender_name?: string | null;
  faculty?: string | null;
  content: string;
  created_at?: string | null;
  is_op?: boolean;
}

const MADING_USER_ID_KEY = "mading_user_id";
const MADING_LIKED_POSTS_KEY = "mading_liked_posts";

export default function MadingDetailScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ id?: string }>();
  const postId = Array.isArray(params.id) ? params.id[0] : params.id || "";

  const [post, setPost] = useState<MadingPostDetail | null>(null);
  const [comments, setComments] = useState<MadingComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [madingUserId, setMadingUserId] = useState("");
  const [liked, setLiked] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const loadPostAndComments = useCallback(async () => {
    if (!postId) {
      setError("ID postingan tidak ditemukan.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      let uid = await AsyncStorage.getItem(MADING_USER_ID_KEY);
      if (!uid) {
        uid = `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        await AsyncStorage.setItem(MADING_USER_ID_KEY, uid);
      }
      setMadingUserId(uid);

      const storedLikes = await AsyncStorage.getItem(MADING_LIKED_POSTS_KEY);
      const parsedLikes = storedLikes ? JSON.parse(storedLikes) : [];
      if (Array.isArray(parsedLikes)) {
        setLiked(parsedLikes.includes(postId));
      }

      const [postRes, commentsRes] = await Promise.all([
        apiFetch<{ post?: MadingPostDetail }>(`/api/mading?id=${encodeURIComponent(postId)}`),
        apiFetch<{ comments?: MadingComment[] }>(`/api/mading/${encodeURIComponent(postId)}/comments`),
      ]);
      if (!postRes?.post) {
        throw new Error("Postingan mading tidak ditemukan atau sudah dihapus.");
      }
      setPost(postRes.post);
      setComments(Array.isArray(commentsRes?.comments) ? commentsRes.comments : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Postingan gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    void loadPostAndComments();
  }, [loadPostAndComments]);

  const handleToggleLike = async () => {
    if (!post || !madingUserId || likeBusy) return;
    setLikeBusy(true);
    try {
      const res = await apiFetch<{ success?: boolean; liked?: boolean; likes_count?: number }>(
        `/api/mading/${encodeURIComponent(post.id)}/like`,
        {
          method: "POST",
          body: JSON.stringify({ user_identifier: madingUserId }),
        }
      );
      if (res?.success && typeof res.liked === "boolean") {
        setLiked(res.liked);
        setPost((prev) =>
          prev
            ? {
                ...prev,
                likes_count: typeof res.likes_count === "number" ? res.likes_count : prev.likes_count,
              }
            : prev
        );
        const storedLikes = await AsyncStorage.getItem(MADING_LIKED_POSTS_KEY);
        const list: string[] = storedLikes ? JSON.parse(storedLikes) : [];
        const updated = res.liked
          ? Array.from(new Set([...(Array.isArray(list) ? list : []), post.id]))
          : (Array.isArray(list) ? list : []).filter((item) => item !== post.id);
        await AsyncStorage.setItem(MADING_LIKED_POSTS_KEY, JSON.stringify(updated));
      }
    } catch (err) {
      Alert.alert("Gagal menyukai postingan", err instanceof Error ? err.message : "Coba lagi.");
    } finally {
      setLikeBusy(false);
    }
  };

  const handleSubmitComment = async () => {
    if (!post) return;
    if (!user.loggedIn) {
      Alert.alert("Masuk diperlukan", "Silakan masuk untuk menulis komentar.", [
        { text: "Nanti", style: "cancel" },
        { text: "Masuk", onPress: () => router.push("/akun") },
      ]);
      return;
    }
    const content = commentText.trim();
    if (content.length < 2) {
      Alert.alert("Komentar terlalu pendek", "Tulis minimal 2 karakter.");
      return;
    }
    setCommentSubmitting(true);
    try {
      const res = await apiFetch<{ success?: boolean; comment?: MadingComment }>(
        `/api/mading/${encodeURIComponent(post.id)}/comments`,
        {
          method: "POST",
          body: JSON.stringify({ content, faculty: "Umum" }),
        }
      );
      if (res?.success && res.comment) {
        setComments((prev) => [...prev, res.comment!]);
        setCommentText("");
        setPost((prev) =>
          prev ? { ...prev, comments_count: (prev.comments_count || 0) + 1 } : prev
        );
      }
    } catch (err) {
      Alert.alert("Gagal kirim komentar", err instanceof Error ? err.message : "Coba lagi.");
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleShare = () => {
    if (!post) return;
    void Share.share({
      message: `${post.title || "Postingan Mading Kampus Kita"}\n\n${post.content.slice(0, 140)}${post.content.length > 140 ? "..." : ""}\n${BASE_URL}/mading/${post.id}`,
    });
  };

  const handleReport = () => {
    if (!post || !madingUserId) return;
    Alert.alert("Laporkan postingan?", "Postingan yang melanggar aturan komunitas akan ditinjau.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Laporkan",
        style: "destructive",
        onPress: async () => {
          try {
            const res = await apiFetch<{ pesan?: string }>(
              `/api/mading/${encodeURIComponent(post.id)}/report`,
              {
                method: "POST",
                body: JSON.stringify({ user_identifier: madingUserId }),
              }
            );
            Alert.alert("Laporan dikirim", res?.pesan || "Terima kasih telah membantu moderasi komunitas.");
          } catch (err) {
            Alert.alert("Gagal melapor", err instanceof Error ? err.message : "Coba lagi.");
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={THEME.emerald} />
      </View>
    );
  }

  if (error || !post) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || "Postingan tidak ditemukan."}</Text>
        <Pressable style={styles.retryBtn} onPress={() => void loadPostAndComments()}>
          <Text style={styles.retryBtnText}>Coba lagi</Text>
        </Pressable>
      </View>
    );
  }

  const imageUrl = resolveImageUrl(post.image_url);
  const linkedProductImg = resolveImageUrl(post.listings?.image_url);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.postCard}>
          <View style={styles.postHeader}>
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>{String(post.type || "menfess").toUpperCase()}</Text>
            </View>
            <Text style={styles.facultyText}>
              {post.sender_name || "Anonim"} · {post.faculty || "Kampus"}
            </Text>
          </View>

          {post.title ? <Text style={styles.postTitle}>{post.title}</Text> : null}
          <Text style={styles.postBody}>{post.content}</Text>

          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.postImage} contentFit="cover" />
          ) : null}

          {post.listings ? (
            <Pressable
              style={styles.linkedCard}
              onPress={() => router.push(`/produk/${encodeURIComponent(post.listings!.id)}` as Href)}
            >
              {linkedProductImg ? (
                <Image source={{ uri: linkedProductImg }} style={styles.linkedThumb} contentFit="cover" />
              ) : null}
              <View style={{ flex: 1 }}>
                <Text style={styles.linkedLabel}>Barang Tertaut</Text>
                <Text style={styles.linkedTitle} numberOfLines={1}>
                  {post.listings.title}
                </Text>
                <Text style={styles.linkedPrice}>{formatRupiah(post.listings.price)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={THEME.emerald} />
            </Pressable>
          ) : null}

          <View style={styles.actionsBar}>
            <Pressable style={styles.actionChip} onPress={() => void handleToggleLike()} disabled={likeBusy}>
              <Ionicons name={liked ? "heart" : "heart-outline"} size={18} color={liked ? THEME.rose600 : THEME.textMuted} />
              <Text style={[styles.actionText, liked && { color: THEME.rose600 }]}>
                {post.likes_count ?? 0}
              </Text>
            </Pressable>
            <View style={styles.actionChip}>
              <Ionicons name="chatbubble-outline" size={17} color={THEME.textMuted} />
              <Text style={styles.actionText}>{comments.length}</Text>
            </View>
            <Pressable style={styles.actionChip} onPress={handleShare}>
              <Ionicons name="share-social-outline" size={17} color={THEME.textMuted} />
              <Text style={styles.actionText}>Bagikan</Text>
            </Pressable>
            <Pressable style={styles.actionChip} onPress={handleReport}>
              <Ionicons name="flag-outline" size={16} color={THEME.textSubtle} />
              <Text style={styles.actionText}>Lapor</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.sectionHeading}>Komentar ({comments.length})</Text>
        {comments.length === 0 ? (
          <View style={styles.emptyComments}>
            <Text style={styles.subtleText}>Belum ada komentar. Jadilah yang pertama menanggapi!</Text>
          </View>
        ) : (
          comments.map((c) => (
            <View key={c.id} style={styles.commentCard}>
              <View style={styles.commentHeader}>
                <Text style={styles.commentAuthor}>{c.sender_name || "Mahasiswa"}</Text>
                {c.is_op ? (
                  <View style={styles.opBadge}>
                    <Text style={styles.opText}>OP</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.commentBody}>{c.content}</Text>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.composerBar}>
        <TextInput
          value={commentText}
          onChangeText={setCommentText}
          placeholder="Tulis balasan sopan..."
          placeholderTextColor={THEME.textSubtle}
          style={styles.commentInput}
        />
        <Pressable
          style={[styles.sendBtn, commentSubmitting && { opacity: 0.6 }]}
          disabled={commentSubmitting}
          onPress={() => void handleSubmitComment()}
        >
          {commentSubmitting ? (
            <ActivityIndicator size="small" color={THEME.textInverse} />
          ) : (
            <Ionicons name="send" size={18} color={THEME.textInverse} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  center: { flex: 1, backgroundColor: THEME.bgCanvas, justifyContent: "center", alignItems: "center", padding: 20, gap: 12 },
  scrollContent: { padding: 14, gap: 12, paddingBottom: 90 },
  postCard: {
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    padding: 16,
    gap: 10,
  },
  postHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  typeBadge: {
    backgroundColor: THEME.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  typeBadgeText: { fontSize: 10.5, fontWeight: "800", color: THEME.emerald },
  facultyText: { fontSize: 12, color: THEME.textSubtle, fontWeight: "600" },
  postTitle: { fontSize: 17, fontWeight: "800", color: THEME.textInk },
  postBody: { fontSize: 14.5, color: THEME.textInk, lineHeight: 22 },
  postImage: { width: "100%", height: 240, borderRadius: THEME.radius.md },
  linkedCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  linkedThumb: { width: 52, height: 52, borderRadius: THEME.radius.sm },
  linkedLabel: { fontSize: 10.5, fontWeight: "700", color: THEME.emerald },
  linkedTitle: { fontSize: 13.5, fontWeight: "700", color: THEME.textInk },
  linkedPrice: { fontSize: 12.5, fontWeight: "800", color: THEME.emerald },
  actionsBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: THEME.borderHairline,
  },
  actionChip: { flexDirection: "row", alignItems: "center", gap: 5 },
  actionText: { fontSize: 12.5, fontWeight: "700", color: THEME.textMuted },
  sectionHeading: { fontSize: 15, fontWeight: "800", color: THEME.textInk, marginTop: 4 },
  emptyComments: {
    padding: 16,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface1,
    alignItems: "center",
  },
  subtleText: { fontSize: 12.5, color: THEME.textSubtle },
  commentCard: {
    padding: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    gap: 4,
  },
  commentHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  commentAuthor: { fontSize: 12.5, fontWeight: "700", color: THEME.textInk },
  opBadge: {
    backgroundColor: THEME.emerald,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: THEME.radius.pill,
  },
  opText: { fontSize: 9.5, fontWeight: "800", color: THEME.textInverse },
  commentBody: { fontSize: 13.5, color: THEME.textMuted, lineHeight: 19 },
  composerBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  commentInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: THEME.radius.pill,
    paddingHorizontal: 14,
    backgroundColor: THEME.bgSurface1,
    color: THEME.textInk,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: { fontSize: 13.5, color: THEME.rose600, textAlign: "center" },
  retryBtn: {
    paddingHorizontal: 18,
    height: 40,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    justifyContent: "center",
  },
  retryBtnText: { color: THEME.textInverse, fontWeight: "700" },
});
