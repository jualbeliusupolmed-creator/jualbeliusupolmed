import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "expo-router";
import {
  Alert,
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Platform,
  View,
} from "react-native";
import { apiFetch, BASE_URL, resolveImageUrl, uploadWebpImage } from "@/lib/api";
import { THEME } from "@/theme";
import { useAuth } from "@/lib/auth";
import OprecCreateModal from "@/components/OprecCreateModal";
import OprecManagementModal from "@/components/OprecManagementModal";

interface OrgItem {
  id: string;
  ukm_name: string;
  ukm_category?: string;
  campus?: string;
  faculty?: string;
  bio?: string;
  ukm_instagram?: string;
  photo_url?: string;
  ukm_verified?: boolean;
  is_demo?: boolean;
}

interface CampusOption {
  id: string;
  shortName: string;
}

interface OrganizationRegistrationDraft {
  ukmName: string;
  category: string;
  campus: string;
  faculty: string;
  instagram: string;
  bio: string;
  email: string;
  password: string;
  inviteCode: string;
}

interface OprecItem {
  id: string;
  ukm_wa?: string;
  ukm_name?: string;
  title: string;
  campus?: string;
  description?: string;
  deadline?: string;
  divisions?: string[];
  requirements?: string;
  custom_fields?: OprecField[];
  wa_group_link?: string;
  status?: string;
  is_demo?: boolean;
}

interface OprecField {
  id: string;
  label: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
}

interface ApplicationForm {
  applicant_name: string;
  applicant_wa: string;
  nim: string;
  campus: string;
  faculty: string;
  batch: string;
  division_1: string;
  division_2: string;
  reason: string;
  portfolio_url: string;
}

const EMPTY_FORM: ApplicationForm = {
  applicant_name: "",
  applicant_wa: "",
  nim: "",
  campus: "",
  faculty: "",
  batch: "2024",
  division_1: "",
  division_2: "",
  reason: "",
  portfolio_url: "",
};

const CATEGORIES = [
  { id: "all", label: "Semua" },
  { id: "bem_hima", label: "BEM & Himpunan" },
  { id: "olahraga", label: "Olahraga" },
  { id: "seni_budaya", label: "Seni & Budaya" },
  { id: "riset_teknologi", label: "Riset & Teknologi" },
  { id: "keagamaan", label: "Keagamaan" },
  { id: "media_pers", label: "Pers & Media" },
  { id: "sosial_lingkungan", label: "Sosial & Lingkungan" },
];

