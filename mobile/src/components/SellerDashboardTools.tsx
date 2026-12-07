import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { BASE_URL, apiFetch, resolveImageUrl, uploadWebpImage } from "@/lib/api";
import { THEME, formatRupiah } from "@/theme";

export interface SellerOffer {
  id: string;
  listing_id?: string | null;
  listing_title?: string | null;
  buyer_name?: string | null;
  buyer_wa?: string | null;
  offer_price: number;
  message?: string | null;
  status: string;
  created_at?: string | null;
}

export interface SellerAnalyticsResponse {
  summary?: {
    totalViews?: number;
    totalActive?: number;
    totalSold?: number;
    totalPending?: number;
    totalExpired?: number;
    totalSoldRevenue?: number;
    totalActiveAssetValue?: number;
    totalOffers?: number;
    pendingOffers?: number;
    acceptedOffers?: number;
    rejectedOffers?: number;
    avgRating?: number;
    totalRatings?: number;
    conversionRate?: number;
    totalListings?: number;
  };
  categoryBreakdown?: Array<{
    name: string;
    count: number;
    views: number;
    sold: number;
  }>;
  insights?: Array<{
    type?: string;
    text?: string;
  }>;
  topListings?: Array<{
    id: string;
    title: string;
    price: number;
    views?: number;
    status?: string;
  }>;
}

interface StudentVerificationStatus {
  student_verified?: boolean;
  student_nim?: string | null;
  student_campus?: string | null;
  student_faculty?: string | null;
  student_email?: string | null;
  student_verification_status?: string | null;
  affiliation_status?: string | null;
}

interface CampusOption {
  id: string;
  shortName: string;
}

