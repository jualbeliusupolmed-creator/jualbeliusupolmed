import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { apiFetch, resolveImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { THEME, formatRupiah } from "@/theme";

const WTB_CATEGORIES = [
  "Elektronik",
  "Fashion",
  "Buku",
  "Makanan",
  "Kos",
  "Buku Kuliah",
  "Jasa",
] as const;

interface WantedItem {
  id: string;
  title: string;
  budget?: number;
  budget_max?: number;
  max_budget?: number;
  campus?: string;
  category?: string;
  description?: string;
}

interface WantedPayment {
  orderId: string;
  amount: number;
  paymentUrl: string;
  buyerWa: string;
}

export default function DicariScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [items, setItems] = useState<WantedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  const [openModal, setOpenModal] = useState(false);
  const [title, setTitle] = useState("");
  const [budget, setBudget] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState<string>(WTB_CATEGORIES[0]);
  const [submitting, setSubmitting] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<WantedPayment | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [receiptAsset, setReceiptAsset] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [receiptError, setReceiptError] = useState("");
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const loadWanted = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError("");
    try {
      const res = await apiFetch<{ listings?: WantedItem[] }>("/api/wanted");
      if (!Array.isArray(res?.listings)) {
        throw new Error("Respons daftar barang dicari tidak valid.");
      }
      setItems(res.listings);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Daftar barang dicari gagal dimuat."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWanted();
  }, [loadWanted]);

  const visibleItems = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase("id-ID");
    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === "Semua" || item.category === selectedCategory;
      const matchesSearch =
        !needle ||
        `${item.title} ${item.description || ""} ${item.campus || ""}`
          .toLocaleLowerCase("id-ID")
          .includes(needle);
      return matchesCategory && matchesSearch;
    });
  }, [items, search, selectedCategory]);

  const submitWtb = async () => {
    if (!user.loggedIn) {
      Alert.alert("Belum Masuk", "Silakan masuk ke akun untuk membuat WTB.", [
        { text: "Batal", style: "cancel" },
        { text: "Masuk", onPress: () => router.push("/akun") },
      ]);
      return;
    }
    if (!user.wa) {
      Alert.alert("Sesi berakhir", "Masuk kembali sebelum membuat WTB.", [
        { text: "Tutup", style: "cancel" },
        { text: "Masuk", onPress: () => router.push("/akun") },
      ]);
      return;
    }
    const buyerWa = user.wa;
    if (title.trim().length < 3) {
      Alert.alert("Judul terlalu pendek", "Tulis barang yang kamu cari.");
      return;
    }
    if (!category || category === "Semua") {
      Alert.alert("Pilih kategori", "Pilih kategori barang yang kamu cari.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await apiFetch<{
        isFree?: boolean;
        orderId?: string;
        amount?: number;
        paymentUrl?: string;
      }>("/api/wanted", {
        method: "POST",
        body: JSON.stringify({
          buyer_name: user.name || user.profile?.name || "Mahasiswa",
          buyer_wa: user.wa,
          title: title.trim(),
          budget: Number(budget.replace(/\D+/g, "")) || 0,
          description: desc.trim(),
          category,
          campus: user.profile?.campus || "Semua",
        }),
      });
      if (result.isFree) {
        setOpenModal(false);
        setTitle("");
        setBudget("");
        setDesc("");
        setCategory(WTB_CATEGORIES[0]);
        await loadWanted(true);
        Alert.alert("WTB dipasang", "Permintaan kamu berhasil ditayangkan.");
      } else {
        if (
          !result.orderId ||
          !result.paymentUrl ||
          typeof result.amount !== "number" ||
          !Number.isFinite(result.amount)
        ) {
          throw new Error("Tagihan WTB belum lengkap. Coba muat ulang sebelum mengirim lagi.");
        }
        setOpenModal(false);
        setTitle("");
        setBudget("");
        setDesc("");
        setCategory(WTB_CATEGORIES[0]);
        setReceiptAsset(null);
        setReceiptError("");
        setPendingPayment({
          orderId: result.orderId,
          amount: result.amount,
          paymentUrl: result.paymentUrl,
          buyerWa,
        });
        setPaymentOpen(true);
      }
    } catch (error) {
      Alert.alert(
        "Gagal membuat WTB",
        error instanceof Error ? error.message : "Periksa kembali data."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const pickReceipt = async () => {
    setReceiptError("");
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Izin diperlukan", "Izinkan akses galeri untuk memilih foto struk.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.85,
      });
      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 8 * 1024 * 1024) {
        setReceiptError("Ukuran foto struk maksimal 8 MB.");
        setReceiptAsset(null);
        return;
      }
      setReceiptAsset(asset);
    } catch (error) {
      setReceiptError(
        error instanceof Error ? error.message : "Galeri tidak dapat dibuka."
      );
    }
  };

  const uploadReceipt = async () => {
    if (!pendingPayment || !receiptAsset) return;
    if (!user.loggedIn || user.wa !== pendingPayment.buyerWa) {
      setReceiptError("Masuk dengan akun yang membuat WTB ini untuk membayar.");
      return;
    }
    setUploadingReceipt(true);
    setReceiptError("");
    try {
      const actions =
        receiptAsset.width > 1600 ? [{ resize: { width: 1600 } }] : [];
      const compressed = await ImageManipulator.manipulateAsync(
        receiptAsset.uri,
        actions,
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );
      const form = new FormData();
      form.append("transactionId", pendingPayment.orderId);
      form.append(
        "receipt",
        {
          uri: compressed.uri,
          name: `receipt-${Date.now()}.jpg`,
          type: "image/jpeg",
        } as unknown as Blob
      );
      const result = await apiFetch<{ success?: boolean; alreadyPaid?: boolean; pendingReview?: boolean }>(
        "/api/payments/verify-receipt",
        { method: "POST", body: form }
      );
      if (!result.success) {
        throw new Error("Struk belum dapat diverifikasi. Periksa kembali lalu coba lagi.");
      }
      setPendingPayment(null);
      setPaymentOpen(false);
      setReceiptAsset(null);
      await loadWanted(true);
      Alert.alert(
        result.pendingReview ? "Struk diterima" : "Pembayaran terverifikasi",
        result.pendingReview
          ? "Menunggu admin memeriksa dana masuk. Permintaan belum ditayangkan."
          : result.alreadyPaid
          ? "Pembayaran WTB ini sudah pernah dikonfirmasi."
          : "Struk valid dan permintaan WTB kamu sudah ditayangkan."
      );
    } catch (error) {
      setReceiptError(
        error instanceof Error ? error.message : "Gagal mengirim struk pembayaran."
      );
    } finally {
      setUploadingReceipt(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topHint}>Cari barang kuliah? Pasang permintaan WTB di sini.</Text>
        {pendingPayment ? (
          <Pressable
            style={styles.resumeBtn}
            onPress={() => setPaymentOpen(true)}
            accessibilityRole="button"
          >
            <Text style={styles.resumeBtnText}>Lanjut bayar</Text>
          </Pressable>
        ) : null}
        <Pressable
          style={styles.addBtn}
          onPress={() => {
            if (user.loggedIn) setOpenModal(true);
            else submitWtb();
          }}
        >
          <Ionicons name="add" size={16} color={THEME.textInverse} />
          <Text style={styles.addBtnText}>Buat WTB</Text>
        </Pressable>
      </View>
      <View style={styles.filters}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari permintaan barang..."
          placeholderTextColor={THEME.textSubtle}
          style={styles.searchInput}
          accessibilityLabel="Cari permintaan barang"
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {["Semua", ...WTB_CATEGORIES].map((item) => {
            const active = selectedCategory === item;
            return (
              <Pressable
                key={item}
                style={[styles.categoryChip, active && styles.categoryChipActive]}
                onPress={() => setSelectedCategory(item)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.categoryText, active && styles.categoryTextActive]}>
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      {loadError ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Text style={styles.errorText}>{loadError}</Text>
          <Pressable onPress={() => void loadWanted()} accessibilityRole="button">
            <Text style={styles.retryText}>Coba lagi</Text>
          </Pressable>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.emerald} />
        </View>
      ) : (
        <FlatList
          data={visibleItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadWanted(true)}
              tintColor={THEME.emerald}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.muted}>
                {loadError
                  ? "Daftar belum dapat ditampilkan."
                  : search || selectedCategory !== "Semua"
                    ? "Tidak ada permintaan yang cocok."
                    : "Belum ada permintaan barang aktif."}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.campus || "Kampus"}</Text>
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.budget}>
                Budget maks: {formatRupiah(item.budget ?? item.max_budget ?? item.budget_max)}
              </Text>
              {item.description ? (
                <Text style={styles.desc} numberOfLines={3}>
                  {item.description}
                </Text>
              ) : null}
            </View>
          )}
        />
      )}

      <Modal visible={openModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Buat Titip Cari (WTB)</Text>
              <Pressable onPress={() => setOpenModal(false)}>
                <Ionicons name="close" size={22} color={THEME.textInk} />
              </Pressable>
            </View>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Barang yang dicari (mis. Kalkulator Casio)"
              maxLength={150}
              style={styles.input}
            />
            <TextInput
              value={budget}
              onChangeText={setBudget}
              placeholder="Budget maksimal (Rp)"
              keyboardType="number-pad"
              style={styles.input}
            />
            <TextInput
              value={desc}
              onChangeText={setDesc}
              placeholder="Detail kondisi atau lokasi COD"
              maxLength={1000}
              multiline
              style={[styles.input, { height: 86, paddingTop: 10, textAlignVertical: "top" }]}
            />
            <Text style={styles.categoryLabel}>Kategori</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryScroll}
            >
              {WTB_CATEGORIES.map((item) => {
                const active = category === item;
                return (
                  <Pressable
                    key={item}
                    style={[styles.categoryChip, active && styles.categoryChipActive]}
                    onPress={() => setCategory(item)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.categoryText, active && styles.categoryTextActive]}>
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable style={styles.submitBtn} disabled={submitting} onPress={submitWtb}>
              <Text style={styles.submitBtnText}>
                {submitting ? "Mengirim..." : "Pasang WTB"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={paymentOpen && !!pendingPayment}
        animationType="slide"
        transparent
        onRequestClose={() => setPaymentOpen(false)}
      >
        <View style={styles.paymentBackdrop}>
          <View style={styles.paymentSheet}>
            <ScrollView contentContainerStyle={styles.paymentContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Bayar via QRIS</Text>
                <Pressable
                  onPress={() => setPaymentOpen(false)}
                  accessibilityRole="button"
                  accessibilityLabel="Tutup pembayaran"
                >
                  <Ionicons name="close" size={22} color={THEME.textInk} />
                </Pressable>
              </View>
              <Text style={styles.muted}>
                Scan QRIS dengan m-Banking atau e-wallet, lalu unggah bukti transfer.
              </Text>
              {pendingPayment?.paymentUrl ? (
                <Image
                  source={{ uri: resolveImageUrl(pendingPayment.paymentUrl) || undefined }}
                  style={styles.qrisImage}
                  contentFit="contain"
                  accessibilityLabel="Kode QRIS pembayaran WTB"
                />
              ) : null}
              {pendingPayment ? (
                <>
                  <View style={styles.amountCard}>
                    <Text style={styles.amountLabel}>Nominal transfer</Text>
                    <Text style={styles.amountValue}>
                      {formatRupiah(pendingPayment.amount)}
                    </Text>
                  </View>
                  <Text style={styles.orderId}>ID transaksi: {pendingPayment.orderId}</Text>
                </>
              ) : null}
              {receiptError ? (
                <View style={styles.errorBanner} accessibilityRole="alert">
                  <Text style={styles.errorText}>{receiptError}</Text>
                </View>
              ) : null}
              <Pressable
                style={styles.pickReceiptBtn}
                onPress={() => void pickReceipt()}
                disabled={uploadingReceipt}
                accessibilityRole="button"
              >
                <Ionicons name="image-outline" size={18} color={THEME.emerald} />
                <Text style={styles.pickReceiptText}>
                  {receiptAsset?.fileName || "Pilih foto struk"}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.submitBtn, (!receiptAsset || uploadingReceipt) && styles.disabledBtn]}
                disabled={!receiptAsset || uploadingReceipt}
                onPress={() => void uploadReceipt()}
                accessibilityRole="button"
              >
                <Text style={styles.submitBtnText}>
                  {uploadingReceipt ? "Memverifikasi..." : "Kirim & verifikasi struk"}
                </Text>
              </Pressable>
              {uploadingReceipt ? (
                <ActivityIndicator color={THEME.emerald} />
              ) : null}
              <Pressable
                style={styles.laterBtn}
                onPress={() => setPaymentOpen(false)}
                disabled={uploadingReceipt}
                accessibilityRole="button"
              >
                <Text style={styles.muted}>Nanti saja</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  topHint: { flex: 1, fontSize: 12, color: THEME.textSubtle },
  filters: { gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  searchInput: {
    height: 42,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    paddingHorizontal: 14,
    color: THEME.textInk,
    fontSize: 13,
  },
  categoryScroll: { gap: 7, paddingRight: 12 },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  categoryChipActive: {
    backgroundColor: THEME.textInk,
    borderColor: THEME.textInk,
  },
  categoryText: { color: THEME.textSubtle, fontSize: 11, fontWeight: "600" },
  categoryTextActive: { color: THEME.textInverse },
  errorBanner: {
    marginHorizontal: 12,
    marginBottom: 8,
    padding: 10,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.rose100,
    gap: 5,
  },
  errorText: { color: THEME.rose600, fontSize: 12 },
  retryText: { color: THEME.emerald, fontSize: 12, fontWeight: "700" },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: THEME.emerald,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radius.pill,
  },
  addBtnText: { color: THEME.textInverse, fontSize: 12, fontWeight: "700" },
  resumeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.emerald,
  },
  resumeBtnText: { color: THEME.emerald, fontSize: 11, fontWeight: "700" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { padding: 12, gap: 10, flexGrow: 1 },
  card: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 14,
    gap: 5,
  },
  badge: {
    backgroundColor: THEME.emeraldLight,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: THEME.radius.pill,
  },
  badgeText: { color: THEME.emerald, fontSize: 10, fontWeight: "700" },
  title: { fontSize: 14.5, fontWeight: "700", color: THEME.textInk },
  budget: { fontSize: 13, fontWeight: "700", color: THEME.emerald },
  desc: { fontSize: 12, color: THEME.textSubtle, lineHeight: 17 },
  emptyCard: { padding: 28, alignItems: "center" },
  muted: { color: THEME.textSubtle, fontSize: 13 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  paymentBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 16,
  },
  paymentSheet: {
    backgroundColor: THEME.bgCanvas,
    borderRadius: 22,
    padding: 18,
    maxHeight: "92%",
  },
  paymentContent: { gap: 12, alignItems: "stretch" },
  qrisImage: {
    width: 220,
    height: 220,
    alignSelf: "center",
    backgroundColor: "#ffffff",
    borderRadius: THEME.radius.lg,
  },
  amountCard: {
    padding: 12,
    alignItems: "center",
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface1,
  },
  amountLabel: { color: THEME.textSubtle, fontSize: 12, fontWeight: "600" },
  amountValue: { color: THEME.emerald, fontSize: 24, fontWeight: "800", marginTop: 3 },
  orderId: { color: THEME.textSubtle, fontSize: 11, textAlign: "center" },
  pickReceiptBtn: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
  },
  pickReceiptText: { color: THEME.textInk, fontSize: 13, fontWeight: "600" },
  disabledBtn: { opacity: 0.55 },
  laterBtn: { alignItems: "center", paddingVertical: 6 },
  modalSheet: {
    backgroundColor: THEME.bgCanvas,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    gap: 10,
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 15, fontWeight: "700", color: THEME.textInk },
  categoryLabel: { color: THEME.textMuted, fontSize: 12, fontWeight: "700" },
  input: {
    height: 44,
    backgroundColor: THEME.bgSurface1,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
    paddingHorizontal: 12,
    fontSize: 13.5,
    color: THEME.textInk,
  },
  submitBtn: {
    height: 46,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnText: { color: THEME.textInverse, fontWeight: "700", fontSize: 14 },
});
