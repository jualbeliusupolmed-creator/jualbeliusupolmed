"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { USU_CENTER, USU_MAP_BOUNDS } from "@/data/usuRoutes";

export interface StopReferenceItem {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  sequence_order?: number;
}

interface StopLocationPickerMapProps {
  lat: number;
  lng: number;
  editingStopId: string | null;
  stops: StopReferenceItem[];
  onChange: (coords: { lat: number; lng: number }) => void;
}

const CARTO_VOYAGER_URL =
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const SATELLITE_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

function escapeHtml(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function StopLocationPickerMap({
  lat,
  lng,
  editingStopId,
  stops,
  onChange,
}: StopLocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const refLayerRef = useRef<L.LayerGroup | null>(null);
  const activeMarkerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [mapMode, setMapMode] = useState<"city" | "satellite">("city");
  const [locating, setLocating] = useState(false);
  const [gpsStatus, setGpsStatus] = useState("");

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const startLat = Number.isFinite(lat) ? lat : USU_CENTER[0];
    const startLng = Number.isFinite(lng) ? lng : USU_CENTER[1];

    const map = L.map(el, {
      center: [startLat, startLng],
      zoom: 17,
      minZoom: 14,
      maxZoom: 19,
      maxBounds: L.latLngBounds(USU_MAP_BOUNDS[0], USU_MAP_BOUNDS[1]).pad(0.25),
      maxBoundsViscosity: 0.75,
    });

    baseLayerRef.current = L.tileLayer(CARTO_VOYAGER_URL, {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
      maxZoom: 19,
    }).addTo(map);

    refLayerRef.current = L.layerGroup().addTo(map);

    const activeIcon = L.divIcon({
      className: "linus-picker-pin",
      html: `<div style="position:relative;width:34px;height:34px;display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(19,78,53,0.22);"></span>
        <span style="width:22px;height:22px;border-radius:9999px;background:#134e35;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.35);display:block;"></span>
      </div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });

    const marker = L.marker([startLat, startLng], {
      draggable: true,
      icon: activeIcon,
      zIndexOffset: 500,
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onChangeRef.current({
        lat: Number(pos.lat.toFixed(6)),
        lng: Number(pos.lng.toFixed(6)),
      });
    });

    map.on("click", (ev: L.LeafletMouseEvent) => {
      const nextLat = Number(ev.latlng.lat.toFixed(6));
      const nextLng = Number(ev.latlng.lng.toFixed(6));
      marker.setLatLng([nextLat, nextLng]);
      onChangeRef.current({ lat: nextLat, lng: nextLng });
    });

    activeMarkerRef.current = marker;
    mapRef.current = map;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      activeMarkerRef.current = null;
      refLayerRef.current = null;
      baseLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch between street and satellite tiles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
    }
    baseLayerRef.current = L.tileLayer(
      mapMode === "satellite" ? SATELLITE_TILE_URL : CARTO_VOYAGER_URL,
      {
        attribution:
          mapMode === "satellite"
            ? "Tiles &copy; Esri"
            : "&copy; OpenStreetMap &copy; CARTO",
        maxZoom: 19,
      }
    ).addTo(map);
    baseLayerRef.current.bringToBack();
  }, [mapMode]);

  // Sync active pin position and pan when switching stop
  useEffect(() => {
    const map = mapRef.current;
    const marker = activeMarkerRef.current;
    if (!map || !marker) return;
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      marker.setLatLng([lat, lng]);
      map.panTo([lat, lng], { animate: true });
    }
  }, [lat, lng, editingStopId]);

  // Render reference markers for other stops
  useEffect(() => {
    const group = refLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const stop of stops) {
      if (editingStopId && stop.id === editingStopId) continue;
      if (!Number.isFinite(stop.lat) || !Number.isFinite(stop.lng)) continue;

      const refMarker = L.circleMarker([stop.lat, stop.lng], {
        radius: 6,
        color: "#0f172a",
        weight: 1.5,
        fillColor: "#94a3b8",
        fillOpacity: 0.85,
      });
      refMarker.bindTooltip(
        `${stop.sequence_order ? `#${stop.sequence_order} ` : ""}${escapeHtml(stop.name)}`,
        { direction: "top", offset: [0, -6] }
      );
      refMarker.addTo(group);
    }
  }, [stops, editingStopId]);

  const handleUseCurrentGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("Browser tidak mendukung GPS.");
      return;
    }
    setLocating(true);
    setGpsStatus("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        activeMarkerRef.current?.setLatLng([nextLat, nextLng]);
        mapRef.current?.setView([nextLat, nextLng], 18, { animate: true });
        onChangeRef.current({ lat: nextLat, lng: nextLng });
        setGpsStatus("Pin dipindahkan ke lokasi GPS kamu.");
      },
      () => {
        setLocating(false);
        setGpsStatus("Izin lokasi ditolak atau GPS tidak tersedia.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 600 }}>
          Klik di peta atau geser pin hijau untuk menentukan titik halte
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            className="admin-button admin-button--quiet"
            onClick={() => setMapMode((m) => (m === "city" ? "satellite" : "city"))}
          >
            {mapMode === "satellite" ? "Mode Peta Jalan" : "Mode Satelit"}
          </button>
          <button
            type="button"
            className="admin-button admin-button--quiet"
            onClick={handleUseCurrentGps}
            disabled={locating}
          >
            {locating ? "Mencari GPS…" : "Gunakan Lokasi Saya (GPS)"}
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        role="region"
        aria-label="Peta interaktif pemilih lokasi halte Kampus USU"
        style={{
          width: "100%",
          height: 360,
          borderRadius: 14,
          overflow: "hidden",
          border: "1px solid rgba(15, 23, 42, 0.14)",
          background: "var(--bg-surface-2, #f6f7f7)",
          zIndex: 1,
        }}
      />

      {gpsStatus && (
        <p className="admin-help" style={{ margin: 0 }}>
          {gpsStatus}
        </p>
      )}
    </div>
  );
}
