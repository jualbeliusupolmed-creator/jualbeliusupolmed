import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiFetch, uploadWebpImage } from "@/lib/api";
import { THEME } from "@/theme";

type StoreImageField = "logo_url" | "banner_url";

interface StoreDraft {
  store_name: string;
  slug: string;
  tagline: string;
  bio: string;
  store_area: string;
  store_hours: string;
  store_instagram: string;
  store_gmaps: string;
  store_announcement: string;
  store_accent: string;
  store_open: boolean;
  logo_url: string;
  banner_url: string;
}

type StoreProfile = {
  [K in keyof StoreDraft]?: StoreDraft[K] | null;
} & {
  name?: string | null;
  store_status?: string | null;
  store_reject_note?: string | null;
};

const EMPTY_STORE: StoreDraft = {
  store_name: "",
  slug: "",
  tagline: "",
  bio: "",
  store_area: "",
  store_hours: "",
  store_instagram: "",
  store_gmaps: "",
  store_announcement: "",
  store_accent: "emerald",
  store_open: true,
  logo_url: "",
  banner_url: "",
};

const STORE_ACCENTS = [
  { id: "emerald", label: "Hijau", color: "#059669" },
  { id: "blue", label: "Biru", color: "#2563eb" },
  { id: "rose", label: "Merah", color: "#e11d48" },
  { id: "amber", label: "Kuning", color: "#d97706" },
  { id: "violet", label: "Ungu", color: "#7c3aed" },
  { id: "slate", label: "Abu", color: "#334155" },
];

function draftFromProfile(profile: StoreProfile): StoreDraft {
  return {
    store_name: profile.store_name || profile.name || "",
    slug: profile.slug ?? EMPTY_STORE.slug,
    tagline: profile.tagline ?? EMPTY_STORE.tagline,
    bio: profile.bio ?? EMPTY_STORE.bio,
    store_area: profile.store_area ?? EMPTY_STORE.store_area,
    store_hours: profile.store_hours ?? EMPTY_STORE.store_hours,
    store_instagram: profile.store_instagram ?? EMPTY_STORE.store_instagram,
    store_gmaps: profile.store_gmaps ?? EMPTY_STORE.store_gmaps,
    store_announcement: profile.store_announcement ?? EMPTY_STORE.store_announcement,
    store_accent: profile.store_accent ?? EMPTY_STORE.store_accent,
    store_open: profile.store_open ?? EMPTY_STORE.store_open,
    logo_url: profile.logo_url ?? EMPTY_STORE.logo_url,
    banner_url: profile.banner_url ?? EMPTY_STORE.banner_url,
  };
}

function storeStatusLabel(status?: string | null) {
  switch (status) {
    case "aktif":
      return "Toko aktif";
    case "menunggu":
      return "Menunggu peninjauan admin";
    case "ditolak":
      return "Perlu diperbaiki";
    case "draf":
      return "Belum diajukan";
    default:
      return "Status belum tersedia";
  }
}