function deadlineLabel(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return `Batas daftar ${date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;
}

function safeWhatsAppGroupLink(value?: string | null): string {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && ["chat.whatsapp.com", "wa.me"].includes(url.hostname)) {
      return url.toString();
    }
  } catch {
    return "";
  }
  return "";
}

export default function OrganisasiScreen() {
  const router = useRouter();
  const { user, refreshSession } = useAuth();
  const [organizations, setOrganizations] = useState<OrgItem[]>([]);
  const [oprecs, setOprecs] = useState<OprecItem[]>([]);
  const [ownedOprecs, setOwnedOprecs] = useState<OprecItem[]>([]);
  const [ownedOprecsWa, setOwnedOprecsWa] = useState("");
  const [ownedOprecError, setOwnedOprecError] = useState("");
  const [ownedOprecErrorWa, setOwnedOprecErrorWa] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedOprec, setSelectedOprec] = useState<OprecItem | null>(null);
  const [managedOprec, setManagedOprec] = useState<OprecItem | null>(null);
  const [showCreateOprec, setShowCreateOprec] = useState(false);
  const [showOrgRegistration, setShowOrgRegistration] = useState(false);
  const [registrationCampuses, setRegistrationCampuses] = useState<CampusOption[]>([]);
  const [registrationDraft, setRegistrationDraft] = useState<OrganizationRegistrationDraft>({
    ukmName: "",
    category: "bem_hima",
    campus: "",
    faculty: "",
    instagram: "",
    bio: "",
    email: "",
    password: "",
    inviteCode: "",
  });
  const [registrationLoading, setRegistrationLoading] = useState(false);
  const [registrationSaving, setRegistrationSaving] = useState(false);
  const [registrationLogoUri, setRegistrationLogoUri] = useState("");
  const [registrationLogoUploading, setRegistrationLogoUploading] = useState(false);
  const [registrationError, setRegistrationError] = useState("");
  const [applicationForm, setApplicationForm] = useState<ApplicationForm>(EMPTY_FORM);
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const [applicationError, setApplicationError] = useState("");
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const [submittedGroupLink, setSubmittedGroupLink] = useState("");
  const [submittingApplication, setSubmittingApplication] = useState(false);
  const requestGenerationRef = useRef(0);

  const loadData = useCallback(
    async (isRefresh = false) => {
      const requestGeneration = ++requestGenerationRef.current;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setLoadError("");
      try {
        const params = new URLSearchParams();
        if (selectedCategory !== "all") params.set("category", selectedCategory);
        if (search.trim()) params.set("q", search.trim());
        const query = params.toString();
        const suffix = query ? `?${query}` : "";
        const [organizationResponse, oprecResponse] = await Promise.all([
          apiFetch<{ organisasi?: OrgItem[] }>(`/api/organisasi${suffix}`),
          apiFetch<{ oprecs?: OprecItem[] }>("/api/oprec?status=active"),
        ]);
        if (requestGeneration !== requestGenerationRef.current) return;
        if (!Array.isArray(organizationResponse?.organisasi) || !Array.isArray(oprecResponse?.oprecs)) {
          throw new Error("Respons organisasi atau Oprec tidak valid.");
        }
        setOrganizations(organizationResponse.organisasi);
        setOprecs(oprecResponse.oprecs);
        if (user.loggedIn && user.wa) {
          try {
            const ownedResponse = await apiFetch<{ oprecs?: OprecItem[] }>(
              `/api/oprec?status=all&ukm_wa=${encodeURIComponent(user.wa)}`
            );
            if (!Array.isArray(ownedResponse?.oprecs)) {
              throw new Error("Respons daftar Oprec milik akun tidak valid.");
            }
            if (requestGeneration === requestGenerationRef.current) {
              setOwnedOprecs(ownedResponse.oprecs);
              setOwnedOprecsWa(user.wa);
              setOwnedOprecError("");
              setOwnedOprecErrorWa("");
            }
          } catch (error) {
            if (requestGeneration === requestGenerationRef.current) {
              setOwnedOprecError(error instanceof Error ? error.message : "Oprec milik akun gagal dimuat.");
              setOwnedOprecErrorWa(user.wa);
            }
          }
        } else {
          setOwnedOprecs([]);
          setOwnedOprecsWa("");
          setOwnedOprecError("");
          setOwnedOprecErrorWa("");
        }
      } catch (error) {
        if (requestGeneration === requestGenerationRef.current) {
          setLoadError(error instanceof Error ? error.message : "Data organisasi gagal dimuat.");
        }
      } finally {
        if (requestGeneration === requestGenerationRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [search, selectedCategory, user.loggedIn, user.wa]
  );

  const openApplication = (oprec: OprecItem) => {
    setSelectedOprec(oprec);
    setApplicationForm({
      ...EMPTY_FORM,
      applicant_name: user.name || "",
      applicant_wa: user.wa || "",
      campus: oprec.campus || "",
      division_1: oprec.divisions?.[0] || "",
      division_2: oprec.divisions?.[1] || "",
    });
    setCustomAnswers({});
    setApplicationError("");
    setApplicationSubmitted(false);
    setSubmittedGroupLink("");
  };

  const openOrgRegistration = async () => {
    if (!user.loggedIn || !user.wa) {
      Alert.alert("Masuk dengan WhatsApp", "Pendaftaran organisasi memerlukan akun yang memiliki nomor WhatsApp.", [
        { text: "Tutup", style: "cancel" },
        { text: "Ke akun", onPress: () => router.push("/akun") },
      ]);
      return;
    }

    setShowOrgRegistration(true);
    setRegistrationLoading(true);
    setRegistrationError("");
    try {
      const response = await apiFetch<{ campuses?: CampusOption[] }>("/api/kampus");
      const campuses = Array.isArray(response.campuses)
        ? response.campuses.filter(
            (campus) =>
              typeof campus?.id === "string" &&
              typeof campus?.shortName === "string" &&
              campus.shortName.trim().length > 0
          )
        : [];
      if (campuses.length === 0) {
        throw new Error("Daftar kampus aktif belum tersedia.");
      }
      const profileCampus = String(user.profile?.campus || "").toUpperCase();
      const selectedCampus = campuses.find((campus) => campus.shortName.toUpperCase() === profileCampus) || campuses[0];
      setRegistrationCampuses(campuses);
      setRegistrationDraft((draft) => ({ ...draft, campus: selectedCampus.shortName }));
    } catch (error) {
      setRegistrationError(error instanceof Error ? error.message : "Daftar kampus gagal dimuat.");
    } finally {
      setRegistrationLoading(false);
    }
  };

  const closeOrgRegistration = () => {
    setShowOrgRegistration(false);
    setRegistrationDraft((draft) => ({ ...draft, password: "" }));
  };

  const pickOrganizationLogo = async () => {
    setRegistrationError("");
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setRegistrationError("Izinkan akses galeri untuk memilih logo organisasi.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      });
      if (result.canceled || !result.assets[0]?.uri) return;
      const image = await ImageManipulator.manipulateAsync(result.assets[0].uri, [{ resize: { width: 1000 } }], {
        compress: 0.85,
        format: ImageManipulator.SaveFormat.WEBP,
      });
      setRegistrationLogoUri(image.uri);
    } catch (error) {
      setRegistrationError(error instanceof Error ? error.message : "Logo organisasi gagal dipilih.");
    }
  };

  const submitOrgRegistration = async () => {
    if (!user.loggedIn || !user.wa) {
      setRegistrationError("Masuk dengan akun WhatsApp sebelum mendaftar.");
      return;
    }
    const ukmName = registrationDraft.ukmName.trim();
    const contactName = user.name.trim();
    const email = registrationDraft.email.trim().toLowerCase();
    const password = registrationDraft.password.trim();
    const campus = registrationCampuses.find((option) => option.shortName === registrationDraft.campus);
    if (ukmName.length < 3) {
      setRegistrationError("Nama organisasi minimal 3 karakter.");
      return;
    }
    if (!campus) {
      setRegistrationError("Pilih kampus aktif dari daftar.");
      return;
    }
    if (contactName.length < 2) {
      setRegistrationError("Nama akun perlu dilengkapi sebelum mendaftar.");
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setRegistrationError("Format email organisasi tidak valid.");
      return;
    }
    if (password && password.length < 6) {
      setRegistrationError("Password akun minimal 6 karakter.");
      return;
    }

    setRegistrationSaving(true);
    setRegistrationError("");
    try {
      let photoUrl = "";
      if (registrationLogoUri) {
        setRegistrationLogoUploading(true);
        photoUrl = await uploadWebpImage(registrationLogoUri);
      }
      const result = await apiFetch<{
        success?: boolean;
        message?: string;
        organization?: { ukm_verified?: boolean };
      }>("/api/organisasi/daftar", {
        method: "POST",
        body: JSON.stringify({
          ukm_name: ukmName,
          ukm_category: registrationDraft.category,
          campus: campus.shortName,
          faculty: registrationDraft.faculty.trim(),
          ukm_instagram: registrationDraft.instagram.trim(),
          contact_name: contactName,
          contact_wa: user.wa,
          bio: registrationDraft.bio.trim(),
          email: email || undefined,
          password: password || undefined,
          invite_code: registrationDraft.inviteCode.trim(),
          photo_url: photoUrl || undefined,
        }),
      });
      if (!result.success || !result.organization) {
        throw new Error("Pendaftaran organisasi belum dikonfirmasi server.");
      }
      setShowOrgRegistration(false);
      setRegistrationLogoUri("");
      setRegistrationDraft((draft) => ({ ...draft, password: "" }));
      await Promise.all([refreshSession(), loadData(true)]);
      Alert.alert(
        result.organization.ukm_verified ? "Organisasi terverifikasi" : "Organisasi terdaftar",
        result.message || "Profil organisasi berhasil didaftarkan."
      );
    } catch (error) {
      setRegistrationError(error instanceof Error ? error.message : "Pendaftaran organisasi gagal.");
    } finally {
      setRegistrationLogoUploading(false);
      setRegistrationSaving(false);
    }
  };

  const submitApplication = async () => {
    if (!selectedOprec) return;
    setApplicationError("");
    if (selectedOprec.custom_fields?.some((field) => field.type === "image" && field.required)) {
      setApplicationError("Lampiran wajib diisi melalui formulir website.");
      return;
    }
    if (applicationForm.applicant_name.trim().length < 2) {
      setApplicationError("Nama lengkap minimal 2 karakter.");
      return;
    }
    if (!applicationForm.applicant_wa.trim()) {
      setApplicationError("Nomor WhatsApp wajib diisi.");
      return;
    }
    if (!applicationForm.division_1) {
      setApplicationError("Pilih divisi pertama.");
      return;
    }
    for (const field of selectedOprec.custom_fields || []) {
      if (field.required && field.type !== "image" && !customAnswers[field.id]?.trim()) {
        setApplicationError(`"${field.label}" wajib diisi.`);
        return;
      }
    }

    setSubmittingApplication(true);
    try {
      const response = await apiFetch<{
        success?: boolean;
        wa_group_link?: string | null;
      }>(`/api/oprec/${encodeURIComponent(selectedOprec.id)}/submit`, {
        method: "POST",
        body: JSON.stringify({
          ...applicationForm,
          applicant_name: applicationForm.applicant_name.trim(),
          applicant_wa: applicationForm.applicant_wa.trim(),
          nim: applicationForm.nim.trim(),
          campus: applicationForm.campus.trim(),
          faculty: applicationForm.faculty.trim(),
          batch: applicationForm.batch.trim(),
          division_1: applicationForm.division_1,
          division_2: applicationForm.division_2 || null,
          reason: applicationForm.reason.trim(),
          portfolio_url: applicationForm.portfolio_url.trim(),
          custom_answers: customAnswers,
        }),
      });
      if (!response.success) {
        throw new Error("Pendaftaran belum dikonfirmasi server.");
      }
      setSubmittedGroupLink(safeWhatsAppGroupLink(response.wa_group_link));
      setApplicationSubmitted(true);
    } catch (error) {
      setApplicationError(error instanceof Error ? error.message : "Pendaftaran gagal dikirim.");
    } finally {
      setSubmittingApplication(false);
    }
  };

  const openExternalLink = async (url: string) => {
    setApplicationError("");
    try {
      await Linking.openURL(url);
    } catch {
      setApplicationError("Tautan tidak dapat dibuka dari perangkat ini.");
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => void loadData(), 250);
    return () => clearTimeout(timer);
  }, [loadData]);

  const requiresWebAttachment = Boolean(
    selectedOprec?.custom_fields?.some((field) => field.type === "image" && field.required)
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>Komunitas & UKM</Text>
        <Text style={styles.intro}>Temukan organisasi mahasiswa dan informasi open recruitment kampus.</Text>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={THEME.textSubtle} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Cari nama, kampus, atau fakultas"
            placeholderTextColor={THEME.textSubtle}
            style={styles.searchInput}
            accessibilityLabel="Cari organisasi"
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category.id;
            return (
              <Pressable
                key={category.id}
                style={[styles.categoryChip, active && styles.categoryChipActive]}
                onPress={() => setSelectedCategory(category.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.categoryText, active && styles.categoryTextActive]}>{category.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {user.loggedIn ? (
          <View style={styles.orgActions}>
            <Pressable
              onPress={() => void openOrgRegistration()}
              style={({ pressed }) => [styles.registerOrgButton, pressed && styles.controlPressed]}
              accessibilityRole="button"
              accessibilityLabel="Daftarkan akun organisasi resmi"
            >
              <Text style={styles.registerOrgText}>Daftarkan organisasi</Text>
            </Pressable>
            <Pressable
              onPress={() => setShowCreateOprec(true)}
              style={({ pressed }) => [styles.createOprecButton, pressed && styles.controlPressed]}
              accessibilityRole="button"
            >
              <Ionicons name="add" size={18} color={THEME.textInverse} />
              <Text style={styles.createOprecText}>Buka Oprec Baru</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.emerald} />
        </View>
      ) : (
        <FlatList
          style={styles.list}
          contentContainerStyle={styles.content}
          data={organizations}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void loadData(true)} tintColor={THEME.emerald} />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {loadError ? (
                <View style={styles.errorCard} accessibilityRole="alert">
                  <Text style={styles.errorText}>{loadError}</Text>
                  <Pressable onPress={() => void loadData()} accessibilityRole="button">
                    <Text style={styles.retryText}>Coba lagi</Text>
                  </Pressable>
                </View>
              ) : null}
              {user.loggedIn ? (
                <View style={styles.oprecSection}>
                  <Text style={styles.sectionTitle}>Oprec Saya</Text>
                  {ownedOprecErrorWa === user.wa && ownedOprecError ? (
                    <View style={styles.errorCard} accessibilityRole="alert">
                      <Text style={styles.errorText}>{ownedOprecError}</Text>
                      <Pressable onPress={() => void loadData(true)} accessibilityRole="button">
                        <Text style={styles.retryText}>Coba lagi</Text>
                      </Pressable>
                    </View>
                  ) : ownedOprecsWa !== user.wa ? (
                    <ActivityIndicator color={THEME.emerald} />
                  ) : ownedOprecs.length === 0 ? (
                    <Text style={styles.ownedEmpty}>Belum ada Oprec yang dibuat akun ini.</Text>
                  ) : (
                    ownedOprecs.map((oprec) => (
                      <View key={oprec.id} style={styles.ownedOprecCard}>
                        <View style={styles.oprecMeta}>
                          <Text style={styles.oprecTitle} numberOfLines={2}>
                            {oprec.title}
                          </Text>
                          <Text style={styles.ownedStatus}>{oprec.status === "active" ? "Aktif" : "Ditutup"}</Text>
                        </View>
                        <Pressable
                          onPress={() => setManagedOprec(oprec)}
                          style={({ pressed }) => [styles.manageOprecButton, pressed && styles.controlPressed]}
                          accessibilityRole="button"
                          accessibilityLabel={`Kelola Oprec ${oprec.title}`}
                        >
                          <Text style={styles.manageOprecText}>Kelola pendaftar & Oprec</Text>
                        </Pressable>
                      </View>
                    ))
                  )}
                </View>
              ) : null}
              {oprecs.length > 0 ? (
                <View style={styles.oprecSection}>
                  <Text style={styles.sectionTitle}>Open Recruitment</Text>
                  {oprecs.map((oprec) => (
                    <View key={oprec.id} style={styles.oprecCard}>
                      <View style={styles.oprecMeta}>
                        <Text style={styles.orgName} numberOfLines={1}>
                          {oprec.ukm_name || oprec.campus || "Organisasi"}
                        </Text>
                        {oprec.is_demo ? <Text style={styles.demoBadge}>Contoh</Text> : null}
                      </View>
                      <Text style={styles.oprecTitle}>{oprec.title}</Text>
                      {oprec.description ? (
                        <Text style={styles.description} numberOfLines={3}>
                          {oprec.description}
                        </Text>
                      ) : null}
                      {oprec.requirements ? (
                        <Text style={styles.requirements} numberOfLines={2}>
                          {oprec.requirements}
                        </Text>
                      ) : null}
                      {oprec.divisions?.length ? (
                        <Text style={styles.divisionSummary} numberOfLines={2}>
                          Divisi: {oprec.divisions.join(", ")}
                        </Text>
                      ) : null}
                      <View style={styles.oprecFooter}>
                        <Text style={styles.campusText}>{oprec.campus || "Kampus"}</Text>
                        <Text style={styles.deadlineText}>{deadlineLabel(oprec.deadline)}</Text>
                      </View>
                      <Pressable
                        disabled={
                          oprec.is_demo === true ||
                          oprec.status === "closed" ||
                          Boolean(oprec.deadline && new Date(oprec.deadline).getTime() < Date.now())
                        }
                        onPress={() => openApplication(oprec)}
                        style={[
                          styles.applyButton,
                          (oprec.is_demo === true ||
                            oprec.status === "closed" ||
                            Boolean(oprec.deadline && new Date(oprec.deadline).getTime() < Date.now())) &&
                            styles.applyButtonDisabled,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`Daftar ${oprec.title}`}
                      >
                        <Text style={styles.applyButtonText}>
                          {oprec.is_demo
                            ? "Contoh, belum dibuka"
                            : oprec.status === "closed" ||
                                Boolean(oprec.deadline && new Date(oprec.deadline).getTime() < Date.now())
                              ? "Pendaftaran ditutup"
                              : "Lihat detail dan daftar"}
                        </Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}
              <Text style={styles.sectionTitle}>Direktori Organisasi</Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={34} color={THEME.textSubtle} />
              <Text style={styles.emptyText}>
                {loadError
                  ? "Direktori belum dapat ditampilkan."
                  : "Belum ada organisasi yang cocok dengan pencarian ini."}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const imageUrl = resolveImageUrl(item.photo_url);
            return (
              <View style={styles.card}>
                {imageUrl ? (
                  <Image
                    source={{ uri: imageUrl }}
                    style={styles.cover}
                    contentFit="cover"
                    accessibilityLabel={`Foto ${item.ukm_name}`}
                  />
                ) : (
                  <View style={[styles.cover, styles.coverFallback]}>
                    <Ionicons name="people" size={28} color={THEME.emeraldBright} />
                  </View>
                )}
                <View style={styles.cardBody}>
                  <View style={styles.orgMeta}>
                    <Text style={styles.campusText}>
                      {item.campus || "Kampus"}
                      {item.faculty ? ` · ${item.faculty}` : ""}
                    </Text>
                    <Text style={[styles.verifiedBadge, !item.ukm_verified && styles.registeredBadge]}>
                      {item.ukm_verified ? "Terverifikasi" : "Terdaftar"}
                    </Text>
                  </View>
                  <Text style={styles.orgTitle}>{item.ukm_name}</Text>
                  <Text style={styles.categoryLabel}>
                    {CATEGORIES.find((category) => category.id === item.ukm_category)?.label || "Organisasi"}
                  </Text>
                  <Text style={styles.description} numberOfLines={3}>
                    {item.bio || "Organisasi mahasiswa di lingkungan kampus."}
                  </Text>
                  {item.is_demo ? <Text style={styles.demoNote}>Contoh direktori</Text> : null}
                </View>
              </View>
            );
          }}
        />
      )}
      <Modal visible={selectedOprec !== null} animationType="none" onRequestClose={() => setSelectedOprec(null)}>
        <KeyboardAvoidingView style={styles.modalRoot} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.modalHeader}>
            <View style={styles.modalHeading}>
              <Text style={styles.modalOrg}>{selectedOprec?.ukm_name || "Organisasi"}</Text>
              <Text style={styles.modalTitle} numberOfLines={2}>
                {selectedOprec?.title}
              </Text>
            </View>
            <Pressable
              onPress={() => setSelectedOprec(null)}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Tutup formulir Oprec"
            >
              <Ionicons name="close" size={22} color={THEME.textInk} />
            </Pressable>
          </View>
          {applicationSubmitted ? (
            <View style={styles.successState} accessibilityRole="alert">
              <Ionicons name="checkmark-circle" size={48} color={THEME.emerald} />
              <Text style={styles.successTitle}>Pendaftaran terkirim</Text>
              <Text style={styles.description}>Server mengonfirmasi pendaftaran untuk {selectedOprec?.title}.</Text>
              {submittedGroupLink ? (
                <Pressable
                  onPress={() => void openExternalLink(submittedGroupLink)}
                  style={({ pressed }) => [styles.applyButton, pressed && styles.controlPressed]}
                  accessibilityRole="link"
                >
                  <Text style={styles.applyButtonText}>Buka grup WhatsApp peserta</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => setSelectedOprec(null)}
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.controlPressed]}
                accessibilityRole="button"
              >
                <Text style={styles.secondaryButtonText}>Tutup</Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
            >
              {applicationError ? (
                <View style={styles.errorCard} accessibilityRole="alert">
                  <Text style={styles.errorText}>{applicationError}</Text>
                </View>
              ) : null}
              {selectedOprec?.requirements ? (
                <View style={styles.requirementCard}>
                  <Text style={styles.fieldLabel}>Persyaratan</Text>
                  <Text style={styles.description}>{selectedOprec.requirements}</Text>
                </View>
              ) : null}
              <FormField
                label="Nama lengkap"
                value={applicationForm.applicant_name}
                onChangeText={(value) => setApplicationForm((form) => ({ ...form, applicant_name: value }))}
                required
              />
              <FormField
                label="Nomor WhatsApp"
                value={applicationForm.applicant_wa}
                onChangeText={(value) => setApplicationForm((form) => ({ ...form, applicant_wa: value }))}
                keyboardType="phone-pad"
                required
              />
              <FormField
                label="NIM / nomor mahasiswa"
                value={applicationForm.nim}
                onChangeText={(value) => setApplicationForm((form) => ({ ...form, nim: value }))}
              />
              <FormField
                label="Kampus"
                value={applicationForm.campus}
                onChangeText={(value) => setApplicationForm((form) => ({ ...form, campus: value }))}
              />
              <FormField
                label="Fakultas / jurusan"
                value={applicationForm.faculty}
                onChangeText={(value) => setApplicationForm((form) => ({ ...form, faculty: value }))}
              />
              <FormField
                label="Angkatan"
                value={applicationForm.batch}
                onChangeText={(value) => setApplicationForm((form) => ({ ...form, batch: value }))}
                keyboardType="number-pad"
              />
              <DivisionPicker
                label="Pilihan divisi 1"
                values={selectedOprec?.divisions || []}
                value={applicationForm.division_1}
                onChange={(value) => setApplicationForm((form) => ({ ...form, division_1: value }))}
                required
              />
              <DivisionPicker
                label="Pilihan divisi 2 (opsional)"
                values={selectedOprec?.divisions || []}
                value={applicationForm.division_2}
                onChange={(value) => setApplicationForm((form) => ({ ...form, division_2: value }))}
                optional
              />
              <FormField
                label="Alasan bergabung / pengalaman"
                value={applicationForm.reason}
                onChangeText={(value) => setApplicationForm((form) => ({ ...form, reason: value }))}
                multiline
              />
              <FormField
                label="Link portofolio / CV"
                value={applicationForm.portfolio_url}
                onChangeText={(value) => setApplicationForm((form) => ({ ...form, portfolio_url: value }))}
                keyboardType="url"
                autoCapitalize="none"
              />
              {(selectedOprec?.custom_fields || []).map((field) => {
                if (field.type === "image") {
                  return (
                    <View key={field.id} style={styles.requirementCard}>
                      <Text style={styles.fieldLabel}>
                        {field.label}
                        {field.required ? " (wajib)" : " (opsional)"}
                      </Text>
                      <Text style={styles.description}>
                        {field.required
                          ? "Lampiran wajib diunggah lewat formulir website. Data yang sudah diisi di sini tidak ikut dipindahkan."
                          : "Lampiran opsional hanya dapat ditambahkan lewat formulir website. Isian formulir ini tidak ikut dipindahkan."}
                      </Text>
                      <Pressable
                        onPress={() => void openExternalLink(`${BASE_URL}/oprec`)}
                        style={({ pressed }) => [styles.secondaryButton, pressed && styles.controlPressed]}
                        accessibilityRole="link"
                      >
                        <Text style={styles.secondaryButtonText}>Lanjutkan di website</Text>
                      </Pressable>
                    </View>
                  );
                }
                return (
                  <FormField
                    key={field.id}
                    label={`${field.label}${field.required ? " *" : ""}`}
                    value={customAnswers[field.id] || ""}
                    onChangeText={(value) => setCustomAnswers((answers) => ({ ...answers, [field.id]: value }))}
                    placeholder={field.placeholder}
                    multiline={field.type === "textarea"}
                    keyboardType={field.type === "url" ? "url" : "default"}
                    autoCapitalize={field.type === "url" ? "none" : "sentences"}
                  />
                );
              })}
              <Pressable
                disabled={submittingApplication}
                onPress={() =>
                  requiresWebAttachment ? void openExternalLink(`${BASE_URL}/oprec`) : void submitApplication()
                }
                style={({ pressed }) => [
                  styles.applyButton,
                  pressed && !submittingApplication && styles.controlPressed,
                  submittingApplication && styles.applyButtonDisabled,
                ]}
                accessibilityRole="button"
                accessibilityState={{ disabled: submittingApplication }}
              >
                {submittingApplication ? (
                  <ActivityIndicator color={THEME.textInverse} />
                ) : (
                  <Text style={styles.applyButtonText}>
                    {requiresWebAttachment ? "Lanjutkan di website untuk lampiran" : "Kirim pendaftaran"}
                  </Text>
                )}
              </Pressable>
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </Modal>
      <Modal visible={showOrgRegistration} animationType="slide" onRequestClose={closeOrgRegistration}>
        <KeyboardAvoidingView style={styles.modalRoot} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.modalHeader}>
            <View style={styles.modalHeading}>
              <Text style={styles.modalOrg}>Komunitas & UKM</Text>
              <Text style={styles.modalTitle}>Daftarkan organisasi</Text>
            </View>
            <Pressable
              onPress={closeOrgRegistration}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Tutup pendaftaran organisasi"
            >
              <Ionicons name="close" size={22} color={THEME.textInk} />
            </Pressable>
          </View>
          {registrationLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={THEME.emerald} />
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
            >
              {registrationError ? (
                <View style={styles.errorCard} accessibilityRole="alert">
                  <Text style={styles.errorText}>{registrationError}</Text>
                </View>
              ) : null}
              <Text style={styles.registrationNote}>
                Narahubung menggunakan akun WhatsApp yang sedang masuk. Kode undangan yang cocok akan mengaktifkan
                lencana terverifikasi.
              </Text>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Logo organisasi (opsional)</Text>
                {registrationLogoUri ? (
                  <Image
                    source={{ uri: registrationLogoUri }}
                    style={styles.registrationLogoPreview}
                    contentFit="cover"
                    accessibilityLabel="Pratinjau logo organisasi"
                  />
                ) : null}
                <Pressable
                  onPress={() => void pickOrganizationLogo()}
                  disabled={registrationLogoUploading || registrationSaving}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    pressed && styles.controlPressed,
                    (registrationLogoUploading || registrationSaving) && styles.applyButtonDisabled,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={registrationLogoUri ? "Ganti logo organisasi" : "Pilih logo organisasi"}
                  accessibilityState={{
                    disabled: registrationLogoUploading || registrationSaving,
                  }}
                >
                  <Text style={styles.secondaryButtonText}>
                    {registrationLogoUploading
                      ? "Mengunggah logo..."
                      : registrationLogoUri
                        ? "Ganti logo"
                        : "Pilih logo"}
                  </Text>
                </Pressable>
                {registrationLogoUri ? (
                  <Pressable
                    onPress={() => setRegistrationLogoUri("")}
                    disabled={registrationSaving}
                    accessibilityRole="button"
                    accessibilityLabel="Hapus logo organisasi"
                  >
                    <Text style={styles.removeLogoText}>Hapus logo</Text>
                  </Pressable>
                ) : null}
              </View>
              <FormField
                label="Nama organisasi / UKM"
                value={registrationDraft.ukmName}
                onChangeText={(value) => setRegistrationDraft((draft) => ({ ...draft, ukmName: value }))}
                required
              />
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Kategori organisasi</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.registrationOptions}
                >
                  {CATEGORIES.filter((category) => category.id !== "all").map((category) => {
                    const selected = registrationDraft.category === category.id;
                    return (
                      <Pressable
                        key={category.id}
                        onPress={() =>
                          setRegistrationDraft((draft) => ({
                            ...draft,
                            category: category.id,
                          }))
                        }
                        style={[styles.divisionChip, selected && styles.divisionChipSelected]}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <Text style={[styles.divisionText, selected && styles.divisionTextSelected]}>
                          {category.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Kampus</Text>
                <View style={styles.divisions}>
                  {registrationCampuses.map((campus) => {
                    const selected = registrationDraft.campus === campus.shortName;
                    return (
                      <Pressable
                        key={campus.id}
                        onPress={() =>
                          setRegistrationDraft((draft) => ({
                            ...draft,
                            campus: campus.shortName,
                          }))
                        }
                        style={[styles.divisionChip, selected && styles.divisionChipSelected]}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <Text style={[styles.divisionText, selected && styles.divisionTextSelected]}>
                          {campus.shortName}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              <FormField
                label="Fakultas"
                value={registrationDraft.faculty}
                onChangeText={(value) => setRegistrationDraft((draft) => ({ ...draft, faculty: value }))}
              />
              <FormField
                label="Instagram organisasi"
                value={registrationDraft.instagram}
                onChangeText={(value) => setRegistrationDraft((draft) => ({ ...draft, instagram: value }))}
                autoCapitalize="none"
              />
              <Text style={styles.registrationNote}>
                Isi email dan password jika ingin masuk ke akun organisasi dengan kredensial tersebut. Keduanya boleh
                dikosongkan.
              </Text>
              <FormField
                label="Email organisasi"
                value={registrationDraft.email}
                onChangeText={(value) => setRegistrationDraft((draft) => ({ ...draft, email: value }))}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <FormField
                label="Password akun (minimal 6 karakter)"
                value={registrationDraft.password}
                onChangeText={(value) => setRegistrationDraft((draft) => ({ ...draft, password: value }))}
                secureTextEntry
              />
              <FormField
                label="Deskripsi organisasi"
                value={registrationDraft.bio}
                onChangeText={(value) => setRegistrationDraft((draft) => ({ ...draft, bio: value }))}
                multiline
              />
              <FormField
                label="Kode undangan (opsional)"
                value={registrationDraft.inviteCode}
                onChangeText={(value) => setRegistrationDraft((draft) => ({ ...draft, inviteCode: value }))}
                autoCapitalize="characters"
              />
              <Pressable
                disabled={registrationSaving || registrationCampuses.length === 0}
                onPress={() => void submitOrgRegistration()}
                style={({ pressed }) => [
                  styles.applyButton,
                  pressed && !registrationSaving && styles.controlPressed,
                  (registrationSaving || registrationCampuses.length === 0) && styles.applyButtonDisabled,
                ]}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: registrationSaving || registrationCampuses.length === 0,
                }}
              >
                {registrationSaving ? (
                  <ActivityIndicator color={THEME.textInverse} />
                ) : (
                  <Text style={styles.applyButtonText}>Kirim pendaftaran</Text>
                )}
              </Pressable>
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </Modal>
      <OprecCreateModal
        visible={showCreateOprec}
        onClose={() => setShowCreateOprec(false)}
        onCreated={() => void loadData(true)}
      />
      {managedOprec ? (
        <OprecManagementModal
          oprec={managedOprec}
          onClose={() => setManagedOprec(null)}
          onChanged={() => void loadData(true)}
          onDeleted={() => {
            setManagedOprec(null);
            void loadData(true);
          }}
        />
      ) : null}
    </View>
  );
}

function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  autoCapitalize,
  multiline = false,
  required = false,
  secureTextEntry = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "number-pad" | "phone-pad" | "url" | "email-address";
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  multiline?: boolean;
  required?: boolean;
  secureTextEntry?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const [secretVisible, setSecretVisible] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>
        {label}
        {required ? " *" : ""}
      </Text>
      {secureTextEntry ? (
        <View style={styles.secretInputRow}>
          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder || label}
            placeholderTextColor={THEME.textSubtle}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            secureTextEntry={!secretVisible}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[styles.input, styles.secretInput, focused && styles.inputFocused]}
            accessibilityLabel={label}
          />
          <Pressable
            onPress={() => setSecretVisible((visible) => !visible)}
            style={styles.secretToggle}
            accessibilityRole="button"
            accessibilityLabel={secretVisible ? "Sembunyikan password" : "Lihat password"}
            accessibilityState={{ selected: secretVisible }}
          >
            <Text style={styles.secretToggleText}>{secretVisible ? "Sembunyikan" : "Lihat"}</Text>
          </Pressable>
        </View>
      ) : (
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder || label}
          placeholderTextColor={THEME.textSubtle}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          textAlignVertical={multiline ? "top" : "center"}
          style={[styles.input, multiline && styles.multilineInput, focused && styles.inputFocused]}
          accessibilityLabel={label}
        />
      )}
    </View>
  );
}

function DivisionPicker({
  label,
  values,
  value,
  onChange,
  required = false,
  optional = false,
}: {
  label: string;
  values: string[];
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  optional?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>
        {label}
        {required ? " *" : ""}
      </Text>
      <View style={styles.divisions}>
        {optional ? (
          <Pressable
            onPress={() => onChange("")}
            style={({ pressed }) => [
              styles.divisionChip,
              !value && styles.divisionChipSelected,
              pressed && styles.controlPressed,
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: !value }}
          >
            <Text style={[styles.divisionText, !value && styles.divisionTextSelected]}>Tidak memilih</Text>
          </Pressable>
        ) : null}
        {values.map((division) => {
          const selected = value === division;
          return (
            <Pressable
              key={division}
              onPress={() => onChange(division)}
              style={({ pressed }) => [
                styles.divisionChip,
                selected && styles.divisionChipSelected,
                pressed && styles.controlPressed,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.divisionText, selected && styles.divisionTextSelected]}>{division}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  header: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 9,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  heading: { color: THEME.textInk, fontSize: 22, fontWeight: "800" },
  intro: { color: THEME.textSubtle, fontSize: 12, lineHeight: 17 },
  searchBox: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  searchInput: { flex: 1, color: THEME.textInk, fontSize: 12 },
  categoryScroll: { gap: 7, paddingRight: 12 },
  categoryChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  categoryChipActive: { backgroundColor: THEME.textInk, borderColor: THEME.textInk },
  categoryText: { color: THEME.textSubtle, fontSize: 10, fontWeight: "600" },
  categoryTextActive: { color: THEME.textInverse },
  createOprecButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 14,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
  },
  orgActions: { gap: 8 },
  registerOrgButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.emerald,
    backgroundColor: THEME.bgSurface1,
  },
  registerOrgText: { color: THEME.emerald, fontSize: 13, fontWeight: "700" },
  createOprecText: { color: THEME.textInverse, fontSize: 13, fontWeight: "700" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  list: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 12, gap: 10, flexGrow: 1 },
  listHeader: { gap: 12, marginBottom: 4 },
  sectionTitle: { color: THEME.textInk, fontSize: 15, fontWeight: "800" },
  oprecSection: { gap: 9 },
  ownedOprecCard: {
    padding: 12,
    gap: 9,
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
  },
  ownedStatus: { color: THEME.emerald, fontSize: 11, fontWeight: "700" },
  ownedEmpty: { color: THEME.textSubtle, fontSize: 12, lineHeight: 18 },
  manageOprecButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
  },
  manageOprecText: { color: THEME.textInverse, fontSize: 12, fontWeight: "700" },
  oprecCard: {
    padding: 13,
    gap: 7,
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
  },
  oprecMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  orgName: { flex: 1, color: THEME.textSubtle, fontSize: 11, fontWeight: "700" },
  demoBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgSurface3,
    color: THEME.textMuted,
    fontSize: 9,
    fontWeight: "700",
  },
  oprecTitle: { color: THEME.textInk, fontSize: 13, fontWeight: "700", lineHeight: 18 },
  oprecFooter: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  deadlineText: { color: THEME.textSubtle, fontSize: 10 },
  campusText: { color: THEME.textSubtle, fontSize: 10, fontWeight: "600" },
  card: {
    overflow: "hidden",
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
  },
  cover: { width: "100%", height: 150 },
  coverFallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.emerald950,
  },
  cardBody: { padding: 13, gap: 6 },
  orgMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  verifiedBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emeraldLight,
    color: THEME.emerald,
    fontSize: 9,
    fontWeight: "700",
  },
  registeredBadge: { backgroundColor: THEME.bgSurface3, color: THEME.textMuted },
  orgTitle: { color: THEME.textInk, fontSize: 15, fontWeight: "800" },
  categoryLabel: { color: THEME.emerald, fontSize: 10, fontWeight: "700" },
  description: { color: THEME.textMuted, fontSize: 12, lineHeight: 18 },
  requirements: { color: THEME.textMuted, fontSize: 11, lineHeight: 16 },
  divisionSummary: { color: THEME.textSubtle, fontSize: 10, lineHeight: 15 },
  demoNote: { color: THEME.textSubtle, fontSize: 10, fontStyle: "italic" },
  applyButton: {
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
  },
  applyButtonDisabled: { backgroundColor: THEME.textSubtle },
  controlPressed: { opacity: 0.9 },
  applyButtonText: { color: THEME.textInverse, fontSize: 13, fontWeight: "700" },
  modalRoot: { flex: 1, backgroundColor: THEME.bgCanvas },
  modalHeader: {
    minHeight: 74,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  modalHeading: { flex: 1, gap: 3 },
  modalOrg: { color: THEME.emerald, fontSize: 11, fontWeight: "700" },
  modalTitle: { color: THEME.textInk, fontSize: 16, fontWeight: "800" },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface1,
    borderWidth: 1,
    borderColor: THEME.textSubtle,
  },
  formContent: { padding: 16, paddingBottom: 32, gap: 14 },
  registrationNote: { color: THEME.textSubtle, fontSize: 12, lineHeight: 18 },
  registrationLogoPreview: {
    width: 96,
    aspectRatio: 1,
    borderRadius: THEME.radius.md,
  },
  removeLogoText: { color: THEME.rose600, fontSize: 12, fontWeight: "700" },
  registrationOptions: { flexDirection: "row", gap: 8, paddingRight: 12 },
  field: { gap: 6 },
  fieldLabel: { color: THEME.textInk, fontSize: 12, fontWeight: "700" },
  input: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: THEME.textSubtle,
    borderRadius: THEME.radius.md,
    color: THEME.textInk,
    backgroundColor: THEME.bgCanvas,
    fontSize: 14,
  },
  secretInputRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  secretInput: { flex: 1 },
  secretToggle: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  secretToggleText: { color: THEME.emerald, fontSize: 12, fontWeight: "700" },
  multilineInput: { minHeight: 88, paddingTop: 11 },
  inputFocused: { borderWidth: 2, borderColor: THEME.emerald },
  divisions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  divisionChip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: THEME.textSubtle,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgCanvas,
  },
  divisionChipSelected: { backgroundColor: THEME.emerald, borderColor: THEME.emerald },
  divisionText: { color: THEME.textInk, fontSize: 12, fontWeight: "600" },
  divisionTextSelected: { color: THEME.textInverse },
  requirementCard: {
    padding: 12,
    gap: 8,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface1,
  },
  successState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 14,
  },
  successTitle: { color: THEME.textInk, fontSize: 20, fontWeight: "800" },
  secondaryButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: THEME.textSubtle,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgCanvas,
  },
  secondaryButtonText: { color: THEME.textInk, fontSize: 13, fontWeight: "700" },
  errorCard: {
    padding: 12,
    gap: 6,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.rose100,
  },
  errorText: { color: THEME.rose600, fontSize: 12, lineHeight: 18 },
  retryText: { color: THEME.emerald, fontSize: 12, fontWeight: "700" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 24 },
  emptyText: { color: THEME.textSubtle, fontSize: 12, textAlign: "center" },
});
