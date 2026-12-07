import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AccessibilityInfo,
  Alert,
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TopNavbar } from "@/components/TopNavbar";
import { apiFetch, BASE_URL, openListingWhatsApp, resolveImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addToCart, getFavorites, toggleFavorite } from "@/lib/storage";
import { CATEGORIES, THEME, formatRupiah } from "@/theme";

type PromoTheme = "default" | "emerald" | "dark" | "amber";

interface PromoSlide {
  id: string;
  enabled: boolean;
  badge: string;
  title: string;
  subtitle: string;
  cta: string;
  href: string;
  imageUrl: string;
  theme: PromoTheme;
}

interface ListingItem {
  id: string;
  listing_code?: string | null;
  slug?: string | null;
  title: string;
  description?: string | null;
  price: number;
  image_url?: string | null;
  images?: string[] | null;
  campus?: string | null;
  area?: string | null;
  category?: string | null;
  condition?: string | null;
  seller_university_id?: string | null;
  seller_province_id?: string | null;
  seller_profiles?: {
    home_university_id?: string | null;
    verified_university_id?: string | null;
    affiliation_status?: string | null;
    student_verified?: boolean | null;
  } | null;
  seller_name?: string | null;
  created_at?: string | null;
  views?: number | null;
  negotiable?: boolean;
}

interface FypProfile {
  campus?: string | null;
  home_university_id?: string | null;
  verified_university_id?: string | null;
  affiliation_status?: string | null;
  student_verified?: boolean | null;
  marketplace_province_id?: string | null;
  fyp_scope?: string | null;
  fyp_universities?: string[] | null;
}

interface CampusOption {
  id: string;
  shortName: string;
  provinceId: string;
}

const NATIVE_PROMO_ROUTES: Record<string, Href> = {
  "/open-po": "/(tabs)/open-po",
  "/linusku": "/(tabs)/linusku",
  "/blog": "/(tabs)/berita",
  "/jelajahi": "/(tabs)/jelajahi",
  "/dicari": "/dicari",
  "/mading": "/mading",
  "/menfess": "/mading",
  "/organisasi": "/organisasi",
  "/organisasi/daftar": "/organisasi-daftar" as Href,
  "/oprec": "/organisasi",
  "/agenda": "/agenda",
  "/lost-found": "/lost-found",
  "/bantuan": "/bantuan",
  "/faq": "/dokumen?tab=harga" as Href,
  "/panduan-aman": "/dokumen?tab=aman" as Href,
  "/daftar-harga": "/dokumen?tab=harga" as Href,
  "/syarat-ketentuan": "/dokumen?tab=syarat" as Href,
  "/kebijakan-privasi": "/dokumen?tab=privasi" as Href,
  "/refund-policy": "/dokumen?tab=refund" as Href,
  "/return-policy": "/dokumen?tab=refund" as Href,
  "/cara-bergabung": "/dokumen?tab=gabung" as Href,
  "/jasa": "/jasa" as Href,
  "/jasa/tawarkan": "/jual?type=jasa&category=Jasa" as Href,
  "/swap": "/swap" as Href,
  "/portofolio": "/portofolio" as Href,
  "/jelajahi/direktori": "/direktori" as Href,
  "/chat": "/chat",
  "/cari-teman": "/cari-teman",
  "/teman": "/teman-kampus" as Href,
  "/toko": "/toko",
  "/jual": "/jual",
  "/favorit": "/favorit",
  "/keranjang": "/keranjang",
  "/dashboard": "/akun",
  "/profil": "/akun",
};

const SORT_OPTIONS = [
  { key: "bumped", label: "Terkait" },
  { key: "newest", label: "Terbaru" },
  { key: "views", label: "Terlaris" },
  { key: "price_asc", label: "Termurah" },
  { key: "price_desc", label: "Termahal" },
] as const;

const CATEGORY_MATCHES: Record<string, string[]> = {
  "Buku & Referensi": ["buku", "modul", "referensi", "atk"],
  Elektronik: ["elektronik", "laptop", "gadget", "hp"],
  "Perlengkapan Kuliah": ["perlengkapan", "tas", "kuliah", "alat"],
  Fashion: ["fashion", "baju", "celana", "jaket", "sepatu"],
  Konsumsi: ["makanan", "minuman", "snack", "konsumsi", "kuliner"],
  "Kebutuhan Harian": ["kos", "harian", "kamar", "perabot"],
  Lainnya: ["lainnya", "jasa"],
};

function isNewCondition(condition?: string | null) {
  const value = String(condition || "").toLowerCase();
  return value === "new" || value === "baru";
}

function isPromoSlide(value: unknown): value is PromoSlide {
  if (!value || typeof value !== "object") return false;
  const slide = value as Record<string, unknown>;
  return (
    typeof slide.id === "string" &&
    typeof slide.enabled === "boolean" &&
    typeof slide.badge === "string" &&
    typeof slide.title === "string" &&
    typeof slide.subtitle === "string" &&
    typeof slide.cta === "string" &&
    typeof slide.href === "string" &&
    typeof slide.imageUrl === "string" &&
    ["default", "emerald", "dark", "amber"].includes(String(slide.theme))
  );
}

