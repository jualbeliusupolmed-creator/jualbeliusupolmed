import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch } from "@/lib/api";
import { THEME } from "@/theme";

interface CampusLocation {
  id: number;
  cat: string;
  name: string;
  type: string;
  address: string;
  phone: string;
  hours: string;
}

interface CampusOption {
  id: string;
  name: string;
  shortName: string;
}

const LOCATION_CATS = [
  "Semua Lokasi",
  "Fakultas",
  "Gedung & Ruang",
  "Perpustakaan",
  "Layanan Kesehatan",
] as const;

const CAMPUS_LOCATIONS: CampusLocation[] = [
  {
    id: 1,
    cat: "Perpustakaan",
    name: "Perpustakaan Pusat USU",
    type: "Fasilitas Akademik",
    address: "Jl. Universitas No. 1, Kampus USU Medan",
    phone: "(061) 8211633",
    hours: "Buka · 08.00 - 17.00 WIB",
  },
  {
    id: 2,
    cat: "Fakultas",
    name: "Fakultas Ilmu Komputer & TI (FASILKOM-TI)",
    type: "Fakultas",
    address: "Jl. Alumni No. 3, Kampus USU Medan",
    phone: "(061) 8228048",
    hours: "Buka · 08.00 - 16.30 WIB",
  },
  {
    id: 3,
    cat: "Layanan Kesehatan",
    name: "Rumah Sakit & Klinik USU",
    type: "Layanan Kesehatan",
    address: "Jl. Dr. T. Mansyur No. 66, Medan",
    phone: "(061) 8216255",
    hours: "Buka · 24 Jam (IGD)",
  },
  {
    id: 4,
    cat: "Gedung & Ruang",
    name: "Biro Rektorat USU & Pendopo Pancasila",
    type: "Gedung & Ruang Publik",
    address: "Jl. Dr. T. Mansyur No. 9, Medan",
    phone: "(061) 8211633",
    hours: "Buka · 08.00 - 16.00 WIB",
  },
  {
    id: 5,
    cat: "Gedung & Ruang",
    name: "Direktorat Politeknik Negeri Medan (POLMED)",
    type: "Kampus Politeknik",
    address: "Jl. Almamater No. 1, Kampus USU Medan",
    phone: "(061) 8210371",
    hours: "Buka · 08.00 - 16.00 WIB",
  },
];

export default function DirektoriScreen() {
  const [cat, setCat] = useState<(typeof LOCATION_CATS)[number]>("Semua Lokasi");
  const [search, setSearch] = useState("");
  const [campuses, setCampuses] = useState<CampusOption[]>([]);

  useEffect(() => {
    apiFetch<{ campuses?: CampusOption[] }>("/api/kampus")
      .then((res) => {
        if (Array.isArray(res?.campuses)) setCampuses(res.campuses);
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CAMPUS_LOCATIONS.filter((l) => {
      if (cat !== "Semua Lokasi" && l.cat !== cat) return false;
      if (q && !`${l.name} ${l.address} ${l.type}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [cat, search]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerBox}>
        <Text style={styles.title}>Direktori Kampus</Text>
        <Text style={styles.subtitle}>
          Lokasi gedung fakultas, perpustakaan, layanan kesehatan, serta daftar kampus terintegrasi.
        </Text>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={17} color={THEME.textSubtle} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari gedung, fakultas, atau fasilitas..."
          placeholderTextColor={THEME.textSubtle}
          style={styles.searchInput}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {LOCATION_CATS.map((c) => {
          const active = cat === c;
          return (
            <Pressable
              key={c}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setCat(c)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.list}>
        {filtered.map((loc) => (
          <View key={loc.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.typeTag}>{loc.cat}</Text>
              <Text style={styles.hours}>{loc.hours}</Text>
            </View>
            <Text style={styles.cardTitle}>{loc.name}</Text>
            <Text style={styles.cardAddr}>{loc.address}</Text>
            <Text style={styles.cardPhone}>Telp: {loc.phone}</Text>
          </View>
        ))}
      </View>

      {campuses.length > 0 ? (
        <View style={styles.campusBox}>
          <Text style={styles.sectionTitle}>Kampus Aktif di Kampus Kita ({campuses.length})</Text>
          <View style={styles.campusChips}>
            {campuses.map((c) => (
              <View key={c.id} style={styles.campusPill}>
                <Text style={styles.campusShort}>{c.shortName}</Text>
                <Text style={styles.campusFull}>{c.name}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 14, gap: 12, paddingBottom: 40 },
  headerBox: { gap: 4 },
  title: { fontSize: 19, fontWeight: "800", color: THEME.textInk },
  subtitle: { fontSize: 12.5, color: THEME.textSubtle, lineHeight: 18 },
  searchBar: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: THEME.textInk },
  chips: { gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  chipActive: { backgroundColor: THEME.emerald, borderColor: THEME.emerald },
  chipText: { fontSize: 12, fontWeight: "600", color: THEME.textMuted },
  chipTextActive: { color: THEME.textInverse },
  list: { gap: 10 },
  card: {
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    padding: 14,
    gap: 4,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  typeTag: {
    fontSize: 10.5,
    fontWeight: "700",
    color: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radius.pill,
  },
  hours: { fontSize: 11, fontWeight: "600", color: THEME.emerald },
  cardTitle: { fontSize: 14.5, fontWeight: "800", color: THEME.textInk, marginTop: 2 },
  cardAddr: { fontSize: 12, color: THEME.textMuted },
  cardPhone: { fontSize: 11.5, color: THEME.textSubtle },
  campusBox: {
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    padding: 14,
    gap: 10,
  },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: THEME.textInk },
  campusChips: { gap: 8 },
  campusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  campusShort: {
    fontSize: 11,
    fontWeight: "800",
    color: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radius.pill,
  },
  campusFull: { flex: 1, fontSize: 12.5, color: THEME.textInk, fontWeight: "600" },
});
