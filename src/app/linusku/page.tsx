"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/linuskuSupabase";
import {
  DEFAULT_LINUSKU_SETTINGS,
  USU_CENTER,
  USU_STOPS,
  mergeLinuskuSettings,
  type BusStop,
  type LinuskuSettings,
  type OccupancyLevel,
} from "@/data/usuRoutes";
import type { LiveBusItem } from "./CartoLinusMap";

interface FeedPostItem {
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
  { label: "Berangkat Pintu 1", icon: "departure_board" },
  { label: "Bus Penuh", icon: "group" },
  { label: "Lagi Ngetem", icon: "hourglass_top" },
  { label: "Macet", icon: "traffic" },
  { label: "Bus Kosong / Lega", icon: "event_seat" },
];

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

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Baru saja";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} mnt lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam lalu`;
  return `${Math.floor(hrs / 24)} hr lalu`;
}

const CartoLinusMap = dynamic(() => import("./CartoLinusMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[400px] sm:h-[580px] rounded-2xl bg-[var(--bg-surface-1)] flex items-center justify-center text-sm font-bold text-[var(--text-ink)]">
      Memuat peta Carto LINUSKU...
    </div>
  ),
});

const POPULAR_ROUTES = [
  {
    id: "lingkar",
    name: "Rute Lingkar Kampus",
    stopsText: "Rektorat - FMIPA - FISIP - Perpustakaan",
    center: USU_CENTER,
    zoom: 16,
  },
  {
    id: "teknik",
    name: "Rute Fakultas Teknik",
    stopsText: "Rektorat - Teknik - FMIPA",
    center: [3.5605, 98.6552] as [number, number],
    zoom: 17,
  },
  {
    id: "asrama",
    name: "Koridor Asrama Mahasiswa",
    stopsText: "Pintu 1 - Asrama - Gelanggang Mahasiswa",
    center: [3.5658, 98.6534] as [number, number],
    zoom: 17,
  },
];