export default function NativeJualBeliScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [selectedCat, setSelectedCat] = useState<string>("Semua");
  const [selectedCampus, setSelectedCampus] = useState("Semua");
  const [condNew, setCondNew] = useState(false);
  const [condUsed, setCondUsed] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [visibleCount, setVisibleCount] = useState(16);
  const [sortIdx, setSortIdx] = useState(0);
  const [cols, setCols] = useState<2 | 3>(2);
  const [slideIdx, setSlideIdx] = useState(0);

  const [listings, setListings] = useState<ListingItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [promoSlides, setPromoSlides] = useState<PromoSlide[]>([]);
  const [favIds, setFavIds] = useState<Record<string, boolean>>({});
  const [isSlidePaused, setIsSlidePaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scopeMessage, setScopeMessage] = useState("");
  const [promoLoading, setPromoLoading] = useState(true);
  const [promoError, setPromoError] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(true);

  useEffect(() => {
    if (
      promoLoading ||
      promoError ||
      promoSlides.length <= 1 ||
      isSlidePaused ||
      prefersReducedMotion
    ) return;
    const t = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % promoSlides.length);
    }, 5500);
    return () => clearInterval(t);
  }, [
    isSlidePaused,
    prefersReducedMotion,
    promoError,
    promoLoading,
    promoSlides.length,
  ]);

  useEffect(() => {
    let active = true;
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setPrefersReducedMotion
    );
    AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => {
        if (active) setPrefersReducedMotion(enabled);
      },
      () => {
        if (active) setPrefersReducedMotion(true);
      }
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      getFavorites().then((list) => {
        const map: Record<string, boolean> = {};
        list.forEach((x) => {
          map[x.id] = true;
        });
        setFavIds(map);
      });
    }, [])
  );

  const currentSort = SORT_OPTIONS[sortIdx];

  const loadPromoSlides = useCallback(async () => {
    setPromoLoading(true);
    setPromoError(false);
    try {
      const config = await apiFetch<{
        promoSlides?: unknown[];
        site?: {
          promoBannerEnabled?: boolean;
          promoBannerBadge?: string;
          promoBannerTitle?: string;
          promoBannerSubtitle?: string;
          promoBannerCta?: string;
          promoBannerHref?: string;
          promoBannerImageUrl?: string;
        };
      }>("/api/config");

      if (Array.isArray(config?.promoSlides) && config.promoSlides.length > 0) {
        const validSlides = config.promoSlides.filter(isPromoSlide);
        setPromoSlides(validSlides.filter((slide) => slide.enabled));
        setSlideIdx(0);
        return;
      }

      const site = config?.site || {};
      const fallbackSlides: PromoSlide[] = [
        {
          id: "promo-main",
          enabled: site.promoBannerEnabled !== false,
          badge: site.promoBannerBadge || "Open PO",
          title: site.promoBannerTitle || "Ikuti Open PO Terbaru!",
          subtitle:
            site.promoBannerSubtitle ||
            "Pesan bareng teman sejurusan, lebih hemat ongkir, praktis, dan terpercaya.",
          cta: site.promoBannerCta || "Lihat Open PO",
          href: site.promoBannerHref || "/open-po",
          imageUrl: site.promoBannerImageUrl || "",
          theme: "default",
        },
        {
          id: "promo-linusku",
          enabled: true,
          badge: "LINUSKU Live",
          title: "Pantau Bus Kampus Real-Time",
          subtitle: "Cek posisi armada, rute koridor, dan halte terdekat di sekitar USU.",
          cta: "Buka Peta",
          href: "/linusku",
          imageUrl: "",
          theme: "default",
        },
        {
          id: "promo-wtb",
          enabled: true,
          badge: "Titip Cari",
          title: "Belum Ketemu Barangnya? Buat WTB!",
          subtitle:
            "Pasang permintaan barang beserta budget, biar penjual kampus yang hubungi kamu.",
          cta: "Buat WTB",
          href: "/dicari",
          imageUrl: "",
          theme: "default",
        },
      ];
      setPromoSlides(fallbackSlides.filter((slide) => slide.enabled));
      setSlideIdx(0);
    } catch {
      setPromoError(true);
    } finally {
      setPromoLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPromoSlides();
  }, [loadPromoSlides]);

  const loadListings = useCallback(
    async (opts?: { isRefresh?: boolean; pageToLoad?: number }) => {
      const targetPage = opts?.pageToLoad && opts.pageToLoad > 1 ? opts.pageToLoad : 1;
      if (targetPage > 1) setLoadingMore(true);
      else if (opts?.isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: "36",
          sort: "bumped",
          type: "barang,poster",
        });

        if (user.loggedIn) {
          const [profileResponse, campusResponse] = await Promise.all([
            apiFetch<{ ok?: boolean; profil?: FypProfile }>("/api/profil"),
            apiFetch<{ campuses?: CampusOption[] }>("/api/kampus"),
          ]);
          const profile = profileResponse?.profil;
          const campuses = campusResponse?.campuses;
          if (!profileResponse?.ok || !profile || !Array.isArray(campuses)) {
            throw new Error("Preferensi feed belum dapat dimuat. Coba lagi.");
          }

          const scope = profile.fyp_scope === "all" ? "province" : profile.fyp_scope || "campus";
          if (scope === "campus") {
            const verified = profile.affiliation_status === "verified_student"
              || profile.student_verified === true;
            const selectedUniversity = verified
              ? profile.verified_university_id
              : profile.home_university_id
                || campuses.find((campus) => campus.shortName === profile.campus)?.id;
            if (!selectedUniversity) {
              throw new Error("Pilih kampus acuan di profil untuk memuat feed.");
            }
            params.set("university_id", selectedUniversity);
            setScopeMessage("Feed difokuskan pada kampus utama.");
          } else if (scope === "custom") {
            const provinceId = profile.marketplace_province_id;
            const inProvince = campuses.filter(
              (campus) => campus.provinceId === provinceId
            );
            const selectedUniversities = (profile.fyp_universities || [])
              .map((value) => inProvince.find(
                (campus) => campus.id.toLowerCase() === value.toLowerCase()
                  || campus.shortName.toLowerCase() === value.toLowerCase()
              )?.id)
              .filter((id): id is string => Boolean(id));
            if (selectedUniversities.length === 0) {
              setListings([]);
              setScopeMessage("Pilih minimal satu kampus FYP dari profil akun.");
              return;
            }
            selectedUniversities.forEach((id) => params.append("universities", id));
            setScopeMessage("Feed menampilkan kampus pilihan di wilayah akun.");
          } else {
            setScopeMessage("Feed menampilkan listing dari provinsi kampus akun.");
          }
        } else {
          setScopeMessage("");
        }

        const res = await apiFetch<{ listings: ListingItem[]; hasMore?: boolean }>(
          `/api/listings/browse?${params.toString()}`
        );
        const incoming = Array.isArray(res?.listings) ? res.listings : [];
        setPage(targetPage);
        setHasMore(Boolean(res?.hasMore));
        if (targetPage === 1) {
          setListings(incoming);
        } else {
          setListings((prev) => {
            const seen = new Set(prev.map((item) => item.id));
            const next = [...prev];
            for (const item of incoming) {
              if (item?.id && !seen.has(item.id)) {
                seen.add(item.id);
                next.push(item);
              }
            }
            return next;
          });
          setVisibleCount((count) => count + incoming.length);
        }
      } catch (err: any) {
        setError(err?.message || "Gagal memuat produk.");
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [user.loggedIn]
  );

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        void loadListings();
      }, 250);
      return () => clearTimeout(timer);
    }, [loadListings])
  );

  const campusOptions = useMemo(
    () =>
      Array.from(
        new Set(
          listings
            .map((item) => item.campus)
            .filter((campus): campus is string => Boolean(campus))
        )
    ),
    [listings]
  );
  const filteredListings = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = listings.filter((item) => {
      if (q) {
        const haystack = `${item.title || ""} ${item.description || ""} ${item.category || ""} ${item.area || ""} ${item.seller_name || ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (selectedCat !== "Semua") {
        const itemCategory = String(item.category || "").toLowerCase();
        const itemTitle = String(item.title || "").toLowerCase();
        const matches = CATEGORY_MATCHES[selectedCat];
        if (matches) {
          if (!matches.some((match) => itemCategory.includes(match) || itemTitle.includes(match))) {
            return false;
          }
        } else if (!itemCategory.includes(selectedCat.toLowerCase())) {
          return false;
        }
      }

      if (selectedCampus !== "Semua" && item.campus !== selectedCampus) return false;
      if (condNew && !condUsed && !isNewCondition(item.condition)) return false;
      if (condUsed && !condNew && isNewCondition(item.condition)) return false;
      return true;
    });

    switch (currentSort.key) {
      case "newest":
        return filtered.sort(
          (a, b) =>
            new Date(b.created_at || 0).getTime() -
            new Date(a.created_at || 0).getTime()
        );
      case "views":
        return filtered.sort(
          (a, b) => Number(b.views || 0) - Number(a.views || 0)
        );
      case "price_asc":
        return filtered.sort(
          (a, b) => Number(a.price || 0) - Number(b.price || 0)
        );
      case "price_desc":
        return filtered.sort(
          (a, b) => Number(b.price || 0) - Number(a.price || 0)
        );
      default:
        return filtered;
    }
  }, [
    listings,
    query,
    selectedCat,
    selectedCampus,
    condNew,
    condUsed,
    currentSort.key,
  ]);
  const displayedListings = filteredListings.slice(0, visibleCount);

  const resetFilters = () => {
    setQuery("");
    setSelectedCat("Semua");
    setSelectedCampus("Semua");
    setCondNew(false);
    setCondUsed(false);
  };

  const openProduct = (item: ListingItem) => {
    const slug = item.slug || item.listing_code || item.id;
    router.push({
      pathname: "/produk/[slug]",
      params: { slug, payload: JSON.stringify(item) },
    });
  };

  const handleToggleFav = async (item: ListingItem) => {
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
    const map: Record<string, boolean> = {};
    next.forEach((x) => {
      map[x.id] = true;
    });
    setFavIds(map);
  };

  const handleAddCart = async (item: ListingItem) => {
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
  };

  const handleWaClick = async (item: ListingItem) => {
    try {
      await openListingWhatsApp(item.id);
    } catch (err: any) {
      Alert.alert(
        "WhatsApp belum bisa dibuka",
        err?.message || "Coba lagi atau buka detail produk untuk mencari cara menghubungi penjual."
      );
    }
  };

  const safeSlideIdx = promoSlides.length > 0 ? slideIdx % promoSlides.length : 0;
  const currentSlide = promoSlides[safeSlideIdx] || null;

  const openPromoSlide = useCallback(async (href: string) => {
    try {
      const internalPath = href.startsWith("/") && !href.startsWith("//");
      const externalWebLink = /^https?:\/\//i.test(href);
      if (!internalPath && !externalWebLink) {
        throw new Error("Invalid promo URL");
      }

      const base = new URL(BASE_URL);
      const destination = new URL(href, base);
      if (!["https:", "http:"].includes(destination.protocol)) {
        throw new Error("Invalid promo protocol");
      }
      if (internalPath && destination.origin !== base.origin) {
        throw new Error("Invalid internal promo URL");
      }

      if (destination.origin === base.origin && !destination.search && !destination.hash) {
        const nativeRoute = Object.entries(NATIVE_PROMO_ROUTES).find(
          ([path]) => path === destination.pathname
        )?.[1];
        if (nativeRoute) {
          router.push(nativeRoute);
          return;
        }
      }

      await Linking.openURL(destination.toString());
    } catch {
      Alert.alert(
        "Tautan promo tidak bisa dibuka",
        "Coba lagi atau buka halaman Kampus Kita melalui browser."
      );
    }
  }, [router]);

  const listHeader = useMemo(
    () => (
      <View style={styles.topSection}>
        <View style={styles.welcomeRow}>
          <View style={styles.welcomeMark}>
            <Ionicons name="school-outline" size={21} color={THEME.emerald} />
          </View>
          <View style={styles.welcomeCopy}>
            <Text style={styles.welcomeTitle} numberOfLines={1}>
              Halo, {user.name?.trim().split(/\s+/)[0] || "Mahasiswa"}! 👋
            </Text>
            <Text style={styles.welcomeSubtitle} numberOfLines={1}>
              Temukan kebutuhan kuliah dari teman kampus.
            </Text>
          </View>
          <View style={styles.campusBadge}>
            <Ionicons name="location" size={12} color={THEME.emerald} />
            <Text style={styles.campusBadgeText} numberOfLines={1}>
              {user.profile?.campus || "USU"}
            </Text>
          </View>
        </View>

        {/* Search and primary actions */}
        <View style={styles.searchRow}>
          <View style={styles.searchPill}>
            <Ionicons name="search" size={16} color={THEME.textSubtle} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Cari barang di Kampus Kita..."
              placeholderTextColor={THEME.textSubtle}
              style={styles.searchInput}
              accessibilityLabel="Cari barang di Kampus Kita"
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable
                onPress={() => setQuery("")}
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel="Hapus pencarian"
              >
                <Ionicons name="close-circle" size={16} color={THEME.textSubtle} />
              </Pressable>
            )}
          </View>
        </View>
        <View style={styles.quickActions}>
          <Pressable
            style={[styles.quickAction, styles.quickActionPrimary]}
            onPress={() => router.push("/jual")}
            accessibilityRole="button"
            accessibilityLabel="Pasang iklan jual barang"
          >
            <View style={styles.quickActionIconPrimary}>
              <Ionicons name="add" size={21} color="#D4F56A" />
            </View>
            <View style={styles.quickActionCopy}>
              <Text style={styles.quickActionTitlePrimary}>Jual Barang</Text>
              <Text style={styles.quickActionSubPrimary}>Pasang iklan cepat</Text>
            </View>
            <Ionicons name="arrow-forward" size={15} color="#D4F56A" />
          </Pressable>
          <Pressable
            style={[styles.quickAction, styles.quickActionSecondary]}
            onPress={() => router.push("/dicari")}
            accessibilityRole="button"
            accessibilityLabel="Buat permintaan barang dicari"
          >
            <View style={styles.quickActionIconSecondary}>
              <Ionicons name="search" size={17} color={THEME.emerald} />
            </View>
            <View style={styles.quickActionCopy}>
              <Text style={styles.quickActionTitleSecondary}>Buat WTB</Text>
              <Text style={styles.quickActionSubSecondary}>Cari barang incaran</Text>
            </View>
            <Ionicons name="arrow-forward" size={15} color={THEME.emerald} />
          </Pressable>
        </View>
        {scopeMessage ? (
          <Text style={styles.scopeNotice} accessibilityLiveRegion="polite">
            {scopeMessage}
          </Text>
        ) : null}

        {/* 2. Promo Banner Carousel */}
        {promoLoading ? (
          <View style={[styles.promoCard, styles.promoStatus]}>
            <ActivityIndicator size="small" color={THEME.emerald} />
            <Text style={styles.promoSub}>Memuat promo...</Text>
          </View>
        ) : promoError ? (
          <View style={[styles.promoCard, styles.promoStatus]}>
            <Text style={styles.promoSub}>Promo gagal dimuat.</Text>
            <Pressable
              onPress={() => void loadPromoSlides()}
              style={styles.promoRetry}
              accessibilityRole="button"
            >
              <Text style={styles.promoRetryText}>Coba lagi</Text>
            </Pressable>
          </View>
        ) : currentSlide ? (
          <View style={styles.promoCardWrap}>
            <Pressable
              style={[
                styles.promoCard,
                promoSlides.length > 1 &&
                  !currentSlide.imageUrl &&
                  styles.promoCardWithDots,
                currentSlide.theme === "emerald" && styles.promoCardEmerald,
                currentSlide.theme === "dark" && styles.promoCardDark,
                currentSlide.theme === "amber" && styles.promoCardAmber,
                Boolean(currentSlide.imageUrl) && styles.promoCardImage,
              ]}
              onPress={() => void openPromoSlide(currentSlide.href)}
              accessibilityRole="link"
              accessibilityLabel={currentSlide.title}
            >
              {currentSlide.imageUrl ? (
                <Image
                  source={{ uri: resolveImageUrl(currentSlide.imageUrl) || undefined }}
                  style={styles.promoImage}
                  contentFit="cover"
                  transition={150}
                />
              ) : (
                <>
                  {currentSlide.badge ? (
                    <View style={styles.promoBadge}>
                      <Text style={styles.promoBadgeText} numberOfLines={1}>
                        {currentSlide.badge}
                      </Text>
                    </View>
                  ) : null}
                  <Text
                    style={[
                      styles.promoTitle,
                      (currentSlide.theme === "emerald" || currentSlide.theme === "dark") &&
                        styles.promoTitleLight,
                      currentSlide.theme === "amber" && styles.promoTitleAmber,
                    ]}
                    numberOfLines={1}
                  >
                    {currentSlide.title}
                  </Text>
                  {currentSlide.subtitle ? (
                    <Text
                      style={[
                        styles.promoSub,
                        (currentSlide.theme === "emerald" || currentSlide.theme === "dark") &&
                          styles.promoSubLight,
                        currentSlide.theme === "amber" && styles.promoSubAmber,
                      ]}
                      numberOfLines={1}
                    >
                      {currentSlide.subtitle}
                    </Text>
                  ) : null}
                </>
              )}
            </Pressable>
            {promoSlides.length > 1 && (
              <Pressable
                onPress={() => setIsSlidePaused((paused) => !paused)}
                disabled={prefersReducedMotion}
                style={({ pressed }) => [
                  styles.promoPause,
                  pressed && styles.promoPausePressed,
                  prefersReducedMotion && styles.promoPauseDisabled,
                ]}
                accessibilityRole="button"
                accessibilityLabel={
                  prefersReducedMotion
                    ? "Putar otomatis dinonaktifkan sesuai preferensi gerakan"
                    : isSlidePaused
                      ? "Lanjutkan putar promo otomatis"
                      : "Jeda putar promo otomatis"
                }
                accessibilityState={{
                  disabled: prefersReducedMotion,
                  checked: isSlidePaused,
                }}
              >
                <Ionicons
                  name={prefersReducedMotion ? "pause" : isSlidePaused ? "play" : "pause"}
                  size={13}
                  color={THEME.textInk}
                />
                <Text style={styles.promoPauseText}>
                  {prefersReducedMotion ? "Gerak mati" : isSlidePaused ? "Putar" : "Jeda"}
                </Text>
              </Pressable>
            )}
            {promoSlides.length > 1 && (
              <View
                style={[
                  styles.dotsRow,
                  (currentSlide.imageUrl ||
                    currentSlide.theme === "emerald" ||
                    currentSlide.theme === "dark") &&
                    styles.dotsRowOnDark,
                ]}
              >
                {promoSlides.map((slide, idx) => (
                  <Pressable
                    key={slide.id}
                    onPress={() => setSlideIdx(idx)}
                    accessibilityRole="button"
                    accessibilityLabel={`Slide ${idx + 1}: ${slide.title}`}
                    accessibilityState={{ selected: idx === safeSlideIdx }}
                    style={styles.dotPressable}
                    hitSlop={10}
                  >
                    <View
                      style={[
                        styles.dot,
                        idx === safeSlideIdx
                          ? (currentSlide.imageUrl ||
                              currentSlide.theme === "emerald" ||
                              currentSlide.theme === "dark")
                            ? styles.dotActiveOnDark
                            : styles.dotActive
                          : (currentSlide.imageUrl ||
                              currentSlide.theme === "emerald" ||
                              currentSlide.theme === "dark")
                            ? styles.dotInactiveOnDark
                            : styles.dotInactive,
                      ]}
                    />
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        ) : null}

        {(!user.loggedIn || !user.profile?.campus || !user.wa) && (
          <Pressable
            style={styles.checklistCard}
            onPress={() => router.push("/akun")}
            accessibilityRole="button"
            accessibilityLabel="Checklist 1-Menit: Lengkapi Kampus dan WhatsApp"
          >
            <View style={styles.checklistIcon}>
              <Ionicons name="checkmark-circle" size={20} color={THEME.emerald} />
            </View>
            <View style={styles.checklistCopy}>
              <Text style={styles.checklistTitle} numberOfLines={1}>
                Checklist 1-Menit: Lengkapi Kampus &amp; WA
              </Text>
              <Text style={styles.checklistSub} numberOfLines={1}>
                Aktifkan verifikasi COD dan Open PO agar transaksi lebih cepat.
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={16} color={THEME.emeraldHover} />
          </Pressable>
        )}

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Produk terbaru</Text>
            <Text style={styles.sectionSubtitle}>Pilihan mahasiswa di sekitar kampus</Text>
          </View>
          <Pressable
            onPress={() => router.push("/(tabs)/jelajahi")}
            style={styles.seeAllButton}
            accessibilityRole="button"
          >
            <Text style={styles.seeAllText}>Jelajahi</Text>
            <Ionicons name="arrow-forward" size={14} color={THEME.emerald} />
          </Pressable>
        </View>

        {/* Category pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.catScrollWrap}
          contentContainerStyle={styles.catScroll}
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCat === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setSelectedCat(cat)}
                style={[styles.catTab, active && styles.catTabActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.catTabText, active && styles.catTabTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 4. Compact Sort & 2/3 Column Switcher Bar */}
        <View style={styles.toolbar}>
          <View style={styles.toolbarLeft}>
            <Pressable
              style={styles.filterPill}
              onPress={() => setShowFilter((visible) => !visible)}
              accessibilityRole="button"
              accessibilityState={{ expanded: showFilter }}
            >
              <Ionicons name="options-outline" size={14} color={THEME.emerald} />
              <Text style={styles.filterPillText}>Filter</Text>
            </Pressable>
            <Pressable
              style={styles.filterPill}
              onPress={() => setSortIdx((i) => (i + 1) % SORT_OPTIONS.length)}
              accessibilityRole="button"
              accessibilityLabel={`Urutkan produk: ${currentSort.label}`}
            >
              <Ionicons name="swap-vertical" size={14} color={THEME.emerald} />
              <Text style={styles.filterPillText}>{currentSort.label}</Text>
            </Pressable>
          </View>

          <View style={styles.colsSwitch}>
            <Pressable
              onPress={() => setCols(2)}
              style={[styles.colBtn, cols === 2 && styles.colBtnActive]}
              accessibilityRole="button"
              accessibilityLabel="Tampilan 2 kolom"
              accessibilityState={{ selected: cols === 2 }}
            >
              <Ionicons
                name="grid-outline"
                size={15}
                color={cols === 2 ? THEME.textInverse : THEME.textSubtle}
              />
            </Pressable>
            <Pressable
              onPress={() => setCols(3)}
              style={[styles.colBtn, cols === 3 && styles.colBtnActive]}
              accessibilityRole="button"
              accessibilityLabel="Tampilan 3 kolom"
              accessibilityState={{ selected: cols === 3 }}
            >
              <Ionicons
                name="apps-outline"
                size={15}
                color={cols === 3 ? THEME.textInverse : THEME.textSubtle}
              />
            </Pressable>
          </View>
        </View>

        {showFilter && (
          <View style={styles.filterPanel}>
            <View style={styles.filterPanelHeader}>
              <Text style={styles.filterPanelTitle}>Filter Kampus & Kondisi</Text>
              <Pressable onPress={resetFilters} style={styles.resetButton}>
                <Text style={styles.resetButtonText}>Reset</Text>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.campusOptions}
            >
              {["Semua", ...campusOptions].map((campus) => {
                const active = selectedCampus === campus;
                return (
                  <Pressable
                    key={campus}
                    onPress={() => setSelectedCampus(campus)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {campus === "Semua" ? "Semua Kampus" : campus}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.conditionOptions}>
              <Pressable
                onPress={() => setCondNew((selected) => !selected)}
                style={[styles.filterChip, condNew && styles.filterChipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: condNew }}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    condNew && styles.filterChipTextActive,
                  ]}
                >
                  Baru
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setCondUsed((selected) => !selected)}
                style={[styles.filterChip, condUsed && styles.filterChipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: condUsed }}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    condUsed && styles.filterChipTextActive,
                  ]}
                >
                  Preloved
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    ),
    [
      query,
      selectedCat,
      currentSlide,
      safeSlideIdx,
      promoSlides,
      promoLoading,
      promoError,
      isSlidePaused,
      prefersReducedMotion,
      loadPromoSlides,
      openPromoSlide,
      currentSort.label,
      cols,
      router,
      showFilter,
      campusOptions,
      selectedCampus,
      scopeMessage,
      condNew,
      condUsed,
    ]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <TopNavbar title="Jual Beli" />

      {loading && !refreshing && listings.length === 0 ? (
        <View style={styles.container}>
          {listHeader}
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={THEME.emerald} />
            <Text style={styles.mutedText}>Memuat katalog kampus...</Text>
          </View>
        </View>
      ) : error ? (
        <View style={styles.container}>
          {listHeader}
          <View style={styles.centerBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.retryBtn} onPress={() => loadListings()}>
              <Text style={styles.retryBtnText}>Coba Lagi</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <FlatList
          key={`grid-${cols}`}
          data={displayedListings}
          keyExtractor={(item) => item.id}
          numColumns={cols}
          ListHeaderComponent={listHeader}
          columnWrapperStyle={cols === 3 ? styles.colWrap3 : styles.colWrap2}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadListings({ isRefresh: true })}
              tintColor={THEME.emerald}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="cube-outline" size={32} color={THEME.textSubtle} />
              <Text style={styles.emptyTitle}>Belum ada produk yang cocok</Text>
              <Pressable onPress={resetFilters} style={styles.resetResultsButton}>
                <Text style={styles.resetButtonText}>Reset Pencarian</Text>
              </Pressable>
            </View>
          }
          ListFooterComponent={
            filteredListings.length > visibleCount || hasMore ? (
              <Pressable
                onPress={() => {
                  if (filteredListings.length > visibleCount) {
                    setVisibleCount((count) => count + 16);
                  } else if (hasMore && !loadingMore) {
                    void loadListings({ pageToLoad: page + 1 });
                  }
                }}
                disabled={loadingMore}
                style={styles.loadMoreButton}
              >
                <Text style={styles.loadMoreText}>
                  {loadingMore ? "Memuat produk lainnya..." : "Muat Lebih Banyak"}
                </Text>
              </Pressable>
            ) : null
          }
          renderItem={({ item }) => {
            const thumb = resolveImageUrl(item.image_url || item.images?.[0]);
            const isNew = isNewCondition(item.condition);
            const isFav = Boolean(favIds[item.id]);
            const threeCol = cols === 3;

            return (
              <Pressable
                style={[styles.card, threeCol && styles.cardThree]}
                onPress={() => openProduct(item)}
              >
                <View style={styles.cardImageWrap}>
                  {thumb ? (
                    <Image
                      source={{ uri: thumb }}
                      style={styles.cardImage}
                      contentFit="cover"
                      transition={150}
                    />
                  ) : (
                    <View style={styles.placeholderImage}>
                      <Ionicons name="image-outline" size={24} color={THEME.textSubtle} />
                    </View>
                  )}

                  <View
                    style={[
                      styles.condBadge,
                      isNew ? styles.condNew : styles.condUsed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.condText,
                        isNew ? styles.condTextNew : styles.condTextUsed,
                      ]}
                    >
                      {isNew ? "Baru" : "Preloved"}
                    </Text>
                  </View>

                  <View style={styles.cardActionOverlay}>
                    {!threeCol && (
                      <Pressable
                        style={styles.overlayButton}
                        onPress={() => handleToggleFav(item)}
                        accessibilityRole="button"
                        accessibilityLabel={isFav ? "Hapus dari favorit" : "Tambah ke favorit"}
                      >
                        <View style={styles.overlayCircleBtn}>
                          <Ionicons
                            name={isFav ? "heart" : "heart-outline"}
                            size={13}
                            color={isFav ? THEME.rose600 : THEME.textInk}
                          />
                        </View>
                      </Pressable>
                    )}
                    <Pressable
                      style={styles.overlayButton}
                      onPress={() => handleAddCart(item)}
                      accessibilityRole="button"
                      accessibilityLabel="Tambah ke keranjang"
                    >
                      <View style={styles.overlayCircleBtn}>
                        <Ionicons name="cart-outline" size={13} color={THEME.textInk} />
                      </View>
                    </Pressable>
                  </View>
                </View>

                <View style={[styles.cardBody, threeCol && { padding: 6 }]}>
                  <Text
                    style={[styles.cardTitle, threeCol && { fontSize: 10.5 }]}
                    numberOfLines={threeCol ? 1 : 2}
                  >
                    {item.title}
                  </Text>
                  <Text style={[styles.cardPrice, threeCol && { fontSize: 11.5 }]}>
                    {formatRupiah(item.price)}
                  </Text>
                  {!threeCol && (
                    <View style={styles.cardMetaRow}>
                      <Text style={styles.cardSeller} numberOfLines={1}>
                        {item.seller_name || "Mahasiswa"}
                      </Text>
                      <Text style={styles.cardMeta} numberOfLines={1}>
                        {item.area || item.campus || "Kampus"}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={[styles.cardFooter, threeCol && { padding: 4, gap: 4 }]}>
                  <Pressable
                    style={styles.detailPill}
                    onPress={() => openProduct(item)}
                  >
                    <Text style={[styles.detailPillText, threeCol && { fontSize: 9.5 }]}>
                      Detail
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.waPill}
                    onPress={() => handleWaClick(item)}
                    accessibilityRole="button"
                    accessibilityLabel="Hubungi penjual lewat WhatsApp"
                  >
                    <Ionicons
                      name="logo-whatsapp"
                      size={threeCol ? 10 : 12}
                      color={THEME.textInverse}
                    />
                    <Text style={[styles.waPillText, threeCol && { fontSize: 9.5 }]}>
                      WA
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4FAF5",
  },
  container: {
    flex: 1,
    backgroundColor: "#F4FAF5",
  },
  navbar: {
    height: 52,
    paddingHorizontal: 14,
    backgroundColor: THEME.bgCanvas,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  navLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: THEME.textInk,
    letterSpacing: -0.3,
  },
  navRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  navIconBtn: {
    width: 38,
    height: 38,
    borderRadius: THEME.radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  topSection: {
    gap: 14,
    paddingTop: 12,
    paddingBottom: 12,
  },
  welcomeRow: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 2,
  },
  welcomeMark: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DCFCE7",
  },
  welcomeCopy: {
    flex: 1,
    gap: 3,
  },
  welcomeTitle: {
    color: THEME.emeraldForest,
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.35,
  },
  welcomeSubtitle: {
    color: THEME.textSubtle,
    fontSize: 11,
  },
  campusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    maxWidth: 86,
    paddingHorizontal: 9,
    minHeight: 30,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: "#D6EBDD",
    backgroundColor: "#FFFFFF",
  },
  campusBadgeText: {
    color: THEME.emerald,
    fontSize: 10,
    fontWeight: "700",
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  sectionTitle: {
    color: THEME.textInk,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  sectionSubtitle: {
    color: THEME.textSubtle,
    fontSize: 11,
    marginTop: 2,
  },
  seeAllButton: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: THEME.radius.pill,
    backgroundColor: "#E8F5EA",
  },
  seeAllText: {
    color: THEME.emerald,
    fontSize: 11,
    fontWeight: "700",
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  scopeNotice: {
    color: THEME.textSubtle,
    fontSize: 11,
    lineHeight: 16,
    paddingHorizontal: 2,
  },
  searchPill: {
    flex: 1,
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: 16,
    paddingHorizontal: 12,
    gap: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: THEME.textInk,
  },
  quickActions: {
    flexDirection: "row",
    gap: 10,
  },
  quickAction: {
    flex: 1,
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: 18,
  },
  quickActionPrimary: {
    backgroundColor: THEME.emeraldForest,
    borderWidth: 1,
    borderColor: THEME.emeraldForest,
  },
  quickActionSecondary: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2EDE4",
  },
  quickActionIconPrimary: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  quickActionIconSecondary: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E6F6EA",
  },
  quickActionCopy: { flex: 1, gap: 3 },
  quickActionTitlePrimary: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  quickActionSubPrimary: { color: "rgba(255,255,255,0.78)", fontSize: 9 },
  quickActionTitleSecondary: { color: THEME.textInk, fontSize: 11, fontWeight: "800" },
  quickActionSubSecondary: { color: THEME.textSubtle, fontSize: 9 },
  promoCard: {
    backgroundColor: "#EAF8EE",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#CDEBD6",
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 5,
    overflow: "hidden",
  },
  promoCardWrap: {
    position: "relative",
  },
  promoCardWithDots: {
    paddingBottom: 52,
  },
  promoStatus: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  promoCardEmerald: {
    backgroundColor: "#0a2e1f",
    borderColor: "#065f46",
  },
  promoCardDark: {
    backgroundColor: "#0f172a",
    borderColor: "#334155",
  },
  promoCardAmber: {
    backgroundColor: "#fffbeb",
    borderColor: "#fde68a",
  },
  promoCardImage: {
    height: 112,
    minHeight: 112,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  promoImage: {
    width: "100%",
    height: "100%",
  },
  promoTitleLight: {
    color: THEME.textInverse,
  },
  promoTitleAmber: {
    color: "#451a03",
  },
  promoSubLight: {
    color: "rgba(255,255,255,0.8)",
  },
  promoSubAmber: {
    color: "#78350f",
  },
  promoRetry: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgSurface2,
  },
  promoRetryText: {
    color: THEME.emerald,
    fontSize: 11,
    fontWeight: "600",
  },
  promoPause: {
    position: "absolute",
    top: 7,
    right: 7,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 9,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: "rgba(255,255,255,0.96)",
  },
  promoPausePressed: {
    opacity: 0.75,
  },
  promoPauseDisabled: {
    opacity: 0.72,
  },
  promoPauseText: {
    color: THEME.textInk,
    fontSize: 10,
    fontWeight: "600",
  },
  promoBadge: {
    backgroundColor: THEME.emerald,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: THEME.radius.pill,
    alignSelf: "flex-start",
    marginBottom: 2,
    maxWidth: "70%",
  },
  promoBadgeText: {
    color: THEME.textInverse,
    fontSize: 9.5,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  promoTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: THEME.textInk,
  },
  promoSub: {
    fontSize: 11,
    color: THEME.textSubtle,
    paddingRight: 0,
  },
  dotsRow: {
    position: "absolute",
    right: 12,
    bottom: 12,
    flexDirection: "row",
    gap: 4,
  },
  dotsRowOnDark: {
    paddingHorizontal: 5,
    borderRadius: THEME.radius.pill,
    backgroundColor: "rgba(0,0,0,0.38)",
  },
  dotPressable: {
    minWidth: 24,
    minHeight: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    height: 5,
    borderRadius: THEME.radius.pill,
  },
  dotActive: {
    width: 16,
    backgroundColor: THEME.emerald,
  },
  dotInactive: {
    width: 5,
    backgroundColor: THEME.borderStrong,
  },
  dotActiveOnDark: {
    width: 16,
    backgroundColor: THEME.textInverse,
  },
  dotInactiveOnDark: {
    width: 5,
    backgroundColor: "rgba(255,255,255,0.65)",
  },
  catScrollWrap: {
    flexGrow: 0,
  },
  catScroll: {
    gap: 8,
    paddingRight: 10,
  },
  catTab: {
    minHeight: 38,
    justifyContent: "center",
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: "#DDE9DF",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 15,
  },
  catTabActive: {
    borderColor: THEME.emerald,
    backgroundColor: THEME.emerald,
  },
  catTabText: {
    fontSize: 12,
    fontWeight: "500",
    color: THEME.textSubtle,
  },
  catTabTextActive: {
    color: THEME.textInverse,
    fontWeight: "700",
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 2,
  },
  toolbarLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  filterPill: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgSurface1,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
  },
  filterPillText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: THEME.textInk,
  },
  colsSwitch: {
    flexDirection: "row",
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 2,
    gap: 2,
  },
  colBtn: {
    width: 44,
    height: 44,
    borderRadius: THEME.radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  colBtnActive: {
    backgroundColor: THEME.textInk,
  },
  listContent: {
    backgroundColor: "#F4FAF5",
    width: "100%",
    maxWidth: 512,
    alignSelf: "center",
    paddingHorizontal: 10,
    paddingBottom: 105,
    flexGrow: 1,
  },
  colWrap2: {
    gap: 10,
    marginBottom: 10,
  },
  colWrap3: {
    gap: 6,
    marginBottom: 6,
  },
  card: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5EEE7",
    overflow: "hidden",
    shadowColor: "#174A2D",
    shadowOpacity: 0.055,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardThree: {
    borderRadius: 12,
  },
  cardImageWrap: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: THEME.bgSurface2,
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  placeholderImage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  condBadge: {
    position: "absolute",
    top: 7,
    left: 7,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: THEME.radius.pill,
  },
  condNew: {
    backgroundColor: "rgba(29,29,31,0.85)",
  },
  condUsed: {
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  condText: {
    fontSize: 9.5,
    fontWeight: "600",
  },
  condTextNew: {
    color: THEME.textInverse,
  },
  condTextUsed: {
    color: THEME.textInk,
  },
  cardActionOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 0,
  },
  overlayButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  overlayCircleBtn: {
    width: 24,
    height: 24,
    borderRadius: THEME.radius.pill,
    backgroundColor: "rgba(255,255,255,0.95)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 6,
    gap: 3,
  },
  cardTitle: {
    fontSize: 11.5,
    fontWeight: "500",
    color: THEME.textInk,
    lineHeight: 16,
  },
  cardPrice: {
    fontSize: 13.5,
    fontWeight: "800",
    color: THEME.textInk,
  },
  cardMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    marginTop: 2,
  },
  cardSeller: {
    fontSize: 10,
    color: THEME.textSubtle,
    flex: 1,
  },
  cardMeta: {
    fontSize: 10,
    color: THEME.textSubtle,
    maxWidth: 68,
    textAlign: "right",
  },
  cardFooter: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: THEME.borderHairline,
  },
  detailPill: {
    flex: 1,
    minHeight: 44,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgSurface2,
    alignItems: "center",
    justifyContent: "center",
  },
  detailPillText: {
    fontSize: 10.5,
    fontWeight: "600",
    color: THEME.textInk,
  },
  waPill: {
    flex: 1,
    minHeight: 44,
    borderRadius: THEME.radius.pill,
    backgroundColor: "#15803d",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  waPillText: {
    fontSize: 10.5,
    fontWeight: "600",
    color: THEME.textInverse,
  },
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  emptyBox: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 24,
    alignItems: "center",
    gap: 8,
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: THEME.textInk,
  },
  resetResultsButton: {
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  resetButtonText: {
    color: THEME.emerald,
    fontSize: 11,
    fontWeight: "600",
  },
  loadMoreButton: {
    minHeight: 44,
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  loadMoreText: {
    color: THEME.emerald,
    fontSize: 11,
    fontWeight: "600",
  },
  filterPanel: {
    gap: 8,
    padding: 12,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  filterPanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  filterPanelTitle: {
    color: THEME.emerald,
    fontSize: 11,
    fontWeight: "700",
  },
  resetButton: {
    minHeight: 44,
    minWidth: 44,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  campusOptions: {
    gap: 6,
  },
  conditionOptions: {
    flexDirection: "row",
    gap: 6,
  },
  filterChip: {
    minHeight: 44,
    maxWidth: 220,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface2,
  },
  filterChipActive: {
    borderColor: THEME.textInk,
    backgroundColor: THEME.textInk,
  },
  filterChipText: {
    color: THEME.textInk,
    fontSize: 11,
    fontWeight: "600",
  },
  filterChipTextActive: {
    color: THEME.textInverse,
  },
  mutedText: {
    color: THEME.textSubtle,
    fontSize: 13,
  },
  errorText: {
    color: THEME.rose600,
    fontSize: 13,
    textAlign: "center",
  },
  retryBtn: {
    backgroundColor: THEME.emerald,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: THEME.radius.pill,
  },
  retryBtnText: {
    color: THEME.textInverse,
    fontWeight: "700",
    fontSize: 13,
  },
  checklistCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: THEME.emeraldSoft,
    borderRadius: THEME.radius.lg,
    borderWidth: 1,
    borderColor: THEME.emeraldLight,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  checklistIcon: {
    width: 28,
    height: 28,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgCanvas,
    alignItems: "center",
    justifyContent: "center",
  },
  checklistCopy: {
    flex: 1,
    gap: 1,
  },
  checklistTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: THEME.emeraldHover,
  },
  checklistSub: {
    fontSize: 10.5,
    color: THEME.emerald,
  },
});
