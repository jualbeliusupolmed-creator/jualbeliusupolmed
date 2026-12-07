import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch, resolveImageUrl, uploadWebpImage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { THEME } from "@/theme";

interface CampusOption {
  id: string;
  shortName: string;
}

const ORG_CATEGORIES = [
  { id: "bem_hima", label: "BEM & Himpunan" },
  { id: "olahraga", label: "Olahraga" },
  { id: "seni_budaya", label: "Seni & Budaya" },
  { id: "riset_teknologi", label: "Riset & Teknologi" },
  { id: "keagamaan", label: "Keagamaan" },
  { id: "media_pers", label: "Pers & Media" },
  { id: "sosial_lingkungan", label: "Sosial & Lingkungan" },
] as const;

export default function OrganisasiDaftarScreen() {
  const router = useRouter();
  const { user, refreshSession } = useAuth();
  const [campuses, setCampuses] = useState<CampusOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [ukmName, setUkmName] = useState("");
  const [category, setCategory] = useState<string>("bem_hima");
  const [campus, setCampus] = useState("");
  const [faculty, setFaculty] = useState("");
  const [instagram, setInstagram] = useState("");
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [logoUri, setLogoUri] = useState("");

  useEffect(() => {
    apiFetch<{ campuses?: CampusOption[] }>("/api/kampus")
      .then((res) => {
        const list = Array.isArray(res?.campuses)
          ? res.campuses.filter((c) => c?.id && c?.shortName)
          : [];
        setCampuses(list);
        if (list.length > 0) {
          const userCampus = String(user.profile?.campus || "").toUpperCase();
          const matched = list.find((c) => c.shortName.toUpperCase() === userCampus) || list[0];
          setCampus(matched.shortName);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user.profile?.campus]);

  const pickLogo = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Izin diperlukan", "Izinkan akses galeri untuk memilih logo organisasi.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });
    if (res.canceled || !res.assets[0]?.uri) return;
    const processed = await ImageManipulator.manipulateAsync(
      res.assets[0].uri,
      [{ resize: { width: 1000 } }],
      { compress: 0.85, format: ImageManipulator.SaveFormat.WEBP }
    );
    setLogoUri(processed.uri);
  };

  const handleSubmit = async () => {
    if (!user.loggedIn || !user.wa || user.wa.startsWith("google_")) {
      Alert.alert(
        "WhatsApp diperlukan",
        "Masuk dan tautkan nomor WhatsApp terlebih dahulu sebelum mendaftarkan organisasi.",
        [
          { text: "Batal", style: "cancel" },
          { text: "Ke Akun", onPress: () => router.push("/akun") },
        ]
      );
      return;
    }
    if (ukmName.trim().length < 3) {
      Alert.alert("Nama terlalu pendek", "Nama organisasi / UKM minimal 3 karakter.");
      return;
    }
    if (!campus) {
      Alert.alert("Kampus belum dipilih", "Pilih kampus aktif organisasi.");
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert("Email tidak valid", "Periksa format email organisasi.");
      return;
    }
    if (password.trim() && password.trim().length < 6) {
      Alert.alert("Kata sandi terlalu pendek", "Password akun organisasi minimal 6 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      let photoUrl: string | undefined;
      if (logoUri) {
        photoUrl = await uploadWebpImage(logoUri);
      }
      const res = await apiFetch<{
        success?: boolean;
        message?: string;
        organization?: { ukm_verified?: boolean };
      }>("/api/organisasi/daftar", {
        method: "POST",
        body: JSON.stringify({
          ukm_name: ukmName.trim(),
          ukm_category: category,
          campus,
          faculty: faculty.trim(),
          ukm_instagram: instagram.trim(),
          contact_name: user.name?.trim() || "Pengurus UKM",
          contact_wa: user.wa,
          bio: bio.trim(),
          email: email.trim().toLowerCase() || undefined,
          password: password.trim() || undefined,
          invite_code: inviteCode.trim(),
          photo_url: photoUrl,
        }),
      });
      await refreshSession();
      Alert.alert(
        res?.organization?.ukm_verified ? "Organisasi Terverifikasi!" : "Organisasi Terdaftar",
        res?.message || "Profil organisasi berhasil disimpan dan tampil di direktori.",
        [{ text: "Lihat Direktori", onPress: () => router.replace("/organisasi") }]
      );
    } catch (err) {
      Alert.alert("Pendaftaran gagal", err instanceof Error ? err.message : "Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={THEME.emerald} size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.heroCard}>
        <Text style={styles.heroTitle}>Daftarkan Organisasi & UKM</Text>
        <Text style={styles.heroSub}>
          Buat etalase resmi untuk BEM, Himpunan, atau UKM kampusmu dan buka rekrutmen anggota (Oprec) langsung di Kampus Kita.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Logo Organisasi (Opsional)</Text>
        <Pressable onPress={() => void pickLogo()} style={styles.logoPicker}>
          {logoUri ? (
            <Image source={{ uri: resolveImageUrl(logoUri) || logoUri }} style={styles.logoImg} contentFit="cover" />
          ) : (
            <View style={styles.logoPlaceholder}>
              <Ionicons name="camera-outline" size={24} color={THEME.emerald} />
              <Text style={styles.logoText}>Pilih Logo Persegi</Text>
            </View>
          )}
        </Pressable>

        <Text style={styles.label}>Nama Organisasi / UKM *</Text>
        <TextInput
          value={ukmName}
          onChangeText={setUkmName}
          placeholder="Contoh: Himpunan Mahasiswa Ilmu Komputer"
          style={styles.input}
        />

        <Text style={styles.label}>Kategori *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {ORG_CATEGORIES.map((cat) => (
            <Pressable
              key={cat.id}
              onPress={() => setCategory(cat.id)}
              style={[styles.chip, category === cat.id && styles.chipActive]}
            >
              <Text style={[styles.chipText, category === cat.id && styles.chipTextActive]}>{cat.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.label}>Kampus *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {campuses.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setCampus(c.shortName)}
              style={[styles.chip, campus === c.shortName && styles.chipActive]}
            >
              <Text style={[styles.chipText, campus === c.shortName && styles.chipTextActive]}>{c.shortName}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.label}>Fakultas / Unit (Opsional)</Text>
        <TextInput
          value={faculty}
          onChangeText={setFaculty}
          placeholder="Contoh: Fasilkom-TI"
          style={styles.input}
        />

        <Text style={styles.label}>Instagram Organisasi (Opsional)</Text>
        <TextInput
          value={instagram}
          onChangeText={setInstagram}
          placeholder="@himalkom.usu"
          autoCapitalize="none"
          style={styles.input}
        />

        <Text style={styles.label}>Deskripsi Singkat / Bio</Text>
        <TextInput
          value={bio}
          onChangeText={setBio}
          placeholder="Ceritakan fokus kegiatan, divisi, atau prestasi organisasi..."
          multiline
          style={[styles.input, styles.textArea]}
        />

        <Text style={styles.label}>Kode Undangan Resmi (Opsional)</Text>
        <TextInput
          value={inviteCode}
          onChangeText={setInviteCode}
          placeholder="Jika punya kode verifikasi pengurus"
          autoCapitalize="characters"
          style={styles.input}
        />

        <Text style={styles.label}>Email Organisasi (Opsional)</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="sekretariat@ukm.ac.id"
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
        />

        <Text style={styles.label}>Kata Sandi Akun Organisasi (Opsional)</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Minimal 6 karakter"
          secureTextEntry
          style={styles.input}
        />

        <Pressable disabled={submitting} onPress={() => void handleSubmit()} style={styles.submitBtn}>
          {submitting ? (
            <ActivityIndicator color={THEME.textInverse} />
          ) : (
            <Text style={styles.submitText}>Daftarkan Organisasi</Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 14, gap: 14, paddingBottom: 40 },
  center: { flex: 1, backgroundColor: THEME.bgCanvas, alignItems: "center", justifyContent: "center" },
  heroCard: {
    borderRadius: THEME.radius.card,
    backgroundColor: THEME.emeraldSoft,
    borderWidth: 1,
    borderColor: THEME.emeraldLight,
    padding: 16,
    gap: 4,
  },
  heroTitle: { fontSize: 18, fontWeight: "800", color: THEME.emeraldForest },
  heroSub: { fontSize: 12.5, color: THEME.textMuted, lineHeight: 18 },
  card: {
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    padding: 16,
    gap: 10,
  },
  label: { fontSize: 12, fontWeight: "700", color: THEME.textSecondary, marginTop: 4 },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: THEME.radius.md,
    paddingHorizontal: 12,
    backgroundColor: THEME.bgCanvas,
    color: THEME.textInk,
    fontSize: 14,
  },
  textArea: { height: 92, paddingTop: 10, textAlignVertical: "top" },
  chipRow: { gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  chipActive: { backgroundColor: THEME.emerald, borderColor: THEME.emerald },
  chipText: { fontSize: 12, fontWeight: "700", color: THEME.textMuted },
  chipTextActive: { color: THEME.textInverse },
  logoPicker: {
    width: 96,
    height: 96,
    borderRadius: THEME.radius.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: THEME.emerald,
    backgroundColor: THEME.bgCanvas,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  logoImg: { width: "100%", height: "100%" },
  logoPlaceholder: { alignItems: "center", gap: 4, padding: 6 },
  logoText: { fontSize: 11, fontWeight: "700", color: THEME.emerald, textAlign: "center" },
  submitBtn: {
    marginTop: 8,
    height: 46,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  submitText: { fontSize: 14, fontWeight: "800", color: THEME.textInverse },
});