function formatWibClock(date: Date): string {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m} WIB`;
}

export default function LinuskuPage() {
  const [activeNav, setActiveNav] = useState<"map" | "routes" | "stops" | "info">("map");
  const [buses, setBuses] = useState<LiveBusItem[]>([]);
  const [busesLoading, setBusesLoading] = useState(true);
  const [busesError, setBusesError] = useState("");
  const [routePoints, setRoutePoints] = useState<[number, number][]>([]);
  const [stops, setStops] = useState<BusStop[]>(USU_STOPS);
  const [settings, setSettings] = useState<LinuskuSettings>(DEFAULT_LINUSKU_SETTINGS);
  const [liveClock, setLiveClock] = useState<string>("--:-- WIB");
  const [focusPoint, setFocusPoint] = useState<{ lat: number; lng: number; zoom?: number; label?: string } | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [selectedStop, setSelectedStop] = useState<BusStop | null>(null);
  const [stopSearch, setStopSearch] = useState("");

  // Mode Penumpang Aktif ("Saya di Dalam Linus")
  const [passengerSharing, setPassengerSharing] = useState(false);
  const [passengerCapacity, setPassengerCapacity] = useState<OccupancyLevel>("medium");
  const [passengerStatusMsg, setPassengerStatusMsg] = useState("");
  const watchIdRef = useRef<number | null>(null);
  const lastPingAtRef = useRef<number>(0);
  const slowStreakRef = useRef<number>(0);
  const sessionIdRef = useRef<string>("");

  // Global Feed & Quick-Report
  const [feedPosts, setFeedPosts] = useState<FeedPostItem[]>([]);
  const [feedCursor, setFeedCursor] = useState<string | null>(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState("");
  const [feedSubmitting, setFeedSubmitting] = useState(false);
  const [feedNote, setFeedNote] = useState("");
  const [feedNotice, setFeedNotice] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined" && !sessionIdRef.current) {
      const saved = window.sessionStorage.getItem("linus_crowd_sid");
      if (saved) {
        sessionIdRef.current = saved;
      } else {
        const sid = `pax-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        window.sessionStorage.setItem("linus_crowd_sid", sid);
        sessionIdRef.current = sid;
      }
    }
  }, []);

  const loadFeed = useCallback(async (cursor?: string | null) => {
    try {
      setFeedError("");
      const url = cursor
        ? `/linusku/api/feed?limit=10&cursor=${encodeURIComponent(cursor)}`
        : "/linusku/api/feed?limit=10";
      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.posts)) {
        setFeedPosts((prev) => (cursor ? [...prev, ...data.posts] : data.posts));
        setFeedCursor(data.nextCursor || null);
      } else if (!res.ok) {
        setFeedError("Gagal memuat feed kampus.");
      }
    } catch {
      setFeedError("Gagal memuat feed kampus. Periksa koneksi internet Anda.");
    } finally {
      setFeedLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
    const pollTimer = setInterval(() => loadFeed(), 15000);
    const supabase = getSupabaseClient();
    const channel =
      isSupabaseConfigured && supabase
        ? supabase
            .channel("linus_feed_realtime")
            .on(
              "postgres_changes",
              { event: "INSERT", schema: "public", table: "linus_feed_posts" },
              (payload) => {
                const row = payload.new as FeedPostItem | undefined;
                if (!row?.id) return;
                setFeedPosts((prev) =>
                  prev.some((p) => p.id === row.id) ? prev : [row, ...prev]
                );
              }
            )
            .subscribe()
        : null;

    return () => {
      clearInterval(pollTimer);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [loadFeed]);

  const stopPassengerMode = useCallback(async (reason?: string) => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setPassengerSharing(false);
    slowStreakRef.current = 0;
    if (reason) setPassengerStatusMsg(reason);
    if (sessionIdRef.current) {
      await fetch("/linusku/api/crowd-ping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sessionIdRef.current, action: "stop" }),
      }).catch(() => { });
    }
  }, []);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const togglePassengerMode = () => {
    if (passengerSharing) {
      stopPassengerMode("Berbagi lokasi dihentikan.");
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setPassengerStatusMsg("Browser tidak mendukung GPS.");
      return;
    }
    setPassengerSharing(true);
    setPassengerStatusMsg("Mencari sinyal GPS di dalam area USU...");
    slowStreakRef.current = 0;
    lastPingAtRef.current = 0;

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const now = Date.now();
        if (now - lastPingAtRef.current < 7000) return;
        lastPingAtRef.current = now;

        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const speedKmh =
          typeof pos.coords.speed === "number" && Number.isFinite(pos.coords.speed)
            ? Math.max(0, pos.coords.speed * 3.6)
            : 12;

        if (speedKmh < 3) {
          slowStreakRef.current += 1;
          if (slowStreakRef.current >= 4) {
            stopPassengerMode("Otomatis berhenti: terdeteksi berjalan kaki / turun dari bus.");
            return;
          }
        } else {
          slowStreakRef.current = 0;
        }

        try {
          const res = await fetch("/linusku/api/crowd-ping", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId: sessionIdRef.current,
              lat,
              lng,
              speedKmh,
              capacityStatus: passengerCapacity,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.accepted) {
            if (String(data.reason || "").includes("Di luar area")) {
              stopPassengerMode("Otomatis berhenti: keluar dari area Kampus USU.");
            } else {
              setPassengerStatusMsg(data.reason || "Menunggu bus melaju (>= 5 km/jam)...");
            }
            return;
          }
          setPassengerStatusMsg(
            `Aktif tergabung di ${data.cluster?.busId || "Bus"} (${data.cluster?.passengerCount || 1} penumpang)`
          );
          loadPositions();
        } catch {
          setPassengerStatusMsg("Gagal mengirim sinyal GPS.");
        }
      },
      (err) => {
        stopPassengerMode(err.code === 1 ? "Izin lokasi ditolak." : "Sinyal GPS tidak tersedia.");
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
  };

  const submitQuickReport = async (tag: string, customContent?: string) => {
    if (feedSubmitting) return;
    setFeedSubmitting(true);
    setFeedNotice("");
    try {
      const res = await fetch("/linusku/api/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tag,
          content: customContent ?? feedNote,
          stopId: selectedStop?.id || null,
          stopName: selectedStop?.name || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.post) {
        setFeedNotice(data.error || "Laporan gagal dikirim.");
        return;
      }
      setFeedPosts((prev) => [data.post, ...prev]);
      if (customContent === undefined) setFeedNote("");
      setFeedNotice("Laporan terkirim ke Global Feed!");
    } catch {
      setFeedNotice("Terjadi gangguan jaringan.");
    } finally {
      setFeedSubmitting(false);
    }
  };

  const likeFeedPost = async (id: string) => {
    try {
      const response = await fetch("/linusku/api/feed", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.likes_count !== "number") {
        throw new Error(data.error || "Suka belum dapat disimpan. Coba lagi.");
      }
      setFeedPosts((previous) =>
        previous.map((post) =>
          post.id === id ? { ...post, likes_count: data.likes_count } : post
        )
      );
      setFeedNotice("");
    } catch (error) {
      setFeedNotice(
        error instanceof Error ? error.message : "Suka belum dapat disimpan. Coba lagi."
      );
    }
  };

  const nearestBusEstimate = useMemo(() => {
    if (!selectedStop || buses.length === 0) return null;
    let bestBus: LiveBusItem | null = null;
    let bestDist = Infinity;
    for (const b of buses) {
      if (!Number.isFinite(b.lat) || !Number.isFinite(b.lng)) continue;
      const d = haversineMeters(selectedStop.lat, selectedStop.lng, b.lat, b.lng);
      if (d < bestDist) {
        bestDist = d;
        bestBus = b;
      }
    }
    if (!bestBus) return null;
    const estStops = Math.max(0, Math.round(bestDist / 260));
    const estMin = Math.max(1, Math.round((bestDist / 1000 / Math.max(12, bestBus.speedKmh || 18)) * 60));
    return { bus: bestBus, distMeters: Math.round(bestDist), estStops, estMin };
  }, [selectedStop, buses]);

  const loadPositions = useCallback(async () => {
    try {
      const res = await fetch("/linusku/api/positions", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Gagal memuat posisi bus.");
      const list = Array.isArray(data.buses) ? data.buses : [];
      setBuses(list);
      setBusesError("");
      setLiveClock(formatWibClock(new Date()));
    } catch (err) {
      setBusesError(err instanceof Error ? err.message : "Posisi bus belum dapat dimuat.");
    } finally {
      setBusesLoading(false);
    }
  }, []);

  useEffect(() => {
    setLiveClock(formatWibClock(new Date()));
    loadPositions();
    const posTimer = setInterval(loadPositions, 8000);
    const clockTimer = setInterval(() => setLiveClock(formatWibClock(new Date())), 15000);
    return () => {
      clearInterval(posTimer);
      clearInterval(clockTimer);
    };
  }, [loadPositions]);

  useEffect(() => {
    fetch("/linusku/api/route")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.points) && d.points.length >= 2) {
          setRoutePoints(d.points);
        }
      })
      .catch(() => { });

    fetch("/linusku/api/stops", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.stops) && d.stops.length > 0) {
          setStops(d.stops);
        }
      })
      .catch(() => { });

    fetch("/linusku/api/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) {
          setSettings(mergeLinuskuSettings(d.settings));
        }
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fullscreen]);

  const filteredStops = useMemo(() => {
    const q = stopSearch.trim().toLowerCase();
    if (!q) return stops;
    return stops.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        String(s.area || "").toLowerCase().includes(q)
    );
  }, [stops, stopSearch]);

  const averageSpeed = useMemo(() => {
    const speeds = buses.map((b) => Number(b.speedKmh || 0)).filter((v) => v > 0);
    if (!speeds.length) return null;
    return Math.round(speeds.reduce((a, b) => a + b, 0) / speeds.length);
  }, [buses]);

  const handleFocusBus = (bus: LiveBusItem) => {
    setActiveNav("map");
    setFocusPoint({ lat: bus.lat, lng: bus.lng, zoom: 17, label: bus.name });
  };

  const handleFocusStop = (stop: BusStop) => {
    setSelectedStop(stop);
    setActiveNav("map");
    setFocusPoint({ lat: stop.lat, lng: stop.lng, zoom: 17, label: stop.name });
  };

  const handleFocusRoute = (center: [number, number], zoom: number, name: string) => {
    setActiveNav("map");
    setFocusPoint({ lat: center[0], lng: center[1], zoom, label: name });
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: "LINUSKU - Bus Kampus USU", url }).catch(() => { });
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(url).catch(() => { });
    }
  };

  const renderCrowdAndFeedSection = () => (
    <div className="flex flex-col gap-3">
      {/* Mode Penumpang Aktif ("Saya di Dalam Linus") */}
      <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-xl p-3.5 border border-[var(--border-hairline)] shadow-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[var(--bg-surface-2)] text-[var(--text-ink)] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">my_location</span>
            </div>
            <div className="min-w-0">
              <h2 className="text-[13px] font-bold text-[var(--text-ink)] leading-tight">
                Saya di Dalam Linus
              </h2>
              <p className="text-[10.5px] text-[var(--text-subtle)] truncate">
                Bagikan GPS anonim (digabung otomatis per 30m)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={togglePassengerMode}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-[11.5px] font-bold transition-colors shrink-0 ${passengerSharing
                ? "bg-[#ba1a1a] text-white hover:opacity-90"
                : "bg-[#134e35] text-white hover:bg-[#134e35]"
              }`}
          >
            {passengerSharing ? "Berhenti" : "Aktifkan GPS"}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-hairline)]">
          <span className="text-[10.5px] font-semibold text-[var(--text-subtle)]">
            Kapasitas bus:
          </span>
          <div className="flex items-center gap-1">
            {(
              [
                { id: "low", label: "Lega" },
                { id: "medium", label: "Sedang" },
                { id: "full", label: "Penuh" },
              ] as const
            ).map((cap) => (
              <button
                key={cap.id}
                type="button"
                onClick={() => setPassengerCapacity(cap.id)}
                className={`min-h-11 min-w-11 px-3 py-1.5 rounded text-[10.5px] font-bold transition-colors inline-flex items-center justify-center ${passengerCapacity === cap.id
                    ? "bg-[#134e35] text-white"
                    : "bg-[var(--bg-surface-2)] text-[var(--text-subtle)]"
                  }`}
              >
                {cap.label}
              </button>
            ))}
          </div>
        </div>

        {passengerStatusMsg && (
          <p className="text-[11px] font-medium text-[var(--text-ink)] dark:text-[#34d399] bg-[var(--bg-surface-2)] px-2.5 py-1.5 rounded-lg">
            {passengerStatusMsg}
          </p>
        )}
      </div>

      {/* Global Feed & Quick-Report */}
      <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-xl p-3.5 border border-[var(--border-hairline)] shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[18px]">forum</span>
            <h2 className="text-[13px] font-bold text-[var(--text-ink)]">
              Live Campus Feed &amp; Quick-Report
            </h2>
          </div>
          {selectedStop && (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-[#134e35] dark:text-[#34d399] bg-[#134e35]/10 dark:bg-[#10b981]/15 px-2 py-0.5 rounded">
                @{selectedStop.name}
              </span>
              <button
                type="button"
                onClick={() => setSelectedStop(null)}
                className="text-[10px] font-semibold text-[var(--text-subtle)] hover:text-[var(--text-ink)] underline"
              >
                Reset Pilihan
              </button>
            </div>
          )}
        </div>

        {/* 1-Click Quick-Report Tags */}
        <div className="flex flex-wrap gap-1.5">
          {QUICK_REPORT_TAGS.map((qt) => (
            <button
              key={qt.label}
              type="button"
              disabled={feedSubmitting}
              onClick={() => submitQuickReport(qt.label, "")}
              className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] dark:bg-white/5 text-[var(--text-ink)] text-[10.5px] font-bold border border-[var(--border-hairline)] transition-colors disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[13px]">{qt.icon}</span>
              <span>{qt.label}</span>
            </button>
          ))}
        </div>

        {/* Optional Note Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuickReport("Info Umum");
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            aria-label="Catatan laporan kondisi bus"
            value={feedNote}
            onChange={(e) => setFeedNote(e.target.value)}
            placeholder="Tulis info singkat (misal: macet di depan Teknik)..."
            maxLength={240}
            className="min-h-11 flex-1 bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] rounded-lg px-2.5 py-1.5 text-[11.5px] text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35]"
          />
          <button
            type="submit"
            disabled={feedSubmitting || !feedNote.trim()}
            className="min-h-11 px-3 py-1.5 rounded-lg bg-[#134e35] text-white text-[11px] font-bold disabled:opacity-40 hover:bg-[#134e35] transition-colors shrink-0"
          >
            Kirim
          </button>
        </form>

        {feedNotice && (
          <p className="text-[10.5px] font-semibold text-[#134e35] dark:text-[#34d399]">{feedNotice}</p>
        )}

        {/* Feed Timeline */}
        <div className="space-y-2 pt-1 max-h-72 overflow-y-auto pr-0.5">
          {feedLoading ? (
            <p className="text-[11px] text-[var(--text-subtle)]">Memuat feed kampus...</p>
          ) : feedError ? (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-200 text-[11px] flex items-center justify-between gap-2">
              <span>{feedError}</span>
              <button
                type="button"
                onClick={() => loadFeed()}
                className="min-h-11 px-2 font-bold underline shrink-0"
              >
                Coba lagi
              </button>
            </div>
          ) : feedPosts.length === 0 ? (
            <p className="text-[11px] text-[var(--text-subtle)]">Belum ada laporan terbaru.</p>
          ) : (
            feedPosts.map((post) => (
              <div
                key={post.id}
                className="p-2.5 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="px-1.5 py-0.5 rounded bg-[#134e35] text-white text-[9.5px] font-bold shrink-0">
                      {post.tag}
                    </span>
                    {post.stop_name && (
                      <span className="text-[10px] font-semibold text-[#134e35] dark:text-[#34d399] truncate">
                        {post.stop_name}
                      </span>
                    )}
                  </div>
                  <span className="text-[9.5px] text-[var(--text-subtle)] shrink-0">
                    {formatRelativeTime(post.created_at)}
                  </span>
                </div>
                <p className="text-[11.5px] text-[var(--text-ink)] leading-snug">
                  {post.content}
                </p>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[10px] text-[var(--text-subtle)]">{post.author_label}</span>
                  <button
                    type="button"
                    onClick={() => likeFeedPost(post.id)}
                    className="min-h-11 min-w-11 px-2 inline-flex items-center justify-center gap-1 text-[10.5px] font-bold text-[#134e35] dark:text-[#34d399] hover:underline"
                  >
                    <span className="material-symbols-outlined text-[13px]">thumb_up</span>
                    <span>{post.likes_count}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {feedCursor && (
          <button
            type="button"
            onClick={() => loadFeed(feedCursor)}
            className="min-h-11 w-full py-1.5 rounded-lg bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] text-[var(--text-ink)] text-[11px] font-bold transition-colors"
          >
            Muat laporan lainnya
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="w-full min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)]">
      {/* MOBILE VIEW (< lg) — 100% STITCH linusku_maps_layanan */}
      <div className="lg:hidden w-full max-w-md mx-auto px-3.5 pt-3 pb-28 flex flex-col gap-3.5">
        {/* Mobile Brand Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#134e35] flex items-center justify-center text-white shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[20px]">directions_bus</span>
            </div>
            <div className="min-w-0">
              <p className="text-[17px] font-bold text-[var(--text-ink)] tracking-tight leading-tight">
                LINUSKU
              </p>
              <p className="text-[11px] text-[var(--text-subtle)] font-medium leading-none mt-0.5 truncate">
                Layanan transportasi kampus USU
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Bagikan Rute"
              className="w-11 h-11 min-w-11 min-h-11 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-ink)] flex items-center justify-center shadow-xs"
            >
              <span className="material-symbols-outlined text-[18px]">share</span>
            </button>
            <button
              type="button"
              onClick={() => setFullscreen((v) => !v)}
              aria-label="Layar Penuh Peta"
              className="w-11 h-11 min-w-11 min-h-11 rounded-full bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-ink)] flex items-center justify-center shadow-xs"
            >
              <span className="material-symbols-outlined text-[18px]">open_in_new</span>
            </button>
          </div>
        </div>

        {/* 1. Segmented Pill Tabs: Peta Live / Rute / Halte */}
        <div className="flex items-center gap-2" role="tablist" aria-label="Tampilan LINUSKU Mobile">
          <button
            type="button"
            role="tab"
            aria-selected={activeNav === "map"}
            onClick={() => setActiveNav("map")}
            className={`min-h-11 flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-bold transition-all ${activeNav === "map"
                ? "bg-[#134e35] text-white shadow-xs"
                : "bg-[var(--bg-surface-1)] text-[var(--text-subtle)] border border-[var(--border-hairline)]"
              }`}
          >
            <span className={`material-symbols-outlined text-[15px] ${activeNav === "map" ? "text-emerald-100" : "text-[var(--text-ink)]"}`}>
              location_on
            </span>
            <span>Peta Live</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeNav === "routes"}
            onClick={() => setActiveNav("routes")}
            className={`min-h-11 flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-semibold transition-all ${activeNav === "routes"
                ? "bg-[#134e35] text-white shadow-xs"
                : "bg-[var(--bg-surface-1)] text-[var(--text-subtle)] border border-[var(--border-hairline)]"
              }`}
          >
            <span className={`material-symbols-outlined text-[15px] ${activeNav === "routes" ? "text-emerald-100" : "text-[var(--text-ink)]"}`}>
              alt_route
            </span>
            <span>Rute</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeNav === "stops"}
            onClick={() => setActiveNav("stops")}
            className={`min-h-11 flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-semibold transition-all ${activeNav === "stops"
                ? "bg-[#134e35] text-white shadow-xs"
                : "bg-[var(--bg-surface-1)] text-[var(--text-subtle)] border border-[var(--border-hairline)]"
              }`}
          >
            <span className={`material-symbols-outlined text-[15px] ${activeNav === "stops" ? "text-emerald-100" : "text-[var(--text-ink)]"}`}>
              departure_board
            </span>
            <span>Halte</span>
          </button>
        </div>

        {/* 2. Mobile Tab Content: Rute / Halte / Peta Live */}
        {activeNav === "routes" ? (
          <section className="flex flex-col gap-2.5" aria-label="Daftar Rute dan Koridor">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-[14px] font-bold text-[var(--text-ink)] tracking-tight">
                Rute &amp; Koridor ({POPULAR_ROUTES.length})
              </h2>
              <button
                type="button"
                onClick={() => setActiveNav("map")}
                className="min-h-11 px-2 text-[11px] font-semibold text-[#134e35] dark:text-[#34d399] hover:underline"
              >
                Lihat Peta Live
              </button>
            </div>
            {POPULAR_ROUTES.map((route) => (
              <button
                key={route.id}
                type="button"
                onClick={() => handleFocusRoute(route.center, route.zoom, route.name)}
                className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] hover:border-[#134e35]/40 rounded-2xl p-3.5 shadow-xs text-left flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[var(--bg-surface-2)] text-[#134e35] dark:text-[#34d399] flex items-center justify-center shrink-0 border border-[var(--border-hairline)]">
                    <span className="material-symbols-outlined text-[20px]">alt_route</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[var(--text-ink)] truncate">{route.name}</p>
                    <p className="text-[11px] text-[var(--text-subtle)] truncate">{route.stopsText}</p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#134e35] dark:text-[#34d399] shrink-0">Fokus Peta</span>
              </button>
            ))}
          </section>
        ) : activeNav === "stops" ? (
          <section className="flex flex-col gap-2.5" aria-label="Daftar Semua Halte">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-[14px] font-bold text-[var(--text-ink)] tracking-tight">
                Semua Halte ({filteredStops.length})
              </h2>
              <button
                type="button"
                onClick={() => setActiveNav("map")}
                className="min-h-11 px-2 text-[11px] font-semibold text-[#134e35] dark:text-[#34d399] hover:underline"
              >
                Lihat Peta Live
              </button>
            </div>

            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[18px]" aria-hidden="true">
                search
              </span>
              <input
                type="search"
                aria-label="Cari nama halte atau area"
                value={stopSearch}
                onChange={(e) => setStopSearch(e.target.value)}
                placeholder="Cari halte atau fakultas..."
                className="w-full min-h-11 pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-xs text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              />
            </div>

            {filteredStops.length === 0 ? (
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-6 text-center space-y-2">
                <p className="text-xs text-[var(--text-subtle)]">Tidak ada halte yang cocok dengan &ldquo;{stopSearch}&rdquo;.</p>
                <button
                  type="button"
                  onClick={() => setStopSearch("")}
                  className="text-xs font-bold text-[#134e35] dark:text-[#34d399] hover:underline"
                >
                  Reset pencarian
                </button>
              </div>
            ) : (
              filteredStops.map((stop, idx) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => handleFocusStop(stop)}
                  className="w-full text-left bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-2xl p-3.5 shadow-xs flex items-center justify-between hover:border-[#134e35]/30 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-surface-2)] text-[var(--text-ink)] flex items-center justify-center shrink-0 border border-[var(--border-hairline)]">
                      <span className="material-symbols-outlined text-[20px]">departure_board</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-[13px] font-bold text-[var(--text-ink)] truncate">{stop.name}</h3>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#134e35]/10 dark:bg-[#10b981]/15 text-[var(--text-ink)]">
                          #{stop.sequenceOrder || idx + 1}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-subtle)] mt-0.5 truncate">{stop.area}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0 pl-2">
                    <span className="text-[12px] font-bold text-[#134e35] dark:text-[#34d399]">
                      ± {settings.schedule.headwayMinutes} mnt
                    </span>
                    <span className="text-[10px] font-medium text-[var(--text-ink)] bg-[var(--bg-surface-2)] px-1.5 py-0.5 rounded">
                      Fokus Peta
                    </span>
                  </div>
                </button>
              ))
            )}
          </section>
        ) : (
          <>
            {/* 2. Live Campus Bus Map Widget */}
            <section className="relative w-full rounded-2xl bg-[var(--bg-surface-2)] dark:bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] overflow-hidden shadow-sm flex flex-col">
              <CartoLinusMap
                buses={buses}
                stops={stops}
                routePoints={routePoints}
                tileProvider={settings.map.tileProvider}
                focusPoint={focusPoint}
                fullscreen={fullscreen}
                compact
                onToggleFullscreen={() => setFullscreen((v) => !v)}
                onSelectStop={(stop) => setSelectedStop(stop)}
              />
              <div className="bg-[var(--bg-surface-1)] px-3.5 py-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-full bg-[#134e35] text-white flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[15px]">campaign</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[var(--text-ink)] truncate leading-tight">
                      {settings.features.maintenanceMode
                        ? "Layanan dalam pemeliharaan sementara"
                        : selectedStop
                          ? nearestBusEstimate
                            ? `${selectedStop.name}: ${nearestBusEstimate.bus.name || nearestBusEstimate.bus.busId} ± ${nearestBusEstimate.estStops} halte (~${nearestBusEstimate.estMin} mnt)`
                            : `${selectedStop.name}: Belum ada bus aktif`
                          : averageSpeed !== null
                            ? `Lalu lintas kampus: Lancar (${averageSpeed} km/jam)`
                            : "Menunggu armada aktif"}
                    </p>
                    <p className="text-[10px] text-[var(--text-subtle)] truncate leading-tight">
                      Pembaruan {liveClock} • {stops.length} Halte aktif
                    </p>
                  </div>
                </div>
                {selectedStop && (
                  <button
                    type="button"
                    onClick={() => setSelectedStop(null)}
                    className="shrink-0 min-h-9 px-2.5 py-1 rounded-full bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-[10px] font-bold text-[#134e35] dark:text-[#34d399] hover:bg-[var(--bg-surface-3)]"
                  >
                    Reset Pilihan
                  </button>
                )}
              </div>
            </section>

            {/* 3. Bus Status Stats Grid (3 Quick Stat Cards) */}
            <section className="grid grid-cols-3 gap-2.5">
              <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-2xl p-3 flex flex-col items-center text-center border border-[var(--border-hairline)] shadow-xs">
                <div className="w-7 h-7 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] flex items-center justify-center mb-1">
                  <span className="material-symbols-outlined text-[17px]">directions_bus</span>
                </div>
                <span className="text-[10px] font-medium text-[var(--text-subtle)]">Bus Aktif</span>
                <span className="text-[14px] font-bold text-[var(--text-ink)] mt-0.5">{buses.length} unit</span>
              </div>
              <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-2xl p-3 flex flex-col items-center text-center border border-[var(--border-hairline)] shadow-xs">
                <div className="w-7 h-7 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] flex items-center justify-center mb-1">
                  <span className="material-symbols-outlined text-[17px]">alt_route</span>
                </div>
                <span className="text-[10px] font-medium text-[var(--text-subtle)]">Rute Aktif</span>
                <span className="text-[14px] font-bold text-[var(--text-ink)] mt-0.5">{POPULAR_ROUTES.length} Koridor</span>
              </div>
              <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-2xl p-3 flex flex-col items-center text-center border border-[var(--border-hairline)] shadow-xs">
                <div className="w-7 h-7 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] flex items-center justify-center mb-1">
                  <span className="material-symbols-outlined text-[17px]">schedule</span>
                </div>
                <span className="text-[10px] font-medium text-[var(--text-subtle)]">Operasional</span>
                <span className="text-[12px] font-bold text-[var(--text-ink)] mt-0.5 whitespace-nowrap">
                  {settings.service.openingTime} - {settings.service.closingTime}
                </span>
              </div>
            </section>

            {/* Crowdsourcing & Global Feed (Mobile) */}
            {renderCrowdAndFeedSection()}

            {/* 4. CTA Button: Lihat Detail Rute */}
            <section>
              <button
                type="button"
                onClick={() => setActiveNav("routes")}
                className="w-full py-3 px-4 rounded-xl bg-[#134e35] hover:bg-[#0b3826] dark:hover:bg-[#059669] text-white text-[13px] font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <span>Lihat Detail Rute</span>
              </button>
            </section>

            {/* 5. Halte Terdekat Kamu List */}
            <section className="flex flex-col gap-2.5 pt-1">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[14px] font-bold text-[var(--text-ink)] tracking-tight">
                  Halte Terdekat Kamu
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveNav("stops")}
                  className="min-h-11 px-2 text-[11px] font-semibold text-[#134e35] dark:text-[#34d399] hover:underline flex items-center gap-0.5"
                >
                  <span>Semua Halte</span>
                  <span className="material-symbols-outlined text-[13px]">chevron_right</span>
                </button>
              </div>
              {stops.slice(0, 3).map((stop, idx) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => handleFocusStop(stop)}
                  className="w-full text-left bg-[var(--bg-surface-1)] border-[var(--border-hairline)] rounded-2xl p-3.5 border border-[var(--border-hairline)] shadow-xs flex items-center justify-between hover:border-[#134e35]/30 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-surface-2)] text-[var(--text-ink)] flex items-center justify-center shrink-0 border border-[var(--border-hairline)]">
                      <span className="material-symbols-outlined text-[20px]">departure_board</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-[13px] font-bold text-[var(--text-ink)] truncate">{stop.name}</h3>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#134e35]/10 dark:bg-[#10b981]/15 text-[var(--text-ink)]">
                          #{stop.sequenceOrder || idx + 1}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-subtle)] mt-0.5 truncate">{stop.area}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0 pl-2">
                    <span className="text-[12px] font-bold text-[#134e35] dark:text-[#34d399]">
                      ± {settings.schedule.headwayMinutes} mnt
                    </span>
                    <span className="text-[10px] font-medium text-[var(--text-ink)] bg-[var(--bg-surface-2)] px-1.5 py-0.5 rounded">
                      Fokus Peta
                    </span>
                  </div>
                </button>
              ))}
            </section>
          </>
        )}
      </div>

      {/* DESKTOP VIEW (lg+) — 100% STITCH linusku/code.html */}
      <div className="hidden lg:block max-w-[1440px] mx-auto w-full px-3 sm:px-6 py-4 sm:py-6 pb-24">
        {/* Top Micro Bar / Quick Metric */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] px-4 sm:px-5 py-3 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[12px] sm:text-[13px] font-bold text-[var(--text-ink)] uppercase tracking-wider truncate">
              LINUSKU • Layanan Bus Internal Kampus
            </span>
            <span className="hidden md:inline text-[var(--text-subtle)] text-[11px]">
              • Universitas Sumatera Utara
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <div className="flex items-center gap-1.5 text-[var(--text-subtle)]">
              <span className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]">schedule</span>
              <span>
                Pembaruan: <span className="font-bold text-[var(--text-ink)]">{liveClock}</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-surface-3)] dark:bg-[var(--bg-surface-2)] text-[var(--text-ink)] dark:text-[#34d399] text-[10px] font-bold">
              <span className="material-symbols-outlined text-[14px]">sensors</span>
              <span>GPS Live Terhubung</span>
            </div>
          </div>
        </div>

        {/* Main 3-Column Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN: NAVIGATION & HOURS (Col 3) */}
          <aside className="lg:col-span-3 flex flex-col gap-5">
            {/* Header Brand Card */}
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-5 rounded-2xl shadow-sm flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#134e35] flex items-center justify-center text-white shadow-sm shrink-0">
                  <span className="material-symbols-outlined text-[28px]">directions_bus</span>
                </div>
                <div className="flex flex-col">
                  <h1 className="text-[20px] font-extrabold text-[var(--text-ink)] tracking-tight leading-tight">
                    LINUSKU
                  </h1>
                  <span className="text-[10px] text-[#134e35] dark:text-[#34d399] uppercase font-bold tracking-wider">
                    USU Smart Shuttle
                  </span>
                </div>
              </div>
              <p className="text-[13px] text-[var(--text-subtle)] leading-relaxed">
                Pantau bus kampus, rute, dan halte secara langsung di seluruh area Padang Bulan.
              </p>
            </div>

            {/* Service Navigation Menu */}
            <nav aria-label="Menu LINUSKU" className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-2 rounded-2xl shadow-sm flex flex-col gap-1.5">
              <button
                type="button"
                aria-current={activeNav === "map" ? "page" : undefined}
                aria-pressed={activeNav === "map"}
                onClick={() => setActiveNav("map")}
                className={`min-h-11 w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13px] transition-all text-left ${activeNav === "map"
                    ? "bg-[#134e35] text-white font-bold shadow-sm"
                    : "hover:bg-[var(--bg-surface-2)] dark:hover:bg-white/5 text-[var(--text-subtle)]"
                  }`}
              >
                <span className="material-symbols-outlined text-[20px]">map</span>
                <span>Peta &amp; Bus</span>
              </button>
              <button
                type="button"
                aria-current={activeNav === "routes" ? "page" : undefined}
                aria-pressed={activeNav === "routes"}
                onClick={() => setActiveNav("routes")}
                className={`min-h-11 w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13px] transition-all text-left ${activeNav === "routes"
                    ? "bg-[#134e35] text-white font-bold shadow-sm"
                    : "hover:bg-[var(--bg-surface-2)] dark:hover:bg-white/5 text-[var(--text-subtle)]"
                  }`}
              >
                <span className="material-symbols-outlined text-[20px]">alt_route</span>
                <span>Rute &amp; Koridor</span>
              </button>
              <button
                type="button"
                aria-current={activeNav === "stops" ? "page" : undefined}
                aria-pressed={activeNav === "stops"}
                onClick={() => setActiveNav("stops")}
                className={`min-h-11 w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13px] transition-all text-left ${activeNav === "stops"
                    ? "bg-[#134e35] text-white font-bold shadow-sm"
                    : "hover:bg-[var(--bg-surface-2)] dark:hover:bg-white/5 text-[var(--text-subtle)]"
                  }`}
              >
                <span className="material-symbols-outlined text-[20px]">departure_board</span>
                <span>Daftar Halte</span>
                <span className="ml-auto px-2 py-0.5 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-ink)] text-[10px] font-bold">
                  {stops.length} Halte
                </span>
              </button>
              <button
                type="button"
                aria-current={activeNav === "info" ? "page" : undefined}
                aria-pressed={activeNav === "info"}
                onClick={() => setActiveNav("info")}
                className={`min-h-11 w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13px] transition-all text-left ${activeNav === "info"
                    ? "bg-[#134e35] text-white font-bold shadow-sm"
                    : "hover:bg-[var(--bg-surface-2)] dark:hover:bg-white/5 text-[var(--text-subtle)]"
                  }`}
              >
                <span className="material-symbols-outlined text-[20px]">info</span>
                <span>Informasi Layanan</span>
              </button>
            </nav>

            {/* Jam Operasional Card */}
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-5 rounded-2xl shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[20px]">timelapse</span>
                  <h2 className="text-[14px] text-[var(--text-ink)] font-bold">Jam Operasional</h2>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-surface-3)] text-[var(--text-ink)] text-[10px] font-semibold">
                  {settings.features.maintenanceMode ? "Pemeliharaan" : "Aktif Hari Ini"}
                </span>
              </div>
              <div className="flex flex-col gap-3 text-[13px]">
                <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[var(--bg-surface-2)]">
                  <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[20px] mt-0.5">schedule</span>
                  <div className="flex flex-col">
                    <span className="text-[14px] font-semibold text-[var(--text-ink)]">Senin - Jumat</span>
                    <span className="text-[11px] font-semibold text-[var(--text-subtle)]">
                      {settings.service.openingTime} - {settings.service.closingTime} WIB
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[var(--bg-surface-2)]">
                  <span className={`material-symbols-outlined text-[20px] mt-0.5 ${settings.service.serviceDays.includes(6) ? "text-[#134e35] dark:text-[#34d399]" : "text-[#ba1a1a] dark:text-rose-300"}`}>
                    {settings.service.serviceDays.includes(6) ? "schedule" : "block"}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-[14px] font-semibold text-[var(--text-ink)]">Sabtu</span>
                    <span className={`text-[11px] font-semibold ${settings.service.serviceDays.includes(6) ? "text-[var(--text-subtle)]" : "text-[#ba1a1a] dark:text-rose-300"}`}>
                      {settings.service.serviceDays.includes(6)
                        ? `${settings.service.openingTime} - ${settings.service.closingTime} WIB`
                        : "Tidak beroperasi"}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[var(--bg-surface-2)]">
                  <span className={`material-symbols-outlined text-[20px] mt-0.5 ${settings.service.serviceDays.includes(0) ? "text-[#134e35] dark:text-[#34d399]" : "text-[#ba1a1a] dark:text-rose-300"}`}>
                    {settings.service.serviceDays.includes(0) ? "schedule" : "block"}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-[14px] font-semibold text-[var(--text-ink)]">Minggu / Libur Nasional</span>
                    <span className={`text-[11px] font-semibold ${settings.service.serviceDays.includes(0) ? "text-[var(--text-subtle)]" : "text-[#ba1a1a] dark:text-rose-300"}`}>
                      {settings.service.serviceDays.includes(0)
                        ? `${settings.service.openingTime} - ${settings.service.closingTime} WIB`
                        : "Tidak beroperasi"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="pt-2 flex items-center justify-between text-[var(--text-subtle)] text-[10px] font-bold">
                <span>Interval kedatangan: ± {settings.schedule.headwayMinutes} menit</span>
                <span className="text-[#134e35] dark:text-[#34d399]">Gratis Mahasiswa</span>
              </div>
            </div>

            {/* Tips Card */}
            <div className="bg-[#134e35] text-white p-5 rounded-2xl shadow-sm flex flex-col gap-2 relative overflow-hidden">
              <div className="flex items-center gap-2 text-emerald-100">
                <span className="material-symbols-outlined text-[18px]">electric_bolt</span>
                <span className="text-[12px] font-bold tracking-wider uppercase">Tips LINUSKU</span>
              </div>
              <p className="text-[11px] text-[#e3f5e6] leading-relaxed">
                Naik dan turunlah hanya di halte yang telah ditentukan. Tunjukkan Kartu Tanda Mahasiswa (KTM) fisik maupun digital bila diminta oleh pramudi.
              </p>
            </div>
          </aside>

          {/* CENTER COLUMN: INTERACTIVE CARTO LIVE MAP (Col 6) */}
          <section className="lg:col-span-6 flex flex-col gap-4">
            <div
              role={fullscreen ? "dialog" : undefined}
              aria-modal={fullscreen ? true : undefined}
              aria-label={fullscreen ? "Peta LINUSKU layar penuh" : undefined}
              className={`bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-3 rounded-3xl shadow-md flex flex-col relative overflow-hidden ${fullscreen ? "fixed inset-3 z-50" : ""
                }`}
            >
              <CartoLinusMap
                buses={buses}
                stops={stops}
                routePoints={routePoints}
                tileProvider={settings.map.tileProvider}
                focusPoint={focusPoint}
                fullscreen={fullscreen}
                onToggleFullscreen={() => setFullscreen((v) => !v)}
                onSelectStop={(stop) => setSelectedStop(stop)}
              />

              {/* Bottom Micro Status Strip */}
              <div className="mt-3 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[var(--text-subtle)] text-[11px] bg-[var(--bg-surface-2)] rounded-xl">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]">verified</span>
                  <span>
                    {selectedStop
                      ? nearestBusEstimate
                        ? `${selectedStop.name}: ${nearestBusEstimate.bus.name || nearestBusEstimate.bus.busId} ± ${nearestBusEstimate.estStops} halte (~${nearestBusEstimate.estMin} mnt)`
                        : `${selectedStop.name}: Belum ada bus aktif`
                      : averageSpeed !== null
                        ? `Lalu lintas kampus: Lancar (Kecepatan rata-rata ${averageSpeed} km/jam)`
                        : "Menunggu armada aktif"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {selectedStop && (
                    <button
                      type="button"
                      onClick={() => setSelectedStop(null)}
                      className="min-h-11 px-2.5 text-[11px] text-[#134e35] dark:text-[#34d399] font-bold hover:underline"
                    >
                      Reset Pilihan
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFullscreen((v) => !v)}
                    className="min-h-11 px-2 text-[11px] text-[var(--text-ink)] dark:text-[#34d399] font-bold hover:underline flex items-center gap-1"
                  >
                    <span>{fullscreen ? "Tutup layar penuh" : "Buka tampilan layar penuh"}</span>
                    <span className="material-symbols-outlined text-[14px]">
                      {fullscreen ? "close_fullscreen" : "open_in_full"}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Crowdsourcing & Global Feed (Desktop) */}
            {renderCrowdAndFeedSection()}

            {/* Dynamic Sub-Panel when user selects Halte / Rute / Info */}
            {activeNav === "routes" && (
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-5 rounded-2xl shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[16px] font-bold text-[var(--text-ink)]">Rute &amp; Koridor LINUSKU</h2>
                  <span className="text-[11px] font-semibold text-[#134e35] dark:text-[#34d399]">
                    {POPULAR_ROUTES.length} Koridor Aktif
                  </span>
                </div>
                <div className="space-y-2.5">
                  {POPULAR_ROUTES.map((route) => (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => handleFocusRoute(route.center, route.zoom, route.name)}
                      className="w-full p-3.5 rounded-xl bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] border border-[var(--border-hairline)] text-left flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-[#134e35] text-white flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[18px]">alt_route</span>
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-[var(--text-ink)] truncate">{route.name}</p>
                          <p className="text-[11px] text-[var(--text-subtle)] truncate">{route.stopsText}</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#134e35] dark:text-[#34d399] shrink-0">
                        Fokus Peta
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeNav === "stops" && (
              <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-5 rounded-2xl shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <h2 className="text-[16px] font-bold text-[var(--text-ink)]">
                    Daftar Halte Resmi USU ({filteredStops.length})
                  </h2>
                  <div className="relative w-full sm:w-64">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] text-[16px]" aria-hidden="true">
                      search
                    </span>
                    <input
                      type="search"
                      aria-label="Cari nama halte atau area"
                      value={stopSearch}
                      onChange={(e) => setStopSearch(e.target.value)}
                      placeholder="Cari halte atau fakultas..."
                      className="w-full min-h-10 pl-8 pr-3 py-1.5 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-xs text-[var(--text-ink)] placeholder:text-[var(--text-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    />
                  </div>
                </div>
                {filteredStops.length === 0 ? (
                  <p className="text-xs text-[var(--text-subtle)] py-2">
                    Tidak ada halte yang cocok dengan &ldquo;{stopSearch}&rdquo;.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredStops.map((stop) => (
                      <button
                        key={stop.id}
                        type="button"
                        onClick={() => handleFocusStop(stop)}
                        className="p-3 rounded-xl bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] text-left flex items-center gap-2.5 transition-colors"
                      >
                        <span className="w-7 h-7 rounded-lg bg-[#134e35] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                          {stop.sequenceOrder}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-[var(--text-ink)] truncate">{stop.name}</p>
                          <p className="text-[11px] text-[var(--text-subtle)] truncate">{stop.area}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeNav === "info" && (
              <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] p-5 rounded-2xl shadow-sm space-y-2.5">
                <h2 className="text-[16px] font-bold text-[var(--text-ink)]">Informasi Layanan LINUSKU</h2>
                <p className="text-[13px] text-[var(--text-subtle)] leading-relaxed">
                  LINUSKU adalah layanan bus listrik kampus Universitas Sumatera Utara untuk mobilitas mahasiswa antar fakultas, perpustakaan, rektorat, dan asrama secara gratis.
                </p>
              </div>
            )}

            {/* Campus Transit Banner */}
            <div className="bg-[var(--bg-surface-1)] border-[var(--border-hairline)] p-4 rounded-2xl shadow-sm flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-[var(--bg-surface-2)] dark:bg-[var(--bg-surface-2)] flex items-center justify-center text-[var(--text-ink)] dark:text-[#34d399] shrink-0">
                <span className="material-symbols-outlined text-[28px]">electric_car</span>
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="text-[10px] text-[#134e35] dark:text-[#34d399] font-bold uppercase">
                  Armada Ramah Lingkungan
                </span>
                <h3 className="text-[14px] text-[var(--text-ink)] font-bold truncate">
                  Shuttle Bus Listrik Generasi Baru USU
                </h3>
                <p className="text-[11px] text-[var(--text-subtle)] line-clamp-1">
                  Dilengkapi pendingin ruangan, USB charger port, dan fasilitas ramah disabilitas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveNav("info")}
                className="hidden sm:flex min-h-11 items-center justify-center px-4 py-2.5 rounded-full bg-[var(--bg-surface-2)] hover:bg-[#134e35] hover:text-white text-[var(--text-ink)] text-[11px] font-bold transition-colors shrink-0"
              >
                Detail Armada
              </button>
            </div>
          </section>

          {/* RIGHT COLUMN: BUS STATUS & ROUTES (Col 3) */}
          <aside className="lg:col-span-3 flex flex-col gap-5">
            {/* Bus Aktif Panel */}
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-5 rounded-2xl shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-[18px] font-bold text-[var(--text-ink)] tracking-tight">Bus Aktif</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#134e35] text-white text-[13px] font-bold">
                    {buses.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={loadPositions}
                  className="min-h-11 px-2 text-[#134e35] dark:text-[#34d399] hover:underline text-[11px] font-bold"
                >
                  Refresh
                </button>
              </div>

              {busesLoading ? (
                <p className="text-xs text-[var(--text-subtle)]" role="status">Memuat posisi armada...</p>
              ) : busesError ? (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs space-y-2">
                  <p>{busesError}</p>
                  <button type="button" onClick={loadPositions} className="min-h-11 px-2 font-bold underline">
                    Coba lagi
                  </button>
                </div>
              ) : buses.length === 0 ? (
                <p className="text-xs text-[var(--text-subtle)]">Belum ada armada aktif saat ini.</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {buses.map((bus, idx) => (
                    <button
                      key={bus.busId}
                      type="button"
                      onClick={() => handleFocusBus(bus)}
                      className="w-full text-left p-3 rounded-2xl bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-2)] transition-all flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-[#134e35] flex items-center justify-center text-white shrink-0">
                            <span className="material-symbols-outlined text-[20px]">directions_bus</span>
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-[14px] text-[var(--text-ink)] font-bold truncate">
                              {bus.name || `Bus ${String(idx + 1).padStart(2, "0")}`}
                            </span>
                            <span className="text-[10px] text-[var(--text-subtle)] font-bold">
                              {bus.busId}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            bus.occupancy === "low"
                              ? "bg-emerald-100 text-emerald-800"
                              : bus.occupancy === "full"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {bus.occupancy === "low" ? "Lega" : bus.occupancy === "full" ? "Penuh" : "Sedang"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 text-[var(--text-subtle)] text-[11px]">
                        <span className="truncate">
                          {bus.nextStopName ? `Menuju: ${bus.nextStopName}` : "Koridor Kampus USU"}
                        </span>
                        <span className="font-semibold text-[var(--text-ink)] shrink-0">
                          {bus.etaMinutes
                            ? `Eta ${bus.etaMinutes}m`
                            : Number(bus.speedKmh) > 0
                              ? `${Math.round(Number(bus.speedKmh))} km/j`
                              : "--"}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Rute Populer Panel */}
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] p-5 rounded-2xl shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-bold text-[var(--text-ink)] tracking-tight">Rute Populer</h2>
                <span className="material-symbols-outlined text-[var(--text-subtle)] text-[18px]">trending_up</span>
              </div>
              <div className="flex flex-col gap-3">
                {POPULAR_ROUTES.map((route) => (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => handleFocusRoute(route.center, route.zoom, route.name)}
                    className="w-full text-left p-3.5 rounded-2xl bg-[var(--bg-surface-2)] hover:bg-[var(--bg-surface-3)] transition-all group flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[var(--bg-surface-3)] flex items-center justify-center text-[var(--text-ink)] group-hover:bg-[#134e35] group-hover:text-white transition-colors shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-[18px]">route</span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[14px] text-[var(--text-ink)] font-bold truncate">
                          {route.name}
                        </span>
                        <span className="text-[11px] text-[var(--text-subtle)] line-clamp-2 leading-snug">
                          {route.stopsText}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") window.print();
                }}
                className="min-h-11 w-full py-2.5 rounded-full bg-[#134e35] hover:bg-[#0b3826] dark:hover:bg-[#059669] text-white text-[11px] font-bold transition-colors flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]">map</span>
                <span>Cetak Panduan Rute</span>
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