export function OffersPanel({ sellerWa }: { sellerWa: string }) {
  const [offers, setOffers] = useState<SellerOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState("");

  const loadOffers = useCallback(async () => {
    if (!sellerWa) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<{ offers?: SellerOffer[] }>(
        `/api/offers?seller_wa=${encodeURIComponent(sellerWa)}`
      );
      setOffers(Array.isArray(res?.offers) ? res.offers : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tawaran masuk gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [sellerWa]);

  useEffect(() => {
    void loadOffers();
  }, [loadOffers]);

  const handleOfferAction = async (offer: SellerOffer, action: "accept" | "reject") => {
    setActionId(offer.id);
    try {
      const res = await apiFetch<{ ok?: boolean; status?: string }>(
        `/api/offers/${encodeURIComponent(offer.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ action }),
        }
      );
      if (res?.ok) {
        setOffers((prev) =>
          prev.map((row) =>
            row.id === offer.id ? { ...row, status: action === "accept" ? "accepted" : "rejected" } : row
          )
        );
        Alert.alert(
          action === "accept" ? "Tawaran diterima" : "Tawaran ditolak",
          action === "accept"
            ? "Silakan lanjutkan koordinasi COD / pembayaran dengan pembeli via WhatsApp."
            : "Tawaran harga telah ditandai ditolak."
        );
      }
    } catch (err) {
      Alert.alert("Gagal memproses tawaran", err instanceof Error ? err.message : "Coba lagi.");
    } finally {
      setActionId("");
    }
  };

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator color={THEME.emerald} />
        <Text style={styles.subtleText}>Memuat tawaran masuk...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorBox}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable onPress={() => void loadOffers()} style={styles.retryChip}>
          <Text style={styles.retryChipText}>Coba lagi</Text>
        </Pressable>
      </View>
    );
  }

  if (offers.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Ionicons name="pricetags-outline" size={28} color={THEME.textSubtle} />
        <Text style={styles.emptyTitle}>Belum ada tawaran masuk</Text>
        <Text style={styles.subtleText}>
          Pembeli yang menawar harga pada iklanmu akan muncul di sini.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.stack}>
      {offers.map((offer) => {
        const statusLower = String(offer.status || "pending").toLowerCase();
        const isPending = statusLower === "pending";
        const isAccepted = statusLower === "accepted";
        const buyerWaDigits = String(offer.buyer_wa || "").replace(/\D+/g, "");
        return (
          <View key={offer.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {offer.listing_title || "Produk"}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  isAccepted
                    ? styles.statusAccepted
                    : statusLower === "rejected"
                      ? styles.statusRejected
                      : styles.statusPending,
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    isAccepted
                      ? { color: THEME.emerald }
                      : statusLower === "rejected"
                        ? { color: THEME.rose600 }
                        : { color: THEME.amber600 },
                  ]}
                >
                  {isAccepted ? "Diterima" : statusLower === "rejected" ? "Ditolak" : "Menunggu"}
                </Text>
              </View>
            </View>
            <Text style={styles.offerPrice}>Tawaran: {formatRupiah(offer.offer_price)}</Text>
            <Text style={styles.metaText}>Dari: {offer.buyer_name || "Pembeli"}</Text>
            {offer.message ? <Text style={styles.noteQuote}>“{offer.message}”</Text> : null}

            <View style={styles.actionRow}>
              {isPending ? (
                <>
                  <Pressable
                    disabled={actionId === offer.id}
                    onPress={() => void handleOfferAction(offer, "accept")}
                    style={[styles.btnPrimarySm, actionId === offer.id && styles.disabledBtn]}
                  >
                    <Text style={styles.btnPrimarySmText}>Terima</Text>
                  </Pressable>
                  <Pressable
                    disabled={actionId === offer.id}
                    onPress={() => void handleOfferAction(offer, "reject")}
                    style={[styles.btnDangerSm, actionId === offer.id && styles.disabledBtn]}
                  >
                    <Text style={styles.btnDangerSmText}>Tolak</Text>
                  </Pressable>
                </>
              ) : null}
              {buyerWaDigits ? (
                <Pressable
                  onPress={() => void Linking.openURL(`https://wa.me/${buyerWaDigits}`)}
                  style={styles.btnOutlineSm}
                >
                  <Ionicons name="logo-whatsapp" size={14} color={THEME.emerald} />
                  <Text style={styles.btnOutlineSmText}>Chat Pembeli</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function AnalyticsPanel({ sellerWa }: { sellerWa: string }) {
  const [data, setData] = useState<SellerAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    if (!sellerWa) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<SellerAnalyticsResponse>(
        `/api/analytics/seller?wa=${encodeURIComponent(sellerWa)}`
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analitik penjual gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [sellerWa]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator color={THEME.emerald} />
        <Text style={styles.subtleText}>Menghitung performa toko...</Text>
      </View>
    );
  }

  if (error || !data?.summary) {
    return (
      <View style={styles.errorBox}>
        <Text style={styles.errorText}>{error || "Analitik belum tersedia."}</Text>
        <Pressable onPress={() => void loadAnalytics()} style={styles.retryChip}>
          <Text style={styles.retryChipText}>Coba lagi</Text>
        </Pressable>
      </View>
    );
  }

  const s = data.summary;
  const kpis = [
    { label: "Total Dilihat", value: String(s.totalViews ?? 0) },
    { label: "Iklan Aktif", value: String(s.totalActive ?? 0) },
    { label: "Terjual", value: String(s.totalSold ?? 0) },
    { label: "Konversi", value: `${s.conversionRate ?? 0}%` },
    { label: "Omzet Terjual", value: formatRupiah(s.totalSoldRevenue ?? 0) },
    {
      label: "Rating Toko",
      value: s.totalRatings ? `${s.avgRating ?? "-"} ★ (${s.totalRatings})` : "Belum ada",
    },
  ];

  return (
    <View style={styles.stack}>
      <View style={styles.kpiGrid}>
        {kpis.map((item) => (
          <View key={item.label} style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{item.label}</Text>
            <Text style={styles.kpiValue} numberOfLines={1}>
              {item.value}
            </Text>
          </View>
        ))}
      </View>

      {Array.isArray(data.insights) && data.insights.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>Rekomendasi Penjual</Text>
          {data.insights.map((ins, idx) => (
            <View key={idx} style={styles.insightRow}>
              <Ionicons name="bulb-outline" size={16} color={THEME.emerald} />
              <Text style={styles.insightText}>{ins.text}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {Array.isArray(data.topListings) && data.topListings.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>Iklan Paling Populer</Text>
          {data.topListings.map((item, idx) => (
            <View key={item.id} style={styles.topListingRow}>
              <Text style={styles.topRank}>#{idx + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.topTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.metaText}>
                  {formatRupiah(item.price)} · {item.views ?? 0} dilihat
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function ProAndVerifyPanel({
  sellerWa,
  isGoogleOnly,
  onSignedInToken,
  onRefreshSession,
}: {
  sellerWa: string;
  isGoogleOnly: boolean;
  onSignedInToken: (token: string) => Promise<void>;
  onRefreshSession: () => Promise<void>;
}) {
  const [verifyLoading, setVerifyLoading] = useState(true);
  const [status, setStatus] = useState<StudentVerificationStatus | null>(null);
  const [campuses, setCampuses] = useState<CampusOption[]>([]);
  const [campus, setCampus] = useState("");
  const [nim, setNim] = useState("");
  const [faculty, setFaculty] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [ktmUri, setKtmUri] = useState("");
  const [verifySubmitting, setVerifySubmitting] = useState(false);

  const [proLoading, setProLoading] = useState(false);
  const [proMonthlyPrice, setProMonthlyPrice] = useState(49000);
  const [subscriptionTier, setSubscriptionTier] = useState<string>("free");

  // Link Google -> WhatsApp
  const [linkPhone, setLinkPhone] = useState("");
  const [linkOtp, setLinkOtp] = useState("");
  const [linkOtpSent, setLinkOtpSent] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);

  const loadData = useCallback(async () => {
    setVerifyLoading(true);
    try {
      const [verifyRes, kampusRes, configRes, profilRes] = await Promise.all([
        apiFetch<{ data?: StudentVerificationStatus }>("/api/student/verify").catch(() => null),
        apiFetch<{ campuses?: CampusOption[] }>("/api/kampus").catch(() => null),
        apiFetch<{ pricing?: { proMonthly?: number } }>("/api/config").catch(() => null),
        apiFetch<{ profil?: { subscription_tier?: string | null } }>("/api/profil").catch(() => null),
      ]);
      if (verifyRes?.data) {
        setStatus(verifyRes.data);
        if (verifyRes.data.student_campus) setCampus(verifyRes.data.student_campus);
        if (verifyRes.data.student_nim) setNim(verifyRes.data.student_nim);
        if (verifyRes.data.student_faculty) setFaculty(verifyRes.data.student_faculty);
        if (verifyRes.data.student_email) setStudentEmail(verifyRes.data.student_email);
      }
      if (Array.isArray(kampusRes?.campuses) && kampusRes.campuses.length > 0) {
        setCampuses(kampusRes.campuses);
        setCampus((prev) => prev || kampusRes.campuses![0].shortName);
      }
      if (typeof configRes?.pricing?.proMonthly === "number") {
        setProMonthlyPrice(configRes.pricing.proMonthly);
      }
      if (profilRes?.profil?.subscription_tier) {
        setSubscriptionTier(profilRes.profil.subscription_tier);
      }
    } finally {
      setVerifyLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleUpgradePro = async () => {
    setProLoading(true);
    try {
      const res = await apiFetch<{ paymentUrl?: string; message?: string }>("/api/payments/subscribe", {
        method: "POST",
        body: JSON.stringify({ seller_wa: sellerWa }),
      });
      if (res?.paymentUrl) {
        const target = res.paymentUrl.startsWith("http")
          ? res.paymentUrl
          : `${BASE_URL}${res.paymentUrl}`;
        await WebBrowser.openBrowserAsync(target);
        void onRefreshSession();
      } else {
        Alert.alert("Paket Penjual PRO", res?.message || "Permintaan upgrade tercatat.");
      }
    } catch (err) {
      Alert.alert("Gagal membuat invoice PRO", err instanceof Error ? err.message : "Coba lagi.");
    } finally {
      setProLoading(false);
    }
  };

  const pickKtm = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Izin diperlukan", "Izinkan akses galeri untuk memilih foto KTM.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.9,
    });
    if (result.canceled || !result.assets[0]?.uri) return;
    const processed = await ImageManipulator.manipulateAsync(
      result.assets[0].uri,
      [{ resize: { width: 1200 } }],
      { compress: 0.85, format: ImageManipulator.SaveFormat.WEBP }
    );
    setKtmUri(processed.uri);
  };

  const submitVerification = async () => {
    if (!campus || nim.trim().length < 4) {
      Alert.alert("Data belum lengkap", "Pilih kampus dan masukkan NIM dengan benar.");
      return;
    }
    setVerifySubmitting(true);
    try {
      let ktmUrl: string | undefined;
      if (ktmUri) {
        ktmUrl = await uploadWebpImage(ktmUri);
      }
      const res = await apiFetch<{ ok?: boolean; message?: string }>("/api/student/verify", {
        method: "POST",
        body: JSON.stringify({
          campus,
          nim: nim.trim(),
          faculty: faculty.trim(),
          email: studentEmail.trim() || undefined,
          ktm_url: ktmUrl,
        }),
      });
      Alert.alert("Verifikasi dikirim", res?.message || "Pengajuan verifikasi mahasiswa tersimpan.");
      setKtmUri("");
      await Promise.all([loadData(), onRefreshSession()]);
    } catch (err) {
      Alert.alert("Verifikasi gagal", err instanceof Error ? err.message : "Coba lagi.");
    } finally {
      setVerifySubmitting(false);
    }
  };

  const sendPhoneLinkOtp = async () => {
    if (!linkPhone.trim()) {
      Alert.alert("Nomor WhatsApp wajib diisi", "Masukkan nomor WA aktif untuk ditautkan.");
      return;
    }
    setLinkBusy(true);
    try {
      await apiFetch("/api/auth/phone-link/send", {
        method: "POST",
        body: JSON.stringify({ wa: linkPhone.trim() }),
      });
      setLinkOtpSent(true);
      Alert.alert("OTP dikirim", "Cek WhatsApp kamu untuk memasukkan kode 6 digit.");
    } catch (err) {
      Alert.alert("Gagal kirim OTP", err instanceof Error ? err.message : "Coba lagi.");
    } finally {
      setLinkBusy(false);
    }
  };

  const verifyPhoneLinkOtp = async () => {
    if (!linkPhone.trim() || linkOtp.trim().length !== 6) {
      Alert.alert("Kode belum valid", "Masukkan 6 digit kode OTP WhatsApp.");
      return;
    }
    setLinkBusy(true);
    try {
      const res = await apiFetch<{ ok?: boolean; token?: string }>("/api/auth/phone-link/verify", {
        method: "POST",
        body: JSON.stringify({ wa: linkPhone.trim(), otp: linkOtp.trim() }),
      });
      if (res?.token) {
        await onSignedInToken(res.token);
        Alert.alert("WhatsApp Tertaut", "Akun Google kamu sekarang sudah terhubung dengan nomor WhatsApp.");
      } else {
        await onRefreshSession();
      }
    } catch (err) {
      Alert.alert("Verifikasi gagal", err instanceof Error ? err.message : "Coba lagi.");
    } finally {
      setLinkBusy(false);
    }
  };

  if (verifyLoading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator color={THEME.emerald} />
      </View>
    );
  }

  const isPro = subscriptionTier === "pro";
  const isVerified = status?.student_verified === true;
  const isPendingVerify = status?.student_verification_status === "pending";

  return (
    <View style={styles.stack}>
      {isGoogleOnly ? (
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>Tautkan Nomor WhatsApp</Text>
          <Text style={styles.subtleText}>
            Akunmu masuk lewat Google. Tautkan nomor WhatsApp agar pembeli bisa menghubungi lewat WA & akses semua fitur penjual penuh.
          </Text>
          <TextInput
            value={linkPhone}
            onChangeText={setLinkPhone}
            placeholder="0812xxxxxxxx"
            keyboardType="phone-pad"
            style={styles.input}
          />
          {linkOtpSent ? (
            <>
              <TextInput
                value={linkOtp}
                onChangeText={setLinkOtp}
                placeholder="6 digit OTP WhatsApp"
                keyboardType="number-pad"
                style={styles.input}
              />
              <Pressable disabled={linkBusy} onPress={() => void verifyPhoneLinkOtp()} style={styles.btnPrimary}>
                <Text style={styles.btnPrimaryText}>{linkBusy ? "Memverifikasi..." : "Verifikasi & Tautkan"}</Text>
              </Pressable>
            </>
          ) : (
            <Pressable disabled={linkBusy} onPress={() => void sendPhoneLinkOtp()} style={styles.btnPrimary}>
              <Text style={styles.btnPrimaryText}>{linkBusy ? "Mengirim..." : "Kirim OTP Tautan"}</Text>
            </Pressable>
          )}
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionHeading}>Paket Penjual PRO</Text>
          <View style={[styles.statusBadge, isPro ? styles.statusAccepted : styles.statusNeutral]}>
            <Text style={[styles.statusBadgeText, { color: isPro ? THEME.emerald : THEME.textSubtle }]}>
              {isPro ? "PRO Aktif" : "Reguler"}
            </Text>
          </View>
        </View>
        <Text style={styles.subtleText}>
          Kuota iklan tanpa batas & lencana Penjual Pro selama 30 hari ({formatRupiah(proMonthlyPrice)}/bulan).
        </Text>
        <Pressable disabled={proLoading} onPress={() => void handleUpgradePro()} style={styles.btnPrimary}>
          <Ionicons name="diamond-outline" size={16} color={THEME.textInverse} />
          <Text style={styles.btnPrimaryText}>
            {proLoading ? "Membuka pembayaran..." : isPro ? "Perpanjang Paket PRO" : "Upgrade ke Penjual PRO"}
          </Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionHeading}>Verifikasi Mahasiswa</Text>
          <View
            style={[
              styles.statusBadge,
              isVerified ? styles.statusAccepted : isPendingVerify ? styles.statusPending : styles.statusNeutral,
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                {
                  color: isVerified ? THEME.emerald : isPendingVerify ? THEME.amber600 : THEME.textSubtle,
                },
              ]}
            >
              {isVerified ? "Terverifikasi" : isPendingVerify ? "Menunggu Review" : "Belum Verif"}
            </Text>
          </View>
        </View>
        <Text style={styles.subtleText}>
          Pakai email kampus (.ac.id) untuk verifikasi instan, atau unggah foto KTM untuk diperiksa admin.
        </Text>

        {!isVerified ? (
          <View style={styles.stackSm}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.campusRow}>
              {campuses.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => setCampus(c.shortName)}
                  style={[styles.campusChip, campus === c.shortName && styles.campusChipActive]}
                >
                  <Text style={[styles.campusChipText, campus === c.shortName && styles.campusChipTextActive]}>
                    {c.shortName}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput
              value={nim}
              onChangeText={setNim}
              placeholder="NIM Mahasiswa"
              style={styles.input}
            />
            <TextInput
              value={faculty}
              onChangeText={setFaculty}
              placeholder="Fakultas / Jurusan (opsional)"
              style={styles.input}
            />
            <TextInput
              value={studentEmail}
              onChangeText={setStudentEmail}
              placeholder="Email kampus (.ac.id) opsional"
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />
            <Pressable onPress={() => void pickKtm()} style={styles.btnOutline}>
              <Ionicons name="card-outline" size={16} color={THEME.emerald} />
              <Text style={styles.btnOutlineText}>
                {ktmUri ? "Foto KTM siap diunggah ✓" : "Pilih Foto KTM (Opsional)"}
              </Text>
            </Pressable>
            {ktmUri ? (
              <Image source={{ uri: resolveImageUrl(ktmUri) || ktmUri }} style={styles.ktmPreview} contentFit="cover" />
            ) : null}
            <Pressable disabled={verifySubmitting} onPress={() => void submitVerification()} style={styles.btnPrimary}>
              <Text style={styles.btnPrimaryText}>
                {verifySubmitting ? "Mengirim verifikasi..." : "Ajukan Verifikasi Mahasiswa"}
              </Text>
            </Pressable>
          </View>
        ) : (
          <Text style={styles.metaText}>
            Kampus terverifikasi: {status?.student_campus || "-"} ({status?.student_nim || "-"})
          </Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Ajak Teman (Referral)</Text>
        <Text style={styles.subtleText}>
          Bagikan tautan ajakanmu ke grup kelas atau UKM agar transaksi kampus makin ramai.
        </Text>
        <Pressable
          onPress={() =>
            void Share.share({
              message: `Yuk jual beli barang bekas kuliah & cari info kampus di Kampus Kita!\n${BASE_URL}/daftar?ref=${encodeURIComponent(sellerWa)}`,
            })
          }
          style={styles.btnOutline}
        >
          <Ionicons name="share-social-outline" size={16} color={THEME.emerald} />
          <Text style={styles.btnOutlineText}>Bagikan Tautan Referral</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  stackSm: { gap: 9, marginTop: 4 },
  centerBox: { paddingVertical: 28, alignItems: "center", gap: 8 },
  errorBox: {
    padding: 14,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.rose100,
    gap: 8,
  },
  errorText: { color: THEME.rose600, fontSize: 13 },
  retryChip: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgCanvas,
  },
  retryChipText: { color: THEME.emerald, fontSize: 12, fontWeight: "700" },
  emptyCard: {
    padding: 24,
    borderRadius: THEME.radius.lg,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: "800", color: THEME.textInk },
  subtleText: { fontSize: 12.5, color: THEME.textSubtle, lineHeight: 18 },
  metaText: { fontSize: 12, color: THEME.textMuted },
  card: {
    padding: 14,
    borderRadius: THEME.radius.lg,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    gap: 8,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  cardTitle: { flex: 1, fontSize: 14, fontWeight: "700", color: THEME.textInk },
  sectionHeading: { fontSize: 14.5, fontWeight: "800", color: THEME.textInk },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: THEME.radius.pill,
  },
  statusPending: { backgroundColor: THEME.amber100 },
  statusAccepted: { backgroundColor: THEME.emeraldLight },
  statusRejected: { backgroundColor: THEME.rose100 },
  statusNeutral: { backgroundColor: THEME.bgSurface2 },
  statusBadgeText: { fontSize: 11, fontWeight: "700" },
  offerPrice: { fontSize: 15, fontWeight: "800", color: THEME.emerald },
  noteQuote: {
    fontSize: 12.5,
    color: THEME.textMuted,
    fontStyle: "italic",
    backgroundColor: THEME.bgCanvas,
    padding: 8,
    borderRadius: THEME.radius.sm,
  },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  btnPrimarySm: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    justifyContent: "center",
    alignItems: "center",
  },
  btnPrimarySmText: { color: THEME.textInverse, fontSize: 12.5, fontWeight: "700" },
  btnDangerSm: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.rose100,
    justifyContent: "center",
    alignItems: "center",
  },
  btnDangerSmText: { color: THEME.rose600, fontSize: 12.5, fontWeight: "700" },
  btnOutlineSm: {
    paddingHorizontal: 12,
    height: 36,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  btnOutlineSmText: { color: THEME.emerald, fontSize: 12.5, fontWeight: "700" },
  disabledBtn: { opacity: 0.5 },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  kpiCard: {
    width: "48.5%",
    padding: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    gap: 3,
  },
  kpiLabel: { fontSize: 11.5, color: THEME.textSubtle, fontWeight: "600" },
  kpiValue: { fontSize: 16, fontWeight: "800", color: THEME.textInk },
  insightRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  insightText: { flex: 1, fontSize: 12.5, color: THEME.textMuted, lineHeight: 18 },
  topListingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: THEME.borderHairline,
  },
  topRank: { fontSize: 13, fontWeight: "800", color: THEME.emerald, width: 24 },
  topTitle: { fontSize: 13.5, fontWeight: "700", color: THEME.textInk },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: THEME.radius.md,
    paddingHorizontal: 12,
    backgroundColor: THEME.bgCanvas,
    color: THEME.textInk,
    fontSize: 14,
  },
  campusRow: { gap: 8 },
  campusChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  campusChipActive: { backgroundColor: THEME.emerald, borderColor: THEME.emerald },
  campusChipText: { fontSize: 12, fontWeight: "700", color: THEME.textMuted },
  campusChipTextActive: { color: THEME.textInverse },
  btnPrimary: {
    height: 44,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnPrimaryText: { color: THEME.textInverse, fontSize: 13.5, fontWeight: "700" },
  btnOutline: {
    height: 42,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnOutlineText: { color: THEME.emerald, fontSize: 13, fontWeight: "700" },
  ktmPreview: { width: "100%", height: 140, borderRadius: THEME.radius.md },
});
