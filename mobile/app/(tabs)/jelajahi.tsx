import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TopNavbar } from "@/components/TopNavbar";
import { THEME } from "@/theme";

const JELAJAHI_MENU: Array<{
  title: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: Href;
}> = [
  {
    title: "Mading & Menfess",
    desc: "Suara anonim, info kampus & pengumuman",
    icon: "chatbubbles-outline" as const,
    route: "/mading" as const,
  },
  {
    title: "Agenda Kampus",
    desc: "Cari kegiatan terbaru dan daftar hadir",
    icon: "calendar-outline" as const,
    route: "/agenda" as const,
  },
  {
    title: "Titip Cari (WTB)",
    desc: "Pasang permintaan barang & budgetmu",
    icon: "search-circle-outline" as const,
    route: "/dicari" as const,
  },
  {
    title: "Organisasi & Oprec",
    desc: "Info UKM, himpunan, & open recruitment",
    icon: "people-outline" as const,
    route: "/organisasi" as const,
  },
  {
    title: "Lost & Found",
    desc: "Lapor barang hilang atau ditemukan",
    icon: "help-buoy-outline" as const,
    route: "/lost-found" as const,
  },
  {
    title: "Obrolan (Chat)",
    desc: "Pesan langsung dengan penjual & pembeli",
    icon: "mail-unread-outline" as const,
    route: "/chat" as const,
  },
  {
    title: "Bantuan & FAQ",
    desc: "Panduan transaksi aman COD kampus",
    icon: "shield-checkmark-outline" as const,
    route: "/bantuan" as const,
  },
  {
    title: "LINUSKU Bus Kampus",
    desc: "Pantau posisi bus, rute koridor, dan halte kampus",
    icon: "bus-outline" as const,
    route: "/(tabs)/linusku" as const,
  },
  {
    title: "Jasa Mahasiswa",
    desc: "Cari & tawarkan jasa desain, ketik, les, IT",
    icon: "briefcase-outline" as const,
    route: "/jasa" as Href,
  },
  {
    title: "Swap & Teman",
    desc: "Kenalan mahasiswa lintas jurusan & swipe partner",
    icon: "sparkles-outline" as const,
    route: "/swap" as Href,
  },
  {
    title: "Portofolio Mahasiswa",
    desc: "Etalase talenta & karya kreator kampus",
    icon: "ribbon-outline" as const,
    route: "/portofolio" as Href,
  },
  {
    title: "Direktori Kampus",
    desc: "Lokasi gedung, fakultas & fasilitas kampus",
    icon: "map-outline" as const,
    route: "/direktori" as Href,
  },
  {
    title: "Harga & Panduan",
    desc: "Tarif layanan PRO, cara gabung, refund & privasi",
    icon: "document-text-outline" as const,
    route: "/dokumen" as Href,
  },
  {
    title: "Daftar Organisasi / UKM",
    desc: "Daftarkan BEM, Himpunan, atau UKM resmi kampus",
    icon: "add-circle-outline" as const,
    route: "/organisasi-daftar" as Href,
  },
];

const FACILITIES = [
  {
    status: "08.00 - 20.00",
    name: "Perpustakaan Pusat USU",
    desc: "Lantai 1-4, ruang baca, koleksi skripsi, dan area riset mandiri.",
    tags: ["WiFi Kampus", "Ruang Baca"],
  },
  {
    status: "Tersedia",
    name: "Gelanggang Remaja & Stadion",
    desc: "Lapangan futsal indoor, lintasan atletik, dan lapangan basket.",
    tags: ["Jadwal UKM", "Area Olahraga"],
  },
  {
    status: "Latihan Publik",
    name: "Pendopo Pancasila USU",
    desc: "Pusat gladi seni, tari kebudayaan, temu akbar UKM, dan pameran publik.",
    tags: ["Ruang Terbuka", "Area Publik"],
  },
  {
    status: "08.30 - 15.30",
    name: "Pusat Layanan Terpadu (PLT)",
    desc: "Layanan administrasi akademik, pengurusan KTM, serta fasilitas ATM Center.",
    tags: ["ATM Center", "Layanan Terpadu"],
  },
];

