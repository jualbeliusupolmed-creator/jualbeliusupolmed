import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch, uploadWebpImage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { THEME } from "@/theme";

interface AnonMessage {
  id: string;
  sender_id: string;
  sender_alias?: string | null;
  message: string;
  created_at?: string;
}

interface AnonSegment {
  roomId: string;
  status: string;
  alias: string;
  faculty?: string;
  aliasKu?: string;
  mulai?: string;
  pesan: AnonMessage[];
}

interface AnonThread {
  ok?: boolean;
  myId?: string;
  aktifRoomId?: string | null;
  menungguRoomId?: string | null;
  segmen?: AnonSegment[];
}

function messageContent(message: string): { text: string; imageUri: string | null } {
  const imageMatch = message.match(/\[img\](.*?)\[\/img\]/s);
  const imageUri = imageMatch?.[1].trim() || "";
  if (!imageMatch || !/^https?:\/\/\S+$/i.test(imageUri)) {
    return { text: message, imageUri: null };
  }
  return { text: message.replace(imageMatch[0], "").trim(), imageUri };
}

function readContactState(
  messages: AnonMessage[],
  myId: string
): { partnerRequested: boolean; requestedByMe: boolean; directRoomId: string | null } {
  let partnerRequested = false;
  let requestedByMe = false;
  let directRoomId: string | null = null;

  for (const message of messages) {
    if (message.sender_id === "system:consent_request") {
      try {
        const request = JSON.parse(message.message) as { requesterId?: string };
        if (request.requesterId === myId) requestedByMe = true;
        else if (request.requesterId) partnerRequested = true;
      } catch {
        continue;
      }
    } else if (message.sender_id === "system:consent_revealed") {
      try {
        const result = JSON.parse(message.message) as { directRoomId?: string };
        if (result.directRoomId) directRoomId = result.directRoomId;
      } catch {
        continue;
      }
    }
  }

  return { partnerRequested, requestedByMe, directRoomId };
}

