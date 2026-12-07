import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { BASE_URL, apiFetch, openListingWhatsApp, resolveImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addToCart, getFavorites, toggleFavorite } from "@/lib/storage";
import { THEME, formatRupiah } from "@/theme";

const SCREEN_WIDTH = Dimensions.get("window").width;

interface FormattedSpec {
  key: string;
  label: string;
  value: string;
}

interface ReviewItem {
  id: string;
  rating: number;
  comment?: string | null;
  buyer_name?: string | null;
  created_at?: string | null;
}

interface RatingSummary {
  avg: number | null;
  count: number;
  reviews: ReviewItem[];
}

interface ProductDetailItem {
  id: string;
  listing_code?: string | null;
  slug?: string | null;
  title: string;
  description?: string | null;
  price: number;
  original_price?: number | null;
  stock?: number | null;
  rental_period?: string | null;
  type?: string | null;
  negotiable?: boolean;
  image_url?: string | null;
  images?: string[] | null;
  campus?: string | null;
  area?: string | null;
  category?: string | null;
  condition?: string | null;
  seller_name?: string | null;
  status?: string | null;
  formattedSpecs?: FormattedSpec[];
  seller_profiles?: {
    slug?: string | null;
    store_name?: string | null;
    trusted_seller?: boolean | null;
    student_verified?: boolean | null;
    affiliation_status?: string | null;
  } | null;
}

const REPORT_REASONS = [
  { key: "penipuan", label: "Indikasi Penipuan" },
  { key: "barang_terlarang", label: "Barang Terlarang" },
  { key: "spam", label: "Spam / Iklan Ganda" },
  { key: "salah_kategori", label: "Salah Kategori" },
  { key: "lainnya", label: "Lainnya" },
] as const;

function parseInitialPayload(raw?: string): ProductDetailItem | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ProductDetailItem;
  } catch {
    return null;
  }
}

