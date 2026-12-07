import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch, uploadWebpImage } from "@/lib/api";
import { THEME } from "@/theme";

interface Props {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export default function OprecCreateModal({ visible, onClose, onCreated }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [requirements, setRequirements] = useState("");
  const [divisions, setDivisions] = useState("");
  const [bannerUri, setBannerUri] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const pickBanner = async () => {
    setError("");
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError("Izinkan akses galeri untuk memilih banner Oprec.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.9,
      });
      if (result.canceled || !result.assets[0]?.uri) return;
      const image = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1600 } }],
        { compress: 0.85, format: ImageManipulator.SaveFormat.WEBP }
      );
      setBannerUri(image.uri);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Banner Oprec gagal dipilih."
      );
    }
  };

  const submit = async () => {
    const [year, month, day] = deadline.trim().split("-").map(Number);
    const parsedDeadline = new Date(year, month - 1, day, 23, 59, 59);
    const divisionList = divisions
      .split(/\n|,/)
      .map((division) => division.trim())
      .filter(Boolean);

    if (title.trim().length < 5) {
      setError("Judul Oprec minimal 5 karakter.");
      return;
    }
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(deadline.trim()) ||
      !Number.isFinite(parsedDeadline.getTime()) ||
      parsedDeadline.getFullYear() !== year ||
      parsedDeadline.getMonth() !== month - 1 ||
      parsedDeadline.getDate() !== day
    ) {
      setError("Isi deadline dengan format YYYY-MM-DD.");
      return;
    }
    if (parsedDeadline.getTime() < Date.now()) {
      setError("Deadline harus hari ini atau setelahnya.");
      return;
    }
    if (divisionList.length === 0) {
      setError("Tambahkan minimal satu divisi.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      let bannerUrl = "";
      if (bannerUri) {
        setUploadingBanner(true);
        bannerUrl = await uploadWebpImage(bannerUri);
      }
      await apiFetch("/api/oprec", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          deadline: parsedDeadline.toISOString(),
          requirements: requirements.trim(),
          divisions: divisionList,
          custom_fields: [],
          banner_url: bannerUrl || null,
        }),
      });
      setTitle("");
      setDescription("");
      setDeadline("");
      setRequirements("");
      setDivisions("");
      setBannerUri("");
      onCreated();
      onClose();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Oprec gagal disimpan. Coba lagi."
      );
    } finally {
      setUploadingBanner(false);
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Buka Oprec</Text>
            <Text style={styles.subtitle}>
              Data ini disimpan melalui API yang sama dengan web.
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Tutup form Oprec"
          >
            <Text style={styles.closeText}>Tutup</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {error ? (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          <Field label="Judul Oprec" value={title} onChangeText={setTitle} required />
          <Field
            label="Deadline (YYYY-MM-DD)"
            value={deadline}
            onChangeText={setDeadline}
            placeholder="2027-01-31"
            required
          />
          <Field
            label="Divisi (pisahkan dengan baris baru atau koma)"
            value={divisions}
            onChangeText={setDivisions}
            placeholder={"Acara\nPublikasi\nDokumentasi"}
            multiline
            required
          />
          <Field
            label="Deskripsi"
            value={description}
            onChangeText={setDescription}
            multiline
          />
          <Field
            label="Persyaratan"
            value={requirements}
            onChangeText={setRequirements}
            multiline
          />
          <View style={styles.field}>
            <Text style={styles.label}>Banner Oprec (opsional)</Text>
            {bannerUri ? (
              <Image
                source={{ uri: bannerUri }}
                style={styles.bannerPreview}
                contentFit="cover"
                accessibilityLabel="Pratinjau banner Oprec"
              />
            ) : null}
            <Pressable
              onPress={() => void pickBanner()}
              disabled={uploadingBanner || submitting}
              style={({ pressed }) => [
                styles.bannerButton,
                pressed && styles.pressed,
                (uploadingBanner || submitting) && styles.disabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel={bannerUri ? "Ganti banner Oprec" : "Pilih banner Oprec"}
              accessibilityState={{ disabled: uploadingBanner || submitting }}
            >
              <Text style={styles.bannerButtonText}>
                {bannerUri ? "Ganti banner" : "Pilih banner"}
              </Text>
            </Pressable>
            {bannerUri ? (
              <Pressable
                onPress={() => setBannerUri("")}
                disabled={submitting}
                accessibilityRole="button"
                accessibilityLabel="Hapus banner Oprec"
              >
                <Text style={styles.removeBannerText}>Hapus banner</Text>
              </Pressable>
            ) : null}
          </View>
          <Text style={styles.note}>
            Banner dikirim sebagai gambar WebP. Pertanyaan yang meminta lampiran
            masih perlu dibuat lewat website.
          </Text>
          <Pressable
            disabled={submitting}
            onPress={() => void submit()}
            style={({ pressed }) => [
              styles.submitButton,
              pressed && !submitting && styles.pressed,
              submitting && styles.disabled,
            ]}
            accessibilityRole="button"
            accessibilityState={{ disabled: submitting }}
          >
            {submitting ? (
              <View style={styles.submitBusy}>
                <ActivityIndicator color={THEME.textInverse} />
                <Text style={styles.submitText}>
                  {uploadingBanner ? "Mengunggah banner..." : "Menyimpan Oprec..."}
                </Text>
              </View>
            ) : (
              <Text style={styles.submitText}>Publikasikan Oprec</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  required = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  required?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? " *" : ""}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={THEME.textSubtle}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        style={[styles.input, multiline && styles.multiline]}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bgCanvas },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  headerCopy: { flex: 1, gap: 4 },
  title: { color: THEME.textInk, fontSize: 20, fontWeight: "800" },
  subtitle: { color: THEME.textSubtle, fontSize: 12, lineHeight: 17 },
  closeButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface1,
  },
  closeText: { color: THEME.textInk, fontSize: 13, fontWeight: "700" },
  content: { gap: 16, padding: 18, paddingBottom: 36 },
  field: { gap: 7 },
  label: { color: THEME.textInk, fontSize: 13, fontWeight: "700" },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: THEME.radius.md,
    paddingHorizontal: 12,
    color: THEME.textInk,
    backgroundColor: THEME.bgCanvas,
    fontSize: 14,
  },
  multiline: { minHeight: 96, paddingTop: 12 },
  note: { color: THEME.textSubtle, fontSize: 12, lineHeight: 18 },
  bannerPreview: { width: "100%", aspectRatio: 16 / 9, borderRadius: THEME.radius.md },
  bannerButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface1,
  },
  bannerButtonText: { color: THEME.textInk, fontSize: 13, fontWeight: "700" },
  removeBannerText: { color: THEME.rose600, fontSize: 12, fontWeight: "700" },
  submitBusy: { flexDirection: "row", alignItems: "center", gap: 8 },
  errorBox: {
    borderWidth: 1,
    borderColor: THEME.rose600,
    backgroundColor: THEME.rose100,
    borderRadius: THEME.radius.md,
    padding: 12,
  },
  errorText: { color: THEME.rose600, fontSize: 13, lineHeight: 18 },
  submitButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
  },
  submitText: { color: THEME.textInverse, fontSize: 14, fontWeight: "800" },
  disabled: { opacity: 0.6 },
  pressed: { opacity: 0.72 },
});
