import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch, uploadWebpImage } from "@/lib/api";
import { THEME, formatRupiah } from "@/theme";

type ManagerTab = "batches" | "incoming" | "outgoing";
type OrderStatus = "confirmed" | "cancelled" | "fulfilled";

interface Product {
  name?: string | null;
  description?: string | null;
  category?: string | null;
  unit?: string | null;
  image_url?: string | null;
  campus?: string | null;
}

interface Batch {
  id: string;
  title: string;
  price_idr: number;
  quota: number;
  reserved_count: number;
  closes_at: string;
  pickup_point?: string | null;
  pickup_note?: string | null;
  status: "open" | "closed";
  product?: Product | null;
}

interface Order {
  id: string;
  buyer_name?: string | null;
  buyer_wa?: string | null;
  seller_wa?: string | null;
  quantity: number;
  unit_price_idr: number;
  total_idr: number;
  status: string;
  created_at: string;
  batch?: {
    id?: string;
    title?: string | null;
    pickup_point?: string | null;
    product?: Product | null;
  } | null;
}

interface MineResponse {
  profile?: { name?: string | null; campus?: string | null } | null;
  batches: Batch[];
  incoming: Order[];
  outgoing: Order[];
}

interface FormState {
  name: string;
  title: string;
  description: string;
  category: string;
  unit: string;
  campus: string;
  price: string;
  quota: string;
  closesAt: string;
  pickupPoint: string;
  pickupNote: string;
  shareContact: boolean;
}

const CATEGORIES = ["Makanan", "Minuman", "Danus Kampus", "Merchandise", "Jastip", "Lainnya"];

