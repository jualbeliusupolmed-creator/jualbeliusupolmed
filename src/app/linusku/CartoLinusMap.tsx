"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { USU_CENTER, USU_MAP_BOUNDS, USU_STOPS, type BusStop } from "@/data/usuRoutes";

export interface LiveBusItem {
  busId: string;
  name: string;
  lat: number;
  lng: number;
  speedKmh?: number;
  occupancy?: string;
  isOperating?: boolean;
  nextStopName?: string;
  etaMinutes?: number | null;
}

interface CartoLinusMapProps {
  buses: LiveBusItem[];
  stops?: BusStop[];
  routePoints?: [number, number][];
  tileProvider?: "carto_voyager" | "pmtiles_r2" | "osm";
  focusPoint?: { lat: number; lng: number; zoom?: number; label?: string } | null;
  fullscreen?: boolean;
  compact?: boolean;
  onToggleFullscreen?: () => void;
  onSelectStop?: (stop: BusStop) => void;
}

const CARTO_VOYAGER_BASE = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const FALLBACK_OSM_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const SATELLITE_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const CARTO_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';
const SATELLITE_ATTRIBUTION = "Tiles &copy; Esri";

function getCartoTileUrl(): string {
  const apiKey = (process.env.NEXT_PUBLIC_CARTO_API_KEY || "").trim();
  if (apiKey) {
    return `${CARTO_VOYAGER_BASE}?key=${encodeURIComponent(apiKey)}`;
  }
  return CARTO_VOYAGER_BASE;
}

