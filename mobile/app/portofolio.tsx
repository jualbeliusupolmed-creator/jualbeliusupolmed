import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { BASE_URL, apiFetch, resolveImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { THEME } from "@/theme";

interface StudentPortfolio {
  username: string;
  full_name?: string | null;
  name?: string | null;
  headline?: string | null;
  university?: string | null;
  faculty?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  skills?: string[] | null;
  projects?: Array<{ title?: string; summary?: string; link?: string }> | null;
}

export default function PortofolioScreen() {
  const { user } = useAuth();
  const [list, setList] = useState<StudentPortfolio[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<StudentPortfolio | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState(user.name || "");
  const [headline, setHeadline] = useState("");
  const [university, setUniversity] = useState(user.profile?.campus || "Universitas Sumatera Utara");
  const [faculty, setFaculty] = useState("");
  const [bio, setBio] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [saving, setSaving] = useState(false);

  const loadPortfolios = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await apiFetch<{ portfolios?: StudentPortfolio[] }>("/api/portofolio?list=1");
      setList(Array.isArray(res?.portfolios) ? res.portfolios : []);
    } catch {
      setList([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadPortfolios(false);
  }, [loadPortfolios]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((p) =>
      `${p.full_name || p.name || ""} ${p.headline || ""} ${p.university || ""} ${p.faculty || ""} ${(p.skills || []).join(" ")}`
        .toLowerCase()
        .includes(q)
    );
  }, [list, query]);

  const openMyEditor = async () => {
    if (!user.loggedIn) {
      Alert.alert("Masuk Diperlukan", "Masuk di menu Akun terlebih dahulu untuk membuat portofolio.");
      return;
    }
    try {
      const res = await apiFetch<{ portfolio?: StudentPortfolio | null }>(
        `/api/portofolio?wa=${encodeURIComponent(user.wa || "me")}`
      );
      if (res?.portfolio) {
        const p = res.portfolio;
        setUsername(p.username || "");
        setFullName(p.full_name || p.name || user.name || "");
        setHeadline(p.headline || "");
        setUniversity(p.university || user.profile?.campus || "");
        setFaculty(p.faculty || "");
        setBio(p.bio || "");
        setSkillsText((p.skills || []).join(", "));
      }
    } catch {
      // new portfolio
    }
    setEditorOpen(true);
  };

  const handleSave = async () => {
    const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
    if (cleanUser.length < 3) {
      Alert.alert("Username minimal 3 karakter", "Gunakan huruf kecil, angka, titik, atau strip.");
      return;
    }
    if (fullName.trim().length < 2) {
      Alert.alert("Nama lengkap wajib diisi", "Masukkan nama tampilan portofolio.");
      return;
    }
    setSaving(true);
    try {
      await apiFetch("/api/portofolio", {
        method: "POST",
        body: JSON.stringify({
          username: cleanUser,
          full_name: fullName.trim(),
          headline: headline.trim(),
          university: university.trim(),
          faculty: faculty.trim(),
          bio: bio.trim(),
          skills: skillsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          published: true,
        }),
      });
      setEditorOpen(false);
      Alert.alert("Tersimpan", "Portofolio mahasiswamu telah dipublikasikan.");
      void loadPortfolios(true);
    } catch (err: any) {
      Alert.alert("Gagal menyimpan", err?.message || "Periksa kembali data portofolio.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadPortfolios(true)}
            tintColor={THEME.emerald}
          />
        }
      >
        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>Etalase Portofolio Mahasiswa</Text>
          <Text style={styles.heroSub}>
            Temukan talenta developer, desainer, penulis, dan kreator kampus atau publikasikan profil karyamu.
          </Text>
          <Pressable style={styles.createBtn} onPress={openMyEditor}>
            <Ionicons name="create-outline" size={16} color={THEME.textInverse} />
            <Text style={styles.createBtnText}>Kelola / Buat Portofolio Saya</Text>
          </Pressable>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={17} color={THEME.textSubtle} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Cari nama, keahlian, atau fakultas..."
            placeholderTextColor={THEME.textSubtle}
            style={styles.searchInput}
          />
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={THEME.emerald} />
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.muted}>Belum ada portofolio yang cocok.</Text>
          </View>
        ) : (
          filtered.map((item) => {
            const avatar = resolveImageUrl(item.avatar_url);
            return (
              <Pressable key={item.username} style={styles.card} onPress={() => setSelected(item)}>
                <View style={styles.cardHeader}>
                  {avatar ? (
                    <Image source={{ uri: avatar }} style={styles.avatar} contentFit="cover" />
                  ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                      <Ionicons name="person" size={20} color={THEME.emerald} />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{item.full_name || item.name || item.username}</Text>
                    {item.headline ? (
                      <Text style={styles.headline} numberOfLines={1}>
                        {item.headline}
                      </Text>
                    ) : null}
                    <Text style={styles.campus}>
                      {[item.university, item.faculty].filter(Boolean).join(" · ")}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={THEME.textSubtle} />
                </View>
                {item.bio ? (
                  <Text style={styles.bio} numberOfLines={2}>
                    {item.bio}
                  </Text>
                ) : null}
                {Array.isArray(item.skills) && item.skills.length > 0 ? (
                  <View style={styles.skillsRow}>
                    {item.skills.slice(0, 4).map((skill) => (
                      <Text key={skill} style={styles.skillChip}>
                        {skill}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </Pressable>
            );
          })
        )}
      </ScrollView>

      {/* Portfolio Detail Modal */}
      <Modal
        visible={Boolean(selected)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelected(null)}
      >
        {selected ? (
          <View style={styles.modalScreen}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                @{selected.username}
              </Text>
              <Pressable onPress={() => setSelected(null)}>
                <Text style={styles.closeText}>Tutup</Text>
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text style={styles.detailName}>{selected.full_name || selected.name}</Text>
              {selected.headline ? <Text style={styles.detailHeadline}>{selected.headline}</Text> : null}
              <Text style={styles.campus}>
                {[selected.university, selected.faculty].filter(Boolean).join(" · ")}
              </Text>
              {selected.bio ? <Text style={styles.detailBio}>{selected.bio}</Text> : null}
              {Array.isArray(selected.skills) && selected.skills.length > 0 ? (
                <View style={styles.skillsRow}>
                  {selected.skills.map((skill) => (
                    <Text key={skill} style={styles.skillChip}>
                      {skill}
                    </Text>
                  ))}
                </View>
              ) : null}
              <Pressable
                style={styles.webLinkBtn}
                onPress={() =>
                  void WebBrowser.openBrowserAsync(`${BASE_URL}/${encodeURIComponent(selected.username)}`)
                }
              >
                <Ionicons name="open-outline" size={16} color={THEME.textInverse} />
                <Text style={styles.webLinkText}>Buka Tautan Portofolio Lengkap</Text>
              </Pressable>
            </ScrollView>
          </View>
        ) : null}
      </Modal>

      {/* Portfolio Editor Modal */}
      <Modal
        visible={editorOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditorOpen(false)}
      >
        <View style={styles.modalScreen}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Portofolio</Text>
            <Pressable onPress={() => setEditorOpen(false)}>
              <Text style={styles.closeText}>Batal</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>Username URL (kampuskita.my.id/username)</Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              placeholder="mis: budipratama"
              style={styles.input}
            />
            <Text style={styles.fieldLabel}>Nama Lengkap</Text>
            <TextInput value={fullName} onChangeText={setFullName} style={styles.input} />
            <Text style={styles.fieldLabel}>Headline Keahlian</Text>
            <TextInput
              value={headline}
              onChangeText={setHeadline}
              placeholder="UI/UX Designer & Frontend Developer"
              style={styles.input}
            />
            <Text style={styles.fieldLabel}>Kampus</Text>
            <TextInput value={university} onChangeText={setUniversity} style={styles.input} />
            <Text style={styles.fieldLabel}>Fakultas / Jurusan</Text>
            <TextInput value={faculty} onChangeText={setFaculty} style={styles.input} />
            <Text style={styles.fieldLabel}>Skills (pisahkan koma)</Text>
            <TextInput
              value={skillsText}
              onChangeText={setSkillsText}
              placeholder="React, Figma, Copywriting"
              style={styles.input}
            />
            <Text style={styles.fieldLabel}>Bio Singkat</Text>
            <TextInput
              value={bio}
              onChangeText={setBio}
              multiline
              style={[styles.input, { minHeight: 88, textAlignVertical: "top" }]}
            />
            <Pressable style={styles.webLinkBtn} disabled={saving} onPress={handleSave}>
              {saving ? (
                <ActivityIndicator color={THEME.textInverse} />
              ) : (
                <Text style={styles.webLinkText}>Simpan & Publikasikan</Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 14, gap: 12, paddingBottom: 40 },
  heroCard: {
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    padding: 15,
    gap: 8,
  },
  heroTitle: { fontSize: 17, fontWeight: "800", color: THEME.textInk },
  heroSub: { fontSize: 12.5, color: THEME.textSubtle, lineHeight: 18 },
  createBtn: {
    marginTop: 4,
    height: 42,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  createBtnText: { color: THEME.textInverse, fontSize: 13, fontWeight: "700" },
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
  center: { paddingVertical: 40, alignItems: "center" },
  emptyCard: {
    padding: 24,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    alignItems: "center",
  },
  muted: { color: THEME.textSubtle, fontSize: 13 },
  card: {
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    padding: 14,
    gap: 8,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarPlaceholder: {
    backgroundColor: THEME.emeraldSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontSize: 14.5, fontWeight: "800", color: THEME.textInk },
  headline: { fontSize: 12, fontWeight: "600", color: THEME.emerald, marginTop: 1 },
  campus: { fontSize: 11.5, color: THEME.textSubtle, marginTop: 1 },
  bio: { fontSize: 12.5, color: THEME.textMuted, lineHeight: 18 },
  skillsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  skillChip: {
    fontSize: 10.5,
    fontWeight: "700",
    color: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  modalScreen: { flex: 1, backgroundColor: THEME.bgCanvas },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  modalTitle: { fontSize: 16, fontWeight: "800", color: THEME.textInk },
  closeText: { fontSize: 13.5, fontWeight: "700", color: THEME.emerald },
  modalBody: { padding: 16, gap: 10, paddingBottom: 40 },
  detailName: { fontSize: 20, fontWeight: "800", color: THEME.textInk },
  detailHeadline: { fontSize: 14, fontWeight: "700", color: THEME.emerald },
  detailBio: { fontSize: 13.5, color: THEME.textMuted, lineHeight: 20, marginTop: 4 },
  webLinkBtn: {
    marginTop: 10,
    height: 46,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  webLinkText: { color: THEME.textInverse, fontSize: 13.5, fontWeight: "700" },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: THEME.textMuted, marginTop: 4 },
  input: {
    minHeight: 44,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: THEME.textInk,
  },
});
