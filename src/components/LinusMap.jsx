"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_ETA_SETTINGS,
  ROUTE_POLYLINE,
  USU_CENTER,
  USU_MAP_BOUNDS,
  USU_STOPS,
  estimateEtaMinutes,
  getUpcomingStop,
} from "@/lib/linusku/usuRoutes";
import {
  createBusMarkerElement,
  createBusPopupElement,
  createMapTooltip,
} from "@/lib/linusku/mapDom";

const CARTO_VOYAGER_URL = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const CARTO_DARK_URL = "https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png";
const FALLBACK_OSM_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

function sanitizeCartoTileUrl(rawUrl, fallbackUrl) {
  const trimmed = rawUrl?.trim();
  if (!trimmed || trimmed.includes("basemaps.cartocdn.com")) return FALLBACK_OSM_URL;
  return trimmed;
}

const CITY_TILE_URL = sanitizeCartoTileUrl(
  process.env.NEXT_PUBLIC_LINUSKU_MAP_TILE_URL || process.env.NEXT_PUBLIC_MAP_TILE_URL,
  FALLBACK_OSM_URL
);

const CITY_DARK_TILE_URL = FALLBACK_OSM_URL;

const SATELLITE_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

const SATELLITE_LABELS_URL =
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png";

const CARTO_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

const [[SOUTH, WEST], [NORTH, EAST]] = USU_MAP_BOUNDS;
const OUTSIDE_CAMPUS_MASK = [
  [
    [-90, -180],
    [-90, 180],
    [90, 180],
    [90, -180],
  ],
  [
    [SOUTH, WEST],
    [NORTH, WEST],
    [NORTH, EAST],
    [SOUTH, EAST],
  ],
];

const occupancyLabel = { low: "Lega", medium: "Sedang", full: "Penuh" };
const occupancyColor = { low: "#10b981", medium: "#f59e0b", full: "#ef4444" };

