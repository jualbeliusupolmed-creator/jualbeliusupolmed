import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TopNavbar } from "@/components/TopNavbar";
import OpenPoSellerManager from "@/components/OpenPoSellerManager";
import { BASE_URL, apiFetch, resolveImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { THEME, formatRupiah } from "@/theme";

interface OpenPoBatch {
  id: string;
  title: string;
  name: string;
  description?: string;
  price: number;
  quota: number;
  reserved: number;
  closes_at: string;
  pickup_point?: string | null;
  pickup_note?: string | null;
  campus?: string | null;
  category?: string | null;
  unit?: string | null;
  photo?: string | null;
  seller_name?: string | null;
}

const OPEN_PO_CATEGORIES = [
  "Semua",
  "Makanan",
  "Minuman",
  "Danus Kampus",
  "Merchandise",
  "Snack",
  "Jastip",
  "Lainnya",
];

const OPEN_PO_STATUSES = [
  { key: "all", label: "Semua" },
  { key: "active", label: "Aktif" },
  { key: "today", label: "Tutup hari ini" },
  { key: "closing", label: "Segera tutup" },
] as const;

const OPEN_PO_SORTS = [
  { key: "newest", label: "Terbaru" },
  { key: "deadline", label: "Tenggat" },
  { key: "cheapest", label: "Termurah" },
  { key: "quota", label: "Kuota terbesar" },
] as const;

function countdownLabel(value?: string | null) {
  if (!value) return "Tenggat belum tersedia";
  const closeAt = new Date(value).getTime();
  if (!Number.isFinite(closeAt)) return "Tenggat tidak valid";
  const diffMs = closeAt - Date.now();
  if (diffMs <= 0) return "Ditutup";
  const hours = Math.floor(diffMs / 3600000);
  if (hours < 24) return `Tutup ${Math.max(1, hours)} jam lagi`;
  const days = Math.ceil(hours / 24);
  return `Tutup ${days} hari lagi`;
}

export default function OpenPoScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [batches, setBatches] = useState<OpenPoBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [campusFilter, setCampusFilter] = useState("Semua");
  const [category, setCategory] = useState("Semua");
  const [statusFilter, setStatusFilter] =
    useState<(typeof OPEN_PO_STATUSES)[number]["key"]>("all");
  const [sortMode, setSortMode] =
    useState<(typeof OPEN_PO_SORTS)[number]["key"]>("newest");

  const [selectedBatch, setSelectedBatch] = useState<OpenPoBatch | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [qty, setQty] = useState("1");
  const [contactConsent, setContactConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sellerManagerVisible, setSellerManagerVisible] = useState(false);

  const loadBatches = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError(null);
    try {
      const res = await apiFetch<{ batches: OpenPoBatch[] }>("/api/open-po");
      setBatches(Array.isArray(res?.batches) ? res.batches : []);
    } catch (error) {
      setBatches([]);
      setLoadError(
        error instanceof Error ? error.message : "Open PO belum dapat dimuat."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadBatches();
  }, [loadBatches, user.loggedIn]);

  useFocusEffect(
    useCallback(() => {
      void loadBatches(true);
    }, [loadBatches])
  );

  const handleShareBatch = async (item: OpenPoBatch) => {
    const shareUrl = `${BASE_URL}/open-po?po=${encodeURIComponent(item.id)}`;
    const title = item.name || item.title || "Open PO Kampus";
    try {
      await Share.share({
        title,
        message: `Yuk ikutan Open PO "${title}" (${formatRupiah(item.price)}) di Kampus Kita!\n${shareUrl}`,
        url: shareUrl,
      });
    } catch {
      // user cancelled
    }
  };

  const campuses = useMemo(
    () => [
      "Semua",
      ...new Set(
        batches
          .map((batch) => batch.campus)
          .filter((campus): campus is string => Boolean(campus))
      ),
    ],
    [batches]
  );

  const filteredBatches = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("id");
    const now = Date.now();
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const filtered = batches.filter((batch) => {
      const searchable = [
        batch.title,
        batch.name,
        batch.description,
        batch.pickup_point,
        batch.seller_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("id");
      if (needle && !searchable.includes(needle)) return false;
      if (campusFilter !== "Semua" && batch.campus !== campusFilter) return false;
      if (
        category !== "Semua" &&
        !String(batch.category || "")
          .toLocaleLowerCase("id")
          .includes(category.toLocaleLowerCase("id"))
      ) {
        return false;
      }

      const closesAt = new Date(batch.closes_at).getTime();
      if (
        statusFilter === "today" &&
        (!Number.isFinite(closesAt) || closesAt <= now || closesAt > endOfToday.getTime())
      ) {
        return false;
      }
      if (
        statusFilter === "closing" &&
        (!Number.isFinite(closesAt) ||
          closesAt <= now ||
          closesAt - now > 48 * 60 * 60 * 1000)
      ) {
        return false;
      }
      return true;
    });

    if (sortMode === "cheapest") {
      filtered.sort((left, right) => left.price - right.price);
    } else if (sortMode === "quota") {
      filtered.sort((left, right) => right.quota - left.quota);
    } else if (sortMode === "deadline") {
      filtered.sort(
        (left, right) =>
          new Date(left.closes_at).getTime() - new Date(right.closes_at).getTime()
      );
    }

    return filtered;
  }, [batches, campusFilter, category, query, sortMode, statusFilter]);

  const resetFilters = () => {
    setQuery("");
    setCampusFilter("Semua");
    setCategory("Semua");
    setStatusFilter("all");
    setSortMode("newest");
  };

  const submitOrder = async () => {
    if (!selectedBatch) return;
    if (!user.loggedIn || !user.wa) {
      setSelectedBatch(null);
      Alert.alert(
        "Masuk untuk ikut Open PO",
        "Gunakan akun Kampus Kita agar reservasi terhubung ke nomor WhatsApp terverifikasi.",
        [
          { text: "Batal", style: "cancel" },
          { text: "Masuk", onPress: () => router.push("/akun") },
        ]
      );
      return;
    }
    const quantity = Number(qty);
    if (buyerName.trim().length < 2) {
      Alert.alert("Nama belum lengkap", "Masukkan nama pembeli minimal 2 karakter.");
      return;
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000) {
      Alert.alert("Jumlah tidak valid", "Masukkan jumlah antara 1 dan 1.000.");
      return;
    }
    if (!contactConsent) {
      Alert.alert(
        "Persetujuan diperlukan",
        "Setujui pembagian nomor WhatsApp akun kepada penjual untuk memproses reservasi."
      );
      return;
    }
    setSubmitting(true);
    try {
      const result = await apiFetch<{ productName?: string }>("/api/open-po/orders", {
        method: "POST",
        body: JSON.stringify({
          batchId: selectedBatch.id,
          buyerName: buyerName.trim(),
          quantity,
          contactConsent: true,
        }),
      });
      setSelectedBatch(null);
      setBuyerName("");
      setQty("1");
      setContactConsent(false);
      Alert.alert(
        "Pesanan dicatat",
        `${result.productName || selectedBatch.name} berhasil dipesan. Cek WhatsApp untuk konfirmasi.`
      );
      void loadBatches(true);
    } catch (error) {
      Alert.alert(
        "Gagal ikut PO",
        error instanceof Error ? error.message : "Coba lagi beberapa saat."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <TopNavbar title="Open PO" subtitle="Pre-order makanan, merch & danus kampus" />

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.emerald} />
        </View>
      ) : (
        <FlatList
          data={filteredBatches}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.filters}>
              <Pressable
                style={styles.danusBanner}
                onPress={() => setCategory(category === "Danus Kampus" ? "Semua" : "Danus Kampus")}
              >
                <Image
                  source={require("../../assets/img_danus_banner.jpg")}
                  style={styles.danusImg}
                  contentFit="cover"
                />
                <View style={styles.danusOverlay}>
                  <View style={styles.danusBadge}>
                    <Text style={styles.danusBadgeText}>DANUS KAMPUS</Text>
                  </View>
                  <Text style={styles.danusTitle}>Dukung Kepanitiaan & UKM Kampus</Text>
                  <Text style={styles.danusSub}>
                    {category === "Danus Kampus"
                      ? "Menampilkan Danus Kampus · Ketuk untuk lihat semua"
                      : "Ketuk untuk filter Open PO Danus & makanan organisasi"}
                  </Text>
                </View>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (user.loggedIn) {
                    setSellerManagerVisible(true);
                  } else {
                    Alert.alert(
                      "Masuk untuk mengelola Open PO",
                      "Login terlebih dahulu untuk membuat batch dan mengelola pesanan.",
                      [
                        { text: "Batal", style: "cancel" },
                        { text: "Masuk", onPress: () => router.push("/akun") },
                      ]
                    );
                  }
                }}
                style={styles.sellerManagerButton}
                accessibilityRole="button"
              >
                <Ionicons name="briefcase-outline" size={17} color={THEME.textInverse} />
                <Text style={styles.sellerManagerButtonText}>Kelola / Buat Open PO</Text>
              </Pressable>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Cari produk atau batch Open PO"
                placeholderTextColor={THEME.textSubtle}
                style={styles.searchInput}
                accessibilityLabel="Cari produk atau batch Open PO"
                returnKeyType="search"
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterChips}
              >
                {OPEN_PO_CATEGORIES.map((item) => (
                  <Pressable
                    key={item}
                    style={[styles.chip, category === item && styles.chipActive]}
                    onPress={() => setCategory(item)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: category === item }}
                  >
                    <Text style={[styles.chipText, category === item && styles.chipTextActive]}>
                      {item}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterChips}
              >
                {OPEN_PO_STATUSES.map((item) => (
                  <Pressable
                    key={item.key}
                    style={[styles.chip, statusFilter === item.key && styles.chipActive]}
                    onPress={() => setStatusFilter(item.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: statusFilter === item.key }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        statusFilter === item.key && styles.chipTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <View style={styles.filterToolbar}>
                <ScrollView
                  style={styles.campusScroll}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterChips}
                >
                  {campuses.map((item) => (
                    <Pressable
                      key={item}
                      style={[styles.chip, campusFilter === item && styles.chipActive]}
                      onPress={() => setCampusFilter(item)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: campusFilter === item }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          campusFilter === item && styles.chipTextActive,
                        ]}
                      >
                        {item}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <Pressable
                  style={styles.sortButton}
                  onPress={() => {
                    const index = OPEN_PO_SORTS.findIndex(
                      (item) => item.key === sortMode
                    );
                    setSortMode(OPEN_PO_SORTS[(index + 1) % OPEN_PO_SORTS.length].key);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Urutkan Open PO: ${OPEN_PO_SORTS.find((item) => item.key === sortMode)?.label}`}
                >
                  <Ionicons name="swap-vertical" size={14} color={THEME.emerald} />
                  <Text style={styles.sortText}>
                    {OPEN_PO_SORTS.find((item) => item.key === sortMode)?.label}
                  </Text>
                </Pressable>
              </View>
              <Text style={styles.resultCount}>
                {filteredBatches.length} batch tersedia
              </Text>
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadBatches(true)}
              tintColor={THEME.emerald}
            />
          }
          ListEmptyComponent={
            loadError ? (
              <View style={styles.emptyCard}>
                <Ionicons name="cloud-offline-outline" size={36} color={THEME.textSubtle} />
                <Text style={styles.emptyTitle}>Open PO belum dapat dimuat</Text>
                <Text style={styles.emptySub}>{loadError}</Text>
                <Pressable
                  style={styles.retryBtn}
                  onPress={() => loadBatches()}
                  accessibilityRole="button"
                  accessibilityLabel="Coba muat ulang Open PO"
                >
                  <Text style={styles.retryBtnText}>Coba lagi</Text>
                </Pressable>
              </View>
            ) : batches.length > 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Tidak ada batch yang cocok</Text>
                <Text style={styles.emptySub}>
                  Ubah atau reset filter untuk melihat batch lainnya.
                </Text>
                <Pressable
                  style={styles.retryBtn}
                  onPress={resetFilters}
                  accessibilityRole="button"
                  accessibilityLabel="Reset filter Open PO"
                >
                  <Text style={styles.retryBtnText}>Reset filter</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Ionicons name="receipt-outline" size={36} color={THEME.textSubtle} />
                <Text style={styles.emptyTitle}>Belum ada batch Open PO aktif</Text>
                <Text style={styles.emptySub}>Tarik ke bawah untuk menyegarkan daftar.</Text>
              </View>
            )
          }
          renderItem={({ item }) => {
            const img = resolveImageUrl(item.photo);
            const quota = Math.max(1, Number(item.quota || 1));
            const reserved = Number(item.reserved || 0);
            const pct = Math.min(100, Math.round((reserved / quota) * 100));

            return (
              <View style={styles.card}>
                <View style={styles.row}>
                  {img ? (
                    <Image source={{ uri: img }} style={styles.thumb} contentFit="cover" />
                  ) : (
                    <View style={[styles.thumb, styles.thumbPlaceholder]}>
                      <Ionicons name="fast-food-outline" size={24} color={THEME.textSubtle} />
                    </View>
                  )}
                  <View style={styles.cardInfo}>
                    <View style={styles.badgeRow}>
                      <View style={styles.campusBadge}>
                        <Text style={styles.campusBadgeText}>
                          {item.campus || "Kampus"}
                        </Text>
                      </View>
                      {item.category ? (
                        <Text style={styles.catLabel}>{item.category}</Text>
                      ) : null}
                    </View>
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text style={styles.cardBatch} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.price}>
                      {formatRupiah(item.price)} / {item.unit || "pcs"}
                    </Text>
                  </View>
                </View>

                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${pct}%` }]} />
                </View>

                <View style={styles.footerRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.metaText}>
                      {reserved}/{quota} slot · {pct}% · {countdownLabel(item.closes_at)}
                    </Text>
                    {item.seller_name ? (
                      <Text style={styles.pickupText} numberOfLines={1}>
                        Penjual: {item.seller_name}
                      </Text>
                    ) : null}
                    {item.pickup_point ? (
                      <Text style={styles.pickupText} numberOfLines={1}>
                        Ambil di: {item.pickup_point}
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    style={styles.shareIconBtn}
                    onPress={() => void handleShareBatch(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Bagikan ${item.name}`}
                  >
                    <Ionicons name="share-social-outline" size={18} color={THEME.emerald} />
                  </Pressable>
                  <Pressable
                    style={styles.orderBtn}
                    onPress={() => {
                      if (!user.loggedIn || !user.wa) {
                        Alert.alert(
                          "Masuk untuk ikut Open PO",
                          "Gunakan akun Kampus Kita agar reservasi terhubung ke nomor WhatsApp terverifikasi.",
                          [
                            { text: "Batal", style: "cancel" },
                            { text: "Masuk", onPress: () => router.push("/akun") },
                          ]
                        );
                        return;
                      }
                      setBuyerName(user.name || "");
                      setQty("1");
                      setContactConsent(false);
                      setSelectedBatch(item);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Ikut Open PO ${item.name}`}
                  >
                    <Text style={styles.orderBtnText}>Pesan Slot</Text>
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      )}

      <Modal
        visible={Boolean(selectedBatch)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedBatch(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                Ikut PO: {selectedBatch?.name || selectedBatch?.title}
              </Text>
              <Pressable
                onPress={() => setSelectedBatch(null)}
                style={styles.closeBtn}
                accessibilityRole="button"
                accessibilityLabel="Tutup formulir Open PO"
              >
                <Ionicons name="close" size={22} color={THEME.textInk} />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>Nama pembeli</Text>
            <TextInput
              value={buyerName}
              onChangeText={setBuyerName}
              placeholder="Nama sesuai akun"
              style={styles.input}
              accessibilityLabel="Nama pembeli"
              maxLength={80}
            />
            <Text style={styles.fieldLabel}>Jumlah</Text>
            <TextInput
              value={qty}
              onChangeText={setQty}
              placeholder="1"
              keyboardType="number-pad"
              style={styles.input}
              accessibilityLabel="Jumlah pesanan"
              maxLength={4}
            />
            <Pressable
              style={styles.consentRow}
              onPress={() => setContactConsent((checked) => !checked)}
              accessibilityRole="checkbox"
              accessibilityLabel="Setujui pembagian nomor WhatsApp akun kepada penjual"
              accessibilityState={{ checked: contactConsent }}
            >
              <Ionicons
                name={contactConsent ? "checkbox" : "square-outline"}
                size={20}
                color={contactConsent ? THEME.emerald : THEME.textSubtle}
              />
              <Text style={styles.consentText}>
                Saya setuju nomor WhatsApp akun dibagikan kepada penjual untuk memproses reservasi.
              </Text>
            </Pressable>
            {!user.loggedIn && (
              <Text style={styles.emptySub}>
                Kamu akan diminta masuk sebelum reservasi dikirim.
              </Text>
            )}
            <Pressable
              style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
              disabled={submitting}
              onPress={submitOrder}
              accessibilityRole="button"
              accessibilityLabel="Konfirmasi pesanan Open PO"
            >
              <Text style={styles.submitBtnText}>
                {submitting ? "Mengirim..." : "Konfirmasi Pesanan PO"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <OpenPoSellerManager
        visible={sellerManagerVisible}
        initialCampus={user.profile?.campus}
        onClose={() => setSellerManagerVisible(false)}
        onChanged={() => void loadBatches(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F4FAF5" },
  list: { backgroundColor: "#F4FAF5", padding: 14, paddingBottom: 120, gap: 12, flexGrow: 1 },
  filters: { gap: 8, marginBottom: 4 },
  sellerManagerButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 14,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
  },
  sellerManagerButtonText: { color: THEME.textInverse, fontSize: 12, fontWeight: "800" },
  searchInput: {
    height: 44,
    backgroundColor: THEME.bgSurface1,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
    paddingHorizontal: 12,
    fontSize: 13,
    color: THEME.textInk,
  },
  filterChips: { alignItems: "center", gap: 6 },
  chip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  chipActive: {
    borderColor: THEME.emerald,
    backgroundColor: THEME.emeraldLight,
  },
  chipText: { fontSize: 11.5, fontWeight: "600", color: THEME.textSubtle },
  chipTextActive: { color: THEME.emerald, fontWeight: "700" },
  filterToolbar: { flexDirection: "row", alignItems: "center", gap: 8 },
  campusScroll: { flex: 1 },
  sortButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface1,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
  },
  sortText: { fontSize: 10.5, fontWeight: "600", color: THEME.textInk },
  resultCount: { fontSize: 11, color: THEME.textSubtle },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5EEE7",
    padding: 14,
    gap: 11,
    shadowColor: "#174A2D",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  row: { flexDirection: "row", gap: 12 },
  thumb: { width: 78, height: 78, borderRadius: THEME.radius.md, backgroundColor: THEME.bgSurface2 },
  thumbPlaceholder: { alignItems: "center", justifyContent: "center" },
  cardInfo: { flex: 1, justifyContent: "center", gap: 3 },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  campusBadge: {
    backgroundColor: THEME.emerald,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: THEME.radius.pill,
  },
  campusBadgeText: { color: THEME.textInverse, fontSize: 9.5, fontWeight: "700" },
  catLabel: { fontSize: 10, color: THEME.textSubtle, fontWeight: "600" },
  cardTitle: { fontSize: 14, fontWeight: "700", color: THEME.textInk },
  cardBatch: { fontSize: 11.5, color: THEME.textSubtle },
  price: { fontSize: 14.5, fontWeight: "800", color: THEME.textInk, marginTop: 2 },
  progressTrack: {
    height: 6,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgSurface3,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: THEME.emerald },
  footerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  metaText: { fontSize: 11.5, fontWeight: "600", color: THEME.textInk },
  pickupText: { fontSize: 10.5, color: THEME.textSubtle },
  orderBtn: {
    backgroundColor: THEME.emerald,
    paddingHorizontal: 14,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.pill,
  },
  shareIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
    alignItems: "center",
    justifyContent: "center",
  },
  orderBtnText: { color: THEME.textInverse, fontSize: 12, fontWeight: "700" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyCard: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 28,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: { fontSize: 14, fontWeight: "700", color: THEME.textInk },
  emptySub: { fontSize: 12, color: THEME.textSubtle },
  retryBtn: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
    marginTop: 6,
  },
  retryBtnText: { color: THEME.textInverse, fontSize: 12, fontWeight: "700" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: THEME.bgCanvas,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    gap: 10,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: { fontSize: 15, fontWeight: "700", color: THEME.textInk, flex: 1, marginRight: 8 },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: THEME.textInk },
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
  consentRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  consentText: { flex: 1, fontSize: 11.5, color: THEME.textSubtle, lineHeight: 16 },
  submitBtn: {
    height: 46,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: THEME.textInverse, fontWeight: "700", fontSize: 14 },
  danusBanner: {
    height: 112,
    borderRadius: THEME.radius.card,
    overflow: "hidden",
    backgroundColor: THEME.emeraldForest,
    position: "relative",
  },
  danusImg: { width: "100%", height: "100%" },
  danusOverlay: {
    position: "absolute",
    inset: 0,
    backgroundColor: "rgba(15, 23, 42, 0.48)",
    padding: 12,
    justifyContent: "flex-end",
    gap: 3,
  },
  danusBadge: {
    alignSelf: "flex-start",
    backgroundColor: THEME.emeraldBright,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: THEME.radius.pill,
  },
  danusBadgeText: { color: THEME.textInverse, fontSize: 9.5, fontWeight: "800", letterSpacing: 0.4 },
  danusTitle: { color: THEME.textInverse, fontSize: 14.5, fontWeight: "800" },
  danusSub: { color: "rgba(255,255,255,0.88)", fontSize: 11 },
});
