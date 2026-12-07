import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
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
import { SafeAreaView } from "react-native-safe-area-context";
import { BASE_URL, apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  AnalyticsPanel,
  OffersPanel,
  ProAndVerifyPanel,
} from "@/components/SellerDashboardTools";
import { THEME, formatRupiah } from "@/theme";

type AuthMode = "wa_pin" | "wa_otp" | "email";
type DashboardTab = "iklan" | "tawaran" | "analitik" | "pro";

interface SellerListing {
  id: string;
  title: string;
  price: number;
  status: string;
  description?: string | null;
  stock?: number | null;
}

interface ListingEditDraft {
  id: string;
  title: string;
  description: string;
  price: string;
  stock: string;
}

interface CampusOption {
  id: string;
  name: string;
  shortName: string;
  provinceId: string;
}

interface ProvinceOption {
  id: string;
  name: string;
}

type FypScope = "campus" | "province" | "custom";

interface ProfileDraft {
  name: string;
  campus: string;
  fypProvinceId: string;
  fypScope: FypScope;
  fypUniversities: string[];
  verifiedStudent: boolean;
  organizationName: string;
  organizationCategory: string;
  organizationInstagram: string;
  organizationVerified: boolean;
}

const ORGANIZATION_CATEGORIES = [
  { id: "bem_hima", label: "BEM & HIMA" },
  { id: "olahraga", label: "Olahraga" },
  { id: "seni_budaya", label: "Seni & budaya" },
  { id: "riset_teknologi", label: "Riset & teknologi" },
  { id: "keagamaan", label: "Keagamaan" },
  { id: "media_pers", label: "Pers & media" },
  { id: "sosial_lingkungan", label: "Sosial & lingkungan" },
];