export default function LinusMap({
  buses = [],
  stops = USU_STOPS,
  routePolyline = ROUTE_POLYLINE,
  selectedStopId = null,
  onSelectStop,
  onLocateMe,
  isLocating = false,
  currentLocation = null,
  etaSettings = DEFAULT_ETA_SETTINGS,
  heightClass = "h-full min-h-[340px] lg:min-h-[460px]",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef({
    tile: null,
    labels: null,
    route: null,
    stops: null,
    buses: null,
    user: null,
  });
  const [mapMode, setMapMode] = useState("city"); // "city" | "satellite"
  const [isDark, setIsDark] = useState(false);

  // Watch dark mode class on <html>
  useEffect(() => {
    const checkDark = () => setIsDark(document.documentElement.classList.contains("dark"));
    checkDark();
    const observer = new MutationObserver(checkDark);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  // Initialize Leaflet map once on client
  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: USU_CENTER,
        zoom: 16,
        minZoom: 15,
        maxZoom: 19,
        maxBounds: USU_MAP_BOUNDS,
        maxBoundsViscosity: 0.85,
        zoomControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      // Soft mask outside USU campus
      L.polygon(OUTSIDE_CAMPUS_MASK, {
        stroke: false,
        fillColor: "#0a1710",
        fillOpacity: 0.14,
        interactive: false,
      }).addTo(map);

      layersRef.current.route = L.layerGroup().addTo(map);
      layersRef.current.stops = L.layerGroup().addTo(map);
      layersRef.current.buses = L.layerGroup().addTo(map);
      layersRef.current.user = L.layerGroup().addTo(map);

      mapRef.current = map;
      // Trigger tile/layer sync
      setMapMode((m) => m);
    }

    initMap();
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update CARTO / Satellite tile layers
  useEffect(() => {
    let active = true;
    async function syncTiles() {
      const map = mapRef.current;
      if (!map) return;
      const L = (await import("leaflet")).default;
      if (!active) return;

      if (layersRef.current.tile) {
        map.removeLayer(layersRef.current.tile);
        layersRef.current.tile = null;
      }
      if (layersRef.current.labels) {
        map.removeLayer(layersRef.current.labels);
        layersRef.current.labels = null;
      }

      if (mapMode === "satellite") {
        layersRef.current.tile = L.tileLayer(SATELLITE_TILE_URL, {
          attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics",
          maxZoom: 19,
        }).addTo(map);
        layersRef.current.labels = L.tileLayer(SATELLITE_LABELS_URL, {
          attribution: CARTO_ATTRIBUTION,
          subdomains: "abcd",
          maxZoom: 19,
        }).addTo(map);
      } else {
        const primaryUrl = isDark ? CITY_DARK_TILE_URL : CITY_TILE_URL;
        const tileLayer = L.tileLayer(primaryUrl, {
          attribution: CARTO_ATTRIBUTION,
          subdomains: "abcd",
          maxZoom: 19,
        });
        let switchedToFallback = false;
        tileLayer.on("tileerror", () => {
          if (!switchedToFallback && mapRef.current) {
            switchedToFallback = true;
            tileLayer.setUrl(FALLBACK_OSM_URL);
          }
        });
        layersRef.current.tile = tileLayer.addTo(map);
      }
      setTimeout(() => map.invalidateSize(), 150);
    }
    syncTiles();
    return () => {
      active = false;
    };
  }, [mapMode, isDark]);

  // Update route polyline
  useEffect(() => {
    let active = true;
    async function syncRoute() {
      const map = mapRef.current;
      const group = layersRef.current.route;
      if (!map || !group) return;
      const L = (await import("leaflet")).default;
      if (!active) return;

      group.clearLayers();
      const line = routePolyline.length >= 2 ? routePolyline : ROUTE_POLYLINE;

      L.polyline(line, {
        color: "#003622",
        weight: 7,
        opacity: 0.25,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(group);

      L.polyline(line, {
        color: "#16a34a",
        weight: 4,
        opacity: 0.9,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(group);
    }
    syncRoute();
    return () => {
      active = false;
    };
  }, [routePolyline]);

  // Update stops markers
  useEffect(() => {
    let active = true;
    async function syncStops() {
      const map = mapRef.current;
      const group = layersRef.current.stops;
      if (!map || !group) return;
      const L = (await import("leaflet")).default;
      if (!active) return;

      group.clearLayers();
      const activeStops = stops.length > 0 ? stops : USU_STOPS;

      for (const stop of activeStops) {
        const isSelected = stop.id === selectedStopId;
        const marker = L.circleMarker([stop.lat, stop.lng], {
          radius: isSelected ? 9 : 6,
          color: isSelected ? "#ceeb7a" : "#003622",
          weight: isSelected ? 3 : 2.5,
          fillColor: isSelected ? "#003622" : "#ffffff",
          fillOpacity: 1,
        }).addTo(group);

        marker.bindTooltip(createMapTooltip(stop.name), {
          direction: "top",
          offset: [0, -6],
          className: "linus-stop-tooltip",
        });

        marker.on("click", () => {
          onSelectStop?.(stop);
          map.panTo([stop.lat, stop.lng], { animate: true });
        });
      }
    }
    syncStops();
    return () => {
      active = false;
    };
  }, [stops, selectedStopId, onSelectStop]);

  // Update bus markers
  useEffect(() => {
    let active = true;
    async function syncBuses() {
      const map = mapRef.current;
      const group = layersRef.current.buses;
      if (!map || !group) return;
      const L = (await import("leaflet")).default;
      if (!active) return;

      group.clearLayers();
      const activeStops = stops.length > 0 ? stops : USU_STOPS;
      const activeLine = routePolyline.length >= 2 ? routePolyline : ROUTE_POLYLINE;

      for (const bus of buses) {
        const badgeColor = occupancyColor[bus.occupancy] || "#10b981";
        const icon = L.divIcon({
          className: "linus-bus-marker",
          html: createBusMarkerElement(bus, badgeColor),
          iconSize: [70, 66],
          iconAnchor: [35, 48],
        });

        const upcoming = getUpcomingStop(bus, activeStops, activeLine);
        const eta = upcoming ? estimateEtaMinutes(bus, upcoming.stop, activeLine, etaSettings) : null;
        const occText = occupancyLabel[bus.occupancy] || "Sedang";

        const marker = L.marker([bus.lat, bus.lng], { icon }).addTo(group);
        marker.bindPopup(createBusPopupElement(bus, occText, upcoming, eta));
      }
    }
    syncBuses();
    return () => {
      active = false;
    };
  }, [buses, stops, routePolyline, etaSettings]);

  // Update user location marker
  useEffect(() => {
    let active = true;
    async function syncUser() {
      const map = mapRef.current;
      const group = layersRef.current.user;
      if (!map || !group) return;
      const L = (await import("leaflet")).default;
      if (!active) return;

      group.clearLayers();
      if (currentLocation) {
        L.circleMarker([currentLocation.lat, currentLocation.lng], {
          radius: 7,
          color: "#ffffff",
          weight: 3,
          fillColor: "#2563eb",
          fillOpacity: 1,
        })
          .bindTooltip("Lokasi Kamu", { direction: "top" })
          .addTo(group);
        map.panTo([currentLocation.lat, currentLocation.lng], { animate: true });
      }
    }
    syncUser();
    return () => {
      active = false;
    };
  }, [currentLocation]);

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-[#134e35]/15 bg-[var(--bg-surface-2)] ${heightClass}`}>
      <div ref={containerRef} className="h-full w-full z-0" />

      {/* Top-Left Map Mode Switcher (CARTO Voyager / Satelit) */}
      <div className="absolute top-3 left-3 z-[400] flex items-center gap-1 rounded-full bg-white/95 dark:bg-[var(--bg-surface-1)]/95 p-1 shadow-md border border-[#e2f0e6] dark:border-white/10 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setMapMode("city")}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
            mapMode === "city"
              ? "bg-[#134e35] text-[#ceeb7a]"
              : "text-[#404943] dark:text-[#9db8a2] hover:text-[#003622]"
          }`}
        >
          <span className="material-symbols-outlined text-[14px]">map</span>
          <span>CARTO</span>
        </button>
        <button
          type="button"
          onClick={() => setMapMode("satellite")}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
            mapMode === "satellite"
              ? "bg-[#134e35] text-[#ceeb7a]"
              : "text-[#404943] dark:text-[#9db8a2] hover:text-[#003622]"
          }`}
        >
          <span className="material-symbols-outlined text-[14px]">satellite_alt</span>
          <span>Satelit</span>
        </button>
      </div>

      {/* Bottom-Left Locate Me Button */}
      {onLocateMe && (
        <button
          type="button"
          onClick={onLocateMe}
          disabled={isLocating}
          className="absolute bottom-3 left-3 z-[400] flex items-center gap-1.5 rounded-full bg-[#134e35] hover:bg-[#134e35] text-white px-3.5 py-2 text-[11px] font-bold shadow-md transition-colors disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[15px] text-[#ceeb7a]">
            {isLocating ? "progress_activity" : "my_location"}
          </span>
          <span>{isLocating ? "Mencari..." : "Halte Terdekat"}</span>
        </button>
      )}
    </div>
  );
}
