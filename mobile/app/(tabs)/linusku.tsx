import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinuskuMap } from "@/components/LinuskuMap";
import { TopNavbar } from "@/components/TopNavbar";
import { BASE_URL, apiFetch } from "@/lib/api";
import { THEME } from "@/theme";

interface BusPosition {
  busId: string;
  name: string;
  speedKmh?: number;
  occupancy?: string;
  lat?: number;
  lng?: number;
}

interface BusStop {
  id: string;
  name: string;
  area?: string;
  lat?: number;
  lng?: number;
  sequence_order?: number;
  sequenceOrder?: number;
}

interface FeedPost {
  id: string;
  author_label: string;
  tag: string;
  content: string;
  stop_id: string | null;
  stop_name: string | null;
  likes_count: number;
  created_at: string;
}

const QUICK_REPORT_TAGS = [
  "Berangkat Pintu 1",
  "Bus Penuh",
  "Lagi Ngetem",
  "Macet",
  "Bus Kosong / Lega",
] as const;

type CapacityStatus = "low" | "medium" | "full";
type LinuskuPanel = "map" | "routes" | "stops" | "info";
type PositionMode = "live" | "community" | "simulation" | "offline";

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const POPULAR_ROUTES = [
  {
    id: "lingkar",
    name: "Rute Lingkar Kampus",
    stopsText: "Rektorat - FMIPA - FISIP - Perpustakaan",
    center: { lat: 3.563, lng: 98.6556 },
    zoom: 16,
  },
  {
    id: "teknik",
    name: "Rute Fakultas Teknik",
    stopsText: "Rektorat - Teknik - FMIPA",
    center: { lat: 3.5605, lng: 98.6552 },
    zoom: 17,
  },
  {
    id: "asrama",
    name: "Koridor Asrama Mahasiswa",
    stopsText: "Pintu 1 - Asrama - Gelanggang Mahasiswa",
    center: { lat: 3.5658, lng: 98.6534 },
    zoom: 17,
  },
];

function occupancyBadge(occ?: string) {
  const val = String(occ || "").toLowerCase();
  if (val === "full") return { label: "Penuh", bg: THEME.rose100, text: THEME.rose600 };
  if (val === "medium") return { label: "Sedang", bg: THEME.amber100, text: THEME.amber600 };
  return { label: "Lega", bg: THEME.emeraldLight, text: THEME.emerald };
}