function localDateTime(daysAhead = 1): string {
  const date = new Date(Date.now() + daysAhead * 864e5);
  date.setHours(18, 0, 0, 0);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function emptyForm(campus = ""): FormState {
  return {
    name: "",
    title: "",
    description: "",
    category: "Makanan",
    unit: "pcs",
    campus,
    price: "",
    quota: "",
    closesAt: localDateTime(),
    pickupPoint: "",
    pickupNote: "",
    shareContact: false,
  };
}

function statusLabel(status: string): string {
  return {
    pending: "Menunggu",
    confirmed: "Dikonfirmasi",
    fulfilled: "Selesai",
    cancelled: "Dibatalkan",
    open: "Menerima pesanan",
    closed: "Ditutup",
  }[status] || status;
}

interface Props {
  visible: boolean;
  initialCampus?: string;
  onClose: () => void;
  onChanged: () => void;
}

export default function OpenPoSellerManager({
  visible,
  initialCampus,
  onClose,
  onChanged,
}: Props) {
  const [data, setData] = useState<MineResponse | null>(null);
  const [tab, setTab] = useState<ManagerTab>("batches");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState<FormState>(() => emptyForm(initialCampus));
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const result = await apiFetch<MineResponse>("/api/open-po/mine");
      if (
        !Array.isArray(result?.batches) ||
        !Array.isArray(result?.incoming) ||
        !Array.isArray(result?.outgoing)
      ) {
        throw new Error("Respons pengelolaan Open PO tidak valid.");
      }
      setData(result);
      setForm((current) => ({
        ...current,
        campus: current.campus || result.profile?.campus || initialCampus || "",
      }));
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Data Open PO gagal dimuat."
      );
    } finally {
      setLoading(false);
    }
  }, [initialCampus]);

  useEffect(() => {
    if (visible) void load();
  }, [load, visible]);

  const pickImage = async () => {
    setFormError("");
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Izin diperlukan", "Izinkan akses galeri untuk memilih foto produk.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.9,
      });
      if (result.canceled || !result.assets[0]?.uri) return;
      const image = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1200 } }],
        { compress: 0.85, format: ImageManipulator.SaveFormat.WEBP }
      );
      setImageUri(image.uri);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Foto Open PO gagal dipilih."
      );
    }
  };

  const createBatch = async () => {
    const price = Number(form.price.replace(/\D+/g, ""));
    const quota = Number(form.quota);
    const closesAt = new Date(form.closesAt);
    if (form.name.trim().length < 2 || form.title.trim().length < 2) {
      setFormError("Nama produk dan judul batch minimal 2 karakter.");
      return;
    }
    if (!Number.isSafeInteger(price) || price < 0 || price > 100_000_000) {
      setFormError("Harga harus berupa angka rupiah yang valid.");
      return;
    }
    if (!Number.isSafeInteger(quota) || quota < 1 || quota > 100_000) {
      setFormError("Kuota harus antara 1 dan 100.000.");
      return;
    }
    if (
      !Number.isFinite(closesAt.getTime()) ||
      closesAt <= new Date() ||
      closesAt.getTime() > Date.now() + 180 * 864e5
    ) {
      setFormError("Waktu tutup harus antara sekarang dan 180 hari ke depan.");
      return;
    }
    if (form.campus.trim().length < 2 || form.pickupPoint.trim().length < 2) {
      setFormError("Kampus dan titik pengambilan wajib diisi.");
      return;
    }

    Alert.alert(
      "Terbitkan Open PO?",
      "Batch akan disimpan. Server dapat membagikannya ke Status WhatsApp dan Instagram jika kanal tersebut aktif.",
      [
        { text: "Batal", style: "cancel" },
        { text: "Terbitkan", onPress: () => void publishBatch(price, quota, closesAt) },
      ]
    );
  };

  const publishBatch = async (
    price: number,
    quota: number,
    closesAt: Date
  ) => {
    setSaving(true);
    setFormError("");
    try {
      let imageUrl = "";
      if (imageUri) {
        imageUrl = await uploadWebpImage(imageUri);
      }
      await apiFetch("/api/open-po", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          title: form.title.trim(),
          description: form.description.trim(),
          campus: form.campus.trim(),
          pickupPoint: form.pickupPoint.trim(),
          pickupNote: form.pickupNote.trim(),
          price,
          quota,
          closesAt: closesAt.toISOString(),
          imageUrl,
        }),
      });
      setForm(emptyForm(form.campus));
      setImageUri(null);
      setShowCreate(false);
      await load();
      onChanged();
      Alert.alert("Batch diterbitkan", "Open PO tersimpan dan siap dipesan.");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Batch Open PO gagal dibuat."
      );
    } finally {
      setSaving(false);
    }
  };

  const updateBatchStatus = (batch: Batch) => {
    const status = batch.status === "open" ? "closed" : "open";
    Alert.alert(
      status === "closed" ? "Tutup batch?" : "Buka kembali batch?",
      status === "closed"
        ? "Pembeli baru tidak dapat memesan setelah batch ditutup."
        : "Batch hanya dapat dibuka kembali jika waktu dan kuotanya masih tersedia.",
      [
        { text: "Batal", style: "cancel" },
        { text: status === "closed" ? "Tutup batch" : "Buka kembali", onPress: () => void saveBatchStatus(batch.id, status) },
      ]
    );
  };

  const saveBatchStatus = async (id: string, status: "open" | "closed") => {
    setBusyId(id);
    setLoadError("");
    try {
      await apiFetch("/api/open-po/mine", {
        method: "PATCH",
        body: JSON.stringify({ id, status }),
      });
      await load();
      onChanged();
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Status batch gagal diperbarui."
      );
    } finally {
      setBusyId("");
    }
  };

  const confirmOrderStatus = (order: Order, status: OrderStatus, isSeller: boolean) => {
    const actionLabel = status === "confirmed" ? "Konfirmasi" : status === "fulfilled" ? "Tandai selesai" : isSeller ? "Tolak" : "Batalkan";
    Alert.alert(
      `${actionLabel} pesanan?`,
      "Perubahan status akan disimpan dan dapat mengirim pemberitahuan WhatsApp.",
      [
        { text: "Kembali", style: "cancel" },
        { text: actionLabel, style: status === "cancelled" ? "destructive" : "default", onPress: () => void saveOrderStatus(order.id, status) },
      ]
    );
  };

  const saveOrderStatus = async (orderId: string, status: OrderStatus) => {
    setBusyId(orderId);
    setLoadError("");
    try {
      await apiFetch("/api/open-po/orders", {
        method: "PATCH",
        body: JSON.stringify({ orderId, status }),
      });
      await load();
      onChanged();
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Status pesanan gagal diperbarui."
      );
    } finally {
      setBusyId("");
    }
  };

  const openWhatsApp = async (wa?: string | null) => {
    if (!wa) return;
    try {
      await Linking.openURL(`https://wa.me/${encodeURIComponent(wa)}`);
    } catch {
      Alert.alert("Tautan gagal dibuka", "WhatsApp tidak dapat dibuka dari perangkat ini.");
    }
  };

  const currentOrders =
    tab === "incoming" ? data?.incoming || [] : data?.outgoing || [];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Kelola Open PO</Text>
            <Text style={styles.subtitle}>
              {data?.profile?.name || "Akun Kampus Kita"}
              {data?.profile?.campus ? ` · ${data.profile.campus}` : ""}
            </Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeButton} accessibilityRole="button">
            <Text style={styles.closeText}>Tutup</Text>
          </Pressable>
        </View>

        {loadError ? (
          <View style={styles.errorBox} accessibilityRole="alert">
            <Text style={styles.errorText}>{loadError}</Text>
            <Pressable onPress={() => void load()} accessibilityRole="button">
              <Text style={styles.retryText}>Coba lagi</Text>
            </Pressable>
          </View>
        ) : null}

        {showCreate ? (
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Buat batch baru</Text>
              <Pressable onPress={() => setShowCreate(false)} accessibilityRole="button">
                <Text style={styles.retryText}>Kembali</Text>
              </Pressable>
            </View>
            {formError ? <Text style={styles.errorText} accessibilityRole="alert">{formError}</Text> : null}
            <Pressable onPress={() => void pickImage()} style={styles.imagePicker} accessibilityRole="button">
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.previewImage} contentFit="cover" />
              ) : (
                <>
                  <Ionicons name="image-outline" size={24} color={THEME.emerald} />
                  <Text style={styles.secondaryText}>Pilih foto produk (opsional)</Text>
                </>
              )}
            </Pressable>
            <Field label="Nama produk" value={form.name} onChangeText={(name) => setForm((current) => ({ ...current, name }))} />
            <Field label="Judul batch" value={form.title} onChangeText={(title) => setForm((current) => ({ ...current, title }))} />
            <Field label="Deskripsi" value={form.description} onChangeText={(description) => setForm((current) => ({ ...current, description }))} multiline />
            <Text style={styles.label}>Kategori</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {CATEGORIES.map((category) => (
                <Pressable
                  key={category}
                  onPress={() => setForm((current) => ({ ...current, category }))}
                  style={[styles.chip, form.category === category && styles.chipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: form.category === category }}
                >
                  <Text style={[styles.chipText, form.category === category && styles.chipTextActive]}>{category}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Field label="Satuan" value={form.unit} onChangeText={(unit) => setForm((current) => ({ ...current, unit }))} />
            <Field label="Kampus" value={form.campus} onChangeText={(campus) => setForm((current) => ({ ...current, campus }))} />
            <Field label="Harga (Rp)" value={form.price} onChangeText={(price) => setForm((current) => ({ ...current, price }))} keyboardType="number-pad" />
            <Field label="Kuota" value={form.quota} onChangeText={(quota) => setForm((current) => ({ ...current, quota }))} keyboardType="number-pad" />
            <Field label="Tutup (YYYY-MM-DDTHH:mm)" value={form.closesAt} onChangeText={(closesAt) => setForm((current) => ({ ...current, closesAt }))} placeholder="2026-12-12T18:00" />
            <Field label="Titik pengambilan" value={form.pickupPoint} onChangeText={(pickupPoint) => setForm((current) => ({ ...current, pickupPoint }))} />
            <Field label="Catatan pengambilan" value={form.pickupNote} onChangeText={(pickupNote) => setForm((current) => ({ ...current, pickupNote }))} multiline />
            <Pressable
              onPress={() => setForm((current) => ({ ...current, shareContact: !current.shareContact }))}
              style={styles.consentRow}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: form.shareContact }}
            >
              <Ionicons name={form.shareContact ? "checkbox" : "square-outline"} size={20} color={THEME.emerald} />
              <Text style={styles.secondaryText}>Izinkan pembeli melihat kontak WhatsApp saya.</Text>
            </Pressable>
            <Text style={styles.note}>
              Setelah diterbitkan, server dapat mendistribusikan batch ke kanal WhatsApp dan Instagram sesuai konfigurasi.
            </Text>
            <Pressable disabled={saving} onPress={() => void createBatch()} style={[styles.primaryButton, saving && styles.disabled]} accessibilityRole="button">
              {saving ? <ActivityIndicator color={THEME.textInverse} /> : <Text style={styles.primaryText}>Terbitkan Open PO</Text>}
            </Pressable>
          </ScrollView>
        ) : (
          <>
            <View style={styles.tabs}>
              {([
                ["batches", `Batch (${data?.batches.length || 0})`],
                ["incoming", `Masuk (${data?.incoming.length || 0})`],
                ["outgoing", `Pesanan (${data?.outgoing.length || 0})`],
              ] as const).map(([key, label]) => (
                <Pressable key={key} onPress={() => setTab(key)} style={[styles.tab, tab === key && styles.tabActive]} accessibilityRole="button" accessibilityState={{ selected: tab === key }}>
                  <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>{label}</Text>
                </Pressable>
              ))}
            </View>
            {loading ? (
              <View style={styles.center}><ActivityIndicator color={THEME.emerald} /></View>
            ) : (
              <ScrollView contentContainerStyle={styles.content}>
                {tab === "batches" ? (
                  <>
                    <Pressable onPress={() => { setForm(emptyForm(data?.profile?.campus || initialCampus || "")); setImageUri(null); setFormError(""); setShowCreate(true); }} style={styles.primaryButton} accessibilityRole="button">
                      <Text style={styles.primaryText}>Buat batch Open PO</Text>
                    </Pressable>
                    {(data?.batches || []).length === 0 ? <Text style={styles.emptyText}>Belum ada batch milik akun ini.</Text> : null}
                    {(data?.batches || []).map((batch) => (
                      <View key={batch.id} style={styles.card}>
                        <Text style={styles.cardTitle}>{batch.title}</Text>
                        <Text style={styles.secondaryText}>{batch.product?.name || "Produk"} · {formatRupiah(batch.price_idr)} · {batch.reserved_count}/{batch.quota} dipesan</Text>
                        <Text style={styles.secondaryText}>{batch.product?.campus || data?.profile?.campus || "Kampus"} · Tutup {new Date(batch.closes_at).toLocaleString("id-ID")}</Text>
                        <Text style={styles.status}>{statusLabel(batch.status)}</Text>
                        <Pressable disabled={busyId === batch.id} onPress={() => updateBatchStatus(batch)} style={[styles.secondaryButton, busyId === batch.id && styles.disabled]} accessibilityRole="button">
                          <Text style={styles.secondaryButtonText}>{batch.status === "open" ? "Tutup batch" : "Buka kembali"}</Text>
                        </Pressable>
                      </View>
                    ))}
                  </>
                ) : (
                  <>
                    {currentOrders.length === 0 ? <Text style={styles.emptyText}>Belum ada pesanan pada daftar ini.</Text> : null}
                    {currentOrders.map((order) => {
                      const seller = tab === "incoming";
                      const title = order.batch?.title || order.batch?.product?.name || "Open PO";
                      const contact = seller ? order.buyer_wa : order.seller_wa;
                      return (
                        <View key={order.id} style={styles.card}>
                          <View style={styles.orderHeading}>
                            <Text style={styles.cardTitle} numberOfLines={2}>{title}</Text>
                            <Text style={styles.status}>{statusLabel(order.status)}</Text>
                          </View>
                          <Text style={styles.secondaryText}>
                            {seller ? `Pembeli: ${order.buyer_name || "Pembeli"}` : `Jumlah: ${order.quantity} ${order.batch?.product?.unit || "unit"}`}
                            {" · "}{order.quantity} × {formatRupiah(order.unit_price_idr)} = {formatRupiah(order.total_idr)}
                          </Text>
                          <Text style={styles.secondaryText}>{order.batch?.pickup_point || "Titik pengambilan mengikuti detail batch"}</Text>
                          {contact ? (
                            <Pressable onPress={() => void openWhatsApp(contact)} accessibilityRole="link">
                              <Text style={styles.retryText}>Hubungi {seller ? "pembeli" : "penjual"} di WhatsApp</Text>
                            </Pressable>
                          ) : (
                            <Text style={styles.note}>Kontak tidak dibagikan.</Text>
                          )}
                          <View style={styles.orderActions}>
                            {seller && order.status === "pending" ? (
                              <>
                                <Pressable disabled={busyId === order.id} onPress={() => confirmOrderStatus(order, "confirmed", true)} style={styles.primaryButton} accessibilityRole="button"><Text style={styles.primaryText}>Konfirmasi</Text></Pressable>
                                <Pressable disabled={busyId === order.id} onPress={() => confirmOrderStatus(order, "cancelled", true)} style={styles.dangerButton} accessibilityRole="button"><Text style={styles.dangerText}>Tolak</Text></Pressable>
                              </>
                            ) : null}
                            {seller && order.status === "confirmed" ? (
                              <Pressable disabled={busyId === order.id} onPress={() => confirmOrderStatus(order, "fulfilled", true)} style={styles.primaryButton} accessibilityRole="button"><Text style={styles.primaryText}>Tandai selesai</Text></Pressable>
                            ) : null}
                            {!seller && ["pending", "confirmed"].includes(order.status) ? (
                              <Pressable disabled={busyId === order.id} onPress={() => confirmOrderStatus(order, "cancelled", false)} style={styles.dangerButton} accessibilityRole="button"><Text style={styles.dangerText}>Batalkan pesanan</Text></Pressable>
                            ) : null}
                          </View>
                        </View>
                      );
                    })}
                  </>
                )}
              </ScrollView>
            )}
          </>
        )}
      </View>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType = "default",
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: "default" | "number-pad";
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={THEME.textSubtle}
        keyboardType={keyboardType}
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
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, padding: 18, borderBottomWidth: 1, borderBottomColor: THEME.borderHairline },
  headerCopy: { flex: 1, gap: 4 },
  title: { color: THEME.textInk, fontSize: 20, fontWeight: "800" },
  subtitle: { color: THEME.textSubtle, fontSize: 12 },
  closeButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: THEME.radius.md, backgroundColor: THEME.bgSurface1 },
  closeText: { color: THEME.textInk, fontSize: 13, fontWeight: "700" },
  tabs: { flexDirection: "row", gap: 6, padding: 12, borderBottomWidth: 1, borderBottomColor: THEME.borderHairline },
  tab: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: THEME.radius.md, backgroundColor: THEME.bgSurface1 },
  tabActive: { backgroundColor: THEME.emerald },
  tabText: { color: THEME.textSubtle, fontSize: 11, fontWeight: "700" },
  tabTextActive: { color: THEME.textInverse },
  content: { gap: 12, padding: 16, paddingBottom: 36 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { color: THEME.textInk, fontSize: 16, fontWeight: "800" },
  field: { gap: 6 },
  label: { color: THEME.textInk, fontSize: 12, fontWeight: "700" },
  input: { minHeight: 44, borderWidth: 1, borderColor: THEME.borderStrong, borderRadius: THEME.radius.md, paddingHorizontal: 12, backgroundColor: THEME.bgSurface1, color: THEME.textInk, fontSize: 13 },
  multiline: { minHeight: 86, paddingTop: 10 },
  chips: { flexDirection: "row", gap: 6 },
  chip: { minHeight: 40, justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderColor: THEME.borderHairline, borderRadius: THEME.radius.pill, backgroundColor: THEME.bgSurface1 },
  chipActive: { backgroundColor: THEME.emerald, borderColor: THEME.emerald },
  chipText: { color: THEME.textSubtle, fontSize: 11, fontWeight: "600" },
  chipTextActive: { color: THEME.textInverse },
  imagePicker: { minHeight: 96, alignItems: "center", justifyContent: "center", gap: 6, overflow: "hidden", borderWidth: 1, borderStyle: "dashed", borderColor: THEME.borderStrong, borderRadius: THEME.radius.md, backgroundColor: THEME.bgSurface1 },
  previewImage: { width: "100%", height: 150 },
  consentRow: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8 },
  note: { color: THEME.textSubtle, fontSize: 11, lineHeight: 16 },
  card: { gap: 8, padding: 12, borderWidth: 1, borderColor: THEME.borderHairline, borderRadius: THEME.radius.card, backgroundColor: THEME.bgSurface1 },
  cardTitle: { flex: 1, color: THEME.textInk, fontSize: 14, fontWeight: "800" },
  orderHeading: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  status: { color: THEME.emerald, fontSize: 11, fontWeight: "700" },
  secondaryText: { color: THEME.textSubtle, fontSize: 12, lineHeight: 17 },
  primaryButton: { minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 14, borderRadius: THEME.radius.md, backgroundColor: THEME.emerald },
  primaryText: { color: THEME.textInverse, fontSize: 12, fontWeight: "800" },
  secondaryButton: { minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 14, borderRadius: THEME.radius.md, backgroundColor: THEME.bgSurface2 },
  secondaryButtonText: { color: THEME.textInk, fontSize: 12, fontWeight: "700" },
  dangerButton: { minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 14, borderRadius: THEME.radius.md, backgroundColor: THEME.rose100 },
  dangerText: { color: THEME.rose600, fontSize: 12, fontWeight: "700" },
  orderActions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  emptyText: { color: THEME.textSubtle, fontSize: 13, textAlign: "center", paddingVertical: 18 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorBox: { margin: 12, padding: 12, borderWidth: 1, borderColor: THEME.rose600, borderRadius: THEME.radius.md, backgroundColor: THEME.rose100 },
  errorText: { color: THEME.rose600, fontSize: 12, lineHeight: 18 },
  retryText: { color: THEME.emerald, fontSize: 12, fontWeight: "700", paddingVertical: 6 },
  disabled: { opacity: 0.6 },
});