export default function ProductDetailScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ slug: string; payload?: string }>();
  const initialItem = useMemo(() => parseInitialPayload(params.payload), [params.payload]);

  const [item, setItem] = useState<ProductDetailItem | null>(initialItem);
  const [related, setRelated] = useState<ProductDetailItem[]>([]);
  const [ratingSummary, setRatingSummary] = useState<RatingSummary>({
    avg: null,
    count: 0,
    reviews: [],
  });
  const [loading, setLoading] = useState(!initialItem);
  const [activePhoto, setActivePhoto] = useState(0);
  const [isFav, setIsFav] = useState(false);

  // Modals: In-App Chat, Tawar Harga, Lapor, Beri Ulasan
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState("Halo Kak, barang ini masih tersedia?");
  const [chatSending, setChatSending] = useState(false);

  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [offerPrice, setOfferPrice] = useState("");
  const [offerMsg, setOfferMsg] = useState("");
  const [offerSending, setOfferSending] = useState(false);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState<string>("penipuan");
  const [reportDetail, setReportDetail] = useState("");
  const [reportSending, setReportSending] = useState(false);

  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState("");
  const [ratingSending, setRatingSending] = useState(false);

  useEffect(() => {
    let mounted = true;
    const key = String(params.slug || initialItem?.id || "").trim();
    if (!key) {
      setLoading(false);
      return;
    }
    apiFetch<{
      listing: ProductDetailItem;
      related?: ProductDetailItem[];
      ratingSummary?: RatingSummary;
    }>(`/api/listings/detail?slug=${encodeURIComponent(key)}`)
      .then((res) => {
        if (!mounted) return;
        if (res?.listing) setItem(res.listing);
        if (Array.isArray(res?.related)) setRelated(res.related);
        if (res?.ratingSummary) setRatingSummary(res.ratingSummary);
      })
      .catch(() => {
        // fallback cleanly to initialItem
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [params.slug, initialItem?.id]);

  useEffect(() => {
    if (!item?.id) return;
    getFavorites().then((list) => {
      setIsFav(list.some((x) => x.id === item.id));
    });
  }, [item?.id]);

  const galleryImages = useMemo(() => {
    if (!item) return [];
    const urls = [
      ...(Array.isArray(item.images) ? item.images : []),
      item.image_url,
    ]
      .map((u) => resolveImageUrl(u))
      .filter((u): u is string => Boolean(u));
    return Array.from(new Set(urls));
  }, [item]);

  if (loading && !item) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={THEME.emerald} />
        <Text style={styles.muted}>Memuat detail produk...</Text>
      </View>
    );
  }

  if (!item) {
    return (
      <View style={styles.center}>
        <Image
          source={require("../../assets/img_empty_state_campus.jpg")}
          style={styles.emptyImage}
          contentFit="cover"
        />
        <Text style={styles.muted}>Produk tidak ditemukan atau sudah terjual.</Text>
        <Pressable style={styles.btn} onPress={() => router.back()}>
          <Text style={styles.btnText}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  const requireLoginPrompt = (actionLabel: string) => {
    if (user.loggedIn) return true;
    Alert.alert(
      "Masuk Diperlukan",
      `Masuk terlebih dahulu untuk ${actionLabel}.`,
      [
        { text: "Batal", style: "cancel" },
        { text: "Masuk / Daftar", onPress: () => router.push("/akun") },
      ]
    );
    return false;
  };

  const handleFav = async () => {
    const next = await toggleFavorite({
      id: item.id,
      listing_code: item.listing_code,
      title: item.title,
      price: Number(item.price || 0),
      image_url: item.image_url || item.images?.[0],
      campus: item.campus,
      seller_name: item.seller_name,
      category: item.category,
    });
    setIsFav(next.some((x) => x.id === item.id));
  };

  const handleCart = async () => {
    await addToCart({
      id: item.id,
      listing_code: item.listing_code,
      title: item.title,
      price: Number(item.price || 0),
      image_url: item.image_url || item.images?.[0],
      campus: item.campus,
      seller_name: item.seller_name,
      category: item.category,
    });
    Alert.alert("Ditambahkan", "Barang masuk ke keranjang lokal kamu.");
  };

  const handleShare = async () => {
    const slug = item.slug || params.slug || item.listing_code || item.id;
    const url = `${BASE_URL}/produk/${encodeURIComponent(slug)}`;
    try {
      await Share.share({
        message: `${item.title} (${formatRupiah(item.price)}) di Kampus Kita\n${url}`,
        url,
      });
    } catch {
      // user cancelled
    }
  };

  const contactSellerWa = async () => {
    try {
      await apiFetch("/api/minat", {
        method: "POST",
        body: JSON.stringify({
          listing_id: item.id,
          buyer_wa: user.wa || undefined,
          buyer_name: user.name || undefined,
        }),
      }).catch(() => null);
      await openListingWhatsApp(item.id);
    } catch (err: any) {
      Alert.alert(
        "Tidak dapat menghubungi penjual",
        err?.message || "Pastikan aplikasi WhatsApp terpasang dan akun berada di provinsi yang sama."
      );
    }
  };

  const handleSendInAppChat = async () => {
    const trimmed = chatDraft.trim();
    if (!trimmed) {
      Alert.alert("Pesan kosong", "Tulis pesan terlebih dahulu.");
      return;
    }
    setChatSending(true);
    try {
      await apiFetch<{ success?: boolean; roomId?: string }>("/api/chat/marketplace/start", {
        method: "POST",
        body: JSON.stringify({ listingId: item.id, message: trimmed }),
      });
      setChatModalOpen(false);
      router.push("/chat");
    } catch (err: any) {
      Alert.alert("Gagal memulai chat", err?.message || "Pastikan kampus di profilmu sudah diisi.");
    } finally {
      setChatSending(false);
    }
  };

  const handleSendOffer = async () => {
    const numericOffer = Number(offerPrice.replace(/\D+/g, ""));
    if (!Number.isSafeInteger(numericOffer) || numericOffer <= 0) {
      Alert.alert("Harga tidak valid", "Masukkan nominal tawaran harga.");
      return;
    }
    if (!user.wa) {
      Alert.alert(
        "WhatsApp Diperlukan",
        "Tautkan nomor WhatsApp di halaman Akun terlebih dahulu sebelum mengajukan tawaran.",
        [{ text: "Ke Akun", onPress: () => router.push("/akun") }, { text: "Tutup", style: "cancel" }]
      );
      return;
    }
    setOfferSending(true);
    try {
      await apiFetch("/api/offers", {
        method: "POST",
        body: JSON.stringify({
          listing_id: item.id,
          buyer_name: user.name || "Pembeli Kampus Kita",
          buyer_wa: user.wa,
          offer_price: numericOffer,
          message: offerMsg.trim() || undefined,
        }),
      });
      setOfferModalOpen(false);
      setOfferPrice("");
      setOfferMsg("");
      Alert.alert("Tawaran Terkirim", "Penjual telah menerima notifikasi penawaranmu.");
    } catch (err: any) {
      Alert.alert("Gagal mengirim tawaran", err?.message || "Coba lagi sebentar.");
    } finally {
      setOfferSending(false);
    }
  };

  const handleSendReport = async () => {
    setReportSending(true);
    try {
      await apiFetch("/api/report", {
        method: "POST",
        body: JSON.stringify({
          listing_id: item.id,
          reason: reportReason,
          detail: reportDetail.trim() || undefined,
          reporter_wa: user.wa || undefined,
        }),
      });
      setReportModalOpen(false);
      setReportDetail("");
      Alert.alert("Laporan Diterima", "Terima kasih, tim moderasi akan meninjau iklan ini.");
    } catch (err: any) {
      Alert.alert("Gagal melaporkan", err?.message || "Coba lagi sebentar.");
    } finally {
      setReportSending(false);
    }
  };

  const handleSendRating = async () => {
    setRatingSending(true);
    try {
      const res = await apiFetch<{ rating?: ReviewItem }>("/api/ratings", {
        method: "POST",
        body: JSON.stringify({
          listing_id: item.id,
          rating: ratingStars,
          comment: ratingComment.trim() || undefined,
          buyer_name: user.name || "Pembeli Kampus",
        }),
      });
      if (res?.rating) {
        setRatingSummary((prev) => {
          const nextReviews = [res.rating!, ...prev.reviews];
          const nextCount = prev.count + 1;
          const totalScore = nextReviews.reduce((s, r) => s + Number(r.rating || 0), 0);
          return {
            avg: Number((totalScore / nextReviews.length).toFixed(1)),
            count: nextCount,
            reviews: nextReviews,
          };
        });
      }
      setRatingModalOpen(false);
      setRatingComment("");
      Alert.alert("Terima Kasih", "Ulasanmu berhasil disimpan.");
    } catch (err: any) {
      Alert.alert("Gagal mengirim ulasan", err?.message || "Ulasan hanya bisa dikirim sekali.");
    } finally {
      setRatingSending(false);
    }
  };

  const condLabel =
    String(item.condition || "").toLowerCase() === "new" ||
    String(item.condition || "").toLowerCase() === "baru"
      ? "Baru"
      : item.condition || "Preloved";
  const isSold = item.status === "sold";
  const specs = Array.isArray(item.formattedSpecs) ? item.formattedSpecs : [];
  const sellerSlug = item.seller_profiles?.slug || null;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.imageBox}>
          {galleryImages.length > 0 ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(ev) => {
                  const idx = Math.round(ev.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                  setActivePhoto(idx);
                }}
              >
                {galleryImages.map((uri) => (
                  <Image
                    key={uri}
                    source={{ uri }}
                    style={{ width: SCREEN_WIDTH, height: SCREEN_WIDTH }}
                    contentFit="cover"
                  />
                ))}
              </ScrollView>
              {galleryImages.length > 1 ? (
                <View style={styles.photoCounter}>
                  <Text style={styles.photoCounterText}>
                    {activePhoto + 1} / {galleryImages.length}
                  </Text>
                </View>
              ) : null}
            </>
          ) : (
            <View style={styles.placeholder}>
              <Ionicons name="image-outline" size={42} color={THEME.textSubtle} />
            </View>
          )}
          <Pressable style={styles.shareFloatBtn} onPress={handleShare}>
            <Ionicons name="share-social-outline" size={18} color={THEME.textInk} />
          </Pressable>
        </View>

        <View style={styles.body}>
          <View style={styles.topMeta}>
            {item.campus ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.campus}</Text>
              </View>
            ) : null}
            {item.category ? (
              <View style={styles.badgeMuted}>
                <Text style={styles.badgeMutedText}>{item.category}</Text>
              </View>
            ) : null}
            <View style={styles.badgeOutline}>
              <Text style={styles.badgeOutlineText}>{condLabel}</Text>
            </View>
            {item.type === "sewa" ? (
              <View style={styles.badgeMuted}>
                <Text style={styles.badgeMutedText}>
                  Sewa / {item.rental_period || "hari"}
                </Text>
              </View>
            ) : null}
            {item.negotiable ? (
              <View style={styles.badgeAmber}>
                <Text style={styles.badgeAmberText}>Bisa Nego</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.title}>{item.title}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatRupiah(item.price)}</Text>
            {isSold ? (
              <View style={styles.soldBadge}>
                <Text style={styles.soldBadgeText}>TERJUAL</Text>
              </View>
            ) : null}
          </View>

          <Pressable
            style={styles.sellerCard}
            disabled={!sellerSlug}
            onPress={() => {
              if (sellerSlug) router.push(`/toko/${encodeURIComponent(sellerSlug)}` as Href);
            }}
          >
            <View style={styles.sellerAvatar}>
              <Ionicons name="storefront-outline" size={18} color={THEME.emerald} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.sellerNameRow}>
                <Text style={styles.sellerName}>
                  {item.seller_profiles?.store_name || item.seller_name || "Mahasiswa Kampus Kita"}
                </Text>
                {item.seller_profiles?.trusted_seller || item.seller_profiles?.student_verified ? (
                  <Ionicons name="checkmark-circle" size={15} color={THEME.emerald} />
                ) : null}
              </View>
              <Text style={styles.sellerSub}>
                {item.area || item.campus || "Area Kampus"}
                {typeof item.stock === "number" ? ` · Stok ${item.stock}` : ""}
                {ratingSummary.avg !== null ? ` · ★ ${ratingSummary.avg} (${ratingSummary.count})` : ""}
              </Text>
            </View>
            {sellerSlug ? (
              <View style={styles.storeChip}>
                <Text style={styles.storeChipText}>Etalase</Text>
                <Ionicons name="chevron-forward" size={14} color={THEME.emerald} />
              </View>
            ) : null}
          </Pressable>

          {/* Buyer quick action bar: In-App Chat, Tawar Harga, Lapor */}
          {!isSold ? (
            <View style={styles.quickActionRow}>
              <Pressable
                style={styles.quickBtn}
                onPress={() => {
                  if (requireLoginPrompt("memulai chat di aplikasi")) setChatModalOpen(true);
                }}
              >
                <Ionicons name="chatbubbles-outline" size={16} color={THEME.emerald} />
                <Text style={styles.quickBtnText}>Chat App</Text>
              </Pressable>
              <Pressable
                style={styles.quickBtn}
                onPress={() => {
                  if (requireLoginPrompt("mengajukan tawar harga")) setOfferModalOpen(true);
                }}
              >
                <Ionicons name="pricetag-outline" size={16} color={THEME.emerald} />
                <Text style={styles.quickBtnText}>Tawar Harga</Text>
              </Pressable>
              <Pressable style={styles.quickBtnDanger} onPress={() => setReportModalOpen(true)}>
                <Ionicons name="flag-outline" size={15} color={THEME.rose600} />
                <Text style={styles.quickBtnDangerText}>Lapor</Text>
              </Pressable>
            </View>
          ) : null}

          {specs.length > 0 ? (
            <View style={styles.infoCard}>
              <Text style={styles.sectionHeader}>Spesifikasi</Text>
              {specs.map((sp) => (
                <View key={sp.key} style={styles.specRow}>
                  <Text style={styles.specLabel}>{sp.label}</Text>
                  <Text style={styles.specValue}>{sp.value}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.infoCard}>
            <Text style={styles.sectionHeader}>Deskripsi Produk</Text>
            <Text style={styles.desc}>
              {item.description?.trim() || "Penjual belum menambahkan deskripsi tambahan."}
            </Text>
          </View>

          {/* Reviews & Seller Rating Section */}
          <View style={styles.infoCard}>
            <View style={styles.reviewHeader}>
              <Text style={styles.sectionHeader}>
                Ulasan Penjual ({ratingSummary.count})
              </Text>
              {isSold ? (
                <Pressable onPress={() => setRatingModalOpen(true)}>
                  <Text style={styles.linkText}>+ Beri Ulasan</Text>
                </Pressable>
              ) : null}
            </View>
            {ratingSummary.reviews.length === 0 ? (
              <Text style={styles.mutedSmall}>Belum ada ulasan pembeli untuk penjual ini.</Text>
            ) : (
              ratingSummary.reviews.slice(0, 4).map((rev) => (
                <View key={rev.id} style={styles.reviewRow}>
                  <View style={styles.reviewTop}>
                    <Text style={styles.reviewAuthor}>{rev.buyer_name || "Pembeli"}</Text>
                    <Text style={styles.reviewStars}>{"★".repeat(Math.max(1, Math.min(5, rev.rating)))}</Text>
                  </View>
                  {rev.comment ? <Text style={styles.reviewComment}>{rev.comment}</Text> : null}
                </View>
              ))
            )}
          </View>

          {/* Related Listings */}
          {related.length > 0 ? (
            <View style={styles.relatedSection}>
              <Text style={styles.sectionHeader}>Produk Serupa Lainnya</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.relatedRow}
              >
                {related.map((rel) => {
                  const thumb = resolveImageUrl(rel.image_url || rel.images?.[0]);
                  const relSlug = rel.listing_code || rel.id;
                  return (
                    <Pressable
                      key={rel.id}
                      style={styles.relatedCard}
                      onPress={() => router.push(`/produk/${encodeURIComponent(relSlug)}`)}
                    >
                      {thumb ? (
                        <Image source={{ uri: thumb }} style={styles.relatedThumb} contentFit="cover" />
                      ) : (
                        <View style={[styles.relatedThumb, styles.placeholder]}>
                          <Ionicons name="image-outline" size={22} color={THEME.textSubtle} />
                        </View>
                      )}
                      <View style={styles.relatedBody}>
                        <Text style={styles.relatedTitle} numberOfLines={2}>
                          {rel.title}
                        </Text>
                        <Text style={styles.relatedPrice}>{formatRupiah(rel.price)}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Pressable style={styles.iconAction} onPress={handleFav}>
          <Ionicons
            name={isFav ? "heart" : "heart-outline"}
            size={22}
            color={isFav ? THEME.rose600 : THEME.textInk}
          />
        </Pressable>
        <Pressable style={styles.secondaryAction} onPress={handleCart}>
          <Ionicons name="cart-outline" size={18} color={THEME.emerald} />
          <Text style={styles.secondaryActionText}>+ Keranjang</Text>
        </Pressable>
        <Pressable
          style={[styles.primaryAction, isSold && { opacity: 0.5 }]}
          disabled={isSold}
          onPress={contactSellerWa}
        >
          <Ionicons name="logo-whatsapp" size={18} color={THEME.textInverse} />
          <Text style={styles.primaryActionText}>
            {isSold ? "Sudah Terjual" : "Hubungi Penjual"}
          </Text>
        </Pressable>
      </View>

      {/* In-App Chat Modal */}
      <Modal visible={chatModalOpen} transparent animationType="fade" onRequestClose={() => setChatModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Chat Penjual di Aplikasi</Text>
            <Text style={styles.mutedSmall}>
              Kirim pesan langsung ke {item.seller_name || "penjual"} untuk barang ini.
            </Text>
            <TextInput
              value={chatDraft}
              onChangeText={setChatDraft}
              multiline
              style={[styles.input, { minHeight: 88, textAlignVertical: "top" }]}
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setChatModalOpen(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </Pressable>
              <Pressable style={styles.modalPrimaryBtn} disabled={chatSending} onPress={handleSendInAppChat}>
                {chatSending ? (
                  <ActivityIndicator color={THEME.textInverse} />
                ) : (
                  <Text style={styles.modalPrimaryText}>Kirim & Buka Chat</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Tawar Harga Modal */}
      <Modal visible={offerModalOpen} transparent animationType="fade" onRequestClose={() => setOfferModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Tawar Harga</Text>
            <Text style={styles.mutedSmall}>
              Harga terpasang: {formatRupiah(item.price)}
            </Text>
            <TextInput
              value={offerPrice}
              onChangeText={setOfferPrice}
              placeholder="Nominal tawaran (contoh: 65000)"
              placeholderTextColor={THEME.textSubtle}
              keyboardType="number-pad"
              style={styles.input}
            />
            <TextInput
              value={offerMsg}
              onChangeText={setOfferMsg}
              placeholder="Catatan untuk penjual (opsional)"
              placeholderTextColor={THEME.textSubtle}
              style={styles.input}
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setOfferModalOpen(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </Pressable>
              <Pressable style={styles.modalPrimaryBtn} disabled={offerSending} onPress={handleSendOffer}>
                {offerSending ? (
                  <ActivityIndicator color={THEME.textInverse} />
                ) : (
                  <Text style={styles.modalPrimaryText}>Kirim Tawaran</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Report Modal */}
      <Modal visible={reportModalOpen} transparent animationType="fade" onRequestClose={() => setReportModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Laporkan Iklan</Text>
            <View style={styles.chipWrap}>
              {REPORT_REASONS.map((r) => {
                const active = reportReason === r.key;
                return (
                  <Pressable
                    key={r.key}
                    style={[styles.reasonChip, active && styles.reasonChipActive]}
                    onPress={() => setReportReason(r.key)}
                  >
                    <Text style={[styles.reasonChipText, active && styles.reasonChipTextActive]}>
                      {r.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              value={reportDetail}
              onChangeText={setReportDetail}
              placeholder="Detail tambahan (opsional)"
              placeholderTextColor={THEME.textSubtle}
              multiline
              style={[styles.input, { minHeight: 74, textAlignVertical: "top" }]}
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setReportModalOpen(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </Pressable>
              <Pressable style={styles.modalDangerBtn} disabled={reportSending} onPress={handleSendReport}>
                {reportSending ? (
                  <ActivityIndicator color={THEME.textInverse} />
                ) : (
                  <Text style={styles.modalPrimaryText}>Kirim Laporan</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Rating Modal */}
      <Modal visible={ratingModalOpen} transparent animationType="fade" onRequestClose={() => setRatingModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Beri Ulasan Penjual</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable key={star} onPress={() => setRatingStars(star)}>
                  <Ionicons
                    name={star <= ratingStars ? "star" : "star-outline"}
                    size={28}
                    color={THEME.amber600}
                  />
                </Pressable>
              ))}
            </View>
            <TextInput
              value={ratingComment}
              onChangeText={setRatingComment}
              placeholder="Bagikan pengalaman transaksimu..."
              placeholderTextColor={THEME.textSubtle}
              multiline
              style={[styles.input, { minHeight: 74, textAlignVertical: "top" }]}
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setRatingModalOpen(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </Pressable>
              <Pressable style={styles.modalPrimaryBtn} disabled={ratingSending} onPress={handleSendRating}>
                {ratingSending ? (
                  <ActivityIndicator color={THEME.textInverse} />
                ) : (
                  <Text style={styles.modalPrimaryText}>Simpan Ulasan</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F4FAF5" },
  scrollContent: { paddingBottom: 112 },
  imageBox: { width: "100%", aspectRatio: 1, backgroundColor: THEME.bgSurface1 },
  placeholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  photoCounter: {
    position: "absolute",
    bottom: 12,
    right: 12,
    backgroundColor: "rgba(29,29,31,0.78)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  photoCounterText: { color: THEME.textInverse, fontSize: 11, fontWeight: "700" },
  shareFloatBtn: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: THEME.radius.pill,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 12,
    marginTop: -14,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: "#FFFFFF",
  },
  topMeta: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  badge: {
    backgroundColor: THEME.emerald,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  badgeText: { color: THEME.textInverse, fontSize: 11, fontWeight: "700" },
  badgeMuted: {
    backgroundColor: THEME.emeraldLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  badgeMutedText: { color: THEME.emerald, fontSize: 11, fontWeight: "700" },
  badgeOutline: {
    backgroundColor: THEME.bgSurface1,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  badgeOutlineText: { color: THEME.textInk, fontSize: 11, fontWeight: "600" },
  badgeAmber: {
    backgroundColor: THEME.amber100,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  badgeAmberText: { color: THEME.amber600, fontSize: 11, fontWeight: "700" },
  title: { fontSize: 19, fontWeight: "800", color: THEME.textInk, lineHeight: 25 },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  price: { fontSize: 22, fontWeight: "800", color: THEME.emerald },
  soldBadge: {
    backgroundColor: THEME.rose100,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  soldBadgeText: { color: THEME.rose600, fontSize: 11, fontWeight: "800" },
  sellerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F7FAF8",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 12,
  },
  sellerAvatar: {
    width: 38,
    height: 38,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emeraldLight,
    alignItems: "center",
    justifyContent: "center",
  },
  sellerNameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  sellerName: { fontSize: 14, fontWeight: "700", color: THEME.textInk },
  sellerSub: { fontSize: 12, color: THEME.textSubtle, marginTop: 1 },
  storeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: THEME.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.radius.pill,
  },
  storeChipText: { fontSize: 11, fontWeight: "700", color: THEME.emerald },
  quickActionRow: { flexDirection: "row", gap: 8 },
  quickBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    height: 38,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
  },
  quickBtnText: { fontSize: 12, fontWeight: "700", color: THEME.emerald },
  quickBtnDanger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.rose100,
    backgroundColor: THEME.bgSurface1,
  },
  quickBtnDangerText: { fontSize: 12, fontWeight: "700", color: THEME.rose600 },
  infoCard: {
    backgroundColor: "#F7FAF8",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 14,
    gap: 6,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: "700",
    color: THEME.textSubtle,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  specRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  specLabel: { fontSize: 12.5, color: THEME.textSubtle, flex: 1 },
  specValue: { fontSize: 12.5, fontWeight: "600", color: THEME.textInk, flex: 1.4, textAlign: "right" },
  desc: { fontSize: 13.5, color: THEME.textMuted, lineHeight: 20 },
  reviewHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  linkText: { fontSize: 12, fontWeight: "700", color: THEME.emerald },
  mutedSmall: { fontSize: 12, color: THEME.textSubtle },
  reviewRow: {
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: THEME.borderHairline,
    gap: 3,
  },
  reviewTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  reviewAuthor: { fontSize: 12.5, fontWeight: "700", color: THEME.textInk },
  reviewStars: { fontSize: 12, color: THEME.amber600 },
  reviewComment: { fontSize: 12.5, color: THEME.textMuted },
  relatedSection: { gap: 8, marginTop: 4 },
  relatedRow: { gap: 10 },
  relatedCard: {
    width: 145,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },
  relatedThumb: { width: "100%", height: 112 },
  relatedBody: { padding: 9, gap: 4 },
  relatedTitle: { fontSize: 12, fontWeight: "600", color: THEME.textInk, lineHeight: 16 },
  relatedPrice: { fontSize: 12.5, fontWeight: "800", color: THEME.emerald },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: THEME.bgCanvas,
    borderTopWidth: 1,
    borderTopColor: THEME.borderHairline,
    paddingHorizontal: 12,
    paddingVertical: 12,
    shadowColor: "#0F172A",
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  iconAction: {
    width: 44,
    height: 44,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
  },
  secondaryActionText: { color: THEME.emerald, fontWeight: "700", fontSize: 13 },
  primaryAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 44,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
  },
  primaryActionText: { color: THEME.textInverse, fontWeight: "700", fontSize: 13 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  emptyImage: { width: 140, height: 140, borderRadius: 18 },
  muted: { color: THEME.textSubtle, textAlign: "center" },
  btn: {
    backgroundColor: THEME.emerald,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: THEME.radius.pill,
  },
  btnText: { color: THEME.textInverse, fontWeight: "700" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
  },
  modalCard: {
    width: "100%",
    backgroundColor: THEME.bgCanvas,
    borderRadius: THEME.radius.card,
    padding: 16,
    gap: 12,
  },
  modalTitle: { fontSize: 16, fontWeight: "800", color: THEME.textInk },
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
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  reasonChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  reasonChipActive: { backgroundColor: THEME.emerald, borderColor: THEME.emerald },
  reasonChipText: { fontSize: 12, fontWeight: "600", color: THEME.textInk },
  reasonChipTextActive: { color: THEME.textInverse },
  starsRow: { flexDirection: "row", justifyContent: "center", gap: 10, paddingVertical: 4 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  modalCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    alignItems: "center",
    justifyContent: "center",
  },
  modalCancelText: { fontSize: 13, fontWeight: "700", color: THEME.textSubtle },
  modalPrimaryBtn: {
    flex: 1.5,
    height: 44,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  modalDangerBtn: {
    flex: 1.5,
    height: 44,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.rose600,
    alignItems: "center",
    justifyContent: "center",
  },
  modalPrimaryText: { fontSize: 13, fontWeight: "700", color: THEME.textInverse },
});
