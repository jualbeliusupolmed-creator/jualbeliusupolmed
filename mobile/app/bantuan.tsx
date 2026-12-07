import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { THEME } from "@/theme";

const FAQS = [
  {
    q: "Apa itu Kampus Kita?",
    a: "Kampus Kita adalah portal terpadu mahasiswa USU & Polmed yang mengintegrasikan marketplace barang bekas mahasiswa, Open Pre-Order, pelacakan shuttle bus LINUSKU, berita kampus, dan direktori layanan mahasiswa.",
  },
  {
    q: "Bagaimana cara menjual barang?",
    a: "Klik tombol Jual di halaman utama, isi detail produk, harga, kondisi, serta lokasi COD di kampus, lalu publikasikan.",
  },
  {
    q: "Bagaimana cara mengikuti Open PO?",
    a: "Buka tab Open PO, pilih batch aktif yang masih memiliki kuota, klik Ikuti PO, lalu isi jumlah pesanan dan data kontak.",
  },
  {
    q: "Apa itu LINUSKU?",
    a: "LINUSKU adalah layanan pelacakan armada bus kampus USU dengan posisi bus, halte, laporan komunitas, dan feed kampus.",
  },
  {
    q: "Bagaimana melaporkan barang hilang atau meminta bantuan?",
    a: "Gunakan menu Lost & Found untuk membuat laporan, atau kirim tiket bantuan dari halaman ini.",
  },
];

const GUIDES = [
  {
    title: "Panduan Transaksi Aman (COD Kampus)",
    desc: "Pilih area ramai seperti Pendopo, Kantin Pusat, atau Perpustakaan pada jam operasional.",
  },
  {
    title: "Panduan Penjual Terverifikasi",
    desc: "Lengkapi profil toko dan verifikasi akun kampus untuk membantu pembeli mengenali penjual.",
  },
  {
    title: "Etika Menulis di Mading & Berita",
    desc: "Pastikan informasi akurat, tidak mengandung fitnah, dan sertakan sumber untuk pengumuman resmi.",
  },
];

const CATEGORIES = [
  "Transaksi & COD",
  "Open PO",
  "LINUSKU",
  "Akun & Verifikasi",
  "Lainnya",
];
const TABS = ["FAQ", "Panduan", "Aduan Saya"] as const;

interface Ticket {
  id: string;
  ticket_code: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

interface TicketForm {
  category: string;
  subject: string;
  message: string;
  reporter_name: string;
  reporter_contact: string;
}

const EMPTY_FORM: TicketForm = {
  category: CATEGORIES[0],
  subject: "",
  message: "",
  reporter_name: "",
  reporter_contact: "",
};

export default function BantuanScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("FAQ");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [form, setForm] = useState<TicketForm>({ ...EMPTY_FORM });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [ticketNotice, setTicketNotice] = useState("");
  const [ticketError, setTicketError] = useState("");
  const [loadingTickets, setLoadingTickets] = useState(false);