export default function TokoScreen() {
  const [draft, setDraft] = useState<StoreDraft | null>(null);
  const [storeStatus, setStoreStatus] = useState("");
  const [rejectNote, setRejectNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<StoreImageField | "">("");
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugFeedback, setSlugFeedback] = useState("");
  const [error, setError] = useState("");

  const loadStore = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch<{ toko?: StoreProfile }>("/api/toko");
      if (!response.toko) throw new Error("Data toko belum tersedia.");
      setDraft(draftFromProfile(response.toko));
      setStoreStatus(response.toko.store_status || "");
      setRejectNote(response.toko.store_reject_note || "");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Data toko gagal dimuat. Coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStore();
  }, [loadStore]);

  const update = <K extends keyof StoreDraft>(key: K, value: StoreDraft[K]) => {
    setDraft((current) => current && { ...current, [key]: value });
    if (key === "slug") setSlugFeedback("");
  };

  const pickImage = async (field: StoreImageField) => {
    setError("");
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError("Izinkan akses galeri untuk memilih gambar toko.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: field === "logo_url" ? [1, 1] : [16, 9],
        quality: 0.9,
      });
      if (result.canceled || !result.assets[0]?.uri) return;

      const image = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: field === "logo_url" ? 800 : 1600 } }],
        { compress: 0.85, format: ImageManipulator.SaveFormat.WEBP }
      );

      setUploading(field);
      const url = await uploadWebpImage(image.uri);
      update(field, url);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Gambar toko gagal diunggah."
      );
    } finally {
      setUploading("");
    }
  };

  const checkSlug = async () => {
    const slug = draft?.slug.trim();
    if (!slug) {
      setSlugFeedback("Isi alamat toko untuk memeriksa ketersediaannya.");
      return;
    }

    setCheckingSlug(true);
    setSlugFeedback("");
    try {
      const result = await apiFetch<{
        tersedia?: boolean;
        alasan?: string | null;
        slug?: string;
      }>(`/api/toko/cek-slug?slug=${encodeURIComponent(slug)}`);
      setSlugFeedback(
        result.tersedia
          ? `Alamat /toko/${result.slug || slug} bisa dipakai.`
          : result.alasan || "Alamat tidak tersedia."
      );
    } catch (requestError) {
      setSlugFeedback(
        requestError instanceof Error
          ? requestError.message
          : "Alamat toko belum dapat diperiksa."
      );
    } finally {
      setCheckingSlug(false);
    }
  };

  const saveStore = async () => {
    if (!draft) return;
    if (!draft.store_name.trim()) {
      setError("Nama toko wajib diisi.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const result = await apiFetch<{
        ok?: boolean;
        toko?: StoreProfile;
        gantiAlamat?: boolean;
      }>("/api/toko", {
        method: "PUT",
        body: JSON.stringify(draft),
      });
      if (!result.ok || !result.toko) {
        throw new Error("Perubahan toko belum berhasil disimpan.");
      }

      setDraft(draftFromProfile(result.toko));
      setStoreStatus(result.toko.store_status || "");
      setRejectNote(result.toko.store_reject_note || "");
      setSlugFeedback("");
      Alert.alert(
        "Toko tersimpan",
        result.gantiAlamat
          ? "Alamat toko berubah dan statusnya perlu ditinjau admin kembali."
          : "Perubahan profil toko berhasil disimpan."
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Perubahan toko gagal disimpan. Coba lagi."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
        <View style={styles.center}>
          <ActivityIndicator color={THEME.emerald} />
          <Text style={styles.stateText}>Memuat profil toko…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!draft) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
        <View style={styles.errorState}>
          <Text style={styles.errorText} accessibilityRole="alert">
            {error || "Profil toko belum dapat dimuat."}
          </Text>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => void loadStore()}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>Coba lagi</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.statusBlock}>
            <Text style={styles.statusLabel}>{storeStatusLabel(storeStatus)}</Text>
            <Text style={styles.helper}>
              Toko baru dan perubahan alamat toko tetap mengikuti peninjauan admin.
            </Text>
            {storeStatus === "ditolak" && rejectNote ? (
              <Text style={styles.rejectNote}>Catatan admin: {rejectNote}</Text>
            ) : null}
          </View>

          {!draft.store_name ? (
            <Text style={styles.emptyState}>
              Belum ada profil toko. Isi nama toko dan simpan untuk memulai pengajuan.
            </Text>
          ) : null}

          {error ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Identitas toko</Text>
            <Field label="Nama toko" value={draft.store_name} maxLength={60}
              onChangeText={(value) => update("store_name", value)} />
            <Field label="Alamat toko" value={draft.slug} maxLength={32}
              autoCapitalize="none" placeholder="contoh: warung-kampus"
              onChangeText={(value) => update("slug", value)} />
            <Pressable
              style={styles.secondaryButton}
              onPress={() => void checkSlug()}
              disabled={checkingSlug}
              accessibilityRole="button"
            >
              {checkingSlug ? (
                <ActivityIndicator color={THEME.emerald} />
              ) : (
                <Text style={styles.secondaryButtonText}>Periksa alamat toko</Text>
              )}
            </Pressable>
            {slugFeedback ? <Text style={styles.helper}>{slugFeedback}</Text> : null}
            <Field label="Tagline" value={draft.tagline} maxLength={120}
              onChangeText={(value) => update("tagline", value)} />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tampilan</Text>
            <StoreImageFieldView
              label="Logo toko"
              uri={draft.logo_url}
              uploading={uploading === "logo_url"}
              onChoose={() => void pickImage("logo_url")}
              onRemove={() => update("logo_url", "")}
              square
            />
            <StoreImageFieldView
              label="Sampul toko"
              uri={draft.banner_url}
              uploading={uploading === "banner_url"}
              onChoose={() => void pickImage("banner_url")}
              onRemove={() => update("banner_url", "")}
            />
            <Text style={styles.fieldLabel}>Warna toko</Text>
            <View style={styles.accentOptions}>
              {STORE_ACCENTS.map((accent) => (
                <Pressable
                  key={accent.id}
                  onPress={() => update("store_accent", accent.id)}
                  style={[
                    styles.accentOption,
                    draft.store_accent === accent.id && styles.accentOptionActive,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: draft.store_accent === accent.id }}
                  accessibilityLabel={`Warna ${accent.label}`}
                >
                  <View style={[styles.accentSwatch, { backgroundColor: accent.color }]} />
                  <Text style={styles.accentText}>{accent.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Informasi pembeli</Text>
            <Field label="Area layanan" value={draft.store_area} maxLength={60}
              placeholder="Contoh: sekitar kampus"
              onChangeText={(value) => update("store_area", value)} />
            <Field label="Jam buka" value={draft.store_hours} maxLength={80}
              placeholder="Contoh: setiap hari 09.00–21.00"
              onChangeText={(value) => update("store_hours", value)} />
            <Field label="Instagram" value={draft.store_instagram} maxLength={40}
              autoCapitalize="none" placeholder="nama akun"
              onChangeText={(value) => update("store_instagram", value)} />
            <Field label="Tautan Google Maps" value={draft.store_gmaps} maxLength={250}
              autoCapitalize="none" keyboardType="url"
              placeholder="https://maps.app.goo.gl/…"
              onChangeText={(value) => update("store_gmaps", value)} />
            <Field label="Pengumuman toko" value={draft.store_announcement}
              maxLength={300} multiline
              onChangeText={(value) => update("store_announcement", value)} />
            <Field label="Tentang toko" value={draft.bio} maxLength={500}
              multiline onChangeText={(value) => update("bio", value)} />
            <View style={styles.openRow}>
              <View style={styles.openCopy}>
                <Text style={styles.fieldLabel}>Toko sedang buka</Text>
                <Text style={styles.helper}>
                  Saat tutup, pengunjung tetap dapat melihat produkmu.
                </Text>
              </View>
              <Switch
                value={draft.store_open}
                onValueChange={(value) => update("store_open", value)}
                trackColor={{ true: THEME.emerald }}
                accessibilityLabel="Toko sedang buka"
              />
            </View>
          </View>

          <Pressable
            style={[styles.saveButton, saving && styles.buttonDisabled]}
            onPress={() => void saveStore()}
            disabled={saving || Boolean(uploading)}
            accessibilityRole="button"
          >
            {saving ? (
              <ActivityIndicator color={THEME.textInverse} />
            ) : (
              <Text style={styles.saveButtonText}>Simpan profil toko</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

interface FieldProps {
  label: string;
  value: string;
  maxLength: number;
  placeholder?: string;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  keyboardType?: "default" | "url";
  multiline?: boolean;
  onChangeText: (value: string) => void;
}

function Field({
  label,
  value,
  maxLength,
  placeholder,
  autoCapitalize,
  keyboardType,
  multiline,
  onChangeText,
}: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor={THEME.textSubtle}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        onChangeText={onChangeText}
        style={[styles.input, multiline && styles.multilineInput]}
        accessibilityLabel={label}
      />
    </View>
  );
}

interface StoreImageFieldViewProps {
  label: string;
  uri: string;
  uploading: boolean;
  square?: boolean;
  onChoose: () => void;
  onRemove: () => void;
}

function StoreImageFieldView({
  label,
  uri,
  uploading,
  square = false,
  onChoose,
  onRemove,
}: StoreImageFieldViewProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {uri ? (
        <Image
          source={{ uri }}
          style={[styles.preview, square && styles.logoPreview]}
          contentFit="cover"
          accessibilityLabel={label}
        />
      ) : (
        <Text style={styles.helper}>Belum ada gambar.</Text>
      )}
      <View style={styles.imageActions}>
        <Pressable
          style={styles.secondaryButton}
          onPress={onChoose}
          disabled={uploading}
          accessibilityRole="button"
        >
          {uploading ? (
            <ActivityIndicator color={THEME.emerald} />
          ) : (
            <Text style={styles.secondaryButtonText}>
              {uri ? "Ganti gambar" : "Pilih gambar"}
            </Text>
          )}
        </Pressable>
        {uri ? (
          <Pressable
            style={styles.removeButton}
            onPress={onRemove}
            accessibilityRole="button"
          >
            <Text style={styles.removeText}>Hapus</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.bgCanvas },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 36, gap: 14 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  stateText: { color: THEME.textSubtle, fontSize: 13 },
  statusBlock: {
    gap: 6,
    padding: 14,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface1,
  },
  statusLabel: { color: THEME.textInk, fontSize: 14, fontWeight: "700" },
  helper: { color: THEME.textSubtle, fontSize: 12, lineHeight: 17 },
  rejectNote: { color: THEME.rose600, fontSize: 12, lineHeight: 17 },
  emptyState: {
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
    color: THEME.textInk,
    fontSize: 13,
    lineHeight: 19,
  },
  errorState: { flex: 1, justifyContent: "center", padding: 20, gap: 14 },
  errorText: {
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.rose600,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.rose100,
    color: THEME.rose600,
    fontSize: 13,
    lineHeight: 18,
  },
  section: {
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.card,
    backgroundColor: THEME.bgSurface1,
  },
  sectionTitle: { color: THEME.textInk, fontSize: 16, fontWeight: "800" },
  field: { gap: 6 },
  fieldLabel: { color: THEME.textInk, fontSize: 13, fontWeight: "700" },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgCanvas,
    color: THEME.textInk,
    fontSize: 14,
  },
  multilineInput: { minHeight: 92, paddingTop: 10 },
  secondaryButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgCanvas,
  },
  secondaryButtonText: { color: THEME.emerald, fontSize: 13, fontWeight: "700" },
  preview: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface2,
  },
  logoPreview: { width: 112, aspectRatio: 1 },
  imageActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  removeButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 10 },
  removeText: { color: THEME.rose600, fontSize: 13, fontWeight: "700" },
  accentOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  accentOption: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgCanvas,
  },
  accentOptionActive: { borderColor: THEME.emerald, backgroundColor: THEME.emeraldLight },
  accentSwatch: { width: 16, height: 16, borderRadius: THEME.radius.pill },
  accentText: { color: THEME.textInk, fontSize: 12, fontWeight: "600" },
  openRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgCanvas,
  },
  openCopy: { flex: 1, gap: 4 },
  saveButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
  },
  saveButtonText: { color: THEME.textInverse, fontSize: 14, fontWeight: "800" },
  buttonDisabled: { opacity: 0.6 },
});
