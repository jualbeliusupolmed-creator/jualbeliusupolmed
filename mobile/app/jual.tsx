import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import * as WebBrowser from "expo-web-browser";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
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
import { BASE_URL, apiFetch, uploadWebpImage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { THEME } from "@/theme";

const LISTING_TYPES = [
  { key: "barang", label: "Barang" },
  { key: "jasa", label: "Jasa" },
  { key: "sewa", label: "Sewa" },
  { key: "poster", label: "Poster" },
] as const;

const SELL_CATEGORIES = [
  "Elektronik",
  "Buku Kuliah",
  "Buku",
  "Fashion",
  "Makanan",
  "Kos",
  "Jasa",
  "Perlengkapan Kuliah",
  "Lainnya",
];

const RENTAL_PERIODS = ["harian", "mingguan", "bulanan"] as const;

const SPEC_FIELDS_BY_CATEGORY: Record<
  string,
  Array<{ key: string; label: string; placeholder: string }>
> = {
  Elektronik: [
    { key: "brand", label: "Brand", placeholder: "Apple, Asus, Lenovo" },
    { key: "model", label: "Model", placeholder: "MacBook Air M1, Vivobook 14" },
    { key: "storage", label: "RAM / Storage", placeholder: "8 GB / 256 GB SSD" },
    { key: "warranty", label: "Garansi", placeholder: "Tidak ada / sisa 3 bulan" },
    { key: "minus", label: "Minus", placeholder: "Battery health 84%, lecet tipis" },
  ],
  Fashion: [
    { key: "size", label: "Ukuran", placeholder: "M, 38, all size" },
    { key: "gender", label: "Cocok untuk", placeholder: "Pria, wanita, unisex" },
    { key: "material", label: "Bahan", placeholder: "Cotton combed, denim" },
    { key: "condition_note", label: "Kondisi detail", placeholder: "Like new, dipakai 2x" },
  ],
  Buku: [
    { key: "author", label: "Penulis", placeholder: "Tulis nama penulis" },
    { key: "publisher", label: "Penerbit", placeholder: "Gramedia, Erlangga" },
    { key: "year", label: "Tahun / Edisi", placeholder: "2023 / edisi 4" },
    { key: "notes", label: "Coretan / highlight", placeholder: "Tanpa coretan / ada tipis" },
  ],
  "Buku Kuliah": [
    { key: "course", label: "Mata kuliah", placeholder: "Kalkulus, Anatomi" },
    { key: "semester", label: "Semester", placeholder: "Semester 1, 3, 5" },
    { key: "author", label: "Penulis", placeholder: "Purcell, dll" },
    { key: "notes", label: "Coretan / highlight", placeholder: "Tanpa coretan / rangkuman" },
  ],
  Makanan: [
    { key: "variant", label: "Varian", placeholder: "Coklat, pedas, mix" },
    { key: "portion", label: "Porsi / ukuran", placeholder: "250 gr, 1 box" },
    { key: "preorder", label: "Sistem order", placeholder: "Ready / PO H-1" },
    { key: "pickup", label: "Pickup / antar", placeholder: "COD USU, delivery sekitar kampus" },
  ],
  Kos: [
    { key: "gender", label: "Putra / Putri", placeholder: "Putra, putri, campur" },
    { key: "bathroom", label: "Kamar mandi", placeholder: "Dalam / luar" },
    { key: "facilities", label: "Fasilitas utama", placeholder: "AC, WiFi, laundry" },
    { key: "distance", label: "Jarak ke kampus", placeholder: "5 menit ke USU" },
  ],
  Jasa: [
    { key: "service_type", label: "Jenis jasa", placeholder: "Desain poster, edit video, les" },
    { key: "turnaround", label: "Estimasi selesai", placeholder: "2 jam, 1 hari" },
    { key: "revisions", label: "Revisi", placeholder: "2x revisi minor" },
    { key: "coverage", label: "Area layanan", placeholder: "USU, POLMED, online" },
  ],
};

export default function JualScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string; category?: string }>();
  const { user } = useAuth();

  const initialType =
    params.type === "jasa" || params.type === "sewa" || params.type === "poster"
      ? params.type
      : "barang";
  const initialCategory =
    params.category || (initialType === "jasa" ? "Jasa" : SELL_CATEGORIES[0]);

  const [listingType, setListingType] = useState<(typeof LISTING_TYPES)[number]["key"]>(initialType);
  const [rentalPeriod, setRentalPeriod] = useState<(typeof RENTAL_PERIODS)[number]>("harian");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [sellerName, setSellerName] = useState(user.profile?.name || user.name || "");
  const [category, setCategory] = useState<string>(initialCategory);
  const [condition, setCondition] = useState("Bekas Bagus");
  const [negotiable, setNegotiable] = useState(true);
  const [contactConsent, setContactConsent] = useState(true);
  const [campus, setCampus] = useState(user.profile?.campus || "USU");
  const [area, setArea] = useState("");
  const [description, setDescription] = useState("");
  const [specs, setSpecs] = useState<Record<string, string>>({});
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const activeSpecFields = useMemo(
    () => SPEC_FIELDS_BY_CATEGORY[category] || SPEC_FIELDS_BY_CATEGORY.Elektronik,
    [category]
  );

  const handleSelectType = (nextType: (typeof LISTING_TYPES)[number]["key"]) => {
    setListingType(nextType);
    if (nextType === "jasa") {
      setCategory("Jasa");
    } else if (category === "Jasa") {
      setCategory("Elektronik");
    }
  };

  const pickImage = async () => {
    if (imageUris.length >= 5) {
      Alert.alert("Maksimal 5 foto", "Hapus salah satu foto terlebih dahulu untuk menambah yang baru.");
      return;
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Izin diperlukan", "Izinkan akses galeri untuk memilih foto barang.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 5 - imageUris.length,
      quality: 0.9,
    });

    if (result.canceled || !result.assets?.length) return;

    const processed: string[] = [];
    for (const asset of result.assets.slice(0, 5 - imageUris.length)) {
      const manipulated = await ImageManipulator.manipulateAsync(
        asset.uri,
        [{ resize: { width: 1200 } }],
        { compress: 0.84, format: ImageManipulator.SaveFormat.WEBP }
      );
      processed.push(manipulated.uri);
    }
    setImageUris((prev) => [...prev, ...processed].slice(0, 5));
  };

  const removePhoto = (idx: number) => {
    setImageUris((prev) => prev.filter((_, i) => i !== idx));
  };

  const applyDescTemplate = () => {
    const templateLines = activeSpecFields.map((f) => `${f.label}: ${specs[f.key] || "-"}`);
    if (listingType === "sewa") {
      templateLines.push(`Periode sewa: ${rentalPeriod}`);
    }
    templateLines.push("Lokasi COD: Sekitar Kampus");
    setDescription((prev) => (prev.trim() ? `${prev.trim()}\n\n${templateLines.join("\n")}` : templateLines.join("\n")));
  };

  const handleSubmit = async () => {
    if (!user.loggedIn) {
      Alert.alert("Belum Masuk", "Silakan login dulu di tab Akun untuk memasang iklan.", [
        { text: "Ke Halaman Akun", onPress: () => router.replace("/akun") },
        { text: "Batal", style: "cancel" },
      ]);
      return;
    }
    if (title.trim().length < 5) {
      Alert.alert("Judul terlalu pendek", "Tulis judul iklan minimal 5 karakter.");
      return;
    }
    if (sellerName.trim().length < 2) {
      Alert.alert("Nama penjual belum lengkap", "Masukkan nama penjual minimal 2 karakter.");
      return;
    }
    if (!user.wa) {
      Alert.alert("Nomor WhatsApp belum tertaut", "Tautkan WhatsApp di halaman Akun sebelum memasang iklan.", [
        { text: "Ke Akun", onPress: () => router.replace("/akun") },
        { text: "Batal", style: "cancel" },
      ]);
      return;
    }
    if (!contactConsent) {
      Alert.alert(
        "Persetujuan kontak diperlukan",
        "Setujui agar nomor WhatsApp akunmu terhubung untuk komunikasi pembeli."
      );
      return;
    }
    const numericStock = Number(stock);
    if (!Number.isSafeInteger(numericStock) || numericStock < 1 || numericStock > 9999) {
      Alert.alert("Stok tidak valid", "Masukkan stok antara 1 dan 9.999.");
      return;
    }

    setSubmitting(true);
    try {
      const uploadedUrls: string[] = [];
      for (const uri of imageUris) {
        const url = await uploadWebpImage(uri);
        if (url) uploadedUrls.push(url);
      }

      const numericPrice = Number(price.replace(/\D+/g, "")) || 0;
      const cleanedSpecs = Object.fromEntries(
        Object.entries(specs)
          .filter(([, val]) => val.trim().length > 0)
          .map(([k, val]) => [k, val.trim()])
      );

      const finalDescription = negotiable && !description.toLowerCase().includes("nego")
        ? `${description.trim()}${description.trim() ? "\n" : ""}(Bisa nego)`
        : description.trim();

      const res = await apiFetch<{
        paymentUrl?: string | null;
        amount?: number;
        pending_payment?: boolean;
        listing?: { status?: string };
        message?: string;
      }>("/api/listings", {
        method: "POST",
        body: JSON.stringify({
          seller_name: sellerName.trim(),
          seller_wa: user.wa,
          title: title.trim(),
          price: numericPrice,
          stock: numericStock,
          category,
          type: listingType,
          rental_period: listingType === "sewa" ? rentalPeriod : undefined,
          condition: condition === "Baru" ? "new" : "used",
          campus: campus.trim() || "USU",
          area: area.trim() || undefined,
          description: finalDescription,
          specs: cleanedSpecs,
          image_url: uploadedUrls[0] || undefined,
          images: uploadedUrls,
        }),
      });

      if (res?.paymentUrl) {
        const fullPayUrl = res.paymentUrl.startsWith("http")
          ? res.paymentUrl
          : `${BASE_URL}${res.paymentUrl}`;
        Alert.alert(
          "Menunggu Pembayaran",
          `Biaya tayang ${res.amount ? `Rp ${res.amount.toLocaleString("id-ID")}` : ""} diperlukan untuk mengaktifkan iklan ini.`,
          [
            {
              text: "Bayar Sekarang",
              onPress: () => {
                void WebBrowser.openBrowserAsync(fullPayUrl);
                router.replace("/akun");
              },
            },
            { text: "Lihat Dashboard", onPress: () => router.replace("/akun") },
          ]
        );
        return;
      }

      const waitingForPayment = res?.pending_payment || res?.listing?.status === "pending";
      Alert.alert(
        waitingForPayment ? "Menunggu Pembayaran" : "Berhasil Tayang!",
        res?.message || (waitingForPayment
          ? "Iklan tersimpan. Selesaikan pembayaran agar iklan langsung tayang."
          : "Iklanmu sudah aktif dan muncul di Kampus Kita."),
        [{ text: waitingForPayment ? "Lihat Akun" : "Lihat Beranda", onPress: () => router.replace(waitingForPayment ? "/akun" : "/(tabs)") }]
      );
    } catch (err: any) {
      Alert.alert("Gagal memasang iklan", err?.message || "Periksa kembali data iklan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.introCard}>
        <View style={styles.introIcon}>
          <Ionicons name="cube-outline" size={22} color={THEME.emerald} />
        </View>
        <View style={styles.introCopy}>
          <Text style={styles.introTitle}>Pasang barangmu dengan mudah</Text>
          <Text style={styles.introDescription}>
            Lengkapi detailnya, lalu iklanmu langsung tayang.
          </Text>
        </View>
      </View>

      {/* Listing Type Selector */}
      <View style={styles.field}>
        <Text style={styles.label}>Jenis Iklan</Text>
        <View style={styles.chipsWrap}>
          {LISTING_TYPES.map((t) => {
            const active = listingType === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => handleSelectType(t.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {listingType === "sewa" ? (
        <View style={styles.field}>
          <Text style={styles.label}>Periode Sewa</Text>
          <View style={styles.chipsWrap}>
            {RENTAL_PERIODS.map((p) => {
              const active = rentalPeriod === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => setRentalPeriod(p)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    Per {p}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Multi-photo WebP gallery picker (max 5) */}
      <View style={styles.field}>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Foto Produk (Otomatis WebP, maks. 5)</Text>
          <Text style={styles.subLabel}>{imageUris.length}/5</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoRow}>
          <Pressable style={styles.addPhotoBox} onPress={pickImage}>
            <Ionicons name="camera-outline" size={26} color={THEME.emerald} />
            <Text style={styles.addPhotoText}>Tambah Foto</Text>
          </Pressable>
          {imageUris.map((uri, idx) => (
            <View key={`${uri}-${idx}`} style={styles.thumbWrap}>
              <Image source={{ uri }} style={styles.thumbImg} contentFit="cover" />
              <Pressable style={styles.removePhotoBtn} onPress={() => removePhoto(idx)}>
                <Ionicons name="close" size={14} color={THEME.textInverse} />
              </Pressable>
              {idx === 0 ? (
                <View style={styles.coverBadge}>
                  <Text style={styles.coverBadgeText}>Utama</Text>
                </View>
              ) : null}
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Judul Iklan</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder={
            listingType === "jasa"
              ? "Contoh: Jasa Desain Poster & Presentasi PPT Cepat"
              : "Contoh: MacBook Air M1 8/256GB Mulus Fullset"
          }
          placeholderTextColor={THEME.textSubtle}
          style={styles.input}
        />
      </View>

      <View style={styles.rowTwo}>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>Harga (Rp)</Text>
          <TextInput
            value={price}
            onChangeText={setPrice}
            placeholder="75000"
            placeholderTextColor={THEME.textSubtle}
            keyboardType="number-pad"
            style={styles.input}
          />
        </View>
        <View style={[styles.field, { width: 92 }]}>
          <Text style={styles.label}>Stok</Text>
          <TextInput
            value={stock}
            onChangeText={setStock}
            keyboardType="number-pad"
            style={styles.input}
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Kategori</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsWrap}>
          {SELL_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Dynamic specs per category */}
      <View style={styles.specBox}>
        <Text style={styles.label}>Spesifikasi {category} (Disarankan)</Text>
        {activeSpecFields.map((field) => (
          <View key={field.key} style={styles.specField}>
            <Text style={styles.specFieldLabel}>{field.label}</Text>
            <TextInput
              value={specs[field.key] || ""}
              onChangeText={(val) => setSpecs((prev) => ({ ...prev, [field.key]: val }))}
              placeholder={field.placeholder}
              placeholderTextColor={THEME.textSubtle}
              style={styles.input}
            />
          </View>
        ))}
      </View>

      <View style={styles.rowTwo}>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>Kampus</Text>
          <TextInput
            value={campus}
            onChangeText={setCampus}
            placeholder="USU / POLMED"
            placeholderTextColor={THEME.textSubtle}
            style={styles.input}
          />
        </View>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>Area COD</Text>
          <TextInput
            value={area}
            onChangeText={setArea}
            placeholder="Pendopo USU / Kantin"
            placeholderTextColor={THEME.textSubtle}
            style={styles.input}
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Kondisi</Text>
        <View style={styles.chipsWrap}>
          {["Baru", "Bekas Bagus", "Bekas Layak"].map((cond) => {
            const active = condition === cond;
            return (
              <Pressable
                key={cond}
                onPress={() => setCondition(cond)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{cond}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Deskripsi</Text>
          <Pressable onPress={applyDescTemplate}>
            <Text style={styles.templateLink}>+ Isi Template Spesifikasi</Text>
          </Pressable>
        </View>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Jelaskan kondisi barang, kelengkapan, lokasi COD di kampus, dll."
          placeholderTextColor={THEME.textSubtle}
          multiline
          numberOfLines={4}
          style={[styles.input, styles.textArea]}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Nama Penjual</Text>
        <TextInput
          value={sellerName}
          onChangeText={setSellerName}
          placeholder="Nama yang ditampilkan kepada pembeli"
          placeholderTextColor={THEME.textSubtle}
          style={styles.input}
        />
      </View>

      <Pressable
        style={styles.consentRow}
        onPress={() => setNegotiable((cur) => !cur)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: negotiable }}
      >
        <Ionicons
          name={negotiable ? "checkbox" : "square-outline"}
          size={20}
          color={THEME.emerald}
        />
        <Text style={styles.consentText}>Harga bisa dinego (Bisa Nego)</Text>
      </Pressable>

      <Pressable
        style={styles.consentRow}
        onPress={() => setContactConsent((cur) => !cur)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: contactConsent }}
      >
        <Ionicons
          name={contactConsent ? "checkbox" : "square-outline"}
          size={20}
          color={THEME.emerald}
        />
        <Text style={styles.consentText}>
          Saya setuju nomor WhatsApp akun terhubung untuk pesan pembeli.
        </Text>
      </Pressable>

      <Pressable style={styles.submitBtn} disabled={submitting} onPress={handleSubmit}>
        {submitting ? (
          <ActivityIndicator color={THEME.textInverse} />
        ) : (
          <Text style={styles.submitText}>Tayangkan Iklan</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F4FAF5" },
  content: { padding: 18, gap: 18, paddingBottom: 48 },
  introCard: {
    minHeight: 82,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#CDEBD6",
    backgroundColor: "#EAF8EE",
  },
  introIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#CDEBD6",
    backgroundColor: "#FFFFFF",
  },
  introCopy: { flex: 1, gap: 4 },
  introTitle: { color: THEME.emeraldForest, fontSize: 14, fontWeight: "800" },
  introDescription: { color: THEME.textSubtle, fontSize: 11.5, lineHeight: 17 },
  field: { gap: 6 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  rowTwo: { flexDirection: "row", gap: 10 },
  label: { fontSize: 12, fontWeight: "700", color: THEME.textMuted },
  subLabel: { fontSize: 11.5, fontWeight: "700", color: THEME.emerald },
  templateLink: { fontSize: 11.5, fontWeight: "700", color: THEME.emerald },
  photoRow: { gap: 10, paddingVertical: 4 },
  addPhotoBox: {
    width: 100,
    height: 100,
    borderRadius: THEME.radius.md,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  addPhotoText: { fontSize: 11, fontWeight: "700", color: THEME.emerald },
  thumbWrap: {
    width: 100,
    height: 100,
    borderRadius: THEME.radius.md,
    overflow: "hidden",
    backgroundColor: THEME.bgSurface1,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
  },
  thumbImg: { width: "100%", height: "100%" },
  removePhotoBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  coverBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    backgroundColor: THEME.emerald,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  coverBadgeText: { color: THEME.textInverse, fontSize: 9.5, fontWeight: "700" },
  input: {
    minHeight: 44,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
    paddingHorizontal: 12,
    fontSize: 14,
    color: THEME.textInk,
  },
  textArea: { minHeight: 104, paddingTop: 10, textAlignVertical: "top" },
  specBox: {
    padding: 12,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    gap: 8,
  },
  specField: { gap: 4 },
  specFieldLabel: { fontSize: 11, fontWeight: "600", color: THEME.textSubtle },
  consentRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  consentText: { flex: 1, fontSize: 12.5, color: THEME.textMuted },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  chipActive: { backgroundColor: THEME.emerald, borderColor: THEME.emerald },
  chipText: { fontSize: 12, fontWeight: "600", color: THEME.textMuted },
  chipTextActive: { color: THEME.textInverse },
  submitBtn: {
    height: 54,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  submitText: { color: THEME.textInverse, fontWeight: "800", fontSize: 15 },
});
