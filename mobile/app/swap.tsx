import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { THEME } from "@/theme";

export default function SwapScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={styles.iconCircle}>
          <Ionicons name="people" size={28} color={THEME.emerald} />
        </View>
        <Text style={styles.title}>Swap & Teman Kampus</Text>
        <Text style={styles.subtitle}>
          Kenalan dengan mahasiswa lintas fakultas & kampus untuk teman belajar, partner lomba, proyek tugas, maupun komunitas.
        </Text>
      </View>

      <Pressable
        style={styles.card}
        onPress={() => router.push("/teman-kampus" as Href)}
      >
        <View style={styles.cardIcon}>
          <Ionicons name="sparkles" size={22} color={THEME.emerald} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>Mulai Swipe Teman Kampus</Text>
          <Text style={styles.cardDesc}>
            Geser profil mahasiswa, klik cocok, dan langsung terhubung via Direct Message.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={THEME.textSubtle} />
      </Pressable>

      <Pressable style={styles.card} onPress={() => router.push("/cari-teman")}>
        <View style={styles.cardIcon}>
          <Ionicons name="search" size={22} color={THEME.emerald} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>Direktori Cari Teman</Text>
          <Text style={styles.cardDesc}>
            Cari teman berdasarkan minat, jurusan, hobi, atau target proyek kampus.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={THEME.textSubtle} />
      </Pressable>

      <Pressable style={styles.card} onPress={() => router.push("/chat")}>
        <View style={styles.cardIcon}>
          <Ionicons name="chatbubbles" size={22} color={THEME.emerald} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>Buka Inbox & DM Teman</Text>
          <Text style={styles.cardDesc}>
            Lihat daftar teman yang match dan lanjutkan percakapan di dalam aplikasi.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={THEME.textSubtle} />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 16, gap: 12 },
  hero: {
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.emeraldSoft,
    padding: 18,
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: THEME.bgCanvas,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 18, fontWeight: "800", color: THEME.textInk },
  subtitle: { fontSize: 12.5, color: THEME.textMuted, textAlign: "center", lineHeight: 18 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: THEME.emeraldLight,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: 14.5, fontWeight: "700", color: THEME.textInk },
  cardDesc: { fontSize: 12, color: THEME.textSubtle, marginTop: 2, lineHeight: 17 },
});