const QUICK_FAQS = [
  {
    question: "Bagaimana cara mendaftarkan organisasi atau UKM?",
    answer:
      "Buka menu Komunitas & UKM lalu pilih tombol Daftarkan Komunitas untuk mengisi profil resmi organisasi dan tautan Open Recruitment.",
  },
  {
    question: "Di mana lokasi titik temu COD yang aman di kampus?",
    answer:
      "Disarankan memilih area ramai dan terbuka seperti Pendopo USU, Perpustakaan Pusat, atau Kantin Pusat pada jam operasional kampus.",
  },
  {
    question: "Kapan operasional shuttle bus LINUSKU?",
    answer:
      "Shuttle bus LINUSKU beroperasi Senin-Jumat pukul 07.00-17.00 WIB. Pantau posisi dan halte terdekat langsung dari tab LINUSKU.",
  },
];

export default function JelajahiScreen() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const normalizedQuery = search.trim().toLocaleLowerCase("id");
  const filteredMenu = useMemo(
    () =>
      JELAJAHI_MENU.filter((item) =>
        `${item.title} ${item.desc}`.toLocaleLowerCase("id").includes(normalizedQuery)
      ),
    [normalizedQuery]
  );
  const filteredFacilities = useMemo(
    () =>
      FACILITIES.filter((item) =>
        `${item.name} ${item.desc} ${item.status} ${item.tags.join(" ")}`
          .toLocaleLowerCase("id")
          .includes(normalizedQuery)
      ),
    [normalizedQuery]
  );
  const filteredFaqs = useMemo(
    () =>
      QUICK_FAQS.filter((item) =>
        `${item.question} ${item.answer}`.toLocaleLowerCase("id").includes(normalizedQuery)
      ),
    [normalizedQuery]
  );
  const noResults =
    Boolean(normalizedQuery) &&
    filteredMenu.length === 0 &&
    filteredFacilities.length === 0 &&
    filteredFaqs.length === 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <TopNavbar title="Jelajahi" subtitle="Semua layanan komunitas Kampus Kita" />

      <ScrollView style={styles.body} contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Text style={styles.pageTitle}>Jelajahi Ekosistem Kampus</Text>
          <Text style={styles.pageDescription}>
            Direktori layanan resmi, ruang organisasi mahasiswa, fasilitas kampus, dan kanal bantuan dalam satu antarmuka yang ringkas.
          </Text>
        </View>
        <View style={styles.searchField}>
          <Ionicons name="search" size={18} color={THEME.textSubtle} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Cari layanan, gedung, UKM..."
            placeholderTextColor={THEME.textSubtle}
            style={styles.searchInput}
            accessibilityLabel="Cari layanan atau fasilitas kampus"
            returnKeyType="search"
          />
          {search.length > 0 && (
            <Pressable
              onPress={() => setSearch("")}
              style={styles.clearSearch}
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
            >
              <Ionicons name="close-circle" size={18} color={THEME.textSubtle} />
            </Pressable>
          )}
        </View>

        {noResults ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Tidak ada layanan, fasilitas, atau FAQ yang cocok dengan pencarian.
            </Text>
            <Pressable
              onPress={() => setSearch("")}
              style={styles.resetButton}
              accessibilityRole="button"
              accessibilityLabel="Reset pencarian"
            >
              <Text style={styles.resetButtonText}>Reset pencarian</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {filteredMenu.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionTitle}>Layanan & Modul Aktif</Text>
                  <Text style={styles.sectionCount}>
                    {filteredMenu.length} / {JELAJAHI_MENU.length}
                  </Text>
                </View>
                <View style={styles.grid}>
                  {filteredMenu.map((item) => (
                    <Pressable
                      key={item.title}
                      style={styles.tile}
                      onPress={() => router.push(item.route)}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.title}. ${item.desc}`}
                    >
                      <View style={styles.iconCircle}>
                        <Ionicons name={item.icon} size={22} color={THEME.emerald} />
                      </View>
                      <Text style={styles.tileTitle}>{item.title}</Text>
                      <Text style={styles.tileDesc}>{item.desc}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {filteredFacilities.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Fasilitas Kampus</Text>
                {filteredFacilities.map((item) => (
                  <View key={item.name} style={styles.facilityCard}>
                    <View style={styles.facilityHeader}>
                      <Text style={styles.facilityTitle}>{item.name}</Text>
                      <Text style={styles.facilityStatus}>{item.status}</Text>
                    </View>
                    <Text style={styles.tileDesc}>{item.desc}</Text>
                    <View style={styles.tagRow}>
                      {item.tags.map((tag) => (
                        <Text key={tag} style={styles.facilityTag}>
                          {tag}
                        </Text>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {filteredFaqs.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Pertanyaan seputar kampus</Text>
                {filteredFaqs.map((item) => {
                  const index = QUICK_FAQS.indexOf(item);
                  const expanded = openFaq === index;
                  return (
                    <View key={item.question} style={styles.faqItem}>
                      <Pressable
                        style={styles.faqQuestion}
                        onPress={() => setOpenFaq(expanded ? null : index)}
                        accessibilityRole="button"
                        accessibilityState={{ expanded }}
                      >
                        <Text style={styles.faqQuestionText}>{item.question}</Text>
                        <Ionicons
                          name={expanded ? "remove" : "add"}
                          size={18}
                          color={THEME.emerald}
                        />
                      </Pressable>
                      {expanded && <Text style={styles.faqAnswer}>{item.answer}</Text>}
                    </View>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F4FAF5" },
  body: { flex: 1, backgroundColor: "#F4FAF5" },
  content: { padding: 16, paddingTop: 18, paddingBottom: 124, gap: 18 },
  intro: { gap: 6, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: THEME.borderHairline },
  pageTitle: { fontSize: 24, fontWeight: "800", color: THEME.textInk, letterSpacing: -0.5 },
  pageDescription: { fontSize: 12.5, color: THEME.textSubtle, lineHeight: 18 },
  searchField: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  searchInput: { flex: 1, minHeight: 44, padding: 0, color: THEME.textInk, fontSize: 13 },
  clearSearch: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  section: { gap: 10 },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: THEME.textInk },
  sectionCount: { fontSize: 11, color: THEME.textSubtle },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  tile: {
    width: "48.3%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5EEE7",
    padding: 15,
    gap: 7,
    shadowColor: "#174A2D",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: THEME.emeraldLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  tileTitle: { fontSize: 13.5, fontWeight: "700", color: THEME.textInk },
  tileDesc: { fontSize: 11, color: THEME.textSubtle, lineHeight: 16 },
  facilityCard: {
    gap: 7,
    padding: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5EEE7",
  },
  facilityHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  facilityTitle: { flex: 1, fontSize: 13, fontWeight: "700", color: THEME.textInk },
  facilityStatus: { fontSize: 10.5, fontWeight: "700", color: THEME.emerald },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  facilityTag: {
    fontSize: 10,
    fontWeight: "600",
    color: THEME.textSubtle,
    backgroundColor: THEME.bgSurface2,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: THEME.radius.sm,
  },
  faqItem: {
    backgroundColor: "#FFFFFF",
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    paddingHorizontal: 12,
  },
  faqQuestion: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  faqQuestionText: { flex: 1, fontSize: 12, fontWeight: "600", color: THEME.textInk },
  faqAnswer: { paddingBottom: 12, fontSize: 11.5, lineHeight: 17, color: THEME.textSubtle },
  emptyCard: {
    alignItems: "center",
    gap: 8,
    padding: 22,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: "#FFFFFF",
  },
  emptyText: { textAlign: "center", fontSize: 12.5, lineHeight: 18, color: THEME.textSubtle },
  resetButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12 },
  resetButtonText: { color: THEME.emerald, fontSize: 12, fontWeight: "700" },
});
