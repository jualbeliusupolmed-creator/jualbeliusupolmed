import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiFetch, resolveImageUrl, uploadWebpImage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { matchInstagramUrl, matchWhatsAppUrl } from "@/lib/temanMatchLinks";
import { THEME } from "@/theme";

const INTENTS = [
  "Teman Santai",
  "Belajar Bareng",
  "Teman Olahraga",
  "Teman Event / Konser",
  "Ngobrol Seru",
  "Cari Relasi Karir",
];

interface CampusOption {
  id: string;
  name: string;
  shortName: string;
}

interface FriendProfile {
  id?: string;
  photo_url?: string | null;
  display_name?: string | null;
  campus?: string | null;
  faculty?: string | null;
  batch?: string | null;
  intent?: string | null;
  bio?: string | null;
  instagram?: string | null;
}

interface ProfileDraft {
  displayName: string;
  campus: string;
  faculty: string;
  batch: string;
  intent: string;
  bio: string;
  instagram: string;
  photoUrl: string;
  photoUri: string;
}

interface SwipeCandidate {
  id: string;
  photo_url?: string | null;
  display_name?: string | null;
  campus?: string | null;
  faculty?: string | null;
  batch?: string | null;
  intent?: string | null;
  bio?: string | null;
}

interface SwipeMatch {
  matchId: string;
  matchedAt?: string | null;
  photo_url?: string | null;
  display_name?: string | null;
  whatsapp?: string | null;
  instagram?: string | null;
  campus?: string | null;
  faculty?: string | null;
  batch?: string | null;
  intent?: string | null;
}

interface ProfilesResponse {
  ok?: boolean;
  myProfile?: FriendProfile | null;
  profiles?: SwipeCandidate[];
}

interface MatchesResponse {
  ok?: boolean;
  matches?: SwipeMatch[];
}

function draftFromProfile(profile: FriendProfile | null): ProfileDraft {
  return {
    displayName: profile?.display_name || "",
    campus: profile?.campus || "",
    faculty: profile?.faculty || "",
    batch: profile?.batch || String(new Date().getFullYear()),
    intent: profile?.intent?.trim() || INTENTS[0],
    bio: profile?.bio || "",
    instagram: profile?.instagram || "",
    photoUrl: profile?.photo_url || "",
    photoUri: "",
  };
}