  const loadTickets = useCallback(async () => {
    if (!user.loggedIn || !user.wa) {
      setTickets([]);
      setTicketError("Masuk ke akun untuk melihat riwayat tiket bantuan.");
      setLoadingTickets(false);
      return;
    }

    setLoadingTickets(true);
    setTicketError("");
    try {
      const response = await apiFetch<{ tickets?: Ticket[] }>("/api/jelajahi/bantuan");
      if (!Array.isArray(response.tickets)) {
        throw new Error("Respons riwayat tiket tidak valid.");
      }
      setTickets(response.tickets);
    } catch (error) {
      setTicketError(
        error instanceof Error ? error.message : "Riwayat tiket belum dapat dimuat."
      );
    } finally {
      setLoadingTickets(false);
    }
  }, [user.loggedIn, user.wa]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const openTicketForm = () => {
    if (!user.loggedIn || !user.wa) {
      Alert.alert("Masuk diperlukan", "Masuk ke akun sebelum mengirim tiket bantuan.", [
        { text: "Batal", style: "cancel" },
        { text: "Masuk", onPress: () => router.push("/akun") },
      ]);
      return;
    }
    setFormError("");
    setShowTicketModal(true);
  };

  const submitTicket = async () => {
    if (!user.loggedIn || !user.wa) {
      setFormError("Masuk ke akun sebelum mengirim tiket bantuan.");
      return;
    }
    setFormError("");
    if (!form.subject.trim() || !form.message.trim() || !form.reporter_contact.trim()) {
      setFormError("Subjek, pesan, dan kontak balasan wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await apiFetch<{ ticket?: Ticket }>(
        "/api/jelajahi/bantuan",
        {
          method: "POST",
          body: JSON.stringify({
            ...form,
            subject: form.subject.trim(),
            message: form.message.trim(),
            reporter_name: form.reporter_name.trim(),
            reporter_contact: form.reporter_contact.trim(),
          }),
        }
      );
      const ticket = response.ticket;
      if (!ticket) throw new Error("Tiket belum berhasil dibuat.");
      setTickets((previous) => [ticket, ...previous.filter((item) => item.id !== ticket.id)]);
      setTicketNotice(`Tiket ${ticket.ticket_code} berhasil dibuat.`);
      setActiveTab("Aduan Saya");
      setShowTicketModal(false);
      setForm({ ...EMPTY_FORM });
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Tiket bantuan gagal dibuat."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.pageHeading}>
          <View style={styles.headingCopy}>
            <Text style={styles.pageTitle}>Pusat Bantuan</Text>
            <Text style={styles.pageDescription}>
              FAQ, panduan keamanan, dan tiket bantuan Kampus Kita.
            </Text>
          </View>
          <Pressable
            style={styles.createButton}
            onPress={openTicketForm}
            accessibilityRole="button"
            accessibilityLabel="Kirim tiket bantuan"
          >
            <Ionicons name="ticket-outline" size={16} color={THEME.textInverse} />
            <Text style={styles.createButtonText}>Kirim Tiket</Text>
          </Pressable>
        </View>

        {ticketNotice ? (
          <View style={styles.noticeCard} accessibilityLiveRegion="polite">
            <Ionicons name="checkmark-circle" size={18} color={THEME.emerald} />
            <Text style={styles.noticeText}>{ticketNotice}</Text>
          </View>
        ) : null}

        <View style={styles.tabs}>
          {TABS.map((tab) => (
            <Pressable
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
              accessibilityRole="button"
              accessibilityState={{ selected: activeTab === tab }}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab}
              </Text>
            </Pressable>
          ))}
        </View>

        {activeTab === "FAQ" ? (
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Pertanyaan yang Sering Diajukan</Text>
              <Text style={styles.muted}>{FAQS.length} topik</Text>
            </View>
            {FAQS.map((item, index) => {
              const expanded = openFaq === index;
              return (
                <View key={item.q} style={styles.card}>
                  <Pressable
                    style={styles.faqQuestion}
                    onPress={() => setOpenFaq(expanded ? null : index)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                  >
                    <Text style={styles.faqTitle}>{item.q}</Text>
                    <Ionicons
                      name={expanded ? "chevron-up" : "chevron-down"}
                      size={17}
                      color={THEME.emerald}
                    />
                  </Pressable>
                  {expanded ? (
                    <Text style={styles.faqAnswer}>{item.a}</Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        {activeTab === "Panduan" ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Panduan Penggunaan</Text>
            {GUIDES.map((guide) => (
              <View key={guide.title} style={styles.card}>
                <Text style={styles.faqTitle}>{guide.title}</Text>
                <Text style={styles.faqAnswer}>{guide.desc}</Text>
              </View>
            ))}
            <View style={styles.card}>
              <Text style={styles.faqTitle}>Keamanan & Mediasi</Text>
              <Text style={styles.faqAnswer}>
                Jika menemukan indikasi penipuan atau kendala transaksi COD, kirim tiket dengan menyertakan informasi yang relevan.
              </Text>
            </View>
          </View>
        ) : null}

        {activeTab === "Aduan Saya" ? (
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Tiket yang Dikirim</Text>
              <Pressable
                onPress={openTicketForm}
                accessibilityRole="button"
              >
                <Text style={styles.linkText}>Tiket baru</Text>
              </Pressable>
            </View>
            <Text style={styles.muted}>
              Riwayat tersimpan di akun dan hanya dapat dilihat setelah masuk.
            </Text>
            {ticketError ? (
              <View style={styles.errorCard} accessibilityRole="alert">
                <Text style={styles.errorText}>{ticketError}</Text>
                {user.loggedIn ? (
                  <Pressable onPress={() => void loadTickets()} accessibilityRole="button">
                    <Text style={styles.linkText}>Coba lagi</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : loadingTickets ? (
              <ActivityIndicator style={styles.loadingTickets} color={THEME.emerald} />
            ) : tickets.length ? (
              tickets.map((ticket) => (
                <View key={ticket.id} style={styles.card}>
                  <View style={styles.ticketHeader}>
                    <Text style={styles.ticketCode}>{ticket.ticket_code}</Text>
                    <Text style={styles.ticketStatus}>{ticket.status}</Text>
                  </View>
                  <Text style={styles.ticketCategory}>{ticket.category}</Text>
                  <Text style={styles.faqTitle}>{ticket.subject}</Text>
                  <Text style={styles.faqAnswer}>{ticket.message}</Text>
                </View>
              ))
            ) : (
              <View style={styles.emptyCard}>
                <Ionicons name="ticket-outline" size={26} color={THEME.textSubtle} />
                <Text style={styles.faqTitle}>Belum ada tiket di akun ini</Text>
                <Text style={styles.muted}>
                  Kirim tiket untuk bertanya atau melaporkan kendala ke tim bantuan.
                </Text>
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>

      <Modal
        visible={showTicketModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTicketModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeading}>
              <Text style={styles.modalTitle}>Kirim Tiket Bantuan</Text>
              <Pressable
                onPress={() => setShowTicketModal(false)}
                accessibilityRole="button"
                accessibilityLabel="Tutup form tiket"
              >
                <Ionicons name="close" size={22} color={THEME.textInk} />
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.formContent}
            >
              <Text style={styles.fieldLabel}>Kategori</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryRow}
              >
                {CATEGORIES.map((category) => (
                  <Pressable
                    key={category}
                    style={[
                      styles.categoryChip,
                      form.category === category && styles.categoryChipActive,
                    ]}
                    onPress={() => setForm((current) => ({ ...current, category }))}
                    accessibilityRole="button"
                    accessibilityState={{ selected: form.category === category }}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        form.category === category && styles.categoryTextActive,
                      ]}
                    >
                      {category}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <TextInput
                value={form.reporter_name}
                onChangeText={(reporter_name) =>
                  setForm((current) => ({ ...current, reporter_name }))
                }
                placeholder="Nama (opsional)"
                placeholderTextColor={THEME.textSubtle}
                maxLength={60}
                style={styles.input}
                accessibilityLabel="Nama pelapor, opsional"
              />
              <TextInput
                value={form.subject}
                onChangeText={(subject) => setForm((current) => ({ ...current, subject }))}
                placeholder="Subjek kendala"
                placeholderTextColor={THEME.textSubtle}
                maxLength={140}
                style={styles.input}
                accessibilityLabel="Subjek kendala"
              />
              <TextInput
                value={form.message}
                onChangeText={(message) => setForm((current) => ({ ...current, message }))}
                placeholder="Jelaskan kendala atau pertanyaan..."
                placeholderTextColor={THEME.textSubtle}
                maxLength={800}
                multiline
                style={[styles.input, styles.multilineInput]}
                accessibilityLabel="Detail pesan bantuan"
              />
              <TextInput
                value={form.reporter_contact}
                onChangeText={(reporter_contact) =>
                  setForm((current) => ({ ...current, reporter_contact }))
                }
                placeholder="Kontak balasan (WhatsApp / email)"
                placeholderTextColor={THEME.textSubtle}
                maxLength={80}
                style={styles.input}
                accessibilityLabel="Kontak balasan WhatsApp atau email"
              />
              {formError ? (
                <Text style={styles.errorText} accessibilityRole="alert">
                  {formError}
                </Text>
              ) : null}
              <Pressable
                style={[styles.submitButton, submitting && styles.disabledButton]}
                onPress={() => void submitTicket()}
                disabled={submitting}
                accessibilityRole="button"
              >
                <Text style={styles.createButtonText}>
                  {submitting ? "Mengirim..." : "Buat Tiket"}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 14, paddingBottom: 30, gap: 14 },
  pageHeading: { flexDirection: "row", alignItems: "center", gap: 10 },
  headingCopy: { flex: 1, gap: 3 },
  pageTitle: { color: THEME.textInk, fontSize: 18, fontWeight: "800" },
  pageDescription: { color: THEME.textSubtle, fontSize: 11.5, lineHeight: 16 },
  createButton: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
  },
  createButtonText: { color: THEME.textInverse, fontSize: 11, fontWeight: "700" },
  noticeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emeraldLight,
  },
  noticeText: { flex: 1, color: THEME.emerald, fontSize: 11, fontWeight: "700" },
  tabs: {
    flexDirection: "row",
    gap: 5,
    padding: 4,
    borderRadius: THEME.radius.lg,
    backgroundColor: THEME.bgSurface1,
  },
  tab: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderRadius: THEME.radius.pill,
  },
  tabActive: { backgroundColor: THEME.textInk },
  tabText: { color: THEME.textSubtle, fontSize: 10.5, fontWeight: "600" },
  tabTextActive: { color: THEME.textInverse },
  section: { gap: 10 },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sectionTitle: { color: THEME.textInk, fontSize: 13, fontWeight: "700" },
  muted: { color: THEME.textSubtle, fontSize: 10.5, lineHeight: 15 },
  card: {
    gap: 8,
    padding: 14,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  faqQuestion: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  faqTitle: { flex: 1, color: THEME.textInk, fontSize: 12.5, fontWeight: "700" },
  faqAnswer: { color: THEME.textSubtle, fontSize: 11.5, lineHeight: 17 },
  linkText: { color: THEME.emerald, fontSize: 11, fontWeight: "700" },
  emptyCard: {
    minHeight: 140,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 18,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  errorCard: {
    gap: 8,
    padding: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.rose100,
    backgroundColor: THEME.bgSurface1,
  },
  loadingTickets: { paddingVertical: 28 },
  ticketHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  ticketCode: { color: THEME.emerald, fontFamily: "monospace", fontSize: 11, fontWeight: "800" },
  ticketStatus: { color: THEME.emerald, fontSize: 10, fontWeight: "700" },
  ticketCategory: { color: THEME.textSubtle, fontSize: 10.5, fontWeight: "600" },
  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.55)" },
  modalSheet: {
    maxHeight: "92%",
    padding: 16,
    gap: 12,
    borderTopLeftRadius: THEME.radius.xl,
    borderTopRightRadius: THEME.radius.xl,
    backgroundColor: THEME.bgCanvas,
  },
  modalHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  modalTitle: { color: THEME.textInk, fontSize: 16, fontWeight: "800" },
  formContent: { gap: 11, paddingBottom: 8 },
  fieldLabel: { color: THEME.textSubtle, fontSize: 10.5, fontWeight: "700" },
  categoryRow: { gap: 7, paddingRight: 4 },
  categoryChip: {
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  categoryChipActive: { borderColor: THEME.emerald, backgroundColor: THEME.emerald },
  categoryText: { color: THEME.textSubtle, fontSize: 10, fontWeight: "600" },
  categoryTextActive: { color: THEME.textInverse },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    color: THEME.textInk,
    fontSize: 12,
  },
  multilineInput: { minHeight: 90, paddingTop: 11, textAlignVertical: "top" },
  errorText: { color: THEME.rose600, fontSize: 11, lineHeight: 16 },
  submitButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
  },
  disabledButton: { opacity: 0.5 },
});
