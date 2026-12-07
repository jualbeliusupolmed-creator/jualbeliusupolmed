import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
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
import { CATEGORIES, THEME } from "@/theme";

interface ListingDetailForEdit {
  id: string;
  title?: string;
  description?: string;
  price?: number;
  stock?: number;
  category?: string;
  area?: string;
  seller_name?: string;
  image_url?: string | null;
  images?: string[] | null;
}

export default function EditListingScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const params = useLocalSearchParams<{ id?: string }>();
  const listingId = Array.isArray(params.id) ? params.id[0] : params.id || "";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [categories, setCategories] = useState<string[]>(
    CATEGORIES.filter((c) => c !== "Semua")
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [category, setCategory] = useState("Buku & Referensi");
  const [area, setArea] = useState("");
  const [sellerName, setSellerName] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);

  useEffect(() => {
    if (authLoading) return;
    if (!user.loggedIn) {
      setLoading(false);
      setError("Masuk terlebih dahulu sebagai pemilik iklan untuk mengedit.");
      return;
    }
    if (!listingId) {
      setLoading(false);
      setError("ID iklan tidak valid.");
      return;
    }

    Promise.all([
      apiFetch<{ listing?: ListingDetailForEdit }>(`/api/listings/${encodeURIComponent(listingId)}`),
      apiFetch<{ categories?: Array<{ name?: string } | string> }>("/api/config").catch(() => null),
    ])
      .then(([listingRes, cfgRes]) => {
        const cfgCats = Array.isArray(cfgRes?.categories)
          ? cfgRes.categories
              .map((c) => (typeof c === "string" ? c : String(c?.name || "")))
              .filter(Boolean)
          : [];
        if (cfgCats.length > 0) setCategories(cfgCats);

        const l = listingRes?.listing;
        if (!l) throw new Error("Data iklan tidak ditemukan.");
        setTitle(l.title || "");
        setDescription(l.description || "");
        setPrice(String(l.price ?? ""));
        setStock(String(l.stock ?? 1));
        setCategory(l.category || cfgCats[0] || "Lainnya");
        setArea(l.area || "");
        setSellerName(l.seller_name || "");
        const existing = Array.isArray(l.images) && l.images.length > 0
          ? l.images
          : l.image_url
            ? [l.image_url]
            : [];
        setPhotos(existing.filter(Boolean));
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Gagal memuat data iklan.");
      })
      .finally(() => setLoading(false));
  }, [authLoading, listingId, user.loggedIn]);

  const addPhoto = async () => {
    if (photos.length >= 5) {
      Alert.alert("Maksimal 5 foto", "Hapus salah satu foto jika ingin mengganti.");
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Izin diperlukan", "Izinkan akses galeri untuk memilih foto produk.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.9,
    });
    if (res.canceled || !res.assets[0]?.uri) return;
    const processed = await ImageManipulator.manipulateAsync(
      res.assets[0].uri,
      [{ resize: { width: 1200 } }],
      { compress: 0.85, format: ImageManipulator.SaveFormat.WEBP }
    );
    setPhotos((prev) => [...prev, processed.uri]);
  };

  const handleSave = async () => {
    const cleanedTitle = title.trim();
    const numPrice = Number(price.replace(/\D+/g, ""));
    const numStock = Math.max(1, Math.min(9999, Number(stock.replace(/\D+/g, "")) || 1));
    if (cleanedTitle.length < 5 || cleanedTitle.length > 80) {
      Alert.alert("Judul tidak valid", "Judul harus 5–80 karakter.");
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice < 0) {
      Alert.alert("Harga tidak valid", "Masukkan harga rupiah dengan benar.");
      return;
    }

    setSaving(true);
    try {
      const uploadedImages: string[] = [];
      for (const uri of photos) {
        if (uri.startsWith("http") || uri.startsWith("/")) {
          uploadedImages.push(uri);
        } else {
          const uploaded = await uploadWebpImage(uri);
          uploadedImages.push(uploaded);
        }
      }

      const res = await apiFetch<{ reVerify?: boolean }>(
        `/api/listings/${encodeURIComponent(listingId)}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            action: "edit",
            seller_name: sellerName.trim() || undefined,
            title: cleanedTitle,
            description: description.trim(),
            price: numPrice,
            stock: numStock,
            category,
            area: area.trim(),
            image_url: uploadedImages[0] || null,
            images: uploadedImages,
          }),
        }
      );

      Alert.alert(
        "Perubahan disimpan",
        res?.reVerify
          ? "Perubahan akan ditinjau admin sebelum tayang kembali."
          : "Iklan kamu berhasil diperbarui.",
        [{ text: "OK", onPress: () => router.replace("/akun") }]
      );
    } catch (err) {
      Alert.alert("Gagal menyimpan", err instanceof Error ? err.message : "Coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || authLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={THEME.emerald} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.btn} onPress={() => router.replace("/akun")}>
          <Text style={styles.btnText}>Ke Dashboard Penjual</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <Text style={styles.label}>Foto Produk (Maks 5)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoRow}>
          {photos.map((uri, idx) => (
            <View key={`${uri}-${idx}`} style={styles.photoBox}>
              <Image source={{ uri: resolveImageUrl(uri) || uri }} style={styles.photoImg} contentFit="cover" />
              <Pressable
                style={styles.removePhoto}
                onPress={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
              >
                <Ionicons name="close" size={14} color={THEME.textInverse} />
              </Pressable>
            </View>
          ))}
          {photos.length < 5 ? (
            <Pressable style={styles.addPhotoBox} onPress={() => void addPhoto()}>
              <Ionicons name="camera-outline" size={24} color={THEME.emerald} />
              <Text style={styles.addPhotoText}>Tambah</Text>
            </Pressable>
          ) : null}
        </ScrollView>

        <Text style={styles.label}>Judul Iklan *</Text>
        <TextInput value={title} onChangeText={setTitle} maxLength={80} style={styles.input} />

        <Text style={styles.label}>Kategori *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {categories.map((cat) => (
            <Pressable
              key={cat}
              onPress={() => setCategory(cat)}
              style={[styles.chip, category === cat && styles.chipActive]}
            >
              <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>{cat}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.label}>Harga (Rp) *</Text>
        <TextInput value={price} onChangeText={setPrice} keyboardType="number-pad" style={styles.input} />

        <Text style={styles.label}>Stok</Text>
        <TextInput value={stock} onChangeText={setStock} keyboardType="number-pad" style={styles.input} />

        <Text style={styles.label}>Area / Titik COD Kampus</Text>
        <TextInput
          value={area}
          onChangeText={setArea}
          placeholder="Contoh: Pendopo USU / Padang Bulan"
          style={styles.input}
        />

        <Text style={styles.label}>Deskripsi</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={3000}
          style={[styles.input, styles.textArea]}
        />

        <Pressable disabled={saving} onPress={() => void handleSave()} style={styles.btn}>
          {saving ? (
            <ActivityIndicator color={THEME.textInverse} />
          ) : (
            <Text style={styles.btnText}>Simpan Perubahan Iklan</Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 14, gap: 14, paddingBottom: 40 },
  center: { flex: 1, backgroundColor: THEME.bgCanvas, justifyContent: "center", alignItems: "center", padding: 20, gap: 12 },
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
  textArea: { height: 110, paddingTop: 10, textAlignVertical: "top" },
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
  photoRow: { gap: 10, paddingVertical: 4 },
  photoBox: { width: 84, height: 84, borderRadius: THEME.radius.md, overflow: "hidden", position: "relative" },
  photoImg: { width: "100%", height: "100%" },
  removePhoto: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  addPhotoBox: {
    width: 84,
    height: 84,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: THEME.emerald,
    backgroundColor: THEME.bgCanvas,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  addPhotoText: { fontSize: 11, fontWeight: "700", color: THEME.emerald },
  btn: {
    marginTop: 8,
    height: 46,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  btnText: { fontSize: 14, fontWeight: "800", color: THEME.textInverse },
  errorText: { fontSize: 13.5, color: THEME.rose600, textAlign: "center" },
});