export default function TemanKampusScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [myProfile, setMyProfile] = useState<FriendProfile | null>(null);
  const [profiles, setProfiles] = useState<SwipeCandidate[]>([]);
  const [matches, setMatches] = useState<SwipeMatch[]>([]);
  const [campuses, setCampuses] = useState<CampusOption[]>([]);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [swiping, setSwiping] = useState(false);
  const [matchesVisible, setMatchesVisible] = useState(false);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [matchesError, setMatchesError] = useState("");
  const [profileError, setProfileError] = useState("");

  const loadData = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setLoadError("");

    try {
      const response = await apiFetch<ProfilesResponse>("/api/teman/profiles?campus=Semua");
      if (!response.ok || !Array.isArray(response.profiles)) {
        throw new Error("Daftar profil teman belum dapat dimuat.");
      }

      const profile = response.myProfile
        ? {
            id: response.myProfile.id,
            photo_url: response.myProfile.photo_url,
            display_name: response.myProfile.display_name,
            campus: response.myProfile.campus,
            faculty: response.myProfile.faculty,
            batch: response.myProfile.batch,
            intent: response.myProfile.intent,
            bio: response.myProfile.bio,
            instagram: response.myProfile.instagram,
          }
        : null;
      setMyProfile(profile);
      setProfiles(
        response.profiles
          .filter((item) => typeof item.id === "string")
          .map((item) => ({
            id: item.id,
            photo_url: item.photo_url,
            display_name: item.display_name,
            campus: item.campus,
            faculty: item.faculty,
            batch: item.batch,
            intent: item.intent,
            bio: item.bio,
          }))
      );
      if (!profile?.id) {
        setDraft((current) => current ?? draftFromProfile(profile));
      }
      try {
        const campusResponse = await apiFetch<{ campuses?: CampusOption[] }>("/api/kampus");
        setCampuses(
          Array.isArray(campusResponse.campuses)
            ? campusResponse.campuses.filter(
                (campus) => typeof campus.shortName === "string" && typeof campus.name === "string"
              )
            : []
        );
        setProfileError("");
      } catch {
        setCampuses([]);
        setProfileError("Pilihan kampus belum dapat dimuat. Coba muat ulang.");
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Teman kampus gagal dimuat.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user.loggedIn) {
      setLoading(false);
      return;
    }
    void loadData();
  }, [authLoading, loadData, user.loggedIn]);

  const startEditing = useCallback(() => {
    setDraft(draftFromProfile(myProfile));
    setProfileError("");
    setEditingProfile(true);
  }, [myProfile]);

  const loadMatches = useCallback(async () => {
    setMatchesLoading(true);
    setMatchesError("");
    try {
      const response = await apiFetch<MatchesResponse>("/api/teman/matches");
      if (!response.ok || !Array.isArray(response.matches)) {
        throw new Error("Daftar kecocokan belum dapat dimuat.");
      }
      setMatches(response.matches);
    } catch (error) {
      setMatchesError(error instanceof Error ? error.message : "Daftar kecocokan gagal dimuat.");
    } finally {
      setMatchesLoading(false);
    }
  }, []);

  const pickPhoto = useCallback(async () => {
    setProfileError("");
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setProfileError("Izinkan akses galeri untuk memilih foto profil.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || !result.assets[0]?.uri) return;

      const image = await ImageManipulator.manipulateAsync(result.assets[0].uri, [{ resize: { width: 1000 } }], {
        compress: 0.82,
        format: ImageManipulator.SaveFormat.WEBP,
      });
      setDraft((current) => (current ? { ...current, photoUri: image.uri } : current));
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Foto profil gagal diproses.");
    }
  }, []);

  const saveProfile = useCallback(async () => {
    if (!draft) return;
    setProfileError("");

    const displayName = draft.displayName.trim();
    const campus = campuses.find((item) => item.shortName === draft.campus);
    const batch = draft.batch.trim();
    if (!displayName) {
      setProfileError("Nama panggilan wajib diisi.");
      return;
    }
    if (!campus) {
      setProfileError("Pilih kampus yang tersedia.");
      return;
    }
    if (!/^\d{4}$/.test(batch)) {
      setProfileError("Angkatan harus berupa tahun empat digit.");
      return;
    }
    if (!draft.photoUri && !draft.photoUrl) {
      setProfileError("Foto profil wajib dipilih untuk mengaktifkan swipe.");
      return;
    }

    setSaving(true);
    try {
      const photoUrl = draft.photoUri ? await uploadWebpImage(draft.photoUri) : draft.photoUrl;
      const result = await apiFetch<{ ok?: boolean }>("/api/teman/profiles", {
        method: "POST",
        body: JSON.stringify({
          photo_url: photoUrl,
          display_name: displayName,
          campus: campus.shortName,
          faculty: draft.faculty.trim() || "Umum",
          batch,
          intent: draft.intent,
          bio: draft.bio.trim(),
          instagram: draft.instagram.trim().replace(/^@/, ""),
        }),
      });
      if (!result.ok) throw new Error("Profil belum berhasil disimpan.");

      setEditingProfile(false);
      await loadData(true);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Profil gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }, [campuses, draft, loadData]);

  const sendSwipe = useCallback(
    async (target: SwipeCandidate, action: "pass" | "like" | "superlike") => {
      if (!myProfile?.id) return;
      setSwiping(true);
      setActionError("");
      try {
        const result = await apiFetch<{ ok?: boolean; matched?: boolean }>("/api/teman/swipe", {
          method: "POST",
          body: JSON.stringify({
            swiper_id: myProfile.id,
            target_id: target.id,
            action,
          }),
        });
        if (!result.ok) throw new Error("Aksi swipe belum tersimpan.");

        setProfiles((current) => current.filter((profile) => profile.id !== target.id));
        if (result.matched) {
          Alert.alert("Kalian match!", "Ruang obrolan sudah dibuat. Buka kotak masuk untuk mulai menyapa.", [
            { text: "Nanti", style: "cancel" },
            { text: "Buka obrolan", onPress: () => router.push("/chat") },
          ]);
        }
      } catch (error) {
        setActionError(error instanceof Error ? error.message : "Aksi swipe gagal disimpan.");
      } finally {
        setSwiping(false);
      }
    },
    [myProfile?.id, router]
  );

  const confirmSwipe = useCallback(
    (target: SwipeCandidate, action: "like" | "superlike") => {
      const actionLabel = action === "like" ? "menyukai" : "memberi superlike";
      Alert.alert(
        "Lanjutkan swipe?",
        `Jika kalian saling menyukai, sistem akan membuat ruang obrolan dan mengirim notifikasi WhatsApp kepada kedua pihak. Lanjut ${actionLabel} profil ini?`,
        [
          { text: "Batal", style: "cancel" },
          {
            text: "Lanjutkan",
            onPress: () => void sendSwipe(target, action),
          },
        ]
      );
    },
    [sendSwipe]
  );

  const updateDraft = useCallback(<K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }, []);

  if (authLoading || loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={THEME.emerald} />
        <Text style={styles.muted}>Memuat Teman Kampus…</Text>
      </View>
    );
  }

  if (!user.loggedIn) {
    return (
      <View style={styles.center}>
        <Ionicons name="lock-closed-outline" size={38} color={THEME.emerald} />
        <Text style={styles.heading}>Masuk untuk membuka Swipe Teman</Text>
        <Text style={styles.muted}>Profil dan aksi swipe hanya dapat digunakan melalui akunmu.</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.push("/akun")} accessibilityRole="button">
          <Text style={styles.primaryButtonText}>Masuk ke akun</Text>
        </Pressable>
      </View>
    );
  }

  if (!myProfile?.id || editingProfile) {
    const photoPreview = draft?.photoUri || resolveImageUrl(draft?.photoUrl || myProfile?.photo_url);
    return (
      <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
        <ScrollView
          contentContainerStyle={styles.formContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void loadData(true)} tintColor={THEME.emerald} />
          }
        >
          <View style={styles.introCard}>
            <Ionicons name="people-outline" size={26} color={THEME.emerald} />
            <Text style={styles.heading}>
              {myProfile?.id ? "Edit profil Teman Kampus" : "Buat profil Teman Kampus"}
            </Text>
            <Text style={styles.muted}>
              Isi profil agar mahasiswa lain bisa menemukanmu. Nomor WhatsApp akun tidak ditampilkan pada kartu profil.
            </Text>
          </View>

          <Pressable
            style={styles.photoPicker}
            onPress={() => void pickPhoto()}
            accessibilityRole="button"
            accessibilityLabel="Pilih foto profil"
          >
            {photoPreview ? (
              <Image source={{ uri: photoPreview }} style={styles.profilePhoto} contentFit="cover" transition={150} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Ionicons name="camera-outline" size={30} color={THEME.emerald} />
                <Text style={styles.photoLabel}>Pilih foto wajib</Text>
              </View>
            )}
            <View style={styles.photoBadge}>
              <Ionicons name="camera" size={15} color={THEME.textInverse} />
            </View>
          </Pressable>

          <View style={styles.formCard}>
            <Text style={styles.fieldLabel}>Nama panggilan</Text>
            <TextInput
              style={styles.input}
              value={draft?.displayName || ""}
              onChangeText={(value) => updateDraft("displayName", value)}
              placeholder="Contoh: Rani"
              placeholderTextColor={THEME.textSubtle}
              maxLength={60}
              accessibilityLabel="Nama panggilan"
            />

            <Text style={styles.fieldLabel}>Kampus</Text>
            {campuses.length ? (
              <View style={styles.chipWrap}>
                {campuses.map((campus) => (
                  <Pressable
                    key={campus.id}
                    style={[styles.chip, draft?.campus === campus.shortName && styles.chipSelected]}
                    onPress={() => updateDraft("campus", campus.shortName)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: draft?.campus === campus.shortName }}
                  >
                    <Text style={[styles.chipText, draft?.campus === campus.shortName && styles.chipTextSelected]}>
                      {campus.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <View style={styles.centeredNotice}>
                <Text style={styles.muted}>Pilihan kampus belum dapat dimuat.</Text>
                <Pressable onPress={() => void loadData(true)} accessibilityRole="button">
                  <Text style={styles.linkText}>Coba muat ulang</Text>
                </Pressable>
              </View>
            )}

            <Text style={styles.fieldLabel}>Fakultas</Text>
            <TextInput
              style={styles.input}
              value={draft?.faculty || ""}
              onChangeText={(value) => updateDraft("faculty", value)}
              placeholder="Fakultas atau unit"
              placeholderTextColor={THEME.textSubtle}
              maxLength={80}
              accessibilityLabel="Fakultas"
            />

            <Text style={styles.fieldLabel}>Angkatan</Text>
            <TextInput
              style={styles.input}
              value={draft?.batch || ""}
              onChangeText={(value) => updateDraft("batch", value.replace(/\D/g, "").slice(0, 4))}
              placeholder="2026"
              placeholderTextColor={THEME.textSubtle}
              keyboardType="number-pad"
              maxLength={4}
              accessibilityLabel="Angkatan"
            />

            <Text style={styles.fieldLabel}>Tujuan berkenalan</Text>
            <View style={styles.chipWrap}>
              {INTENTS.map((intent) => (
                <Pressable
                  key={intent}
                  style={[styles.chip, draft?.intent === intent && styles.chipSelected]}
                  onPress={() => updateDraft("intent", intent)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: draft?.intent === intent }}
                >
                  <Text style={[styles.chipText, draft?.intent === intent && styles.chipTextSelected]}>{intent}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Tentang kamu</Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              value={draft?.bio || ""}
              onChangeText={(value) => updateDraft("bio", value)}
              placeholder="Ceritakan minat atau kegiatanmu"
              placeholderTextColor={THEME.textSubtle}
              maxLength={500}
              multiline
              textAlignVertical="top"
              accessibilityLabel="Tentang kamu"
            />

            <Text style={styles.fieldLabel}>Instagram (opsional)</Text>
            <TextInput
              style={styles.input}
              value={draft?.instagram || ""}
              onChangeText={(value) => updateDraft("instagram", value)}
              placeholder="@username"
              placeholderTextColor={THEME.textSubtle}
              maxLength={30}
              autoCapitalize="none"
              accessibilityLabel="Nama pengguna Instagram"
            />

            {profileError || loadError ? (
              <Text style={styles.errorText} accessibilityRole="alert">
                {profileError || loadError}
              </Text>
            ) : null}
            <View style={styles.formActions}>
              {myProfile?.id ? (
                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => setEditingProfile(false)}
                  accessibilityRole="button"
                >
                  <Text style={styles.secondaryButtonText}>Batal</Text>
                </Pressable>
              ) : null}
              <Pressable
                style={[styles.primaryButton, saving && styles.disabledButton]}
                onPress={() => void saveProfile()}
                disabled={saving}
                accessibilityRole="button"
              >
                {saving ? (
                  <ActivityIndicator color={THEME.textInverse} />
                ) : (
                  <Text style={styles.primaryButtonText}>Simpan profil</Text>
                )}
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const candidate = profiles[0];
  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={styles.screenContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void loadData(true)} tintColor={THEME.emerald} />
        }
      >
        <View style={styles.screenHeader}>
          <View style={styles.headerIcon}>
            <Ionicons name="people" size={22} color={THEME.emerald} />
          </View>
          <View style={styles.headerCopy}>
            <Text style={styles.heading}>Teman Kampus</Text>
            <Text style={styles.muted}>Temukan teman belajar dan kegiatan.</Text>
          </View>
          <Pressable
            style={styles.editButton}
            onPress={() => {
              const nextVisible = !matchesVisible;
              setMatchesVisible(nextVisible);
              if (nextVisible) void loadMatches();
            }}
            accessibilityRole="button"
            accessibilityLabel={matchesVisible ? "Tutup daftar kecocokan" : "Lihat daftar kecocokan"}
            accessibilityState={{ expanded: matchesVisible }}
          >
            <Ionicons name="heart-circle-outline" size={20} color={THEME.emerald} />
          </Pressable>
          <Pressable
            style={styles.editButton}
            onPress={startEditing}
            accessibilityRole="button"
            accessibilityLabel="Edit profil Teman Kampus"
          >
            <Ionicons name="create-outline" size={19} color={THEME.emerald} />
          </Pressable>
        </View>

        {loadError ? (
          <View style={styles.noticeCard}>
            <Text style={styles.errorText}>{loadError}</Text>
            <Pressable onPress={() => void loadData()} accessibilityRole="button">
              <Text style={styles.linkText}>Coba lagi</Text>
            </Pressable>
          </View>
        ) : null}

        {matchesVisible ? (
          <View style={styles.matchesSection}>
            <Text style={styles.matchesHeading}>Kecocokanmu</Text>
            {matchesLoading ? (
              <View style={styles.matchesState}>
                <ActivityIndicator size="small" color={THEME.emerald} />
                <Text style={styles.muted}>Memuat kecocokan…</Text>
              </View>
            ) : matchesError ? (
              <View style={styles.matchesState}>
                <Text style={styles.errorText}>{matchesError}</Text>
                <Pressable onPress={() => void loadMatches()} accessibilityRole="button">
                  <Text style={styles.linkText}>Coba lagi</Text>
                </Pressable>
              </View>
            ) : matches.length ? (
              matches.map((match) => {
                const imageUrl = resolveImageUrl(match.photo_url);
                const whatsappUrl = matchWhatsAppUrl(match.whatsapp);
                const instagramUrl = matchInstagramUrl(match.instagram);
                const matchedAt = match.matchedAt ? new Date(match.matchedAt) : null;
                const matchedDate =
                  matchedAt && !Number.isNaN(matchedAt.getTime())
                    ? matchedAt.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
                    : null;
                return (
                  <View key={match.matchId} style={styles.matchRow}>
                    {imageUrl ? (
                      <Image source={{ uri: imageUrl }} style={styles.matchPhoto} contentFit="cover" />
                    ) : (
                      <View style={[styles.matchPhoto, styles.candidatePlaceholder]}>
                        <Ionicons name="person-outline" size={20} color={THEME.textSubtle} />
                      </View>
                    )}
                    <View style={styles.matchCopy}>
                      <Text style={styles.matchName} numberOfLines={1}>
                        {match.display_name || "Anak Kampus"}
                      </Text>
                      <Text style={styles.matchMeta} numberOfLines={1}>
                        {[match.campus, match.faculty].filter(Boolean).join(" · ") || "Mahasiswa"}
                      </Text>
                      {match.intent ? (
                        <Text style={styles.matchIntent} numberOfLines={1}>
                          {match.intent.trim()}
                        </Text>
                      ) : null}
                      {matchedDate ? <Text style={styles.matchDate}>Cocok pada {matchedDate}</Text> : null}
                    </View>
                    <View style={styles.matchActions}>
                      {whatsappUrl ? (
                        <Pressable
                          style={styles.matchAction}
                          onPress={() =>
                            void Linking.openURL(whatsappUrl).catch(() =>
                              Alert.alert("WhatsApp tidak dapat dibuka", "Coba lagi dari daftar kecocokan.")
                            )
                          }
                          accessibilityRole="button"
                          accessibilityLabel={`Buka WhatsApp ${match.display_name || "teman"}`}
                        >
                          <Ionicons name="chatbubble-ellipses-outline" size={18} color={THEME.emerald} />
                        </Pressable>
                      ) : null}
                      {instagramUrl ? (
                        <Pressable
                          style={styles.matchAction}
                          onPress={() =>
                            void Linking.openURL(instagramUrl).catch(() =>
                              Alert.alert("Instagram tidak dapat dibuka", "Coba lagi dari daftar kecocokan.")
                            )
                          }
                          accessibilityRole="button"
                          accessibilityLabel={`Buka Instagram ${match.display_name || "teman"}`}
                        >
                          <Ionicons name="logo-instagram" size={18} color={THEME.emerald} />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                );
              })
            ) : (
              <View style={styles.matchesState}>
                <Text style={styles.muted}>Belum ada kecocokan. Lanjutkan menemukan teman kampus.</Text>
              </View>
            )}
          </View>
        ) : null}

        {candidate ? (
          <>
            <View style={styles.candidateCard}>
              {candidate.photo_url ? (
                <Image
                  source={{ uri: resolveImageUrl(candidate.photo_url) || undefined }}
                  style={styles.candidatePhoto}
                  contentFit="cover"
                  transition={180}
                />
              ) : (
                <View style={[styles.candidatePhoto, styles.candidatePlaceholder]}>
                  <Ionicons name="person-outline" size={48} color={THEME.textSubtle} />
                </View>
              )}
              <View style={styles.candidateBody}>
                <View style={styles.candidateTitleRow}>
                  <Text style={styles.candidateName} numberOfLines={1}>
                    {candidate.display_name || "Anak Kampus"}
                  </Text>
                  {candidate.batch ? <Text style={styles.batchLabel}>{candidate.batch}</Text> : null}
                </View>
                <Text style={styles.candidateCampus}>
                  {[candidate.campus, candidate.faculty].filter(Boolean).join(" · ") || "Mahasiswa"}
                </Text>
                {candidate.intent ? <Text style={styles.intentLabel}>{candidate.intent.trim()}</Text> : null}
                {candidate.bio ? (
                  <Text style={styles.bio} numberOfLines={5}>
                    {candidate.bio}
                  </Text>
                ) : null}
              </View>
            </View>

            {actionError ? (
              <Text style={styles.errorText} accessibilityRole="alert">
                {actionError}
              </Text>
            ) : null}
            <View style={styles.actionRow}>
              <Pressable
                style={[styles.actionButton, styles.passButton]}
                onPress={() => void sendSwipe(candidate, "pass")}
                disabled={swiping}
                accessibilityRole="button"
                accessibilityLabel="Lewati profil"
              >
                <Ionicons name="close" size={23} color={THEME.rose600} />
              </Pressable>
              <Pressable
                style={[styles.actionButton, styles.superButton]}
                onPress={() => confirmSwipe(candidate, "superlike")}
                disabled={swiping}
                accessibilityRole="button"
                accessibilityLabel="Superlike profil"
              >
                <Ionicons name="star" size={21} color={THEME.amber600} />
              </Pressable>
              <Pressable
                style={[styles.actionButton, styles.likeButton]}
                onPress={() => confirmSwipe(candidate, "like")}
                disabled={swiping}
                accessibilityRole="button"
                accessibilityLabel="Sukai profil"
              >
                {swiping ? (
                  <ActivityIndicator color={THEME.textInverse} />
                ) : (
                  <Ionicons name="heart" size={23} color={THEME.textInverse} />
                )}
              </Pressable>
            </View>
            <Text style={styles.privacyNote}>
              Kontak tidak ditampilkan di kartu. Jika saling menyukai, sistem membuat ruang obrolan dan mengirim
              notifikasi WhatsApp.
            </Text>
          </>
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons name="sparkles-outline" size={36} color={THEME.emerald} />
            <Text style={styles.heading}>Belum ada profil lain</Text>
            <Text style={styles.muted}>Profil baru akan muncul di sini. Coba muat ulang nanti.</Text>
            <Pressable style={styles.secondaryButton} onPress={() => void loadData()} accessibilityRole="button">
              <Text style={styles.secondaryButtonText}>Muat ulang</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.bgCanvas },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
    backgroundColor: THEME.bgCanvas,
  },
  screenContent: { flexGrow: 1, padding: 16, gap: 14 },
  formContent: { padding: 16, gap: 14 },
  screenHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 8,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: THEME.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.emeraldLight,
  },
  headerCopy: { flex: 1, gap: 3 },
  heading: { color: THEME.textInk, fontSize: 18, fontWeight: "800" },
  muted: { color: THEME.textSubtle, fontSize: 13, lineHeight: 19, textAlign: "center" },
  editButton: {
    width: 44,
    height: 44,
    borderRadius: THEME.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.emeraldSoft,
  },
  introCard: {
    alignItems: "center",
    gap: 8,
    padding: 18,
    borderRadius: THEME.radius.card,
    backgroundColor: THEME.bgSurface1,
  },
  centeredNotice: { alignItems: "center", gap: 2, paddingVertical: 6 },
  photoPicker: {
    alignSelf: "center",
    width: 128,
    height: 128,
    borderRadius: THEME.radius.card,
    overflow: "hidden",
    backgroundColor: THEME.emeraldSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  profilePhoto: { width: "100%", height: "100%" },
  photoPlaceholder: { alignItems: "center", gap: 6 },
  photoLabel: { color: THEME.emerald, fontSize: 11, fontWeight: "700" },
  photoBadge: {
    position: "absolute",
    right: 7,
    bottom: 7,
    width: 29,
    height: 29,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  formCard: {
    padding: 16,
    borderRadius: THEME.radius.card,
    backgroundColor: THEME.bgSurface1,
    gap: 8,
  },
  fieldLabel: { color: THEME.textInk, fontSize: 13, fontWeight: "700", marginTop: 6 },
  input: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
    color: THEME.textInk,
    backgroundColor: THEME.bgCanvas,
    fontSize: 14,
  },
  multilineInput: { minHeight: 96, paddingTop: 12 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 3 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgCanvas,
  },
  chipSelected: { borderColor: THEME.emerald, backgroundColor: THEME.emeraldLight },
  chipText: { color: THEME.textMuted, fontSize: 12, fontWeight: "600" },
  chipTextSelected: { color: THEME.emerald, fontWeight: "800" },
  formActions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 8 },
  primaryButton: {
    minHeight: 44,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
  },
  primaryButtonText: { color: THEME.textInverse, fontSize: 14, fontWeight: "800" },
  secondaryButton: {
    minHeight: 42,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgCanvas,
  },
  secondaryButtonText: { color: THEME.emerald, fontSize: 13, fontWeight: "700" },
  disabledButton: { opacity: 0.65 },
  errorText: { color: THEME.rose600, fontSize: 13, lineHeight: 19 },
  linkText: { color: THEME.emerald, fontSize: 13, fontWeight: "700", marginTop: 6 },
  noticeCard: {
    padding: 14,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  candidateCard: {
    overflow: "hidden",
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.card,
    backgroundColor: THEME.bgSurface1,
  },
  candidatePhoto: { width: "100%", height: 310, backgroundColor: THEME.bgSurface2 },
  candidatePlaceholder: { alignItems: "center", justifyContent: "center" },
  candidateBody: { padding: 16, gap: 8 },
  candidateTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  candidateName: { flex: 1, color: THEME.textInk, fontSize: 21, fontWeight: "800" },
  batchLabel: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
    color: THEME.emerald,
    backgroundColor: THEME.emeraldLight,
    fontSize: 11,
    fontWeight: "700",
  },
  candidateCampus: { color: THEME.textSubtle, fontSize: 13 },
  intentLabel: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.radius.pill,
    color: THEME.emerald,
    backgroundColor: THEME.emeraldLight,
    fontSize: 12,
    fontWeight: "700",
  },
  bio: { color: THEME.textMuted, fontSize: 14, lineHeight: 21 },
  actionRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 18 },
  actionButton: {
    width: 56,
    height: 56,
    borderRadius: THEME.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  passButton: { backgroundColor: THEME.rose100 },
  superButton: { backgroundColor: THEME.amber100 },
  likeButton: { borderColor: THEME.emerald, backgroundColor: THEME.emerald },
  privacyNote: { color: THEME.textSubtle, fontSize: 11, lineHeight: 16, textAlign: "center" },
  emptyCard: {
    flex: 1,
    minHeight: 300,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  matchesSection: {
    gap: 10,
    padding: 14,
    borderRadius: THEME.radius.card,
    backgroundColor: THEME.bgSurface1,
  },
  matchesHeading: { color: THEME.textInk, fontSize: 16, fontWeight: "800" },
  matchesState: {
    minHeight: 58,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 8,
  },
  matchRow: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 8,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
  },
  matchPhoto: {
    width: 48,
    height: 48,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface2,
  },
  matchCopy: { flex: 1, gap: 3 },
  matchName: { color: THEME.textInk, fontSize: 14, fontWeight: "700" },
  matchMeta: { color: THEME.textMuted, fontSize: 12 },
  matchIntent: { color: THEME.emerald, fontSize: 11, fontWeight: "600" },
  matchDate: { color: THEME.textSubtle, fontSize: 11 },
  matchActions: { flexDirection: "row", gap: 6 },
  matchAction: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emeraldSoft,
  },
});
