import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import {
  Alert,
  ActivityIndicator,
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch, uploadWebpImage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { THEME } from "@/theme";

interface ChatThread {
  id: string;
  type: string;
  status: string;
  user1_id: string;
  user1_alias?: string | null;
  user1_faculty?: string | null;
  user2_id: string;
  user2_alias?: string | null;
  user2_faculty?: string | null;
  updated_at?: string;
  listings?: { title?: string | null } | null;
}

interface ChatMessage {
  id: string;
  sender_id: string;
  sender_alias?: string | null;
  message: string;
  created_at?: string;
}

interface ActiveChat {
  room: ChatThread;
  messages: ChatMessage[];
  myId: string;
}

function partnerName(room: ChatThread, myId: string): string {
  return (
    (room.user1_id === myId ? room.user2_alias : room.user1_alias) ||
    "Anak Kampus"
  );
}

function relativeTime(value?: string): string {
  if (!value) return "";
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return "baru saja";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m lalu`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}j lalu`;
  return `${Math.floor(seconds / 86400)}h lalu`;
}

function messageText(message: string): { text: string; imageUri: string | null } {
  const imageMatch = message.match(/\[img\](.*?)\[\/img\]/s);
  const imageUri = imageMatch?.[1].trim() || "";
  if (!imageMatch || !/^https?:\/\/\S+$/i.test(imageUri)) {
    return { text: message, imageUri: null };
  }
  return {
    text: message.replace(imageMatch[0], "").trim(),
    imageUri,
  };
}

export default function ChatScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams<{ room?: string }>();
  const linkedRoomId =
    typeof searchParams.room === "string" ? searchParams.room : null;
  const { user, loading: authLoading } = useAuth();
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState("");
  const [myId, setMyId] = useState<string | null>(user.wa);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [activeChat, setActiveChat] = useState<ActiveChat | null>(null);
  const [roomLoading, setRoomLoading] = useState(false);
  const [roomRefreshing, setRoomRefreshing] = useState(false);
  const [roomError, setRoomError] = useState("");
  const [message, setMessage] = useState("");
  const [sendError, setSendError] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const activeRoomIdRef = useRef<string | null>(null);
  const roomRequestRef = useRef(0);

  const loadThreads = useCallback(
    async (isRefresh = false) => {
      if (!user.loggedIn) {
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setListError("");
      try {
        const result = await apiFetch<{
          ok?: boolean;
          rooms?: ChatThread[];
          myWa?: string;
        }>("/api/chat/marketplace/inbox");
        if (!result.ok || !Array.isArray(result.rooms)) {
          throw new Error("Kotak masuk belum dapat dimuat.");
        }
        setThreads(result.rooms);
        setMyId(result.myWa || user.wa);
      } catch (error) {
        setListError(
          error instanceof Error ? error.message : "Kotak masuk gagal dimuat."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user.loggedIn, user.wa]
  );

  const loadRoom = useCallback(
    async (
      roomId: string,
      mode: "initial" | "refresh" | "silent" = "initial"
    ) => {
      const requestId = ++roomRequestRef.current;
      if (mode === "refresh") setRoomRefreshing(true);
      else if (mode === "initial") setRoomLoading(true);
      setRoomError("");
      try {
        const result = await apiFetch<{
          room?: ChatThread;
          messages?: ChatMessage[];
          myId?: string;
        }>(`/api/chat/room/${encodeURIComponent(roomId)}`);
        if (
          !result.room ||
          !Array.isArray(result.messages) ||
          typeof result.myId !== "string"
        ) {
          throw new Error("Detail obrolan belum dapat dimuat.");
        }
        if (
          requestId !== roomRequestRef.current ||
          activeRoomIdRef.current !== roomId
        ) {
          return;
        }
        setActiveChat({
          room: result.room,
          messages: result.messages,
          myId: result.myId,
        });
      } catch (error) {
        if (
          requestId === roomRequestRef.current &&
          activeRoomIdRef.current === roomId
        ) {
          setRoomError(
            error instanceof Error ? error.message : "Pesan obrolan gagal dimuat."
          );
        }
      } finally {
        if (
          requestId === roomRequestRef.current &&
          activeRoomIdRef.current === roomId
        ) {
          if (mode === "refresh") setRoomRefreshing(false);
          else if (mode === "initial") setRoomLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!authLoading) void loadThreads();
  }, [authLoading, loadThreads]);

  useEffect(() => {
    if (!activeRoomId || activeChat?.room.status !== "active") return;
    const interval = setInterval(() => {
      if (AppState.currentState === "active") void loadRoom(activeRoomId, "silent");
    }, 15_000);
    return () => clearInterval(interval);
  }, [activeRoomId, activeChat?.room.status, loadRoom]);

  const openRoom = useCallback(
    (roomId: string) => {
      activeRoomIdRef.current = roomId;
      roomRequestRef.current += 1;
      setActiveRoomId(roomId);
      setActiveChat(null);
      setRoomError("");
      setMessage("");
      void loadRoom(roomId);
    },
    [loadRoom]
  );

  useEffect(() => {
    if (linkedRoomId && linkedRoomId !== activeRoomIdRef.current) {
      openRoom(linkedRoomId);
    }
  }, [linkedRoomId, openRoom]);

  const closeRoomView = useCallback(() => {
    activeRoomIdRef.current = null;
    roomRequestRef.current += 1;
    setActiveRoomId(null);
    setActiveChat(null);
    setRoomError("");
    setSendError("");
    if (linkedRoomId) router.replace("/chat");
  }, [linkedRoomId, router]);

  const sendMessage = useCallback(async (content?: string) => {
    const text = (content ?? message).trim();
    const roomId = activeRoomId;
    if (!text || !roomId || sending || activeChat?.room.status !== "active") {
      return;
    }

    setSending(true);
    setSendError("");
    try {
      await apiFetch(`/api/chat/room/${encodeURIComponent(roomId)}`, {
        method: "POST",
        body: JSON.stringify({ message: text }),
      });
      if (content === undefined) setMessage("");
      await loadRoom(roomId, "silent");
    } catch (error) {
      setSendError(
        error instanceof Error ? error.message : "Pesan gagal dikirim."
      );
    } finally {
      setSending(false);
    }
  }, [activeChat?.room.status, activeRoomId, loadRoom, message, sending]);

  const sendImage = useCallback(async () => {
    if (!activeRoomId || uploadingImage || sending || activeChat?.room.status !== "active") {
      return;
    }

    setUploadingImage(true);
    setSendError("");
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setSendError("Izinkan akses galeri untuk memilih foto.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.9,
      });
      const sourceUri = result.canceled ? null : result.assets[0]?.uri;
      if (!sourceUri) return;

      const compressed = await ImageManipulator.manipulateAsync(
        sourceUri,
        [{ resize: { width: 1600 } }],
        { compress: 0.82, format: ImageManipulator.SaveFormat.WEBP }
      );
      const imageUrl = await uploadWebpImage(compressed.uri);
      await sendMessage(`[img]${imageUrl}[/img]`);
    } catch (error) {
      setSendError(
        error instanceof Error ? error.message : "Foto gagal diunggah atau dikirim."
      );
    } finally {
      setUploadingImage(false);
    }
  }, [activeChat?.room.status, activeRoomId, sendMessage, sending, uploadingImage]);

  const reportRoom = useCallback(() => {
    if (!activeRoomId || activeChat?.room.status !== "active") return;
    Alert.alert(
      "Laporkan percakapan?",
      "Laporan akan ditinjau untuk menjaga keamanan pengguna.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Laporkan",
          style: "destructive",
          onPress: async () => {
            try {
              const result = await apiFetch<{ pesan?: string }>(
                `/api/chat/room/${encodeURIComponent(activeRoomId)}/report`,
                { method: "POST" }
              );
              Alert.alert("Laporan diterima", result.pesan || "Terima kasih atas laporanmu.");
            } catch (error) {
              setRoomError(
                error instanceof Error ? error.message : "Laporan gagal dikirim."
              );
            }
          },
        },
      ]
    );
  }, [activeChat?.room.status, activeRoomId]);

  const leaveRoom = useCallback(async () => {
    if (!activeRoomId) return;
    try {
      await apiFetch(`/api/chat/room/${encodeURIComponent(activeRoomId)}`, {
        method: "DELETE",
      });
      closeRoomView();
      await loadThreads(true);
    } catch (error) {
      setRoomError(
        error instanceof Error ? error.message : "Obrolan gagal ditutup."
      );
    }
  }, [activeRoomId, closeRoomView, loadThreads]);

  const confirmLeaveRoom = useCallback(() => {
    Alert.alert(
      "Tutup obrolan?",
      "Obrolan akan diakhiri untuk kedua peserta.",
      [
        { text: "Batal", style: "cancel" },
        { text: "Tutup obrolan", style: "destructive", onPress: () => void leaveRoom() },
      ]
    );
  }, [leaveRoom]);

  if (authLoading || loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={THEME.emerald} />
      </View>
    );
  }

  if (!user.loggedIn) {
    return (
      <View style={styles.center}>
        <Ionicons name="chatbubbles-outline" size={40} color={THEME.textSubtle} />
        <Text style={styles.muted}>Masuk dulu untuk melihat obrolan marketplace.</Text>
        <Pressable
          style={styles.loginButton}
          onPress={() => router.push("/akun")}
          accessibilityRole="button"
        >
          <Text style={styles.loginButtonText}>Masuk ke Akun</Text>
        </Pressable>
      </View>
    );
  }

  if (activeRoomId) {
    const room = activeChat?.room;
    const partner = room && activeChat ? partnerName(room, activeChat.myId) : "Obrolan";
    const listingTitle =
      threads.find((thread) => thread.id === activeRoomId)?.listings?.title ||
      room?.listings?.title;

    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <View style={styles.roomHeader}>
          <Pressable
            style={styles.iconButton}
            onPress={closeRoomView}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke daftar obrolan"
          >
            <Ionicons name="chevron-back" size={23} color={THEME.textInk} />
          </Pressable>
          <View style={styles.roomHeading}>
            <Text style={styles.roomTitle} numberOfLines={1}>{partner}</Text>
            <Text style={styles.roomSubtitle} numberOfLines={1}>
              {listingTitle || (room?.type === "direct" ? "Obrolan personal mahasiswa" : "Marketplace")}
            </Text>
          </View>
          {room?.status === "active" ? (
            <Pressable
              style={styles.iconButton}
              onPress={reportRoom}
              accessibilityRole="button"
              accessibilityLabel="Laporkan percakapan"
            >
              <Ionicons name="flag-outline" size={20} color={THEME.rose600} />
            </Pressable>
          ) : null}
          <Pressable
            style={styles.iconButton}
            onPress={room?.status === "active" ? confirmLeaveRoom : closeRoomView}
            accessibilityRole="button"
            accessibilityLabel={room?.status === "active" ? "Tutup obrolan" : "Kembali ke daftar obrolan"}
          >
            <Ionicons
              name={room?.status === "active" ? "close-circle-outline" : "close"}
              size={22}
              color={room?.status === "active" ? THEME.rose600 : THEME.textSubtle}
            />
          </Pressable>
        </View>

        {roomError ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Text style={styles.errorText}>{roomError}</Text>
            <Pressable
              onPress={() => void loadRoom(activeRoomId, "refresh")}
              accessibilityRole="button"
            >
              <Text style={styles.retryText}>Coba lagi</Text>
            </Pressable>
          </View>
        ) : null}

        {roomLoading && !activeChat ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={THEME.emerald} />
          </View>
        ) : (
          <FlatList
            data={activeChat?.messages || []}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messageList}
            refreshControl={
              <RefreshControl
                refreshing={roomRefreshing}
                onRefresh={() => void loadRoom(activeRoomId, "refresh")}
                tintColor={THEME.emerald}
              />
            }
            ListEmptyComponent={
              <Text style={styles.emptyMessages}>Belum ada pesan di obrolan ini.</Text>
            }
            renderItem={({ item }) => {
              const isSystem = item.sender_id === "system";
              const isMine = item.sender_id === activeChat?.myId;
              const body = messageText(item.message);
              return (
                <View
                  style={[
                    styles.messageRow,
                    isSystem ? styles.messageSystem : isMine ? styles.messageMine : styles.messageOther,
                  ]}
                >
                  <View
                    style={[
                      styles.messageBubble,
                      isSystem
                        ? styles.systemBubble
                        : isMine
                          ? styles.mineBubble
                          : styles.otherBubble,
                    ]}
                  >
                    {body.imageUri ? (
                      <Image
                        source={{ uri: body.imageUri }}
                        style={styles.messageImage}
                        contentFit="cover"
                        accessibilityLabel="Foto dalam pesan"
                      />
                    ) : null}
                    {body.text ? (
                      <Text
                        style={[
                          styles.messageBody,
                          isMine && styles.mineMessageBody,
                          isSystem && styles.systemMessageBody,
                        ]}
                      >
                        {body.text}
                      </Text>
                    ) : null}
                    {item.created_at ? (
                      <Text
                        style={[
                          styles.messageTime,
                          isMine && styles.mineMessageTime,
                        ]}
                      >
                        {new Date(item.created_at).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            }}
          />
        )}

        {activeChat?.room.status === "closed" ? (
          <View style={styles.closedNotice}>
            <Text style={styles.muted}>Obrolan ini telah berakhir.</Text>
          </View>
        ) : activeChat?.room.status === "active" ? (
          <View style={styles.composer}>
            {sendError ? (
              <Text style={styles.sendError} accessibilityRole="alert">{sendError}</Text>
            ) : null}
            <Pressable
              style={[styles.sendButton, styles.imageButton, uploadingImage && styles.sendDisabled]}
              onPress={() => void sendImage()}
              disabled={sending || uploadingImage}
              accessibilityRole="button"
              accessibilityLabel={uploadingImage ? "Mengunggah foto" : "Kirim foto"}
            >
              {uploadingImage ? (
                <ActivityIndicator size="small" color={THEME.emerald} />
              ) : (
                <Ionicons name="image-outline" size={19} color={THEME.emerald} />
              )}
            </Pressable>
            <TextInput
              style={styles.messageInput}
              value={message}
              onChangeText={setMessage}
              placeholder="Tulis pesan..."
              placeholderTextColor={THEME.textSubtle}
              maxLength={500}
              multiline
              accessibilityLabel="Pesan"
            />
            <Pressable
              style={[styles.sendButton, (!message.trim() || sending || uploadingImage) && styles.sendDisabled]}
              onPress={() => void sendMessage()}
              disabled={!message.trim() || sending || uploadingImage}
              accessibilityRole="button"
              accessibilityLabel="Kirim pesan"
            >
              {sending ? (
                <ActivityIndicator size="small" color={THEME.textInverse} />
              ) : (
                <Ionicons name="send" size={17} color={THEME.textInverse} />
              )}
            </Pressable>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    );
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={threads}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadThreads(true)}
          tintColor={THEME.emerald}
        />
      }
      ListHeaderComponent={
        <View style={styles.listHeader}>
          <Pressable
            style={styles.anonEntry}
            onPress={() => router.push("/cari-teman")}
            accessibilityRole="button"
          >
            <View style={styles.anonEntryIcon}>
              <Ionicons name="people-outline" size={20} color={THEME.emerald} />
            </View>
            <View style={styles.threadDetails}>
              <Text style={styles.title}>Cari Teman Anonim</Text>
              <Text style={styles.subtitle}>Mulai obrolan dengan mahasiswa lain</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={THEME.textSubtle} />
          </Pressable>
          <Pressable
            style={styles.anonEntry}
            onPress={() => router.push("./teman-kampus")}
            accessibilityRole="button"
          >
            <View style={styles.anonEntryIcon}>
              <Ionicons name="heart-outline" size={20} color={THEME.emerald} />
            </View>
            <View style={styles.threadDetails}>
              <Text style={styles.title}>Swipe Teman Kampus</Text>
              <Text style={styles.subtitle}>Kenalan dengan mahasiswa lain</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={THEME.textSubtle} />
          </Pressable>
          {listError ? (
            <View style={styles.errorCard} accessibilityRole="alert">
              <Text style={styles.errorText}>{listError}</Text>
              <Pressable
                onPress={() => void loadThreads()}
                accessibilityRole="button"
              >
                <Text style={styles.retryText}>Coba lagi</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.center}>
          <Ionicons name="chatbubbles-outline" size={34} color={THEME.textSubtle} />
          <Text style={styles.muted}>
            {listError ? "Percakapan belum dapat ditampilkan." : "Belum ada percakapan."}
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const title = myId ? partnerName(item, myId) : "Anak Kampus";
        const subtitle = item.listings?.title || (item.type === "direct" ? "Obrolan personal" : "Marketplace");
        return (
          <Pressable
            style={styles.card}
            onPress={() => openRoom(item.id)}
            accessibilityRole="button"
            accessibilityLabel={`Buka obrolan dengan ${title}`}
          >
            <View style={styles.avatar}>
              <Ionicons
                name={item.type === "direct" ? "people-outline" : "cube-outline"}
                size={20}
                color={THEME.emerald}
              />
            </View>
            <View style={styles.threadDetails}>
              <View style={styles.threadTitleRow}>
                <Text style={styles.title} numberOfLines={1}>{title}</Text>
                <Text style={styles.timeText}>{relativeTime(item.updated_at)}</Text>
              </View>
              <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusDot,
                    item.status === "active" ? styles.activeDot : styles.closedDot,
                  ]}
                />
                <Text style={styles.statusText}>
                  {item.status === "active" ? "Aktif" : "Selesai"}
                </Text>
                {item.type === "direct" ? (
                  <Text style={styles.kindText}>Teman kampus</Text>
                ) : null}
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={THEME.textSubtle} />
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  muted: { color: THEME.textSubtle, fontSize: 13, textAlign: "center" },
  loginButton: {
    backgroundColor: THEME.emerald,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: THEME.radius.pill,
  },
  loginButtonText: { color: THEME.textInverse, fontWeight: "700", fontSize: 13 },
  list: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 12, gap: 10, flexGrow: 1 },
  listHeader: { gap: 10, marginBottom: 10 },
  anonEntry: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  anonEntryIcon: {
    width: 42,
    height: 42,
    borderRadius: THEME.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.emeraldLight,
  },
  card: {
    minHeight: 82,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emeraldLight,
    alignItems: "center",
    justifyContent: "center",
  },
  threadDetails: { flex: 1, gap: 4 },
  threadTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flex: 1, fontSize: 14, fontWeight: "700", color: THEME.textInk },
  subtitle: { fontSize: 12, color: THEME.textSubtle },
  timeText: { fontSize: 10, color: THEME.textSubtle },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  activeDot: { backgroundColor: THEME.emeraldBright },
  closedDot: { backgroundColor: THEME.textSubtle },
  statusText: { fontSize: 10, color: THEME.textSubtle },
  kindText: {
    marginLeft: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: THEME.radius.pill,
    overflow: "hidden",
    backgroundColor: THEME.emeraldLight,
    color: THEME.emerald,
    fontSize: 9,
    fontWeight: "700",
  },
  roomHeader: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  roomHeading: { flex: 1, gap: 3 },
  roomTitle: { color: THEME.textInk, fontWeight: "700", fontSize: 14 },
  roomSubtitle: { color: THEME.textSubtle, fontSize: 11 },
  messageList: { padding: 14, gap: 10, flexGrow: 1, justifyContent: "flex-end" },
  emptyMessages: {
    alignSelf: "center",
    paddingVertical: 16,
    color: THEME.textSubtle,
    fontSize: 12,
  },
  messageRow: { width: "100%", flexDirection: "row" },
  messageMine: { justifyContent: "flex-end" },
  messageOther: { justifyContent: "flex-start" },
  messageSystem: { justifyContent: "center" },
  messageBubble: {
    maxWidth: "84%",
    borderRadius: 17,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  mineBubble: { backgroundColor: THEME.emerald, borderBottomRightRadius: 5 },
  otherBubble: {
    backgroundColor: THEME.bgSurface1,
    borderBottomLeftRadius: 5,
  },
  systemBubble: {
    backgroundColor: THEME.bgSurface2,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
  },
  messageBody: { color: THEME.textInk, fontSize: 13, lineHeight: 19 },
  mineMessageBody: { color: THEME.textInverse },
  systemMessageBody: { color: THEME.textSubtle, fontSize: 11 },
  messageImage: {
    width: 220,
    maxWidth: "100%",
    height: 180,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface2,
  },
  messageTime: {
    alignSelf: "flex-end",
    fontSize: 9,
    color: THEME.textSubtle,
  },
  mineMessageTime: { color: "#d1fae5" },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  messageInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 21,
    backgroundColor: THEME.bgSurface1,
    color: THEME.textInk,
    fontSize: 14,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: THEME.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.emerald,
  },
  imageButton: {
    backgroundColor: THEME.bgSurface1,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
  },
  sendDisabled: { opacity: 0.45 },
  closedNotice: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: THEME.borderHairline,
  },
  errorCard: {
    padding: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.rose100,
    gap: 8,
  },
  errorBanner: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: THEME.rose100,
    gap: 5,
  },
  errorText: { color: THEME.rose600, fontSize: 12 },
  sendError: { flex: 1, color: THEME.rose600, fontSize: 11 },
  retryText: { color: THEME.emerald, fontSize: 12, fontWeight: "700" },
});