export default function LinuskuScreen() {
  const [buses, setBuses] = useState<BusPosition[]>([]);
  const [stops, setStops] = useState<BusStop[]>([]);
  const [routePoints, setRoutePoints] = useState<[number, number][]>([]);
  const [positionMode, setPositionMode] = useState<PositionMode>("offline");
  const [activePanel, setActivePanel] = useState<LinuskuPanel>("map");
  const [stopSearch, setStopSearch] = useState("");
  const [focusPoint, setFocusPoint] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedStop, setSelectedStop] = useState<BusStop | null>(null);
  const [feedPosts, setFeedPosts] = useState<FeedPost[]>([]);
  const [feedCursor, setFeedCursor] = useState<string | null>(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [feedNote, setFeedNote] = useState("");
  const [feedNotice, setFeedNotice] = useState("");
  const [feedSubmitting, setFeedSubmitting] = useState(false);
  const [passengerSharing, setPassengerSharing] = useState(false);
  const [passengerStarting, setPassengerStarting] = useState(false);
  const [passengerCapacity, setPassengerCapacity] = useState<CapacityStatus>("medium");
  const [passengerStatus, setPassengerStatus] = useState("");
  const [scheduleText, setScheduleText] = useState("Senin - Jumat · 07.00 - 17.00 WIB");
  const [liveClock, setLiveClock] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} WIB`;
  });
  const passengerSubscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const passengerSessionIdRef = useRef<string | null>(null);
  const passengerScreenFocusedRef = useRef(false);
  const passengerLastPingAtRef = useRef(0);
  const passengerSlowStreakRef = useRef(0);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    const [positionsResult, stopsResult, routeResult, settingsResult] = await Promise.allSettled([
      apiFetch<{
        buses?: BusPosition[];
        positions?: BusPosition[];
        mode?: PositionMode;
      }>("/linusku/api/positions"),
      apiFetch<{ stops?: BusStop[] }>("/linusku/api/stops"),
      apiFetch<{ points?: [number, number][] }>("/linusku/api/route"),
      apiFetch<{
        settings?: {
          service?: {
            openingTime?: string;
            closingTime?: string;
            serviceDays?: string[];
          };
        };
      }>("/linusku/api/settings"),
    ]);

    if (settingsResult.status === "fulfilled" && settingsResult.value?.settings?.service) {
      const svc = settingsResult.value.settings.service;
      const open = svc.openingTime || "07:00";
      const close = svc.closingTime || "17:00";
      setScheduleText(`Senin - Jumat · ${open} - ${close} WIB`);
    }

    const dNow = new Date();
    setLiveClock(`${String(dNow.getHours()).padStart(2, "0")}:${String(dNow.getMinutes()).padStart(2, "0")} WIB`);

    const failures: string[] = [];
    if (positionsResult.status === "fulfilled") {
      const positions = positionsResult.value;
      const busList = Array.isArray(positions?.buses)
        ? positions.buses
        : Array.isArray(positions?.positions)
          ? positions.positions
          : [];
      setBuses(busList);
      setPositionMode(
        positions.mode === "live" ||
          positions.mode === "community" ||
          positions.mode === "simulation"
          ? positions.mode
          : "offline"
      );
    } else {
      failures.push("posisi bus");
      setPositionMode("offline");
    }

    if (stopsResult.status === "fulfilled") {
      const stopList = Array.isArray(stopsResult.value?.stops)
        ? stopsResult.value.stops
        : [];
      setStops(
        [...stopList].sort(
          (left, right) =>
            Number(left.sequence_order ?? left.sequenceOrder ?? 0) -
            Number(right.sequence_order ?? right.sequenceOrder ?? 0)
        )
      );
    } else {
      failures.push("daftar halte");
    }

    if (routeResult.status === "fulfilled") {
      const points = Array.isArray(routeResult.value?.points)
        ? routeResult.value.points.filter(
            (point) =>
              Array.isArray(point) &&
              Number.isFinite(point[0]) &&
              Number.isFinite(point[1])
          )
        : [];
      setRoutePoints(points);
    } else {
      failures.push("jalur rute");
      setRoutePoints([]);
    }

    setLoadError(
      failures.length
        ? `Gagal memuat ${failures.join(" dan ")}. Coba lagi atau tarik layar untuk menyegarkan.`
        : null
    );
    setLoading(false);
    setRefreshing(false);
  }, []);

  const selectStop = useCallback((stopId: string) => {
    const stop = stops.find((item) => item.id === stopId);
    if (!stop) return;
    setSelectedStop(stop);
    setActivePanel("map");
    if (
      typeof stop.lat === "number" &&
      Number.isFinite(stop.lat) &&
      typeof stop.lng === "number" &&
      Number.isFinite(stop.lng)
    ) {
      setFocusPoint({ lat: stop.lat, lng: stop.lng, zoom: 17 });
    }
  }, [stops]);

  const stopPassengerMode = useCallback(async (statusMessage?: string) => {
    const sessionId = passengerSessionIdRef.current;
    passengerSessionIdRef.current = null;
    passengerSubscriptionRef.current?.remove();
    passengerSubscriptionRef.current = null;
    passengerSlowStreakRef.current = 0;
    setPassengerSharing(false);
    if (statusMessage) setPassengerStatus(statusMessage);
    if (!sessionId) return;

    try {
      const response = await fetch(`${BASE_URL}/linusku/api/crowd-ping`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, action: "stop" }),
      });
      if (!response.ok) throw new Error(`Request gagal (${response.status})`);
    } catch {
      setPassengerStatus(
        "GPS berhenti dikirim, tetapi server belum mengonfirmasi penghapusan sesi."
      );
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      passengerScreenFocusedRef.current = true;
      return () => {
        passengerScreenFocusedRef.current = false;
        void stopPassengerMode("Berbagi lokasi dihentikan saat keluar dari LINUSKU.");
      };
    }, [stopPassengerMode])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active" && passengerSessionIdRef.current) {
        void stopPassengerMode(
          "Berbagi lokasi dihentikan saat aplikasi masuk ke latar belakang."
        );
      }
    });
    return () => subscription.remove();
  }, [stopPassengerMode]);

  const startPassengerMode = useCallback(async () => {
    if (passengerStarting) return;
    setPassengerStarting(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!passengerScreenFocusedRef.current) return;
      if (permission.status !== "granted") {
        setPassengerStatus("Izin lokasi ditolak. Berbagi GPS tidak dimulai.");
        return;
      }

      const sessionId = `pax-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      passengerSessionIdRef.current = sessionId;
      passengerLastPingAtRef.current = 0;
      passengerSlowStreakRef.current = 0;
      setPassengerSharing(true);
      setPassengerStatus("GPS aktif. Menunggu bus bergerak di area USU...");

      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 7000,
          distanceInterval: 10,
        },
        async ({ coords }) => {
          if (passengerSessionIdRef.current !== sessionId) return;
          const now = Date.now();
          if (now - passengerLastPingAtRef.current < 6500) return;
          passengerLastPingAtRef.current = now;

          const speedKmh =
            typeof coords.speed === "number" && Number.isFinite(coords.speed)
              ? Math.max(0, coords.speed * 3.6)
              : 0;
          if (speedKmh < 3) {
            passengerSlowStreakRef.current += 1;
            if (passengerSlowStreakRef.current >= 4) {
              await stopPassengerMode(
                "Berbagi lokasi dihentikan otomatis karena terdeteksi berjalan kaki atau turun dari bus."
              );
              return;
            }
          } else {
            passengerSlowStreakRef.current = 0;
          }

          try {
            const response = await fetch(`${BASE_URL}/linusku/api/crowd-ping`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sessionId,
                lat: coords.latitude,
                lng: coords.longitude,
                speedKmh,
                capacityStatus: passengerCapacity,
              }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data.accepted) {
              const reason = String(data.reason || data.error || "");
              if (reason.includes("Di luar area")) {
                await stopPassengerMode("Berbagi lokasi dihentikan otomatis karena keluar dari area USU.");
              } else {
                setPassengerStatus(reason || "Menunggu bus bergerak minimal 5 km/jam...");
              }
              return;
            }

            const busName = data.cluster?.busId || "Bus";
            const passengerCount = data.cluster?.passengerCount || 1;
            setPassengerStatus(`Lokasi anonim aktif: ${busName} (${passengerCount} penumpang).`);
          } catch {
            setPassengerStatus("GPS aktif, tetapi sinyal belum berhasil dikirim.");
          }
        }
      );

      if (
        !passengerScreenFocusedRef.current ||
        passengerSessionIdRef.current !== sessionId
      ) {
        subscription.remove();
        return;
      }
      passengerSubscriptionRef.current = subscription;
    } catch {
      await stopPassengerMode("GPS tidak dapat diaktifkan. Periksa layanan lokasi perangkat.");
    } finally {
      setPassengerStarting(false);
    }
  }, [passengerCapacity, passengerStarting, stopPassengerMode]);

  const loadFeed = useCallback(async (cursor: string | null = null, append = false) => {
    setFeedLoading(true);
    if (!append) setFeedError(null);
    try {
      const query = new URLSearchParams({ limit: "10" });
      if (cursor) query.set("cursor", cursor);
      const response = await fetch(`${BASE_URL}/linusku/api/feed?${query.toString()}`);
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.posts)) {
        throw new Error(data.error || "Feed kampus belum dapat dimuat.");
      }
      setFeedPosts((previous) =>
        append ? [...previous, ...data.posts] : data.posts
      );
      setFeedCursor(typeof data.nextCursor === "string" ? data.nextCursor : null);
      setFeedError(null);
    } catch (error) {
      setFeedError(error instanceof Error ? error.message : "Feed kampus belum dapat dimuat.");
    } finally {
      setFeedLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
    const timer = setInterval(() => void loadFeed(), 15000);
    return () => clearInterval(timer);
  }, [loadFeed]);

  const submitQuickReport = useCallback(async (tag: string, customContent?: string) => {
    if (feedSubmitting) return;
    setFeedSubmitting(true);
    setFeedNotice("");
    try {
      const response = await fetch(`${BASE_URL}/linusku/api/feed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tag,
          content: customContent ?? feedNote.trim(),
          stopId: selectedStop?.id || null,
          stopName: selectedStop?.name || null,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.post) {
        throw new Error(data.error || "Laporan gagal dikirim.");
      }
      setFeedPosts((previous) => [data.post, ...previous.filter((post) => post.id !== data.post.id)]);
      if (customContent === undefined) setFeedNote("");
      setFeedNotice("Laporan terkirim ke feed kampus.");
    } catch (error) {
      setFeedNotice(error instanceof Error ? error.message : "Laporan gagal dikirim.");
    } finally {
      setFeedSubmitting(false);
    }
  }, [feedNote, feedSubmitting, selectedStop]);

  const likeFeedPost = useCallback(async (postId: string) => {
    setFeedPosts((previous) =>
      previous.map((post) =>
        post.id === postId ? { ...post, likes_count: post.likes_count + 1 } : post
      )
    );
    try {
      const response = await fetch(`${BASE_URL}/linusku/api/feed`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: postId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Like gagal disimpan.");
      if (typeof data.likes_count === "number") {
        setFeedPosts((previous) =>
          previous.map((post) =>
            post.id === postId ? { ...post, likes_count: data.likes_count } : post
          )
        );
      }
    } catch (error) {
      setFeedPosts((previous) =>
        previous.map((post) =>
          post.id === postId ? { ...post, likes_count: Math.max(0, post.likes_count - 1) } : post
        )
      );
      setFeedNotice(error instanceof Error ? error.message : "Like gagal disimpan.");
    }
  }, []);

  useEffect(() => {
    loadData();
    const timer = setInterval(() => loadData(), 8000);
    return () => clearInterval(timer);
  }, [loadData]);

  const nearestBusEstimate = useMemo(() => {
    if (!selectedStop || !Number.isFinite(selectedStop.lat) || !Number.isFinite(selectedStop.lng)) {
      return null;
    }
    let bestBus: BusPosition | null = null;
    let bestDist = Infinity;
    for (const b of buses) {
      if (!Number.isFinite(b.lat) || !Number.isFinite(b.lng)) continue;
      const d = haversineMeters(selectedStop.lat!, selectedStop.lng!, b.lat!, b.lng!);
      if (d < bestDist) {
        bestDist = d;
        bestBus = b;
      }
    }
    if (!bestBus) return null;
    const estMin = Math.max(1, Math.round(((bestDist / 1000) / Math.max(12, bestBus.speedKmh || 18)) * 60));
    return { bus: bestBus, distMeters: Math.round(bestDist), estMin };
  }, [selectedStop, buses]);

  const shareLinusku = async () => {
    try {
      await Share.share({
        title: "LINUSKU - Bus Kampus USU",
        message: `Pantau bus kampus LINUS USU real-time di Kampus Kita\n${BASE_URL}/linusku`,
        url: `${BASE_URL}/linusku`,
      });
    } catch {
      // user cancelled
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <TopNavbar title="LINUSKU" subtitle="Layanan transportasi kampus USU" />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.emerald} />
        </View>
      ) : (
        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              tintColor={THEME.emerald}
            />
          }
        >
          {loadError && (
            <View style={styles.errorCard} accessibilityRole="alert">
              <Text style={styles.errorTitle}>Data LINUSKU belum lengkap</Text>
              <Text style={styles.mutedText}>{loadError}</Text>
              <Pressable
                style={styles.retryBtn}
                onPress={() => loadData(true)}
                accessibilityRole="button"
                accessibilityLabel="Muat ulang data LINUSKU"
              >
                <Text style={styles.retryBtnText}>Coba lagi</Text>
              </Pressable>
            </View>
          )}
          <View style={styles.heroCard}>
            <View style={styles.heroTopRow}>
              <View style={styles.liveBadge}>
                <View
                  style={[
                    styles.liveDot,
                    (loadError || positionMode === "offline") && styles.liveDotError,
                  ]}
                />
                <Text
                  style={[
                    styles.liveText,
                    (loadError || positionMode === "offline") && styles.liveTextError,
                  ]}
                >
                  {loadError
                    ? "TERGANGGU"
                    : positionMode === "live"
                      ? "LIVE TRACKER"
                      : positionMode === "community"
                        ? "LAPORAN PENUMPANG"
                        : positionMode === "simulation"
                          ? "SIMULASI"
                          : "MENUNGGU ARMADA"}
                </Text>
              </View>
              <View style={styles.heroRightActions}>
                <Text style={styles.clockText}>{liveClock}</Text>
                <Pressable onPress={() => void shareLinusku()} style={styles.shareIconBtn}>
                  <Ionicons name="share-social-outline" size={16} color={THEME.emerald} />
                </Pressable>
              </View>
            </View>
            <Text style={styles.heroTitle}>Armada Bus Kampus LINUS</Text>
            <Text style={styles.heroSub}>
              {scheduleText} · {buses.length} armada aktif
            </Text>
          </View>

          <View style={styles.panelTabs}>
            {([
              { id: "map", label: "Peta", icon: "map-outline" },
              { id: "routes", label: "Rute", icon: "git-branch-outline" },
              { id: "stops", label: "Halte", icon: "location-outline" },
              { id: "info", label: "Jadwal", icon: "time-outline" },
            ] as const).map((panel) => (
              <Pressable
                key={panel.id}
                style={[
                  styles.panelTab,
                  activePanel === panel.id && styles.panelTabActive,
                ]}
                onPress={() => setActivePanel(panel.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: activePanel === panel.id }}
              >
                <Ionicons
                  name={panel.icon}
                  size={15}
                  color={activePanel === panel.id ? THEME.textInverse : THEME.textSubtle}
                />
                <Text
                  style={[
                    styles.panelTabText,
                    activePanel === panel.id && styles.panelTabTextActive,
                  ]}
                >
                  {panel.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {activePanel === "map" ? (
            <>
              <LinuskuMap
                buses={buses}
                stops={stops}
                routePoints={routePoints}
                selectedStopId={selectedStop?.id}
                focusPoint={focusPoint}
                showUserLocation={passengerSharing}
                onSelectStop={selectStop}
              />
              {selectedStop ? (
                <View style={styles.estimateCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.estimateTitle}>{selectedStop.name}</Text>
                    <Text style={styles.estimateSub}>
                      {nearestBusEstimate
                        ? `${nearestBusEstimate.bus.name || nearestBusEstimate.bus.busId} · ~${nearestBusEstimate.estMin} mnt (${nearestBusEstimate.distMeters} m)`
                        : "Belum ada armada live terdekat saat ini."}
                    </Text>
                  </View>
                  <Pressable onPress={() => setSelectedStop(null)}>
                    <Text style={styles.clearStopText}>Tutup</Text>
                  </Pressable>
                </View>
              ) : null}
            </>
          ) : null}

          {activePanel === "info" ? (
            <View style={styles.panelContent}>
              <View style={styles.infoPanelCard}>
                <Text style={styles.sectionTitle}>Jam Operasional LINUS USU</Text>
                <Text style={styles.heroSub}>{scheduleText}</Text>
                <Text style={styles.heroSub}>
                  Tarif: Gratis untuk mahasiswa dan sivitas akademika USU.
                </Text>
              </View>
              <View style={styles.infoPanelCard}>
                <Text style={styles.sectionTitle}>Cara Kerja Pelacakan Komunitas</Text>
                <Text style={styles.heroSub}>
                  Saat penumpang menekan "Aktifkan GPS" di dalam bus, lokasi digabung otomatis menjadi pin armada tanpa menyimpan identitas pribadi.
                </Text>
              </View>
            </View>
          ) : null}

          {activePanel === "routes" ? (
            <View style={styles.panelContent}>
              <View style={styles.panelHeading}>
                <Text style={styles.sectionTitle}>Rute & Koridor LINUSKU</Text>
                <Text style={styles.mutedText}>{POPULAR_ROUTES.length} rute</Text>
              </View>
              {POPULAR_ROUTES.map((route) => (
                <Pressable
                  key={route.id}
                  style={styles.routeCard}
                  onPress={() => {
                    setActivePanel("map");
                    setFocusPoint({ ...route.center, zoom: route.zoom });
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Lihat ${route.name} di peta`}
                >
                  <View style={styles.routeIcon}>
                    <Ionicons name="git-branch-outline" size={19} color={THEME.emerald} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.busName}>{route.name}</Text>
                    <Text style={styles.busMeta}>{route.stopsText}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={THEME.textSubtle} />
                </Pressable>
              ))}
            </View>
          ) : null}

          {activePanel === "stops" ? (
            <View style={styles.panelContent}>
              <Text style={styles.sectionTitle}>Daftar Halte ({stops.length})</Text>
              <TextInput
                value={stopSearch}
                onChangeText={setStopSearch}
                placeholder="Cari nama halte atau area..."
                placeholderTextColor={THEME.textSubtle}
                style={styles.stopSearch}
                accessibilityLabel="Cari halte"
              />
              <View style={styles.stopsCard}>
                {stops
                  .filter((stop) =>
                    `${stop.name} ${stop.area || ""}`
                      .toLocaleLowerCase("id-ID")
                      .includes(stopSearch.trim().toLocaleLowerCase("id-ID"))
                  )
                  .map((stop, idx, filteredStops) => (
                    <Pressable
                      key={stop.id}
                      style={[
                        styles.stopRow,
                        selectedStop?.id === stop.id && styles.stopRowSelected,
                        idx === filteredStops.length - 1 && { borderBottomWidth: 0 },
                      ]}
                      onPress={() => selectStop(stop.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Pilih ${stop.name} untuk laporan dan lihat di peta`}
                    >
                      <View style={styles.stopIndex}>
                        <Text style={styles.stopIndexText}>{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.stopName}>{stop.name}</Text>
                        {stop.area ? <Text style={styles.stopArea}>{stop.area}</Text> : null}
                      </View>
                      <Ionicons
                        name={selectedStop?.id === stop.id ? "checkmark-circle" : "add-circle-outline"}
                        size={20}
                        color={selectedStop?.id === stop.id ? THEME.emerald : THEME.textMuted}
                      />
                    </Pressable>
                  ))}
              </View>
              {stops.length > 0 &&
              !stops.some((stop) =>
                `${stop.name} ${stop.area || ""}`
                  .toLocaleLowerCase("id-ID")
                  .includes(stopSearch.trim().toLocaleLowerCase("id-ID"))
              ) ? (
                <Text style={styles.mutedText}>Tidak ada halte yang cocok.</Text>
              ) : null}
            </View>
          ) : null}

          {activePanel === "map" ? (
            <>
          <View style={styles.passengerCard}>
            <View style={styles.passengerHeader}>
              <View style={styles.passengerIntro}>
                <Ionicons name="navigate-circle-outline" size={24} color={THEME.emerald} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.passengerTitle}>Saya di Dalam Linus</Text>
                  <Text style={styles.passengerDescription}>
                    Lokasi anonim dibagikan hanya saat mode ini aktif dan dihentikan saat keluar dari tab.
                  </Text>
                </View>
              </View>
              <Pressable
                style={[styles.shareButton, passengerSharing && styles.shareButtonActive]}
                disabled={passengerStarting}
                onPress={() =>
                  passengerSharing
                    ? void stopPassengerMode("Berbagi lokasi dihentikan.")
                    : void startPassengerMode()
                }
                accessibilityRole="button"
                accessibilityLabel={passengerSharing ? "Berhenti berbagi lokasi" : "Aktifkan berbagi lokasi"}
              >
                <Text style={styles.shareButtonText}>
                  {passengerStarting ? "Memulai..." : passengerSharing ? "Berhenti" : "Aktifkan GPS"}
                </Text>
              </Pressable>
            </View>

            <View style={styles.capacityRow}>
              <Text style={styles.capacityLabel}>Kepadatan bus</Text>
              {([
                { id: "low", label: "Lega" },
                { id: "medium", label: "Sedang" },
                { id: "full", label: "Penuh" },
              ] as const).map((capacity) => (
                <Pressable
                  key={capacity.id}
                  style={[
                    styles.capacityChip,
                    passengerCapacity === capacity.id && styles.capacityChipActive,
                  ]}
                  onPress={() => setPassengerCapacity(capacity.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: passengerCapacity === capacity.id }}
                >
                  <Text
                    style={[
                      styles.capacityChipText,
                      passengerCapacity === capacity.id && styles.capacityChipTextActive,
                    ]}
                  >
                    {capacity.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {passengerStatus ? (
              <Text style={styles.passengerStatus} accessibilityLiveRegion="polite">
                {passengerStatus}
              </Text>
            ) : null}
          </View>

          <Text style={styles.sectionTitle}>Armada Beroperasi ({buses.length})</Text>
          {buses.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.mutedText}>Belum ada data armada aktif saat ini.</Text>
            </View>
          ) : (
            buses.map((bus) => {
              const badge = occupancyBadge(bus.occupancy);
              return (
                <View key={bus.busId} style={styles.busCard}>
                  <View style={styles.busIcon}>
                    <Ionicons name="bus" size={20} color={THEME.emerald} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.busName}>{bus.name || bus.busId}</Text>
                    <Text style={styles.busMeta}>
                      Kecepatan {Math.round(Number(bus.speedKmh || 0))} km/jam
                    </Text>
                  </View>
                  <View style={[styles.occPill, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.occText, { color: badge.text }]}>{badge.label}</Text>
                  </View>
                </View>
              );
            })
          )}

          <Text style={styles.sectionTitle}>Daftar Halte Kampus ({stops.length})</Text>
          <View style={styles.stopsCard}>
            {stops.map((stop, idx) => (
              <Pressable
                key={stop.id}
                style={[
                  styles.stopRow,
                  selectedStop?.id === stop.id && styles.stopRowSelected,
                  idx === stops.length - 1 && { borderBottomWidth: 0 },
                ]}
                onPress={() => setSelectedStop((current) => current?.id === stop.id ? null : stop)}
                accessibilityRole="button"
                accessibilityLabel={`${selectedStop?.id === stop.id ? "Hapus halte laporan" : "Pilih halte untuk laporan"}: ${stop.name}`}
              >
                <View style={styles.stopIndex}>
                  <Text style={styles.stopIndexText}>{idx + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stopName}>{stop.name}</Text>
                  {stop.area ? <Text style={styles.stopArea}>{stop.area}</Text> : null}
                </View>
                <Ionicons
                  name={selectedStop?.id === stop.id ? "checkmark-circle" : "add-circle-outline"}
                  size={20}
                  color={selectedStop?.id === stop.id ? THEME.emerald : THEME.textMuted}
                />
              </Pressable>
            ))}
          </View>

          <View style={styles.feedCard}>
            <View style={styles.feedHeading}>
              <Ionicons name="chatbubbles-outline" size={20} color={THEME.emerald} />
              <Text style={styles.sectionTitle}>Live Campus Feed & Quick-Report</Text>
            </View>
            {selectedStop ? (
              <View style={styles.selectedStopRow}>
                <Text style={styles.selectedStopText}>Laporan untuk {selectedStop.name}</Text>
                <Pressable onPress={() => setSelectedStop(null)} accessibilityRole="button">
                  <Text style={styles.clearStopText}>Hapus</Text>
                </Pressable>
              </View>
            ) : null}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickReports}>
              {QUICK_REPORT_TAGS.map((tag) => (
                <Pressable
                  key={tag}
                  style={styles.quickReportChip}
                  disabled={feedSubmitting}
                  onPress={() => void submitQuickReport(tag, "")}
                  accessibilityRole="button"
                >
                  <Text style={styles.quickReportText}>{tag}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.reportComposer}>
              <TextInput
                value={feedNote}
                onChangeText={setFeedNote}
                maxLength={240}
                placeholder="Tulis info singkat tentang kondisi bus..."
                placeholderTextColor={THEME.textSubtle}
                style={styles.reportInput}
                accessibilityLabel="Catatan laporan kondisi bus"
                returnKeyType="send"
                onSubmitEditing={() => {
                  if (feedNote.trim()) void submitQuickReport("Info Umum");
                }}
              />
              <Pressable
                style={[styles.reportSendButton, (!feedNote.trim() || feedSubmitting) && styles.buttonDisabled]}
                disabled={!feedNote.trim() || feedSubmitting}
                onPress={() => void submitQuickReport("Info Umum")}
                accessibilityRole="button"
                accessibilityLabel="Kirim laporan"
              >
                <Ionicons name="send" size={17} color={THEME.textInverse} />
              </Pressable>
            </View>
            {feedNotice ? <Text style={styles.feedNotice} accessibilityLiveRegion="polite">{feedNotice}</Text> : null}

            {feedLoading && feedPosts.length === 0 ? (
              <ActivityIndicator color={THEME.emerald} />
            ) : feedError ? (
              <View style={styles.feedError}>
                <Text style={styles.mutedText}>{feedError}</Text>
                <Pressable onPress={() => void loadFeed()} accessibilityRole="button">
                  <Text style={styles.clearStopText}>Coba lagi</Text>
                </Pressable>
              </View>
            ) : feedPosts.length === 0 ? (
              <Text style={styles.mutedText}>Belum ada laporan terbaru.</Text>
            ) : (
              feedPosts.map((post) => (
                <View key={post.id} style={styles.feedPost}>
                  <View style={styles.feedPostHeader}>
                    <View style={styles.feedTag}>
                      <Text style={styles.feedTagText}>{post.tag}</Text>
                    </View>
                    <Text style={styles.feedTime}>{formatRelativeTime(post.created_at)}</Text>
                  </View>
                  {post.stop_name ? <Text style={styles.feedStop}>{post.stop_name}</Text> : null}
                  <Text style={styles.feedContent}>{post.content}</Text>
                  <View style={styles.feedPostFooter}>
                    <Text style={styles.feedAuthor}>{post.author_label}</Text>
                    <Pressable
                      style={styles.likeButton}
                      onPress={() => void likeFeedPost(post.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Sukai laporan, ${post.likes_count} suka`}
                    >
                      <Ionicons name="thumbs-up-outline" size={15} color={THEME.emerald} />
                      <Text style={styles.likeCount}>{post.likes_count}</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}

            {feedCursor ? (
              <Pressable
                style={styles.loadMoreButton}
                disabled={feedLoading}
                onPress={() => void loadFeed(feedCursor, true)}
                accessibilityRole="button"
              >
                <Text style={styles.loadMoreText}>{feedLoading ? "Memuat..." : "Muat laporan lainnya"}</Text>
              </Pressable>
            ) : null}
          </View>
            </>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.bgCanvas },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 14, paddingBottom: 105, gap: 12 },
  errorCard: {
    gap: 7,
    padding: 14,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  errorTitle: { fontSize: 13, fontWeight: "700", color: THEME.textInk },
  retryBtn: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
    alignSelf: "flex-start",
  },
  retryBtnText: { color: THEME.textInverse, fontSize: 12, fontWeight: "700" },
  heroCard: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 16,
    gap: 6,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  heroRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  clockText: {
    fontSize: 11,
    fontWeight: "700",
    color: THEME.textSubtle,
  },
  shareIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgCanvas,
    alignItems: "center",
    justifyContent: "center",
  },
  estimateCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
  },
  estimateTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: THEME.textInk,
  },
  estimateSub: {
    fontSize: 11.5,
    color: THEME.emeraldForest,
    marginTop: 2,
  },
  infoPanelCard: {
    padding: 14,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    gap: 6,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: THEME.emeraldLight,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: THEME.radius.pill,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: THEME.emerald },
  liveDotError: { backgroundColor: THEME.rose600 },
  liveText: { fontSize: 10, fontWeight: "800", color: THEME.emerald },
  liveTextError: { color: THEME.rose600 },
  heroTitle: { fontSize: 16, fontWeight: "800", color: THEME.textInk },
  heroSub: { fontSize: 12, color: THEME.textSubtle, lineHeight: 18 },
  panelTabs: {
    flexDirection: "row",
    gap: 6,
    padding: 5,
    borderRadius: THEME.radius.lg,
    backgroundColor: THEME.bgSurface1,
  },
  panelTab: {
    flex: 1,
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: THEME.radius.md,
  },
  panelTabActive: { backgroundColor: THEME.emerald },
  panelTabText: { fontSize: 11, fontWeight: "700", color: THEME.textSubtle },
  panelTabTextActive: { color: THEME.textInverse },
  panelContent: { gap: 10 },
  panelHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  routeCard: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 12,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  routeIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emeraldLight,
  },
  stopSearch: {
    minHeight: 44,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    paddingHorizontal: 12,
    color: THEME.textInk,
    fontSize: 12,
  },
  passengerCard: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 14,
    gap: 12,
  },
  passengerHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  passengerIntro: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9 },
  passengerTitle: { fontSize: 13, fontWeight: "700", color: THEME.textInk },
  passengerDescription: { marginTop: 2, fontSize: 11, color: THEME.textSubtle, lineHeight: 16 },
  shareButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
  },
  shareButtonActive: { backgroundColor: THEME.rose600 },
  shareButtonText: { color: THEME.textInverse, fontSize: 11, fontWeight: "700" },
  capacityRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  capacityLabel: { flex: 1, fontSize: 11, fontWeight: "600", color: THEME.textSubtle },
  capacityChip: {
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: 11,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.bgSurface2,
  },
  capacityChipActive: { backgroundColor: THEME.emerald },
  capacityChipText: { fontSize: 10.5, fontWeight: "700", color: THEME.textSubtle },
  capacityChipTextActive: { color: THEME.textInverse },
  passengerStatus: {
    backgroundColor: THEME.bgSurface2,
    borderRadius: THEME.radius.md,
    padding: 9,
    fontSize: 11,
    lineHeight: 16,
    color: THEME.textInk,
  },
  sectionTitle: { fontSize: 13.5, fontWeight: "700", color: THEME.textInk, marginTop: 4 },
  emptyCard: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 16,
    alignItems: "center",
  },
  mutedText: { fontSize: 12.5, color: THEME.textSubtle },
  busCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 12,
  },
  busIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: THEME.emeraldLight,
    alignItems: "center",
    justifyContent: "center",
  },
  busName: { fontSize: 13.5, fontWeight: "700", color: THEME.textInk },
  busMeta: { fontSize: 11.5, color: THEME.textSubtle, marginTop: 2 },
  occPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: THEME.radius.pill },
  occText: { fontSize: 11, fontWeight: "700" },
  stopsCard: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    paddingHorizontal: 12,
  },
  stopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  stopRowSelected: { backgroundColor: THEME.emeraldLight },
  stopIndex: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: THEME.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  stopIndexText: { color: THEME.textInverse, fontSize: 11, fontWeight: "700" },
  stopName: { fontSize: 13, fontWeight: "600", color: THEME.textInk },
  stopArea: { fontSize: 11, color: THEME.textSubtle },
  feedCard: {
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 14,
    gap: 10,
  },
  feedHeading: { flexDirection: "row", alignItems: "center", gap: 8 },
  selectedStopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  selectedStopText: { flex: 1, fontSize: 11, fontWeight: "600", color: THEME.emerald },
  clearStopText: { fontSize: 11, fontWeight: "700", color: THEME.emerald, textDecorationLine: "underline" },
  quickReports: { gap: 7, paddingRight: 4 },
  quickReportChip: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface2,
  },
  quickReportText: { fontSize: 10.5, fontWeight: "700", color: THEME.textInk },
  reportComposer: { flexDirection: "row", gap: 8 },
  reportInput: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface2,
    paddingHorizontal: 11,
    fontSize: 12,
    color: THEME.textInk,
  },
  reportSendButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
  },
  buttonDisabled: { opacity: 0.45 },
  feedNotice: { fontSize: 11, color: THEME.emerald, fontWeight: "600" },
  feedError: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  feedPost: {
    backgroundColor: THEME.bgSurface2,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.md,
    padding: 11,
    gap: 6,
  },
  feedPostHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  feedTag: {
    alignSelf: "flex-start",
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  feedTagText: { color: THEME.textInverse, fontSize: 9.5, fontWeight: "700" },
  feedTime: { fontSize: 9.5, color: THEME.textSubtle },
  feedStop: { fontSize: 10, fontWeight: "700", color: THEME.emerald },
  feedContent: { fontSize: 12, lineHeight: 17, color: THEME.textInk },
  feedPostFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  feedAuthor: { fontSize: 10, color: THEME.textSubtle },
  likeButton: { minHeight: 38, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8 },
  likeCount: { fontSize: 10.5, fontWeight: "700", color: THEME.emerald },
  loadMoreButton: {
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface2,
  },
  loadMoreText: { fontSize: 11, fontWeight: "700", color: THEME.textInk },
});

function formatRelativeTime(value: string) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} mnt lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.floor(hours / 24)} hr lalu`;
}