function escapeHtml(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function CartoLinusMap({
  buses,
  stops = USU_STOPS,
  routePoints = [],
  tileProvider = "carto_voyager",
  focusPoint = null,
  fullscreen = false,
  compact = false,
  onToggleFullscreen,
  onSelectStop,
}: CartoLinusMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const busLayerRef = useRef<L.LayerGroup | null>(null);
  const stopLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const [locating, setLocating] = useState(false);
  const [mapMode, setMapMode] = useState<"city" | "satellite">("city");

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: USU_CENTER,
      zoom: 16,
      minZoom: 15,
      maxZoom: 19,
      zoomControl: false,
      maxBounds: L.latLngBounds(USU_MAP_BOUNDS[0], USU_MAP_BOUNDS[1]).pad(0.18),
      maxBoundsViscosity: 0.75,
    });

    routeLayerRef.current = L.layerGroup().addTo(map);
    stopLayerRef.current = L.layerGroup().addTo(map);
    busLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (el.clientWidth > 0 && el.clientHeight > 0) {
              map.invalidateSize({ pan: false });
            }
          })
        : null;
    resizeObserver?.observe(el);

    return () => {
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
      routeLayerRef.current = null;
      stopLayerRef.current = null;
      busLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
      baseLayerRef.current = null;
    }

    if (mapMode === "satellite") {
      const satLayer = L.tileLayer(SATELLITE_TILE_URL, {
        attribution: SATELLITE_ATTRIBUTION,
        maxZoom: 19,
      }).addTo(map);
      baseLayerRef.current = satLayer;
      return;
    }

    if (tileProvider === "osm") {
      const osmLayer = L.tileLayer(FALLBACK_OSM_URL, {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);
      baseLayerRef.current = osmLayer;
      return;
    }

    const primaryLayer = L.tileLayer(getCartoTileUrl(), {
      attribution: CARTO_ATTRIBUTION,
      maxZoom: 19,
      subdomains: "abcd",
    });

    let switchedToFallback = false;
    primaryLayer.on("tileerror", () => {
      if (switchedToFallback) return;
      switchedToFallback = true;
      if (map.hasLayer(primaryLayer)) map.removeLayer(primaryLayer);
      const osmLayer = L.tileLayer(FALLBACK_OSM_URL, {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);
      baseLayerRef.current = osmLayer;
    });

    primaryLayer.addTo(map);
    baseLayerRef.current = primaryLayer;
  }, [mapMode, tileProvider]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const timer = setTimeout(() => map.invalidateSize(), 120);
    return () => clearTimeout(timer);
  }, [fullscreen]);

  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const rawCoords: [number, number][] =
      routePoints.length >= 2 ? routePoints : stops.map((s) => [s.lat, s.lng]);
    const coords = rawCoords.filter(
      (pt) => Array.isArray(pt) && Number.isFinite(pt[0]) && Number.isFinite(pt[1])
    );
    if (coords.length < 2) return;

    L.polyline(coords, {
      color: "#003622",
      weight: 7,
      opacity: 0.9,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(layer);

    L.polyline(coords, {
      color: "#d1ee7c",
      weight: 3,
      opacity: 0.95,
      dashArray: "8 8",
      lineCap: "round",
      lineJoin: "round",
    }).addTo(layer);
  }, [routePoints, stops]);

  useEffect(() => {
    const layer = stopLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    stops.forEach((stop) => {
      if (!Number.isFinite(stop.lat) || !Number.isFinite(stop.lng)) return;
      const icon = L.divIcon({
        className: "",
        iconSize: [20, 20],
        iconAnchor: [10, 10],
        html: `<div style="width:20px;height:20px;border-radius:9999px;background:#ffffff;border:4px solid #003622;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,54,34,0.28)"><div style="width:6px;height:6px;border-radius:9999px;background:#506600"></div></div>`,
      });
      const marker = L.marker([stop.lat, stop.lng], { icon }).addTo(layer);
      marker.bindPopup(
        `<div style="font-family:Plus Jakarta Sans,sans-serif;min-width:140px"><strong style="color:#003622;font-size:13px">${escapeHtml(
          stop.name
        )}</strong><div style="color:#404943;font-size:11px;margin-top:2px">${escapeHtml(
          stop.area || "Halte USU"
        )}</div></div>`
      );
      marker.on("click", () => onSelectStop?.(stop));
    });
  }, [stops, onSelectStop]);

  useEffect(() => {
    const layer = busLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    buses.forEach((bus, idx) => {
      if (!Number.isFinite(bus.lat) || !Number.isFinite(bus.lng)) return;
      const shortNum = bus.busId.replace(/\D+/g, "") || String(idx + 1).padStart(2, "0");
      const icon = L.divIcon({
        className: "",
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        html: `<div style="width:36px;height:36px;border-radius:9999px;background:#003622;border:3px solid #d1ee7c;color:#d1ee7c;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,54,34,0.35);font-family:Plus Jakarta Sans,sans-serif">${escapeHtml(
          shortNum
        )}</div>`,
      });
      const marker = L.marker([bus.lat, bus.lng], { icon }).addTo(layer);
      const speedLabel = bus.speedKmh ? `${Math.round(bus.speedKmh)} km/jam` : "Beroperasi";
      const occ = bus.occupancy === "low"
        ? { label: "Lega", bg: "#d1fae5", color: "#065f46" }
        : bus.occupancy === "full"
        ? { label: "Penuh", bg: "#fee2e2", color: "#991b1b" }
        : { label: "Sedang", bg: "#fef3c7", color: "#92400e" };
      marker.bindPopup(
        `<div style="font-family:Plus Jakarta Sans,sans-serif;min-width:155px"><strong style="color:#003622;font-size:13px">${escapeHtml(
          bus.name || bus.busId
        )}</strong><div style="display:flex;align-items:center;gap:6px;margin-top:4px"><span style="background:${occ.bg};color:${occ.color};padding:2px 6px;border-radius:4px;font-size:10px;font-weight:700">${occ.label}</span><span style="color:#404943;font-size:11px">${escapeHtml(speedLabel)}</span></div></div>`
      );
    });
  }, [buses]);

  const safeFlyTo = (map: L.Map, lat: number, lng: number, zoom: number, duration = 0.65) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    map.invalidateSize({ pan: false });
    const size = map.getSize();
    if (!size || size.x <= 0 || size.y <= 0) return;
    try {
      map.flyTo([lat, lng], zoom, { duration });
    } catch {
      map.setView([lat, lng], zoom);
    }
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusPoint) return;
    safeFlyTo(map, focusPoint.lat, focusPoint.lng, focusPoint.zoom || 17, 0.65);
  }, [focusPoint]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();

  const handleLocateUser = () => {
    const map = mapRef.current;
    if (!map) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      safeFlyTo(map, USU_CENTER[0], USU_CENTER[1], 16, 0.5);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
        userLayerRef.current?.clearLayers();
        L.circleMarker([latitude, longitude], {
          radius: 8,
          color: "#003622",
          fillColor: "#ceeb7a",
          fillOpacity: 0.95,
          weight: 2.5,
        }).addTo(userLayerRef.current!);
        safeFlyTo(map, latitude, longitude, 17, 0.65);
      },
      () => {
        setLocating(false);
        safeFlyTo(map, USU_CENTER[0], USU_CENTER[1], 16, 0.5);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden bg-[#eaf4eb] select-none ${
        fullscreen
          ? "h-[calc(100dvh-9rem)]"
          : compact
          ? "h-[310px]"
          : "h-[400px] sm:h-[580px]"
      }`}
    >
      <div ref={containerRef} className="w-full h-full z-0" aria-label="Peta Live Bus LINUSKU USU" />

      {/* Map Mode Switcher (Top-Left: Peta / Satelit) */}
      <div
        role="group"
        aria-label="Mode tampilan peta"
        className="absolute top-4 left-4 z-[400] flex items-center gap-1 bg-white/95 p-1 rounded-2xl shadow-md border border-[#e2f0e6]"
      >
        <button
          type="button"
          onClick={() => setMapMode("city")}
          aria-pressed={mapMode === "city"}
          className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors ${
            mapMode === "city"
              ? "bg-[#134e35] text-[#d1ee7c] shadow-xs"
              : "text-[#404943] hover:bg-[var(--bg-surface-2)]"
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">map</span>
          <span>Peta</span>
        </button>
        <button
          type="button"
          onClick={() => setMapMode("satellite")}
          aria-pressed={mapMode === "satellite"}
          className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors ${
            mapMode === "satellite"
              ? "bg-[#134e35] text-[#d1ee7c] shadow-xs"
              : "text-[#404943] hover:bg-[var(--bg-surface-2)]"
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">satellite_alt</span>
          <span>Satelit</span>
        </button>
      </div>

      {/* Map Floating Controls (Top-Right) */}
      <div className="absolute top-4 right-4 z-[400] flex flex-col gap-1.5 bg-white/95 p-1.5 rounded-2xl shadow-md border border-[#e2f0e6]">
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Perbesar Peta"
          title="Perbesar Peta"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#003622] hover:bg-[var(--bg-surface-2)] transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
        </button>
        <div className="w-6 h-px bg-[var(--bg-surface-3)] mx-auto" />
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Perkecil Peta"
          title="Perkecil Peta"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#003622] hover:bg-[var(--bg-surface-2)] transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">remove</span>
        </button>
        <div className="w-6 h-px bg-[var(--bg-surface-3)] mx-auto" />
        <button
          type="button"
          onClick={handleLocateUser}
          aria-label="Lokasi Saat Ini"
          title="Lokasi Saat Ini"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#134e35] dark:text-[#34d399] hover:bg-[var(--bg-surface-2)] transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">
            {locating ? "hourglass_top" : "my_location"}
          </span>
        </button>
        {onToggleFullscreen && (
          <>
            <div className="w-6 h-px bg-[var(--bg-surface-3)] mx-auto" />
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={fullscreen ? "Keluar layar penuh" : "Layar penuh"}
              title={fullscreen ? "Keluar layar penuh" : "Layar penuh"}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[#003622] hover:bg-[var(--bg-surface-2)] transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">
                {fullscreen ? "close_fullscreen" : "open_in_full"}
              </span>
            </button>
          </>
        )}
      </div>

      {/* Map Floating Legend (Bottom-Left) */}
      <div className="absolute bottom-4 left-4 z-[400] bg-white/95 px-3 py-2 rounded-xl shadow-sm flex flex-wrap items-center gap-3.5 text-[#404943] text-[10px] font-bold border border-[#e2f0e6]">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-1.5 rounded-full bg-[#134e35] inline-block" />
          <span>Jalur Bus Utama</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#134e35] text-white dark:bg-[#10b981] border border-[#003622] inline-block" />
          <span>Bus Aktif</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#003622] inline-block" />
          <span>Halte Transit</span>
        </div>
      </div>
    </div>
  );
}
