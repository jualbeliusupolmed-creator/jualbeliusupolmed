import { Ionicons } from "@expo/vector-icons";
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
import { useRouter } from "expo-router";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { THEME } from "@/theme";

type ReportType = "HILANG" | "DITEMUKAN";

interface LostFoundItem {
  id: string;
  type: ReportType;
  title: string;
  description: string;
  location: string;
  reporter_name?: string | null;
  contact_info: string;
  status: "aktif" | "selesai";
  created_at: string;
  is_owner?: boolean;
}

interface ReportForm {
  type: ReportType;
  title: string;
  description: string;
  location: string;
  reporter_name: string;
  contact_info: string;
}

const LOCATIONS = [
  "Semua Lokasi Kampus",
  "Area FISIP USU",
  "Perpustakaan USU",
  "Kantin Pusat USU",
  "Pendopo Pancasila USU",
  "Fakultas Teknik USU",
  "Parkiran Gedung N Polmed",
];
const REPORT_TABS = ["Semua", "Hilang", "Ditemukan", "Selesai"] as const;
const EMPTY_FORM: ReportForm = {
  type: "HILANG",
  title: "",
  description: "",
  location: "Perpustakaan USU",
  reporter_name: "",
  contact_info: "",
};

export default function LostFoundScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [activeTab, setActiveTab] = useState<(typeof REPORT_TABS)[number]>("Semua");
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState(LOCATIONS[0]);
  const [selectedReport, setSelectedReport] = useState<LostFoundItem | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState<ReportForm>({ ...EMPTY_FORM });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadItems = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError("");
    try {
      const response = await apiFetch<{ reports?: LostFoundItem[] }>(
        "/api/jelajahi/lost-found"
      );
      if (!Array.isArray(response.reports)) {
        throw new Error("Daftar laporan belum dapat dimuat.");
      }
      setItems(response.reports);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Daftar laporan belum dapat dimuat."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return items.filter((item) => {
      if (activeTab === "Hilang" && item.type !== "HILANG") return false;
      if (activeTab === "Ditemukan" && item.type !== "DITEMUKAN") return false;
      if (activeTab === "Selesai" && item.status !== "selesai") return false;
      if (
        locationFilter !== LOCATIONS[0] &&
        item.location !== locationFilter
      ) {
        return false;
      }
      return (
        !query ||
        `${item.title} ${item.description} ${item.location}`
          .toLocaleLowerCase("id-ID")
          .includes(query)
      );
    });
  }, [activeTab, items, locationFilter, search]);

  const submitReport = useCallback(async () => {
    setFormError("");
    if (!form.title.trim() || !form.description.trim() || !form.contact_info.trim()) {
      setFormError("Nama barang, deskripsi/ciri, dan kontak klaim wajib diisi.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await apiFetch<{ report?: LostFoundItem }>(
        "/api/jelajahi/lost-found",
        {
          method: "POST",
          body: JSON.stringify({
            ...form,
            title: form.title.trim(),
            description: form.description.trim(),
            reporter_name: form.reporter_name.trim(),
            contact_info: form.contact_info.trim(),
          }),
        }
      );
      const report = response.report;
      if (!report) throw new Error("Laporan belum berhasil disimpan.");
      setItems((previous) => [
        report,
        ...previous.filter((item) => item.id !== report.id),
      ]);
      setShowCreateModal(false);
      setForm({ ...EMPTY_FORM });
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Laporan gagal disimpan."
      );
    } finally {
      setSubmitting(false);
    }
  }, [form]);

  const updateReportStatus = async () => {
    if (!selectedReport || !selectedReport.is_owner) return;
    if (!user.loggedIn || !user.wa) {
      Alert.alert("Masuk diperlukan", "Masuk ke akun pelapor untuk mengubah status.", [
        { text: "Batal", style: "cancel" },
        { text: "Masuk", onPress: () => router.push("/akun") },
      ]);
      return;
    }

    const status = selectedReport.status === "selesai" ? "aktif" : "selesai";
    setUpdatingStatus(true);
    try {
      const response = await apiFetch<{ report?: { id: string; status: "aktif" | "selesai" } }>(
        "/api/jelajahi/lost-found",
        {
          method: "PATCH",
          body: JSON.stringify({ id: selectedReport.id, status }),
        }
      );
      const updatedReport = response.report;
      if (!updatedReport) throw new Error("Status laporan belum berhasil diperbarui.");
      setItems((previous) =>
        previous.map((item) =>
          item.id === updatedReport.id ? { ...item, status: updatedReport.status } : item
        )
      );
      setSelectedReport((current) =>
        current?.id === updatedReport.id
          ? { ...current, status: updatedReport.status }
          : current
      );
    } catch (error) {
      Alert.alert(
        "Gagal mengubah status",
        error instanceof Error ? error.message : "Coba lagi sebentar."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <View style={styles.screen}>
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.content}
        data={filteredItems}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadItems(true)}
            tintColor={THEME.emerald}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <View style={styles.heading}>
              <View style={styles.headingCopy}>
                <Text style={styles.pageTitle}>Lost & Found Kampus</Text>
                <Text style={styles.pageDescription}>
                  Lapor barang hilang atau temuan di area USU & Polmed.
                </Text>
              </View>
              <Pressable
                style={styles.createButton}
                onPress={() => {
                  setFormError("");
                  setShowCreateModal(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Buat laporan barang hilang atau ditemukan"
              >
                <Ionicons name="add" size={18} color={THEME.textInverse} />
                <Text style={styles.createButtonText}>Lapor</Text>
              </Pressable>
            </View>

            {loadError ? (
              <View style={styles.errorCard} accessibilityRole="alert">
                <Text style={styles.errorText}>{loadError}</Text>
                <Pressable
                  onPress={() => void loadItems()}
                  accessibilityRole="button"
                  accessibilityLabel="Coba muat ulang laporan"
                >
                  <Text style={styles.retryText}>Coba lagi</Text>
                </Pressable>
              </View>
            ) : null}

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Cari nama barang, ciri, atau lokasi..."
              placeholderTextColor={THEME.textSubtle}
              style={styles.searchInput}
              accessibilityLabel="Cari laporan Lost and Found"
              returnKeyType="search"
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {REPORT_TABS.map((tab) => (
                <Pressable
                  key={tab}
                  style={[styles.chip, activeTab === tab && styles.chipActive]}
                  onPress={() => setActiveTab(tab)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: activeTab === tab }}
                >
                  <Text style={[styles.chipText, activeTab === tab && styles.chipTextActive]}>
                    {tab}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.filterLabel}>Lokasi kampus</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {LOCATIONS.map((location) => (
                <Pressable
                  key={location}
                  style={[
                    styles.locationChip,
                    locationFilter === location && styles.locationChipActive,
                  ]}
                  onPress={() => setLocationFilter(location)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: locationFilter === location }}
                >
                  <Text
                    style={[
                      styles.chipText,
                      locationFilter === location && styles.chipTextActive,
                    ]}
                  >
                    {location}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.countRow}>
              <Text style={styles.countText}>
                {items.filter((item) => item.type === "HILANG" && item.status === "aktif").length} hilang
              </Text>
              <Text style={styles.countText}>
                {items.filter((item) => item.type === "DITEMUKAN" && item.status === "aktif").length} ditemukan
              </Text>
              <Text style={styles.countText}>
                {items.filter((item) => item.status === "selesai").length} selesai
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={styles.emptyState} color={THEME.emerald} />
          ) : !loadError ? (
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={30} color={THEME.textSubtle} />
              <Text style={styles.emptyTitle}>Belum ada laporan yang cocok</Text>
              <Text style={styles.muted}>
                Coba ubah filter atau buat laporan baru.
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => setSelectedReport(item)}
            accessibilityRole="button"
            accessibilityLabel={`Lihat detail ${item.type === "HILANG" ? "barang hilang" : "barang ditemukan"}: ${item.title}`}
          >
            <View style={styles.cardHeader}>
              <Text
                style={[
                  styles.typeBadge,
                  item.type === "HILANG" ? styles.lostBadge : styles.foundBadge,
                ]}
              >
                {item.type}
              </Text>
              {item.status === "selesai" ? (
                <Text style={styles.resolvedBadge}>Selesai</Text>
              ) : null}
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.meta}>
              {item.location} · {formatRelativeTime(item.created_at)}
            </Text>
            <Text style={styles.description} numberOfLines={2}>
              {item.description}
            </Text>
            <Text style={styles.reporter}>
              Pelapor: {item.reporter_name || "Mahasiswa"}
            </Text>
            <Text style={styles.detailLink}>Lihat detail</Text>
          </Pressable>
        )}
      />

      <Modal
        visible={showCreateModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Buat Laporan</Text>
              <Pressable
                onPress={() => setShowCreateModal(false)}
                accessibilityRole="button"
                accessibilityLabel="Tutup form laporan"
              >
                <Ionicons name="close" size={22} color={THEME.textInk} />
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.formContent}
            >
              <View style={styles.chipRow}>
                {(["HILANG", "DITEMUKAN"] as const).map((type) => (
                  <Pressable
                    key={type}
                    style={[styles.chip, form.type === type && styles.chipActive]}
                    onPress={() => setForm((current) => ({ ...current, type }))}
                    accessibilityRole="button"
                    accessibilityState={{ selected: form.type === type }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        form.type === type && styles.chipTextActive,
                      ]}
                    >
                      {type === "HILANG" ? "Barang hilang" : "Barang ditemukan"}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                value={form.title}
                onChangeText={(title) => setForm((current) => ({ ...current, title }))}
                placeholder="Nama barang"
                placeholderTextColor={THEME.textSubtle}
                maxLength={120}
                style={styles.formInput}
                accessibilityLabel="Nama barang"
              />
              <TextInput
                value={form.description}
                onChangeText={(description) =>
                  setForm((current) => ({ ...current, description }))
                }
                placeholder="Ciri-ciri dan keterangan"
                placeholderTextColor={THEME.textSubtle}
                maxLength={600}
                multiline
                style={[styles.formInput, styles.multilineInput]}
                accessibilityLabel="Ciri-ciri dan keterangan barang"
              />
              <Text style={styles.filterLabel}>Lokasi</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {LOCATIONS.slice(1).map((location) => (
                  <Pressable
                    key={location}
                    style={[
                      styles.locationChip,
                      form.location === location && styles.locationChipActive,
                    ]}
                    onPress={() => setForm((current) => ({ ...current, location }))}
                    accessibilityRole="button"
                    accessibilityState={{ selected: form.location === location }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        form.location === location && styles.chipTextActive,
                      ]}
                    >
                      {location}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <TextInput
                value={form.reporter_name}
                onChangeText={(reporter_name) =>
                  setForm((current) => ({ ...current, reporter_name }))
                }
                placeholder="Nama pelapor (opsional)"
                placeholderTextColor={THEME.textSubtle}
                maxLength={60}
                style={styles.formInput}
                accessibilityLabel="Nama pelapor, opsional"
              />
              <TextInput
                value={form.contact_info}
                onChangeText={(contact_info) =>
                  setForm((current) => ({ ...current, contact_info }))
                }
                placeholder="Kontak / titik klaim (WA atau pos satpam)"
                placeholderTextColor={THEME.textSubtle}
                maxLength={120}
                style={styles.formInput}
                accessibilityLabel="Kontak atau titik klaim"
              />
              {formError ? (
                <Text style={styles.errorText} accessibilityRole="alert">
                  {formError}
                </Text>
              ) : null}
              <Pressable
                style={[styles.submitButton, submitting && styles.disabledButton]}
                disabled={submitting}
                onPress={() => void submitReport()}
                accessibilityRole="button"
              >
                <Text style={styles.createButtonText}>
                  {submitting ? "Mengirim..." : "Kirim Laporan"}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(selectedReport)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedReport(null)}
      >
        {selectedReport ? (
          <View style={styles.modalBackdrop}>
            <View style={styles.detailSheet}>
              <View style={styles.modalHeader}>
                <Text
                  style={[
                    styles.typeBadge,
                    selectedReport.type === "HILANG" ? styles.lostBadge : styles.foundBadge,
                  ]}
                >
                  {selectedReport.type}
                </Text>
                <Pressable
                  onPress={() => setSelectedReport(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Tutup detail laporan"
                >
                  <Ionicons name="close" size={22} color={THEME.textInk} />
                </Pressable>
              </View>
              <Text style={styles.modalTitle}>{selectedReport.title}</Text>
              <Text style={styles.description}>{selectedReport.description}</Text>
              <View style={styles.detailInfo}>
                <Text style={styles.detailText}>Lokasi: {selectedReport.location}</Text>
                <Text style={styles.detailText}>
                  Waktu: {formatRelativeTime(selectedReport.created_at)}
                </Text>
                <Text style={styles.detailText}>
                  Pelapor: {selectedReport.reporter_name || "Mahasiswa"}
                </Text>
                <Text style={styles.detailText}>
                  Kontak / titik klaim: {selectedReport.contact_info}
                </Text>
              </View>
              {selectedReport.is_owner ? (
                <Pressable
                  style={[styles.submitButton, updatingStatus && styles.disabledButton]}
                  onPress={() => void updateReportStatus()}
                  disabled={updatingStatus}
                  accessibilityRole="button"
                >
                  <Text style={styles.createButtonText}>
                    {updatingStatus
                      ? "Memperbarui..."
                      : selectedReport.status === "selesai"
                        ? "Tandai masih aktif"
                        : "Tandai selesai"}
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.muted}>
                  Hanya pelapor yang masuk akun saat membuat laporan dapat mengubah statusnya.
                </Text>
              )}
              <Pressable
                style={styles.submitButton}
                onPress={() => setSelectedReport(null)}
                accessibilityRole="button"
              >
                <Text style={styles.createButtonText}>Tutup</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

function formatRelativeTime(value: string) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.floor(hours / 24)} hari lalu`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: THEME.bgCanvas },
  list: { flex: 1 },
  content: { padding: 14, paddingBottom: 28, gap: 10, flexGrow: 1 },
  headerContent: { gap: 12, marginBottom: 4 },
  heading: { flexDirection: "row", alignItems: "center", gap: 10 },
  headingCopy: { flex: 1, gap: 3 },
  pageTitle: { fontSize: 18, fontWeight: "800", color: THEME.textInk },
  pageDescription: { fontSize: 11.5, lineHeight: 16, color: THEME.textSubtle },
  createButton: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 13,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
  },
  createButtonText: { color: THEME.textInverse, fontSize: 11.5, fontWeight: "700" },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.rose100,
    backgroundColor: THEME.bgSurface1,
  },
  errorText: { flex: 1, color: THEME.rose600, fontSize: 11.5, lineHeight: 16 },
  retryText: { color: THEME.emerald, fontSize: 11, fontWeight: "700" },
  searchInput: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    color: THEME.textInk,
    fontSize: 12,
  },
  chipRow: { gap: 7, paddingRight: 4 },
  chip: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  chipActive: { backgroundColor: THEME.textInk, borderColor: THEME.textInk },
  chipText: { color: THEME.textSubtle, fontSize: 10.5, fontWeight: "600" },
  chipTextActive: { color: THEME.textInverse },
  filterLabel: { fontSize: 10.5, fontWeight: "700", color: THEME.textSubtle },
  locationChip: {
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface2,
  },
  locationChipActive: { backgroundColor: THEME.emerald, borderColor: THEME.emerald },
  countRow: { flexDirection: "row", gap: 12, paddingVertical: 2 },
  countText: { color: THEME.textSubtle, fontSize: 10.5, fontWeight: "600" },
  emptyState: { flex: 1, minHeight: 150, alignItems: "center", justifyContent: "center", gap: 8 },
  emptyTitle: { color: THEME.textInk, fontSize: 13, fontWeight: "700" },
  muted: { color: THEME.textSubtle, fontSize: 11.5 },
  card: {
    gap: 7,
    padding: 14,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 7 },
  typeBadge: {
    overflow: "hidden",
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
    fontSize: 9.5,
    fontWeight: "800",
  },
  lostBadge: { backgroundColor: THEME.rose100, color: THEME.rose600 },
  foundBadge: { backgroundColor: THEME.emerald, color: THEME.textInverse },
  resolvedBadge: {
    overflow: "hidden",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgSurface3,
    color: THEME.textSubtle,
    fontSize: 9.5,
    fontWeight: "700",
  },
  title: { color: THEME.textInk, fontSize: 13, fontWeight: "700" },
  meta: { color: THEME.textSubtle, fontSize: 10.5 },
  description: { color: THEME.textSubtle, fontSize: 11.5, lineHeight: 17 },
  reporter: { color: THEME.textMuted, fontSize: 10.5 },
  detailLink: { color: THEME.emerald, fontSize: 10.5, fontWeight: "700" },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  modalSheet: {
    maxHeight: "92%",
    padding: 16,
    gap: 12,
    borderTopLeftRadius: THEME.radius.xl,
    borderTopRightRadius: THEME.radius.xl,
    backgroundColor: THEME.bgCanvas,
  },
  detailSheet: {
    margin: 18,
    padding: 16,
    gap: 13,
    borderRadius: THEME.radius.xl,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalTitle: { color: THEME.textInk, fontSize: 16, fontWeight: "800" },
  formContent: { gap: 11, paddingBottom: 8 },
  formInput: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    color: THEME.textInk,
    fontSize: 12,
  },
  multilineInput: { minHeight: 88, paddingTop: 11, textAlignVertical: "top" },
  submitButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 15,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
  },
  disabledButton: { opacity: 0.5 },
  detailInfo: {
    gap: 6,
    padding: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  detailText: { color: THEME.textInk, fontSize: 11, lineHeight: 16 },
});