export default function AkunScreen() {
  const router = useRouter();
  const { user, loading, signInWithToken, signOut, refreshSession } = useAuth();

  const [mode, setMode] = useState<AuthMode>("wa_pin");
  const [wa, setWa] = useState("");
  const [pin, setPin] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegisterEmail, setIsRegisterEmail] = useState(false);
  const [fullName, setFullName] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [myListings, setMyListings] = useState<SellerListing[]>([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [listingsError, setListingsError] = useState("");
  const [listingActionId, setListingActionId] = useState("");
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>("iklan");
  const [editingListing, setEditingListing] = useState<ListingEditDraft | null>(null);
  const [profileEditorVisible, setProfileEditorVisible] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [campusOptions, setCampusOptions] = useState<CampusOption[]>([]);
  const [provinceOptions, setProvinceOptions] = useState<ProvinceOption[]>([]);
  const [profileDraft, setProfileDraft] = useState<ProfileDraft | null>(null);

  const fetchMyListings = useCallback(async () => {
    if (!user.loggedIn || !user.wa) {
      setMyListings([]);
      setListingsError("");
      return;
    }
    setLoadingListings(true);
    setListingsError("");
    try {
      const res = await apiFetch<{ listings: SellerListing[] }>(
        `/api/listings?seller_wa=${encodeURIComponent(user.wa)}`
      );
      if (!Array.isArray(res?.listings)) {
        throw new Error("Respons daftar iklan tidak valid.");
      }
      setMyListings(res.listings);
    } catch (error) {
      setMyListings([]);
      setListingsError(
        error instanceof Error ? error.message : "Iklan gagal dimuat. Coba lagi."
      );
    } finally {
      setLoadingListings(false);
    }
  }, [user.loggedIn, user.wa]);

  useEffect(() => {
    fetchMyListings();
  }, [fetchMyListings]);

  const loadProfileEditor = useCallback(async () => {
    setProfileLoading(true);
    setProfileError("");
    setProfileDraft(null);
    setCampusOptions([]);
    setProvinceOptions([]);
    try {
      const [profileResponse, campusResponse] = await Promise.all([
        apiFetch<{
          ok?: boolean;
          profil?: {
            name?: string | null;
            campus?: string | null;
            home_university_id?: string | null;
            marketplace_province_id?: string | null;
            fyp_province_id?: string | null;
            fyp_scope?: string | null;
            fyp_universities?: string[] | null;
            affiliation_status?: string | null;
            student_verified?: boolean | null;
            ukm_name?: string | null;
            ukm_category?: string | null;
            ukm_instagram?: string | null;
            ukm_verified?: boolean | null;
          };
        }>("/api/profil"),
        apiFetch<{ campuses?: CampusOption[]; provinces?: ProvinceOption[] }>("/api/kampus"),
      ]);
      if (!profileResponse?.ok || !profileResponse.profil) {
        throw new Error("Profil belum tersedia untuk akun ini.");
      }
      if (!Array.isArray(campusResponse?.campuses)) {
        throw new Error("Daftar kampus tidak dapat dimuat.");
      }
      setCampusOptions(campusResponse.campuses);
      setProvinceOptions(Array.isArray(campusResponse.provinces) ? campusResponse.provinces : []);
      const currentCampus = campusResponse.campuses.find(
        (option) => option.shortName === profileResponse.profil?.campus
          || option.id === profileResponse.profil?.home_university_id
      );
      const requestedScope = profileResponse.profil.fyp_scope;
      setProfileDraft({
        name: profileResponse.profil.name || user.name || "",
        campus: profileResponse.profil.campus || "",
        fypProvinceId: profileResponse.profil.marketplace_province_id
          || profileResponse.profil.fyp_province_id
          || currentCampus?.provinceId
          || campusResponse.campuses[0]?.provinceId
          || "sumatera-utara",
        fypScope: requestedScope === "custom" || requestedScope === "province"
          ? requestedScope
          : "campus",
        fypUniversities: Array.isArray(profileResponse.profil.fyp_universities)
          ? profileResponse.profil.fyp_universities
          : [],
        verifiedStudent: profileResponse.profil.affiliation_status === "verified_student"
          || profileResponse.profil.student_verified === true,
        organizationName: profileResponse.profil.ukm_name || "",
        organizationCategory: profileResponse.profil.ukm_category || "bem_hima",
        organizationInstagram: profileResponse.profil.ukm_instagram || "",
        organizationVerified: profileResponse.profil.ukm_verified === true,
      });
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : "Profil gagal dimuat. Coba lagi."
      );
    } finally {
      setProfileLoading(false);
    }
  }, [user.name]);

  useEffect(() => {
    if (profileEditorVisible) void loadProfileEditor();
  }, [loadProfileEditor, profileEditorVisible]);

  const saveProfile = async () => {
    if (!profileDraft) return;
    const name = profileDraft.name.trim();
    const campus = campusOptions.find(
      (option) => option.shortName === profileDraft.campus
    );
    if (name.length < 2) {
      Alert.alert("Nama belum lengkap", "Masukkan nama minimal 2 karakter.");
      return;
    }
    if (!campus) {
      Alert.alert("Kampus belum dipilih", "Pilih kampus aktif dari daftar.");
      return;
    }

    const organizationName = profileDraft.organizationName.trim();
    if (organizationName && organizationName.length < 3) {
      Alert.alert("Nama organisasi belum lengkap", "Masukkan nama organisasi minimal 3 karakter.");
      return;
    }

    const campusesInProvince = campusOptions.filter(
      (option) => option.provinceId === profileDraft.fypProvinceId
    );
    const selectedFypIds = profileDraft.fypUniversities
      .map((value) => campusesInProvince.find(
        (option) => option.id === value || option.shortName.toLowerCase() === value.toLowerCase()
      )?.id)
      .filter((value): value is string => Boolean(value));
    if (profileDraft.fypScope === "custom" && selectedFypIds.length === 0) {
      Alert.alert("Pilih kampus feed", "Pilih minimal satu kampus untuk cakupan FYP kustom.");
      return;
    }

    setProfileSaving(true);
    setProfileError("");
    try {
      const payload: Record<string, unknown> = {
        name,
        campus: campus.shortName,
        home_university_id: campus.id,
        fyp_province_id: profileDraft.fypProvinceId,
        fyp_scope: profileDraft.fypScope,
        fyp_universities: selectedFypIds,
      };
      if (organizationName) {
        payload.ukm_name = organizationName;
        payload.ukm_category = profileDraft.organizationCategory;
        payload.ukm_instagram = profileDraft.organizationInstagram.trim();
      }
      const result = await apiFetch<{ ok?: boolean; profil?: unknown }>(
        "/api/profil",
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );
      if (!result?.ok || !result.profil) {
        throw new Error("Profil tidak dapat disimpan.");
      }
      await refreshSession();
      setProfileEditorVisible(false);
      Alert.alert(
        "Profil disimpan",
        organizationName && !profileDraft.organizationVerified
          ? "Profil organisasi disimpan. Pendaftaran mandiri belum memberikan lencana terverifikasi."
          : "Nama dan kampus profil berhasil diperbarui."
      );
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : "Profil gagal disimpan. Coba lagi."
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const saveListing = async () => {
    if (!editingListing) return;
    const title = editingListing.title.trim();
    const description = editingListing.description.trim();
    const price = Number(editingListing.price.replace(/\D+/g, ""));
    const stock = Number(editingListing.stock);
    if (title.length < 5 || title.length > 80) {
      Alert.alert("Judul tidak valid", "Judul harus terdiri dari 5 sampai 80 karakter.");
      return;
    }
    if (description.length > 3000) {
      Alert.alert("Deskripsi terlalu panjang", "Deskripsi maksimal 3.000 karakter.");
      return;
    }
    if (!Number.isSafeInteger(price) || price < 0) {
      Alert.alert("Harga tidak valid", "Masukkan harga rupiah berupa angka.");
      return;
    }
    if (!Number.isSafeInteger(stock) || stock < 1 || stock > 9999) {
      Alert.alert("Stok tidak valid", "Masukkan stok antara 1 dan 9.999.");
      return;
    }

    setListingActionId(editingListing.id);
    try {
      const result = await apiFetch<{ reVerify?: boolean }>(
        `/api/listings/${encodeURIComponent(editingListing.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            action: "edit",
            title,
            description,
            price,
            stock,
          }),
        }
      );
      setEditingListing(null);
      await fetchMyListings();
      Alert.alert(
        "Iklan diperbarui",
        result.reVerify
          ? "Perubahan memerlukan peninjauan sebelum iklan ditayangkan kembali."
          : "Perubahan iklan berhasil disimpan."
      );
    } catch (error) {
      Alert.alert(
        "Gagal memperbarui iklan",
        error instanceof Error ? error.message : "Coba lagi beberapa saat."
      );
    } finally {
      setListingActionId("");
    }
  };

  const markListingSold = (item: SellerListing) => {
    Alert.alert(
      "Tandai iklan terjual?",
      `“${item.title}” akan ditandai terjual pada harga ${formatRupiah(item.price)}. Tagihan komisi dapat muncul di dashboard.`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Tandai terjual",
          onPress: () => void runListingAction(item.id, "mark_sold"),
        },
      ]
    );
  };

  const deleteListing = (item: SellerListing) => {
    Alert.alert(
      "Hapus iklan?",
      `“${item.title}” akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: () => void runListingAction(item.id, "delete"),
        },
      ]
    );
  };

  const runListingAction = async (
    id: string,
    action: "mark_sold" | "delete"
  ) => {
    setListingActionId(id);
    try {
      if (action === "delete") {
        await apiFetch(`/api/listings/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
      } else {
        await apiFetch(`/api/listings/${encodeURIComponent(id)}`, {
          method: "PATCH",
          body: JSON.stringify({ action: "mark_sold" }),
        });
      }
      await fetchMyListings();
      Alert.alert(
        action === "delete" ? "Iklan dihapus" : "Iklan ditandai terjual",
        action === "delete"
          ? "Iklan berhasil dihapus."
          : "Jika ada komisi, tagihannya dapat dibayar melalui dashboard."
      );
    } catch (error) {
      Alert.alert(
        action === "delete" ? "Gagal menghapus iklan" : "Gagal memperbarui iklan",
        error instanceof Error ? error.message : "Coba lagi beberapa saat."
      );
    } finally {
      setListingActionId("");
    }
  };

  const openPaymentUrl = async (paymentUrl?: string | null) => {
    if (!paymentUrl) return false;
    const target = paymentUrl.startsWith("http") ? paymentUrl : `${BASE_URL}${paymentUrl}`;
    await WebBrowser.openBrowserAsync(target);
    void fetchMyListings();
    return true;
  };

  const bumpListing = async (item: SellerListing) => {
    setListingActionId(item.id);
    try {
      const res = await apiFetch<{
        success?: boolean;
        freeBumpUsed?: boolean;
        paymentUrl?: string;
        message?: string;
      }>("/api/payments/bump", {
        method: "POST",
        body: JSON.stringify({ listing_id: item.id }),
      });
      if (res?.freeBumpUsed || (res?.success && !res?.paymentUrl)) {
        await fetchMyListings();
        Alert.alert("Berhasil disundul!", res?.message || "Iklanmu naik ke posisi teratas.");
      } else if (!(await openPaymentUrl(res?.paymentUrl))) {
        Alert.alert("Sundul diproses", res?.message || "Permintaan sundul tercatat.");
      }
    } catch (error) {
      Alert.alert("Gagal sundul iklan", error instanceof Error ? error.message : "Coba lagi.");
    } finally {
      setListingActionId("");
    }
  };

  const featureListing = (item: SellerListing) => {
    const startFeatured = async (days: number) => {
      setListingActionId(item.id);
      try {
        const res = await apiFetch<{ paymentUrl?: string; message?: string }>(
          "/api/payments/featured",
          {
            method: "POST",
            body: JSON.stringify({ listing_id: item.id, days }),
          }
        );
        if (!(await openPaymentUrl(res?.paymentUrl))) {
          Alert.alert("Sorotan diproses", res?.message || "Permintaan iklan sorotan tercatat.");
        }
      } catch (error) {
        Alert.alert("Gagal buat sorotan", error instanceof Error ? error.message : "Coba lagi.");
      } finally {
        setListingActionId("");
      }
    };

    Alert.alert("Sorot Iklan (Featured)", `Pilih durasi sorotan untuk "${item.title}":`, [
      { text: "Batal", style: "cancel" },
      { text: "1 Hari", onPress: () => void startFeatured(1) },
      { text: "3 Hari", onPress: () => void startFeatured(3) },
      { text: "7 Hari", onPress: () => void startFeatured(7) },
    ]);
  };

  const renewListing = async (item: SellerListing) => {
    setListingActionId(item.id);
    try {
      const res = await apiFetch<{ paymentUrl?: string; message?: string }>("/api/payments/renew", {
        method: "POST",
        body: JSON.stringify({ listing_id: item.id }),
      });
      if (!(await openPaymentUrl(res?.paymentUrl))) {
        Alert.alert("Perpanjang diproses", res?.message || "Permintaan perpanjang masa tayang tercatat.");
      }
    } catch (error) {
      Alert.alert("Gagal perpanjang iklan", error instanceof Error ? error.message : "Coba lagi.");
    } finally {
      setListingActionId("");
    }
  };

  const handlePinLogin = async () => {
    const cleanedWa = wa.trim();
    const cleanedPin = pin.trim();
    if (!cleanedWa || !cleanedPin) {
      Alert.alert("Data belum lengkap", "Masukkan nomor WhatsApp dan PIN/Sandi.");
      return;
    }
    setSubmitting(true);
    try {
      const check = await apiFetch<{ hasPin?: boolean; nomorBaru?: boolean }>(
        "/api/auth/check",
        {
          method: "POST",
          body: JSON.stringify({ wa: cleanedWa }),
        }
      );

      if (check?.hasPin) {
        const res = await apiFetch<{ token?: string }>("/api/auth/pin/verify", {
          method: "POST",
          body: JSON.stringify({ wa: cleanedWa, pin: cleanedPin }),
        });
        if (res.token) await signInWithToken(res.token);
        else Alert.alert("Gagal", "Token sesi tidak diterima dari server.");
      } else if (check?.nomorBaru) {
        if (cleanedPin.length < 6) {
          Alert.alert(
            "Kata sandi terlalu pendek",
            "Untuk pendaftaran nomor baru, kata sandi minimal 6 karakter."
          );
          return;
        }
        const res = await apiFetch<{ token?: string }>("/api/auth/daftar-langsung", {
          method: "POST",
          body: JSON.stringify({ wa: cleanedWa, pin: cleanedPin }),
        });
        if (res.token) await signInWithToken(res.token);
        else Alert.alert("Gagal", "Token sesi tidak diterima dari server.");
      } else {
        await apiFetch("/api/auth/otp/send", {
          method: "POST",
          body: JSON.stringify({ wa: cleanedWa }),
        });
        setOtp("");
        setOtpSent(true);
        setMode("wa_otp");
        Alert.alert(
          "Verifikasi OTP",
          "Akun lama belum memiliki sandi. Kode OTP telah dikirim ke WhatsApp kamu."
        );
      }
    } catch (err: any) {
      Alert.alert("Gagal memproses WhatsApp", err?.message || "Periksa nomor WA dan kata sandi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    try {
      const result = await WebBrowser.openAuthSessionAsync(
        `${BASE_URL}/api/auth/google/start`,
        "kampuskita://akun"
      );
      if (result.type !== "success" || !result.url) {
        return;
      }

      const rawUrl = result.url;
      const fragmentPart = rawUrl.includes("#") ? rawUrl.split("#")[1] : "";
      const queryPart = rawUrl.includes("?") ? rawUrl.split("?")[1].split("#")[0] : "";
      const hashParams = new URLSearchParams(fragmentPart);
      const queryParams = new URLSearchParams(queryPart);

      const oauthError = hashParams.get("error") || queryParams.get("error");
      if (oauthError) {
        Alert.alert("Login Google gagal", "Autentikasi Google dibatalkan atau gagal.");
        return;
      }

      const token = hashParams.get("token") || queryParams.get("token");
      if (token) {
        await signInWithToken(token);
      } else {
        Alert.alert("Login Google gagal", "Token sesi tidak diterima.");
      }
    } catch (err: any) {
      Alert.alert("Login Google gagal", err?.message || "Tidak dapat membuka halaman Google.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestOtp = async () => {
    if (!wa.trim()) {
      Alert.alert("Nomor WA wajib diisi", "Masukkan nomor WhatsApp kamu terlebih dahulu.");
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch("/api/auth/otp/send", {
        method: "POST",
        body: JSON.stringify({ wa: wa.trim() }),
      });
      setOtpSent(true);
      Alert.alert("OTP Terkirim", "Cek pesan WhatsApp untuk melihat kode verifikasi.");
    } catch (err: any) {
      Alert.alert("Gagal mengirim OTP", err?.message || "Coba beberapa saat lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!wa.trim() || !otp.trim()) {
      Alert.alert("Data belum lengkap", "Masukkan nomor WA dan kode OTP.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token?: string }>("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ wa: wa.trim(), otp: otp.trim() }),
      });
      if (res.token) await signInWithToken(res.token);
      else Alert.alert("Gagal", "Token sesi tidak diterima dari server.");
    } catch (err: any) {
      Alert.alert("Verifikasi gagal", err?.message || "Kode OTP tidak cocok.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailAuth = async () => {
    if (!email.trim() || !password.trim() || (isRegisterEmail && !fullName.trim())) {
      Alert.alert("Data belum lengkap", "Lengkapi semua kolom yang diminta.");
      return;
    }
    setSubmitting(true);
    try {
      const endpoint = isRegisterEmail ? "/api/auth/email/daftar" : "/api/auth/email/login";
      const payload = isRegisterEmail
        ? { name: fullName.trim(), email: email.trim(), password: password.trim() }
        : { email: email.trim(), password: password.trim() };

      const res = await apiFetch<{ token?: string }>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res.token) await signInWithToken(res.token);
      else Alert.alert("Gagal", "Token sesi tidak diterima dari server.");
    } catch (err: any) {
      Alert.alert("Gagal", err?.message || "Periksa kembali email dan kata sandi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.emerald800} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {user.loggedIn ? "Dashboard Penjual" : "Masuk / Daftar"}
        </Text>
        <Text style={styles.headerSub}>
          {user.loggedIn
            ? user.name || user.wa || "Akun Mahasiswa"
            : "Satu akun untuk jual beli, Open PO, & Mading"}
        </Text>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.content}>
        {user.loggedIn ? (
          <>
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={26} color={THEME.emerald900} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.profileName}>{user.name || "Pengguna Kampus Kita"}</Text>
                <Text style={styles.profileWa}>{user.wa}</Text>
              </View>
              <Pressable style={styles.logoutBtn} onPress={signOut}>
                <Text style={styles.logoutText}>Keluar</Text>
              </Pressable>
            </View>
            <Pressable
              style={styles.profileEditButton}
              onPress={() => setProfileEditorVisible(true)}
              accessibilityRole="button"
            >
              <Ionicons name="create-outline" size={17} color={THEME.emerald900} />
              <Text style={styles.profileEditButtonText}>Edit nama & kampus</Text>
            </Pressable>
            <Pressable
              style={styles.storeProfileButton}
              onPress={() => router.push("/toko")}
              accessibilityRole="button"
            >
              <Ionicons name="storefront-outline" size={18} color={THEME.emerald900} />
              <Text style={styles.profileEditButtonText}>Atur profil toko</Text>
            </Pressable>

            {String(user.wa || "").startsWith("google_") ? (
              <Pressable
                style={styles.linkWaBanner}
                onPress={() => setDashboardTab("pro")}
                accessibilityRole="button"
              >
                <Ionicons name="logo-whatsapp" size={18} color={THEME.amber600} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.linkWaBannerTitle}>Nomor WhatsApp belum tertaut</Text>
                  <Text style={styles.linkWaBannerSub}>
                    Ketuk untuk menautkan WhatsApp ke akun Google kamu agar pembeli bisa chat langsung.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={THEME.amber600} />
              </Pressable>
            ) : null}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dashboardTabsRow}
            >
              {([
                { id: "iklan", label: `Iklan (${myListings.length})`, icon: "pricetag-outline" },
                { id: "tawaran", label: "Tawaran", icon: "cash-outline" },
                { id: "analitik", label: "Analitik", icon: "stats-chart-outline" },
                { id: "pro", label: "PRO & Verif", icon: "shield-checkmark-outline" },
              ] as const).map((tab) => {
                const active = dashboardTab === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => setDashboardTab(tab.id)}
                    style={[styles.dashboardTabChip, active && styles.dashboardTabChipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Ionicons
                      name={tab.icon}
                      size={15}
                      color={active ? THEME.textInverse : THEME.textMuted}
                    />
                    <Text
                      style={[
                        styles.dashboardTabText,
                        active && styles.dashboardTabTextActive,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {dashboardTab === "iklan" ? (
              <>
                <View style={styles.checklistCard}>
                  <Text style={styles.sectionTitle}>Checklist Penjual Baru</Text>
                  <View style={styles.checkRow}>
                    <Ionicons
                      name={user.profile?.name ? "checkmark-circle" : "ellipse-outline"}
                      size={18}
                      color={user.profile?.name ? THEME.emerald600 : THEME.textMuted}
                    />
                    <Text style={styles.checkText}>Lengkapi nama & kampus profil</Text>
                  </View>
                  <View style={styles.checkRow}>
                    <Ionicons
                      name={myListings.length > 0 ? "checkmark-circle" : "ellipse-outline"}
                      size={18}
                      color={myListings.length > 0 ? THEME.emerald600 : THEME.textMuted}
                    />
                    <Text style={styles.checkText}>Pasang iklan pertamamu</Text>
                  </View>
                </View>

                <Pressable style={styles.primaryBtn} onPress={() => router.push("/jual")}>
                  <Ionicons name="add-circle-outline" size={18} color={THEME.textInverse} />
                  <Text style={styles.primaryBtnText}>Pasang Iklan Baru</Text>
                </Pressable>

                <Text style={styles.sectionTitle}>Iklan Saya ({myListings.length})</Text>
                {loadingListings ? (
                  <ActivityIndicator color={THEME.emerald800} />
                ) : listingsError ? (
                  <View style={styles.listingError}>
                    <Text style={styles.listingErrorText}>{listingsError}</Text>
                    <Pressable
                      onPress={() => void fetchMyListings()}
                      accessibilityRole="button"
                    >
                      <Text style={{ color: THEME.emerald800, fontSize: 13, fontWeight: "700" }}>
                        Coba lagi
                      </Text>
                    </Pressable>
                  </View>
                ) : myListings.length === 0 ? (
                  <Text style={styles.mutedText}>Belum ada iklan yang kamu pasang.</Text>
                ) : (
                  myListings.map((item) => (
                    <View key={item.id} style={styles.listingRow}>
                      <View style={styles.listingMainRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.listingTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text style={styles.listingPrice}>{formatRupiah(item.price)}</Text>
                          {typeof item.stock === "number" ? (
                            <Text style={styles.mutedText}>Stok: {item.stock}</Text>
                          ) : null}
                        </View>
                        <View style={styles.statusPill}>
                          <Text style={styles.statusText}>{item.status}</Text>
                        </View>
                      </View>
                      <View style={styles.listingActions}>
                        <Pressable
                          disabled={listingActionId === item.id}
                          onPress={() =>
                            setEditingListing({
                              id: item.id,
                              title: item.title,
                              description: item.description || "",
                              price: String(item.price),
                              stock: String(item.stock ?? 1),
                            })
                          }
                          style={styles.listingActionButton}
                          accessibilityRole="button"
                        >
                          <Text style={styles.listingActionText}>Edit Cepat</Text>
                        </Pressable>
                        <Pressable
                          disabled={listingActionId === item.id}
                          onPress={() => router.push(`/edit/${encodeURIComponent(item.id)}` as never)}
                          style={styles.listingActionButton}
                          accessibilityRole="button"
                        >
                          <Text style={styles.listingActionText}>Edit Foto & Info</Text>
                        </Pressable>
                        {item.status === "active" ? (
                          <>
                            <Pressable
                              disabled={listingActionId === item.id}
                              onPress={() => void bumpListing(item)}
                              style={[styles.listingActionButton, styles.promoActionButton]}
                              accessibilityRole="button"
                            >
                              <Text style={styles.promoActionText}>Sundul</Text>
                            </Pressable>
                            <Pressable
                              disabled={listingActionId === item.id}
                              onPress={() => featureListing(item)}
                              style={[styles.listingActionButton, styles.promoActionButton]}
                              accessibilityRole="button"
                            >
                              <Text style={styles.promoActionText}>Sorot</Text>
                            </Pressable>
                            <Pressable
                              disabled={listingActionId === item.id}
                              onPress={() => markListingSold(item)}
                              style={styles.listingActionButton}
                              accessibilityRole="button"
                            >
                              <Text style={styles.listingActionText}>Tandai terjual</Text>
                            </Pressable>
                          </>
                        ) : null}
                        {item.status === "expired" ? (
                          <Pressable
                            disabled={listingActionId === item.id}
                            onPress={() => void renewListing(item)}
                            style={[styles.listingActionButton, styles.promoActionButton]}
                            accessibilityRole="button"
                          >
                            <Text style={styles.promoActionText}>Perpanjang</Text>
                          </Pressable>
                        ) : null}
                        {["expired", "suspended", "sold"].includes(item.status) ? (
                          <Pressable
                            disabled={listingActionId === item.id}
                            onPress={() => deleteListing(item)}
                            style={[styles.listingActionButton, styles.deleteActionButton]}
                            accessibilityRole="button"
                          >
                            <Text style={styles.deleteActionText}>Hapus</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  ))
                )}
              </>
            ) : null}

            {dashboardTab === "tawaran" ? <OffersPanel sellerWa={user.wa || ""} /> : null}
            {dashboardTab === "analitik" ? <AnalyticsPanel sellerWa={user.wa || ""} /> : null}
            {dashboardTab === "pro" ? (
              <ProAndVerifyPanel
                sellerWa={user.wa || ""}
                isGoogleOnly={String(user.wa || "").startsWith("google_")}
                onSignedInToken={signInWithToken}
                onRefreshSession={refreshSession}
              />
            ) : null}
          </>
        ) : (
          <View style={styles.authCard}>
            <View style={styles.modeTabs}>
              {(
                [
                  { id: "wa_pin", label: "WA + Sandi" },
                  { id: "wa_otp", label: "WA + OTP" },
                  { id: "email", label: "Email" },
                ] as const
              ).map((tab) => (
                <Pressable
                  key={tab.id}
                  style={[styles.modeTab, mode === tab.id && styles.modeTabActive]}
                  onPress={() => setMode(tab.id)}
                >
                  <Text
                    style={[styles.modeTabText, mode === tab.id && styles.modeTabTextActive]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {mode === "wa_pin" && (
              <View style={styles.formGap}>
                <Text style={styles.label}>Nomor WhatsApp</Text>
                <TextInput
                  value={wa}
                  onChangeText={setWa}
                  placeholder="0812xxxxxxxx"
                  keyboardType="phone-pad"
                  style={styles.input}
                />
                <Text style={styles.label}>PIN / Kata Sandi</Text>
                <TextInput
                  value={pin}
                  onChangeText={setPin}
                  placeholder="Masukkan PIN atau sandi"
                  secureTextEntry
                  style={styles.input}
                />
                <Pressable
                  style={styles.primaryBtn}
                  disabled={submitting}
                  onPress={handlePinLogin}
                >
                  <Text style={styles.primaryBtnText}>
                    {submitting ? "Memproses..." : "Masuk dengan WhatsApp"}
                  </Text>
                </Pressable>
              </View>
            )}

            {mode === "wa_otp" && (
              <View style={styles.formGap}>
                <Text style={styles.label}>Nomor WhatsApp</Text>
                <TextInput
                  value={wa}
                  onChangeText={setWa}
                  placeholder="0812xxxxxxxx"
                  keyboardType="phone-pad"
                  style={styles.input}
                />
                {otpSent ? (
                  <>
                    <Text style={styles.label}>Kode OTP</Text>
                    <TextInput
                      value={otp}
                      onChangeText={setOtp}
                      placeholder="6 digit kode OTP"
                      keyboardType="number-pad"
                      style={styles.input}
                    />
                    <Pressable
                      style={styles.primaryBtn}
                      disabled={submitting}
                      onPress={handleVerifyOtp}
                    >
                      <Text style={styles.primaryBtnText}>
                        {submitting ? "Memverifikasi..." : "Verifikasi OTP & Masuk"}
                      </Text>
                    </Pressable>
                    <View style={styles.otpActionRow}>
                      <Pressable disabled={submitting} onPress={handleRequestOtp}>
                        <Text style={styles.switchAuthText}>Kirim Ulang OTP</Text>
                      </Pressable>
                      <Pressable
                        disabled={submitting}
                        onPress={() => {
                          setOtp("");
                          setOtpSent(false);
                        }}
                      >
                        <Text style={styles.switchAuthText}>Ganti Nomor</Text>
                      </Pressable>
                    </View>
                  </>
                ) : (
                  <Pressable
                    style={styles.primaryBtn}
                    disabled={submitting}
                    onPress={handleRequestOtp}
                  >
                    <Text style={styles.primaryBtnText}>
                      {submitting ? "Mengirim..." : "Kirim Kode OTP ke WhatsApp"}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {mode === "email" && (
              <View style={styles.formGap}>
                {isRegisterEmail && (
                  <>
                    <Text style={styles.label}>Nama Lengkap</Text>
                    <TextInput
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder="Nama mahasiswa / toko"
                      style={styles.input}
                    />
                  </>
                )}
                <Text style={styles.label}>Email</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="nama@students.usu.ac.id"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={styles.input}
                />
                <Text style={styles.label}>Kata Sandi</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Minimal 6 karakter"
                  secureTextEntry
                  style={styles.input}
                />
                <Pressable
                  style={styles.primaryBtn}
                  disabled={submitting}
                  onPress={handleEmailAuth}
                >
                  <Text style={styles.primaryBtnText}>
                    {submitting
                      ? "Memproses..."
                      : isRegisterEmail
                        ? "Daftar dengan Email"
                        : "Masuk dengan Email"}
                  </Text>
                </Pressable>
                <Pressable onPress={() => setIsRegisterEmail((prev) => !prev)}>
                  <Text style={styles.switchAuthText}>
                    {isRegisterEmail
                      ? "Sudah punya akun? Masuk di sini"
                      : "Belum punya akun? Daftar pakai Email"}
                  </Text>
                </Pressable>
              </View>
            )}

            <View style={styles.oauthDividerRow}>
              <View style={styles.oauthDividerLine} />
              <Text style={styles.oauthDividerText}>atau</Text>
              <View style={styles.oauthDividerLine} />
            </View>

            <Pressable
              style={styles.googleBtn}
              disabled={submitting}
              onPress={handleGoogleLogin}
            >
              <Ionicons name="logo-google" size={18} color={THEME.textInk} />
              <Text style={styles.googleBtnText}>Masuk / Daftar dengan Google</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
      <Modal
        visible={editingListing !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setEditingListing(null)}
      >
        <View style={styles.editModalBackdrop}>
          <View style={styles.editModalCard}>
            <Text style={styles.editModalTitle}>Edit iklan</Text>
            <Text style={styles.label}>Judul</Text>
            <TextInput
              value={editingListing?.title || ""}
              onChangeText={(title) =>
                setEditingListing((current) => current && { ...current, title })
              }
              maxLength={80}
              style={styles.input}
            />
            <Text style={styles.label}>Deskripsi</Text>
            <TextInput
              value={editingListing?.description || ""}
              onChangeText={(description) =>
                setEditingListing((current) => current && { ...current, description })
              }
              multiline
              maxLength={3000}
              style={[styles.input, styles.editDescriptionInput]}
            />
            <Text style={styles.label}>Harga (Rp)</Text>
            <TextInput
              value={editingListing?.price || ""}
              onChangeText={(price) =>
                setEditingListing((current) => current && { ...current, price })
              }
              keyboardType="number-pad"
              style={styles.input}
            />
            <Text style={styles.label}>Stok</Text>
            <TextInput
              value={editingListing?.stock || ""}
              onChangeText={(stock) =>
                setEditingListing((current) => current && { ...current, stock })
              }
              keyboardType="number-pad"
              style={styles.input}
            />
            <View style={styles.editModalActions}>
              <Pressable
                onPress={() => setEditingListing(null)}
                style={styles.editCancelButton}
                accessibilityRole="button"
              >
                <Text style={styles.editCancelText}>Batal</Text>
              </Pressable>
              <Pressable
                disabled={!editingListing || listingActionId === editingListing.id}
                onPress={() => void saveListing()}
                style={[
                  styles.editSaveButton,
                  (!editingListing || listingActionId === editingListing.id) &&
                    styles.editSaveButtonDisabled,
                ]}
                accessibilityRole="button"
              >
                {editingListing && listingActionId === editingListing.id ? (
                  <ActivityIndicator color={THEME.textInverse} />
                ) : (
                  <Text style={styles.editSaveText}>Simpan</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={profileEditorVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setProfileEditorVisible(false)}
      >
        <View style={styles.editModalBackdrop}>
          <View style={styles.profileModalCard}>
            <View style={styles.profileModalHeader}>
              <Text style={styles.editModalTitle}>Profil akun</Text>
              <Pressable
                onPress={() => setProfileEditorVisible(false)}
                accessibilityRole="button"
              >
                <Text style={styles.editCancelText}>Tutup</Text>
              </Pressable>
            </View>
            {profileLoading ? (
              <ActivityIndicator color={THEME.emerald800} />
            ) : profileDraft ? (
              <ScrollView
                contentContainerStyle={styles.profileModalContent}
                keyboardShouldPersistTaps="handled"
              >
                {profileError ? (
                  <Text style={styles.listingErrorText} accessibilityRole="alert">
                    {profileError}
                  </Text>
                ) : null}
                <Text style={styles.label}>Nama</Text>
                <TextInput
                  value={profileDraft.name}
                  onChangeText={(name) =>
                    setProfileDraft((current) => current && { ...current, name })
                  }
                  maxLength={80}
                  style={styles.input}
                />
                <Text style={styles.label}>Provinsi acuan</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.campusOptions}
                >
                  {provinceOptions.map((province) => (
                    <Pressable
                      key={province.id}
                      disabled={profileDraft.verifiedStudent}
                      onPress={() =>
                        setProfileDraft((current) => {
                          if (!current) return current;
                          const nextCampuses = campusOptions.filter(
                            (option) => option.provinceId === province.id
                          );
                          const selectedCampus = nextCampuses.find(
                            (option) => option.shortName === current.campus
                          ) || nextCampuses[0];
                          return {
                            ...current,
                            fypProvinceId: province.id,
                            campus: selectedCampus?.shortName || current.campus,
                            fypUniversities: current.fypUniversities.filter((value) =>
                              nextCampuses.some((option) =>
                                option.id === value
                                || option.shortName.toLowerCase() === value.toLowerCase()
                              )
                            ),
                          };
                        })
                      }
                      style={[
                        styles.campusOption,
                        profileDraft.fypProvinceId === province.id && styles.campusOptionActive,
                        profileDraft.verifiedStudent && styles.optionDisabled,
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: profileDraft.fypProvinceId === province.id,
                        disabled: profileDraft.verifiedStudent,
                      }}
                    >
                      <Text
                        style={[
                          styles.campusOptionText,
                          profileDraft.fypProvinceId === province.id && styles.campusOptionTextActive,
                        ]}
                      >
                        {province.name}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
                {profileDraft.verifiedStudent ? (
                  <Text style={styles.organizationNote}>
                    Wilayah akun mengikuti kampus yang sudah terverifikasi.
                  </Text>
                ) : null}
                <Text style={styles.label}>Kampus acuan</Text>
                {campusOptions.some(
                  (option) => option.provinceId === profileDraft.fypProvinceId
                ) ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.campusOptions}
                  >
                    {campusOptions
                      .filter((option) => option.provinceId === profileDraft.fypProvinceId)
                      .map((option) => (
                      <Pressable
                        key={option.id}
                        onPress={() =>
                          setProfileDraft((current) =>
                            current && {
                              ...current,
                              campus: option.shortName,
                              fypProvinceId: option.provinceId,
                            }
                          )
                        }
                        style={[
                          styles.campusOption,
                          profileDraft.campus === option.shortName &&
                            styles.campusOptionActive,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: profileDraft.campus === option.shortName,
                        }}
                      >
                        <Text
                          style={[
                            styles.campusOptionText,
                            profileDraft.campus === option.shortName &&
                              styles.campusOptionTextActive,
                          ]}
                        >
                          {option.shortName}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : (
                  <Text style={styles.mutedText}>Belum ada kampus aktif tersedia.</Text>
                )}
                <View style={styles.fypSection}>
                  <Text style={styles.label}>Jangkauan feed FYP</Text>
                  <Text style={styles.organizationNote}>
                    Pilihan ini hanya mempersempit listing dalam wilayah akun yang ditetapkan server.
                  </Text>
                  <View style={styles.fypScopeOptions}>
                    {([
                      { id: "campus", label: "Kampus utama" },
                      { id: "province", label: "Satu provinsi" },
                      { id: "custom", label: "Pilih kampus" },
                    ] as const).map((option) => (
                      <Pressable
                        key={option.id}
                        onPress={() =>
                          setProfileDraft((current) =>
                            current && { ...current, fypScope: option.id }
                          )
                        }
                        style={[
                          styles.campusOption,
                          profileDraft.fypScope === option.id && styles.campusOptionActive,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: profileDraft.fypScope === option.id }}
                      >
                        <Text
                          style={[
                            styles.campusOptionText,
                            profileDraft.fypScope === option.id && styles.campusOptionTextActive,
                          ]}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  {profileDraft.fypScope === "custom" ? (
                    <View style={styles.fypCampusOptions}>
                      {campusOptions
                        .filter((option) => option.provinceId === profileDraft.fypProvinceId)
                        .map((option) => {
                          const selected = profileDraft.fypUniversities.some(
                            (value) => value === option.id
                              || value.toLowerCase() === option.shortName.toLowerCase()
                          );
                          return (
                            <Pressable
                              key={option.id}
                              onPress={() =>
                                setProfileDraft((current) => {
                                  if (!current) return current;
                                  const values = current.fypUniversities.filter(
                                    (value) => value !== option.id
                                      && value.toLowerCase() !== option.shortName.toLowerCase()
                                  );
                                  return {
                                    ...current,
                                    fypUniversities: selected
                                      ? values
                                      : [...values, option.id],
                                  };
                                })
                              }
                              style={[
                                styles.campusOption,
                                selected && styles.campusOptionActive,
                              ]}
                              accessibilityRole="button"
                              accessibilityState={{ selected }}
                            >
                              <Text
                                style={[
                                  styles.campusOptionText,
                                  selected && styles.campusOptionTextActive,
                                ]}
                              >
                                {option.shortName}
                              </Text>
                            </Pressable>
                          );
                        })}
                      {campusOptions.some(
                        (option) => option.provinceId === profileDraft.fypProvinceId
                      ) ? null : (
                        <Text style={styles.mutedText}>
                          Belum ada kampus aktif di provinsi ini.
                        </Text>
                      )}
                    </View>
                  ) : null}
                </View>
                <View style={styles.organizationSection}>
                  <Text style={styles.label}>Organisasi kampus (opsional)</Text>
                  <Text style={styles.organizationNote}>
                    {profileDraft.organizationVerified
                      ? "Organisasi ini sudah terverifikasi."
                      : "Pendaftaran mandiri tidak memberikan lencana terverifikasi."}
                  </Text>
                  <TextInput
                    value={profileDraft.organizationName}
                    onChangeText={(organizationName) =>
                      setProfileDraft((current) =>
                        current && { ...current, organizationName }
                      )
                    }
                    maxLength={80}
                    placeholder="Nama organisasi atau UKM"
                    placeholderTextColor={THEME.textMuted}
                    style={styles.input}
                    accessibilityLabel="Nama organisasi atau UKM"
                  />
                  <Text style={styles.label}>Kategori organisasi</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.campusOptions}
                  >
                    {ORGANIZATION_CATEGORIES.map((category) => (
                      <Pressable
                        key={category.id}
                        onPress={() =>
                          setProfileDraft((current) =>
                            current && {
                              ...current,
                              organizationCategory: category.id,
                            }
                          )
                        }
                        style={[
                          styles.campusOption,
                          profileDraft.organizationCategory === category.id &&
                            styles.campusOptionActive,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: profileDraft.organizationCategory === category.id,
                        }}
                      >
                        <Text
                          style={[
                            styles.campusOptionText,
                            profileDraft.organizationCategory === category.id &&
                              styles.campusOptionTextActive,
                          ]}
                        >
                          {category.label}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                  <TextInput
                    value={profileDraft.organizationInstagram}
                    onChangeText={(organizationInstagram) =>
                      setProfileDraft((current) =>
                        current && { ...current, organizationInstagram }
                      )
                    }
                    maxLength={80}
                    autoCapitalize="none"
                    placeholder="Instagram organisasi (opsional)"
                    placeholderTextColor={THEME.textMuted}
                    style={styles.input}
                    accessibilityLabel="Instagram organisasi"
                  />
                </View>
                <Pressable
                  disabled={profileSaving || campusOptions.length === 0}
                  onPress={() => void saveProfile()}
                  style={[
                    styles.editSaveButton,
                    (profileSaving || campusOptions.length === 0) &&
                      styles.editSaveButtonDisabled,
                  ]}
                  accessibilityRole="button"
                >
                  {profileSaving ? (
                    <ActivityIndicator color={THEME.textInverse} />
                  ) : (
                    <Text style={styles.editSaveText}>Simpan profil</Text>
                  )}
                </Pressable>
              </ScrollView>
            ) : (
              <View style={styles.profileLoadError}>
                <Text style={styles.listingErrorText} accessibilityRole="alert">
                  {profileError || "Profil belum dapat dimuat."}
                </Text>
                <Pressable
                  onPress={() => void loadProfileEditor()}
                  style={styles.profileRetryButton}
                  accessibilityRole="button"
                >
                  <Text style={styles.listingActionText}>Coba lagi</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.bgCanvas },
  header: {
    backgroundColor: THEME.bgCanvas,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: { color: THEME.textInk, fontSize: 18, fontWeight: "800" },
  headerSub: { color: THEME.textSubtle, fontSize: 12, marginTop: 2 },
  body: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 16, paddingBottom: 105, gap: 14 },
  center: { flex: 1, backgroundColor: THEME.bgPage, alignItems: "center", justifyContent: "center" },
  authCard: {
    backgroundColor: THEME.bgCard,
    borderRadius: THEME.radius.xl,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 16,
    gap: 14,
  },
  modeTabs: {
    flexDirection: "row",
    backgroundColor: THEME.bgMuted,
    borderRadius: THEME.radius.md,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: THEME.radius.sm,
  },
  modeTabActive: { backgroundColor: THEME.bgCard },
  modeTabText: { fontSize: 12, fontWeight: "600", color: THEME.textMuted },
  modeTabTextActive: { color: THEME.emerald900, fontWeight: "700" },
  formGap: { gap: 10 },
  label: { fontSize: 12, fontWeight: "700", color: THEME.textSecondary },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: THEME.radius.md,
    paddingHorizontal: 12,
    backgroundColor: THEME.bgPage,
    color: THEME.textPrimary,
    fontSize: 14,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: THEME.emerald900,
    height: 46,
    borderRadius: THEME.radius.md,
    marginTop: 4,
  },
  primaryBtnText: { color: THEME.textInverse, fontWeight: "700", fontSize: 14 },
  otpActionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 2,
  },
  switchAuthText: {
    textAlign: "center",
    color: THEME.emerald800,
    fontWeight: "600",
    fontSize: 13,
    marginTop: 4,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: THEME.bgCard,
    padding: 14,
    borderRadius: THEME.radius.lg,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald100,
    alignItems: "center",
    justifyContent: "center",
  },
  profileName: { fontSize: 15, fontWeight: "700", color: THEME.textPrimary },
  profileWa: { fontSize: 12, color: THEME.textMuted },
  profileEditButton: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: THEME.bgCard,
  },
  profileEditButtonText: { color: THEME.emerald900, fontSize: 13, fontWeight: "700" },
  storeProfileButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: THEME.bgCard,
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.rose100,
  },
  logoutText: { color: THEME.rose600, fontSize: 12, fontWeight: "700" },
  checklistCard: {
    backgroundColor: THEME.bgCard,
    padding: 14,
    borderRadius: THEME.radius.lg,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 8,
  },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: THEME.textPrimary },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  checkText: { fontSize: 13, color: THEME.textSecondary },
  mutedText: { fontSize: 13, color: THEME.textMuted },
  listingError: {
    gap: 6,
    padding: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.rose100,
  },
  listingErrorText: { fontSize: 13, color: THEME.rose600 },
  listingRow: {
    gap: 10,
    backgroundColor: THEME.bgCard,
    padding: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  listingMainRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  listingActions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  listingActionButton: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgMuted,
  },
  listingActionText: { color: THEME.emerald900, fontSize: 12, fontWeight: "700" },
  promoActionButton: { backgroundColor: THEME.emeraldSoft, borderWidth: 1, borderColor: THEME.emerald },
  promoActionText: { color: THEME.emerald, fontSize: 12, fontWeight: "700" },
  deleteActionButton: { backgroundColor: THEME.rose100 },
  dashboardTabsRow: { flexDirection: "row", gap: 8, paddingVertical: 2 },
  dashboardTabChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  dashboardTabChipActive: { backgroundColor: THEME.emerald, borderColor: THEME.emerald },
  dashboardTabText: { fontSize: 12.5, fontWeight: "700", color: THEME.textMuted },
  dashboardTabTextActive: { color: THEME.textInverse },
  linkWaBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.amber100,
    borderWidth: 1,
    borderColor: THEME.amber600,
  },
  linkWaBannerTitle: { fontSize: 13, fontWeight: "800", color: THEME.textInk },
  linkWaBannerSub: { fontSize: 11.5, color: THEME.textMuted, lineHeight: 16 },
  deleteActionText: { color: THEME.rose600, fontSize: 12, fontWeight: "700" },
  listingTitle: { fontSize: 14, fontWeight: "600", color: THEME.textPrimary },
  listingPrice: { fontSize: 13, fontWeight: "700", color: THEME.emerald800, marginTop: 2 },
  editModalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  editModalCard: {
    gap: 10,
    padding: 16,
    borderRadius: THEME.radius.lg,
    backgroundColor: THEME.bgCard,
  },
  profileModalCard: {
    maxHeight: "90%",
    gap: 12,
    padding: 16,
    borderRadius: THEME.radius.lg,
    backgroundColor: THEME.bgCard,
  },
  profileModalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  profileModalContent: { gap: 12, paddingBottom: 4 },
  organizationSection: { gap: 8, paddingTop: 4 },
  organizationNote: { color: THEME.textMuted, fontSize: 12, lineHeight: 17 },
  campusOptions: { flexDirection: "row", gap: 8, paddingVertical: 2 },
  campusOption: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: THEME.bgPage,
  },
  optionDisabled: { opacity: 0.55 },
  campusOptionActive: { backgroundColor: THEME.emerald900, borderColor: THEME.emerald900 },
  campusOptionText: { color: THEME.textSecondary, fontSize: 12, fontWeight: "600" },
  campusOptionTextActive: { color: THEME.textInverse },
  fypSection: {
    gap: 8,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  fypScopeOptions: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  fypCampusOptions: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  profileLoadError: { gap: 8 },
  profileRetryButton: {
    alignSelf: "flex-start",
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgMuted,
  },
  editModalTitle: { color: THEME.textPrimary, fontSize: 17, fontWeight: "800" },
  editDescriptionInput: { height: 88, paddingTop: 10, textAlignVertical: "top" },
  editModalActions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 4 },
  editCancelButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgMuted,
  },
  editCancelText: { color: THEME.textSecondary, fontWeight: "700" },
  editSaveButton: {
    minWidth: 92,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald900,
  },
  editSaveButtonDisabled: { opacity: 0.55 },
  editSaveText: { color: THEME.textInverse, fontWeight: "700" },
  statusPill: {
    backgroundColor: THEME.emerald100,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  statusText: { fontSize: 11, fontWeight: "700", color: THEME.emerald900 },
  oauthDividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 2,
  },
  oauthDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: THEME.borderHairline,
  },
  oauthDividerText: {
    fontSize: 11.5,
    color: THEME.textSubtle,
    fontWeight: "600",
  },
  googleBtn: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    backgroundColor: THEME.bgCanvas,
  },
  googleBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: THEME.textInk,
  },
});
