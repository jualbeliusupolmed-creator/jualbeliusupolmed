import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch, resolveImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getCart, getFavorites } from "@/lib/storage";
import { THEME, formatRupiah } from "@/theme";

interface TopNavbarProps {
  title: string;
  subtitle?: string;
}

interface QuickSearchResponse {
  listings: Array<{
    id: string;
    listing_code?: string | null;
    title: string;
    price: number;
    campus?: string;
    image_url?: string;
  }>;
  openPo: Array<{
    id: string;
    title: string;
    price_idr: number;
    campus?: string;
    product_name?: string;
  }>;
  mading: Array<{
    id: string;
    title: string;
    type?: string;
    faculty?: string;
  }>;
}

interface InboxRoom {
  id: string;
  user1_alias?: string;
  user2_alias?: string;
  updated_at?: string;
  listings?: { title?: string } | null;
}

interface PoOrder {
  id: string;
  buyer_name?: string;
  quantity?: number;
  total_idr?: number;
  status?: string;
  batch?: { title?: string; product?: { name?: string } } | null;
}

const POPULAR_QUERIES = ["Kalkulus", "Laptop", "Sepatu", "Danus", "Jasa"];

export function TopNavbar({ title, subtitle }: TopNavbarProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [favCount, setFavCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);

  // Quick search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searching, setSearching] = useState(false);
  const [quickResults, setQuickResults] = useState<QuickSearchResponse>({
    listings: [],
    openPo: [],
    mading: [],
  });

  // Notifications modal state
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const [inboxRooms, setInboxRooms] = useState<InboxRoom[]>([]);
  const [poOrders, setPoOrders] = useState<PoOrder[]>([]);
  const [notifCount, setNotifCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getFavorites(), getCart()])
        .then(([favs, cart]) => {
          if (!active) return;
          setFavCount(favs.length);
          setCartCount(cart.reduce((sum, item) => sum + Number(item.qty || 1), 0));
        })
        .catch(() => {});

      if (user.loggedIn) {
        Promise.allSettled([
          apiFetch<{ rooms?: InboxRoom[] }>("/api/chat/marketplace/inbox"),
          apiFetch<{ incoming?: PoOrder[]; outgoing?: PoOrder[] }>("/api/open-po/mine"),
        ]).then(([inboxRes, poRes]) => {
          if (!active) return;
          const rooms = inboxRes.status === "fulfilled" && Array.isArray(inboxRes.value?.rooms) ? inboxRes.value.rooms : [];
          const incoming = poRes.status === "fulfilled" && Array.isArray(poRes.value?.incoming) ? poRes.value.incoming : [];
          setNotifCount(rooms.length + incoming.length);
        });
      } else {
        setNotifCount(0);
      }

      return () => {
        active = false;
      };
    }, [user.loggedIn])
  );

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = searchText.trim();
    if (trimmed.length < 2) {
      setQuickResults({ listings: [], openPo: [], mading: [] });
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      apiFetch<QuickSearchResponse>(`/api/search/quick?q=${encodeURIComponent(trimmed)}`)
        .then((res) => {
          setQuickResults({
            listings: Array.isArray(res?.listings) ? res.listings : [],
            openPo: Array.isArray(res?.openPo) ? res.openPo : [],
            mading: Array.isArray(res?.mading) ? res.mading : [],
          });
        })
        .catch(() => {
          setQuickResults({ listings: [], openPo: [], mading: [] });
        })
        .finally(() => setSearching(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [searchOpen, searchText]);

  const openNotifications = async () => {
    setNotifOpen(true);
    if (!user.loggedIn) return;
    setNotifLoading(true);
    try {
      const [inboxRes, poRes] = await Promise.allSettled([
        apiFetch<{ rooms?: InboxRoom[] }>("/api/chat/marketplace/inbox"),
        apiFetch<{ incoming?: PoOrder[]; outgoing?: PoOrder[] }>("/api/open-po/mine"),
      ]);
      const rooms =
        inboxRes.status === "fulfilled" && Array.isArray(inboxRes.value?.rooms)
          ? inboxRes.value.rooms.slice(0, 6)
          : [];
      const incoming =
        poRes.status === "fulfilled" && Array.isArray(poRes.value?.incoming)
          ? poRes.value.incoming.slice(0, 5)
          : [];
      const outgoing =
        poRes.status === "fulfilled" && Array.isArray(poRes.value?.outgoing)
          ? poRes.value.outgoing.slice(0, 5)
          : [];
      setInboxRooms(rooms);
      setPoOrders([...incoming, ...outgoing].slice(0, 6));
      setNotifCount(rooms.length + incoming.length);
    } finally {
      setNotifLoading(false);
    }
  };

  const initial = user.name?.trim()?.[0]?.toUpperCase() || null;
  const totalQuickCount =
    quickResults.listings.length + quickResults.openPo.length + quickResults.mading.length;

  return (
    <>
      <View style={styles.navbar}>
        <Pressable
          style={styles.navLeft}
          onPress={() => router.push("/(tabs)")}
          accessibilityRole="button"
          accessibilityLabel="Ke beranda Jual Beli"
        >
          <View style={styles.logoBadge}>
            <Text style={styles.logoLetter}>K</Text>
          </View>
          <View style={styles.titleWrap}>
            <Text style={styles.navTitle} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.navSubtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </Pressable>

        <View style={styles.navRight}>
          <Pressable
            style={styles.navIconBtn}
            onPress={() => setSearchOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Pencarian cepat"
          >
            <Ionicons name="search-outline" size={19} color={THEME.textSubtle} />
          </Pressable>

          <Pressable
            style={styles.navIconBtn}
            onPress={openNotifications}
            accessibilityRole="button"
            accessibilityLabel="Buka notifikasi"
          >
            <Ionicons name="notifications-outline" size={19} color={THEME.textSubtle} />
            {notifCount > 0 ? <View style={styles.dotBadge} /> : null}
          </Pressable>

          <Pressable
            style={styles.navIconBtn}
            onPress={() => router.push("/favorit")}
            accessibilityRole="button"
            accessibilityLabel="Buka favorit"
          >
            <Ionicons name="heart-outline" size={19} color={THEME.textSubtle} />
            {favCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{favCount > 99 ? "99+" : favCount}</Text>
              </View>
            ) : null}
          </Pressable>

          <Pressable
            style={styles.navIconBtn}
            onPress={() => router.push("/keranjang")}
            accessibilityRole="button"
            accessibilityLabel="Buka keranjang"
          >
            <Ionicons name="cart-outline" size={19} color={THEME.textSubtle} />
            {cartCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{cartCount > 99 ? "99+" : cartCount}</Text>
              </View>
            ) : null}
          </Pressable>

          <Pressable
            style={styles.navIconBtn}
            onPress={() => router.push("/chat")}
            accessibilityRole="button"
            accessibilityLabel="Buka obrolan"
          >
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={THEME.textSubtle} />
          </Pressable>

          <Pressable
            style={[
              styles.profileCircle,
              user.loggedIn ? styles.profileLoggedIn : styles.profileGuest,
            ]}
            onPress={() => router.push("/akun")}
            accessibilityRole="button"
            accessibilityLabel="Buka profil akun"
          >
            {user.loggedIn && initial ? (
              <Text style={styles.profileInitial}>{initial}</Text>
            ) : (
              <Ionicons
                name="person"
                size={15}
                color={user.loggedIn ? THEME.textInverse : THEME.emerald}
              />
            )}
          </Pressable>
        </View>
      </View>

      {/* Quick Search 3-Group Modal */}
      <Modal
        visible={searchOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSearchOpen(false)}
      >
        <View style={styles.modalScreen}>
          <View style={styles.modalHeader}>
            <View style={styles.searchBarBox}>
              <Ionicons name="search" size={18} color={THEME.textSubtle} />
              <TextInput
                value={searchText}
                onChangeText={setSearchText}
                placeholder="Cari barang, Open PO, mading..."
                placeholderTextColor={THEME.textSubtle}
                style={styles.searchModalInput}
                autoFocus
                returnKeyType="search"
              />
              {searchText.length > 0 ? (
                <Pressable onPress={() => setSearchText("")}>
                  <Ionicons name="close-circle" size={18} color={THEME.textSubtle} />
                </Pressable>
              ) : null}
            </View>
            <Pressable style={styles.closeBtn} onPress={() => setSearchOpen(false)}>
              <Text style={styles.closeBtnText}>Tutup</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            {searchText.trim().length < 2 ? (
              <View style={styles.quickSection}>
                <Text style={styles.groupHeading}>Pencarian Populer</Text>
                <View style={styles.popularWrap}>
                  {POPULAR_QUERIES.map((chip) => (
                    <Pressable
                      key={chip}
                      style={styles.popularChip}
                      onPress={() => setSearchText(chip)}
                    >
                      <Text style={styles.popularChipText}>{chip}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : searching ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator color={THEME.emerald} />
                <Text style={styles.mutedText}>Mencari di seluruh Kampus Kita...</Text>
              </View>
            ) : totalQuickCount === 0 ? (
              <View style={styles.loadingWrap}>
                <Ionicons name="search-outline" size={32} color={THEME.textSubtle} />
                <Text style={styles.mutedText}>
                  Tidak ada hasil cepat untuk &quot;{searchText.trim()}&quot;.
                </Text>
              </View>
            ) : (
              <>
                {quickResults.listings.length > 0 ? (
                  <View style={styles.quickSection}>
                    <Text style={styles.groupHeading}>Barang Jualan</Text>
                    {quickResults.listings.map((item) => {
                      const img = resolveImageUrl(item.image_url);
                      return (
                        <Pressable
                          key={item.id}
                          style={styles.resultRow}
                          onPress={() => {
                            setSearchOpen(false);
                            router.push(`/produk/${encodeURIComponent(item.listing_code || item.id)}`);
                          }}
                        >
                          {img ? (
                            <Image source={{ uri: img }} style={styles.resultThumb} contentFit="cover" />
                          ) : (
                            <View style={[styles.resultThumb, styles.resultThumbPlaceholder]}>
                              <Ionicons name="pricetag-outline" size={18} color={THEME.emerald} />
                            </View>
                          )}
                          <View style={{ flex: 1 }}>
                            <Text style={styles.resultTitle} numberOfLines={1}>
                              {item.title}
                            </Text>
                            <Text style={styles.resultSub}>
                              {formatRupiah(item.price)} {item.campus ? `· ${item.campus}` : ""}
                            </Text>
                          </View>
                          <Ionicons name="chevron-forward" size={16} color={THEME.textSubtle} />
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}

                {quickResults.openPo.length > 0 ? (
                  <View style={styles.quickSection}>
                    <Text style={styles.groupHeading}>Open Pre-Order & Danus</Text>
                    {quickResults.openPo.map((po) => (
                      <Pressable
                        key={po.id}
                        style={styles.resultRow}
                        onPress={() => {
                          setSearchOpen(false);
                          router.push("/(tabs)/open-po");
                        }}
                      >
                        <View style={[styles.resultThumb, styles.resultThumbPlaceholder]}>
                          <Ionicons name="fast-food-outline" size={18} color={THEME.emerald} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.resultTitle} numberOfLines={1}>
                            {po.product_name || po.title}
                          </Text>
                          <Text style={styles.resultSub}>
                            {formatRupiah(po.price_idr)} {po.campus ? `· ${po.campus}` : ""}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={THEME.textSubtle} />
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                {quickResults.mading.length > 0 ? (
                  <View style={styles.quickSection}>
                    <Text style={styles.groupHeading}>Mading & Menfess Kampus</Text>
                    {quickResults.mading.map((m) => (
                      <Pressable
                        key={m.id}
                        style={styles.resultRow}
                        onPress={() => {
                          setSearchOpen(false);
                          router.push("/mading");
                        }}
                      >
                        <View style={[styles.resultThumb, styles.resultThumbPlaceholder]}>
                          <Ionicons name="megaphone-outline" size={18} color={THEME.emerald} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.resultTitle} numberOfLines={1}>
                            {m.title}
                          </Text>
                          <Text style={styles.resultSub}>
                            {m.type || "Mading"} {m.faculty ? `· ${m.faculty}` : ""}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={THEME.textSubtle} />
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Notification Bell Modal */}
      <Modal
        visible={notifOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setNotifOpen(false)}
      >
        <View style={styles.modalScreen}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Notifikasi & Aktivitas</Text>
            <Pressable style={styles.closeBtn} onPress={() => setNotifOpen(false)}>
              <Text style={styles.closeBtnText}>Tutup</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalScroll}>
            {!user.loggedIn ? (
              <View style={styles.loadingWrap}>
                <Ionicons name="notifications-off-outline" size={34} color={THEME.emerald} />
                <Text style={styles.resultTitle}>Masuk untuk melihat notifikasi</Text>
                <Text style={styles.mutedText}>
                  Pesan pembeli, status Open PO, dan update lapakmu muncul di sini.
                </Text>
                <Pressable
                  style={styles.ctaBtn}
                  onPress={() => {
                    setNotifOpen(false);
                    router.push("/akun");
                  }}
                >
                  <Text style={styles.ctaBtnText}>Masuk / Daftar</Text>
                </Pressable>
              </View>
            ) : notifLoading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator color={THEME.emerald} />
                <Text style={styles.mutedText}>Memuat aktivitas terbaru...</Text>
              </View>
            ) : (
              <>
                <View style={styles.quickSection}>
                  <Text style={styles.groupHeading}>Pesan Marketplace ({inboxRooms.length})</Text>
                  {inboxRooms.length === 0 ? (
                    <Text style={styles.mutedText}>Belum ada percakapan aktif.</Text>
                  ) : (
                    inboxRooms.map((room) => (
                      <Pressable
                        key={room.id}
                        style={styles.resultRow}
                        onPress={() => {
                          setNotifOpen(false);
                          router.push("/chat");
                        }}
                      >
                        <View style={[styles.resultThumb, styles.resultThumbPlaceholder]}>
                          <Ionicons name="chatbubble-outline" size={18} color={THEME.emerald} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.resultTitle} numberOfLines={1}>
                            {room.listings?.title || "Obrolan Transaksi"}
                          </Text>
                          <Text style={styles.resultSub} numberOfLines={1}>
                            {room.user1_alias || "Pembeli"} ↔ {room.user2_alias || "Penjual"}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={THEME.textSubtle} />
                      </Pressable>
                    ))
                  )}
                </View>

                <View style={styles.quickSection}>
                  <Text style={styles.groupHeading}>Aktivitas Open PO ({poOrders.length})</Text>
                  {poOrders.length === 0 ? (
                    <Text style={styles.mutedText}>Belum ada pesanan Open PO terbaru.</Text>
                  ) : (
                    poOrders.map((order) => (
                      <Pressable
                        key={order.id}
                        style={styles.resultRow}
                        onPress={() => {
                          setNotifOpen(false);
                          router.push("/(tabs)/open-po");
                        }}
                      >
                        <View style={[styles.resultThumb, styles.resultThumbPlaceholder]}>
                          <Ionicons name="bag-check-outline" size={18} color={THEME.emerald} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.resultTitle} numberOfLines={1}>
                            {order.batch?.product?.name || order.batch?.title || "Pesanan Open PO"}
                          </Text>
                          <Text style={styles.resultSub}>
                            {order.quantity || 1}x · {formatRupiah(Number(order.total_idr || 0))} ·{" "}
                            {order.status || "pending"}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={THEME.textSubtle} />
                      </Pressable>
                    ))
                  )}
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  navbar: {
    minHeight: 56,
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
    gap: 8,
    flex: 1,
    marginRight: 6,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  logoLetter: {
    color: THEME.textInverse,
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 19,
  },
  titleWrap: {
    flex: 1,
  },
  navTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: THEME.textInk,
    letterSpacing: -0.2,
  },
  navSubtitle: {
    fontSize: 10,
    color: THEME.textSubtle,
    lineHeight: 11,
  },
  navRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 0,
  },
  navIconBtn: {
    width: 36,
    height: 40,
    borderRadius: THEME.radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  dotBadge: {
    position: "absolute",
    top: 6,
    right: 5,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: THEME.emerald,
  },
  badge: {
    position: "absolute",
    top: 2,
    right: 0,
    minWidth: 15,
    height: 15,
    paddingHorizontal: 3,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: THEME.textInverse,
    fontSize: 8.5,
    fontWeight: "700",
  },
  profileCircle: {
    width: 32,
    height: 32,
    borderRadius: THEME.radius.pill,
    borderWidth: 1.8,
    borderColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 3,
  },
  profileLoggedIn: {
    backgroundColor: THEME.emerald,
  },
  profileGuest: {
    backgroundColor: THEME.emeraldSoft,
  },
  profileInitial: {
    color: THEME.textInverse,
    fontSize: 12.5,
    fontWeight: "800",
  },
  modalScreen: {
    flex: 1,
    backgroundColor: THEME.bgCanvas,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
  },
  modalTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: THEME.textInk,
  },
  searchBarBox: {
    flex: 1,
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
  searchModalInput: {
    flex: 1,
    fontSize: 13.5,
    color: THEME.textInk,
    padding: 0,
  },
  closeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  closeBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.emerald,
  },
  modalScroll: {
    padding: 16,
    gap: 18,
    paddingBottom: 40,
  },
  quickSection: {
    gap: 10,
  },
  groupHeading: {
    fontSize: 11.5,
    fontWeight: "800",
    color: THEME.textSubtle,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  popularWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  popularChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  popularChipText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: THEME.textInk,
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  resultThumb: {
    width: 42,
    height: 42,
    borderRadius: 10,
  },
  resultThumbPlaceholder: {
    backgroundColor: THEME.emeraldSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  resultTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: THEME.textInk,
  },
  resultSub: {
    fontSize: 11.5,
    color: THEME.textSubtle,
    marginTop: 2,
  },
  loadingWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    gap: 10,
  },
  mutedText: {
    fontSize: 12.5,
    color: THEME.textSubtle,
    textAlign: "center",
  },
  ctaBtn: {
    marginTop: 6,
    backgroundColor: THEME.emerald,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: THEME.radius.pill,
  },
  ctaBtnText: {
    color: THEME.textInverse,
    fontSize: 13,
    fontWeight: "700",
  },
});