export default function CariTemanScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [thread, setThread] = useState<AnonThread | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [searching, setSearching] = useState(false);
  const [contactBusy, setContactBusy] = useState(false);
  const threadRequestRef = useRef(false);

  const activeRoomId = thread?.aktifRoomId || null;
  const waitingRoomId = thread?.menungguRoomId || null;
  const activeSegment = useMemo(
    () => thread?.segmen?.find((segment) => segment.roomId === activeRoomId) || null,
    [activeRoomId, thread?.segmen]
  );
  const contactState = useMemo(
    () => readContactState(activeSegment?.pesan || [], thread?.myId || ""),
    [activeSegment?.pesan, thread?.myId]
  );

  const loadThread = useCallback(async (mode: "initial" | "refresh" | "silent" = "silent") => {
    if (threadRequestRef.current) return;
    threadRequestRef.current = true;
    if (mode === "initial") setLoading(true);
    if (mode === "refresh") setRefreshing(true);
    if (mode !== "silent") setLoadError("");
    try {
      const result = await apiFetch<AnonThread>("/api/chat/anon/thread");
      if (!result.ok || !Array.isArray(result.segmen)) {
        throw new Error("Respons Cari Teman tidak valid.");
      }
      setThread(result);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Obrolan anonim gagal dimuat.");
    } finally {
      threadRequestRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user.loggedIn) void loadThread("initial");
    else if (!authLoading) setLoading(false);
  }, [authLoading, loadThread, user.loggedIn]);

  useEffect(() => {
    if (!activeRoomId) return;
    const interval = setInterval(() => {
      if (AppState.currentState === "active") void loadThread();
    }, 7000);
    return () => clearInterval(interval);
  }, [activeRoomId, loadThread]);

  useEffect(() => {
    if (!waitingRoomId) return;
    let polling = false;
    const interval = setInterval(async () => {
      if (polling || AppState.currentState !== "active") return;
      polling = true;
      try {
        const result = await apiFetch<{ status?: string; isMatched?: boolean }>(
          "/api/chat/match",
          {
            method: "POST",
            body: JSON.stringify({ action: "poll", roomId: waitingRoomId }),
          }
        );
        if (result.isMatched) {
          setNotice("Teman ditemukan. Kamu sudah terhubung.");
          await loadThread();
        } else if (result.status === "not_found") {
          setNotice("Antrean pencarian sudah berakhir. Mulai pencarian baru.");
          await loadThread();
        }
      } catch {
        setLoadError("Status pencarian belum dapat diperbarui. Coba muat ulang.");
      } finally {
        polling = false;
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [loadThread, waitingRoomId]);

  const findPartner = useCallback(async () => {
    if (searching) return;
    setSearching(true);
    setLoadError("");
    setNotice("");
    try {
      const result = await apiFetch<{ status?: string }>("/api/chat/match", {
        method: "POST",
        body: JSON.stringify({ action: "find" }),
      });
      setNotice(
        result.status === "matched"
          ? "Teman ditemukan. Kamu sudah terhubung."
          : "Kamu masuk antrean. Pencarian tetap berjalan saat aplikasi dibuka."
      );
      await loadThread();
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Pencarian teman gagal dimulai.");
    } finally {
      setSearching(false);
    }
  }, [loadThread, searching]);

  const cancelWaiting = useCallback(async () => {
    if (!waitingRoomId) return;
    try {
      await apiFetch("/api/chat/match", {
        method: "POST",
        body: JSON.stringify({ action: "cancel", roomId: waitingRoomId }),
      });
      setNotice("Pencarian dibatalkan.");
      await loadThread();
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Pencarian gagal dibatalkan.");
    }
  }, [loadThread, waitingRoomId]);

  const sendMessage = useCallback(async (content?: string) => {
    const text = (content ?? message).trim();
    if (!activeRoomId || !text || sending) return;
    setSending(true);
    setLoadError("");
    try {
      await apiFetch(`/api/chat/room/${encodeURIComponent(activeRoomId)}`, {
        method: "POST",
        body: JSON.stringify({ message: text }),
      });
      if (content === undefined) setMessage("");
      await loadThread();
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Pesan gagal dikirim.");
    } finally {
      setSending(false);
    }
  }, [activeRoomId, loadThread, message, sending]);

  const sendImage = useCallback(async () => {
    if (!activeRoomId || sending || uploadingImage) return;
    setUploadingImage(true);
    setLoadError("");
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setLoadError("Izinkan akses galeri untuk memilih foto.");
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
      setLoadError(error instanceof Error ? error.message : "Foto gagal diunggah atau dikirim.");
    } finally {
      setUploadingImage(false);
    }
  }, [activeRoomId, sendMessage, sending, uploadingImage]);

  const exchangeContact = useCallback(async () => {
    if (!activeRoomId || contactBusy) return;
    setContactBusy(true);
    setLoadError("");
    try {
      const result = await apiFetch<{
        status?: string;
        directRoomId?: string;
      }>(`/api/chat/room/${encodeURIComponent(activeRoomId)}/exchange-contact`, {
        method: "POST",
      });
      if (result.status === "revealed" || result.status === "already_revealed") {
        setNotice("Kalian sudah saling setuju. DM pribadi tersedia di kotak masuk.");
      } else {
        setNotice(
          result.status === "waiting_partner"
            ? "Ajakanmu sudah terkirim. Menunggu persetujuan teman."
            : "Ajakan tukar kontak terkirim."
        );
      }
      await loadThread();
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Ajakan tukar kontak gagal dikirim.");
    } finally {
      setContactBusy(false);
    }
  }, [activeRoomId, contactBusy, loadThread]);

  const reportRoom = useCallback(() => {
    if (!activeRoomId) return;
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
              setNotice(result.pesan || "Laporan sudah diterima.");
            } catch (error) {
              setLoadError(error instanceof Error ? error.message : "Laporan gagal dikirim.");
            }
          },
        },
      ]
    );
  }, [activeRoomId]);

  const leaveRoom = useCallback(() => {
    if (!activeRoomId) return;
    Alert.alert("Akhiri obrolan?", "Percakapan akan ditutup untuk kedua peserta.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Akhiri",
        style: "destructive",
        onPress: async () => {
          try {
            await apiFetch(`/api/chat/room/${encodeURIComponent(activeRoomId)}`, {
              method: "DELETE",
            });
            setNotice("Obrolan diakhiri.");
            await loadThread();
          } catch (error) {
            setLoadError(error instanceof Error ? error.message : "Obrolan gagal diakhiri.");
          }
        },
      },
    ]);
  }, [activeRoomId, loadThread]);

  const openDirectMessage = useCallback(() => {
    if (contactState.directRoomId) {
      router.push(`/chat?room=${encodeURIComponent(contactState.directRoomId)}`);
    }
  }, [contactState.directRoomId, router]);

  if (authLoading || loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={THEME.emerald} />
        <Text style={styles.muted}>Memuat obrolan anonim...</Text>
      </View>
    );
  }

  if (!user.loggedIn) {
    return (
      <View style={styles.center}>
        <Ionicons name="people-outline" size={40} color={THEME.textSubtle} />
        <Text style={styles.muted}>Masuk dulu untuk mencari teman kampus.</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.push("/akun")} accessibilityRole="button">
          <Text style={styles.primaryButtonText}>Masuk ke Akun</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
    >
      <View style={styles.header}>
        <Pressable
          style={styles.iconButton}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Kembali ke obrolan"
        >
          <Ionicons name="chevron-back" size={22} color={THEME.textInk} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title}>
            {activeSegment?.alias || (waitingRoomId ? "Mencari teman" : "Cari Teman")}
          </Text>
          <Text style={styles.subtitle}>
            {activeSegment?.faculty || "Obrolan anonim mahasiswa"}
          </Text>
        </View>
        {activeRoomId ? (
          <>
            <Pressable style={styles.iconButton} onPress={reportRoom} accessibilityRole="button" accessibilityLabel="Laporkan teman">
              <Ionicons name="flag-outline" size={20} color={THEME.rose600} />
            </Pressable>
            <Pressable style={styles.iconButton} onPress={leaveRoom} accessibilityRole="button" accessibilityLabel="Akhiri obrolan">
              <Ionicons name="close-circle-outline" size={22} color={THEME.rose600} />
            </Pressable>
          </>
        ) : null}
      </View>

      {loadError ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Text style={styles.errorText}>{loadError}</Text>
          <Pressable onPress={() => void loadThread("refresh")} accessibilityRole="button">
            <Text style={styles.retryText}>Coba lagi</Text>
          </Pressable>
        </View>
      ) : null}

      {notice ? (
        <View style={styles.noticeBanner}>
          <Text style={styles.noticeText}>{notice}</Text>
          <Pressable onPress={() => setNotice("")} accessibilityRole="button" accessibilityLabel="Tutup pemberitahuan">
            <Ionicons name="close" size={18} color={THEME.emerald} />
          </Pressable>
        </View>
      ) : null}

      <ScrollView
        style={styles.messages}
        contentContainerStyle={styles.messageContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void loadThread("refresh")} tintColor={THEME.emerald} />
        }
      >
        {(thread?.segmen || []).map((segment) => (
          <View key={segment.roomId} style={styles.segment}>
            <Text style={styles.segmentTitle}>Terhubung dengan {segment.alias}</Text>
            {segment.pesan.map((item) => {
              if (item.sender_id === "system:consent_request" || item.sender_id === "system:consent_revealed") {
                return null;
              }
              const own = item.sender_id === thread?.myId;
              const system = item.sender_id === "system";
              const body = messageContent(item.message);
              return (
                <View
                  key={item.id}
                  style={[styles.messageRow, system ? styles.centeredRow : own ? styles.ownRow : styles.partnerRow]}
                >
                  <View style={[styles.bubble, system ? styles.systemBubble : own ? styles.ownBubble : styles.partnerBubble]}>
                    {body.imageUri ? (
                      <Image
                        source={{ uri: body.imageUri }}
                        style={styles.messageImage}
                        contentFit="cover"
                        accessibilityLabel="Foto dalam pesan anonim"
                      />
                    ) : null}
                    {body.text ? (
                      <Text style={[styles.messageText, own && styles.ownMessageText, system && styles.systemMessageText]}>
                        {body.text}
                      </Text>
                    ) : null}
                    {item.created_at ? (
                      <Text style={[styles.messageTime, own && styles.ownMessageTime]}>
                        {new Date(item.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        ))}
        {waitingRoomId ? (
          <View style={styles.waitingCard}>
            <ActivityIndicator color={THEME.emerald} />
            <Text style={styles.waitingText}>Menunggu teman kampus bergabung.</Text>
            <Pressable style={styles.secondaryButton} onPress={() => void cancelWaiting()} accessibilityRole="button">
              <Text style={styles.secondaryButtonText}>Batalkan pencarian</Text>
            </Pressable>
          </View>
        ) : null}
        {!activeRoomId && !waitingRoomId && !(thread?.segmen?.length) ? (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubbles-outline" size={36} color={THEME.emerald} />
            <Text style={styles.emptyTitle}>Obrolan anonim</Text>
            <Text style={styles.muted}>Cari teman kampus untuk memulai obrolan satu lawan satu.</Text>
          </View>
        ) : null}
      </ScrollView>

      {activeRoomId && activeSegment ? (
        <>
          {contactState.directRoomId ? (
            <Pressable style={styles.contactBanner} onPress={openDirectMessage} accessibilityRole="button">
              <Text style={styles.contactBannerText}>Kontak sudah disetujui. Buka DM pribadi.</Text>
              <Ionicons name="chevron-forward" size={18} color={THEME.emerald} />
            </Pressable>
          ) : contactState.partnerRequested || contactState.requestedByMe ? (
            <View style={styles.contactBanner}>
              <Text style={styles.contactBannerText}>
                {contactState.partnerRequested ? "Teman mengajak bertukar kontak." : "Menunggu persetujuan teman untuk bertukar kontak."}
              </Text>
              {contactState.partnerRequested ? (
                <Pressable onPress={() => void exchangeContact()} disabled={contactBusy} accessibilityRole="button">
                  <Text style={styles.retryText}>{contactBusy ? "Memproses..." : "Setujui"}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <Pressable style={styles.contactButton} onPress={() => void exchangeContact()} disabled={contactBusy} accessibilityRole="button">
              <Ionicons name="people-outline" size={17} color={THEME.emerald} />
              <Text style={styles.contactButtonText}>{contactBusy ? "Mengirim ajakan..." : "Ajak tukar kontak"}</Text>
            </Pressable>
          )}
          <View style={styles.composer}>
            <Pressable
              style={[styles.iconButton, styles.mediaButton, uploadingImage && styles.disabled]}
              onPress={() => void sendImage()}
              disabled={sending || uploadingImage}
              accessibilityRole="button"
              accessibilityLabel={uploadingImage ? "Mengunggah foto" : "Kirim foto"}
            >
              {uploadingImage ? <ActivityIndicator color={THEME.emerald} /> : <Ionicons name="image-outline" size={20} color={THEME.emerald} />}
            </Pressable>
            <TextInput
              style={styles.input}
              value={message}
              onChangeText={setMessage}
              placeholder="Tulis pesan..."
              placeholderTextColor={THEME.textSubtle}
              maxLength={500}
              multiline
              accessibilityLabel="Pesan anonim"
            />
            <Pressable
              style={[styles.sendButton, (!message.trim() || sending || uploadingImage) && styles.disabled]}
              onPress={() => void sendMessage()}
              disabled={!message.trim() || sending || uploadingImage}
              accessibilityRole="button"
              accessibilityLabel="Kirim pesan"
            >
              {sending ? <ActivityIndicator size="small" color={THEME.textInverse} /> : <Ionicons name="send" size={17} color={THEME.textInverse} />}
            </Pressable>
          </View>
        </>
      ) : !activeRoomId && !waitingRoomId ? (
        <Pressable
          style={[styles.primaryButton, searching && styles.disabled]}
          onPress={() => void findPartner()}
          disabled={searching}
          accessibilityRole="button"
        >
          {searching ? <ActivityIndicator color={THEME.textInverse} /> : <Ionicons name="search" size={18} color={THEME.textInverse} />}
          <Text style={styles.primaryButtonText}>{searching ? "Mencari teman..." : "Cari teman"}</Text>
        </Pressable>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  header: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  headerText: { flex: 1, gap: 3 },
  title: { color: THEME.textInk, fontSize: 15, fontWeight: "700" },
  subtitle: { color: THEME.textSubtle, fontSize: 11 },
  iconButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  messages: { flex: 1 },
  messageContent: { flexGrow: 1, padding: 14, gap: 12 },
  segment: { gap: 10 },
  segmentTitle: {
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgSurface2,
    color: THEME.textSubtle,
    fontSize: 11,
    fontWeight: "600",
  },
  messageRow: { width: "100%", flexDirection: "row" },
  ownRow: { justifyContent: "flex-end" },
  partnerRow: { justifyContent: "flex-start" },
  centeredRow: { justifyContent: "center" },
  bubble: { maxWidth: "84%", borderRadius: 17, paddingHorizontal: 12, paddingVertical: 8, gap: 4 },
  ownBubble: { backgroundColor: THEME.emerald, borderBottomRightRadius: 5 },
  partnerBubble: { backgroundColor: THEME.bgSurface1, borderBottomLeftRadius: 5 },
  systemBubble: { backgroundColor: THEME.bgSurface2, borderWidth: 1, borderColor: THEME.borderHairline },
  messageText: { color: THEME.textInk, fontSize: 13, lineHeight: 19 },
  ownMessageText: { color: THEME.textInverse },
  systemMessageText: { color: THEME.textSubtle, fontSize: 11 },
  messageImage: { width: 220, maxWidth: "100%", height: 180, borderRadius: THEME.radius.md, backgroundColor: THEME.bgSurface2 },
  messageTime: { alignSelf: "flex-end", color: THEME.textSubtle, fontSize: 9 },
  ownMessageTime: { color: "#d1fae5" },
  waitingCard: { alignItems: "center", gap: 12, padding: 20, borderRadius: THEME.radius.card, backgroundColor: THEME.bgSurface1 },
  waitingText: { color: THEME.textInk, fontSize: 13, textAlign: "center" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 28 },
  emptyTitle: { color: THEME.textInk, fontSize: 17, fontWeight: "700" },
  muted: { color: THEME.textSubtle, fontSize: 13, textAlign: "center" },
  primaryButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    margin: 14,
    paddingHorizontal: 18,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
  },
  primaryButtonText: { color: THEME.textInverse, fontSize: 14, fontWeight: "700" },
  secondaryButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderRadius: THEME.radius.md, borderWidth: 1, borderColor: THEME.borderHairline },
  secondaryButtonText: { color: THEME.textInk, fontSize: 12, fontWeight: "600" },
  errorBanner: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, backgroundColor: THEME.rose100 },
  errorText: { flex: 1, color: THEME.rose600, fontSize: 12 },
  retryText: { color: THEME.emerald, fontSize: 12, fontWeight: "700" },
  noticeBanner: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: THEME.emeraldLight },
  noticeText: { flex: 1, color: THEME.emerald, fontSize: 12 },
  contactBanner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: THEME.borderHairline },
  contactBannerText: { flex: 1, color: THEME.textInk, fontSize: 12 },
  contactButton: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderTopWidth: 1, borderTopColor: THEME.borderHairline },
  contactButtonText: { color: THEME.emerald, fontSize: 12, fontWeight: "700" },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 8, padding: 10, borderTopWidth: 1, borderTopColor: THEME.borderHairline },
  mediaButton: { borderWidth: 1, borderColor: THEME.borderHairline, borderRadius: THEME.radius.pill, backgroundColor: THEME.bgSurface1 },
  input: { flex: 1, minHeight: 44, maxHeight: 110, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: THEME.bgSurface1, color: THEME.textInk, fontSize: 14 },
  sendButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: THEME.radius.pill, backgroundColor: THEME.emerald },
  disabled: { opacity: 0.45 },
});
