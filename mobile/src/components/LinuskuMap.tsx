import { Ionicons } from "@expo/vector-icons";
import {
  Camera,
  CircleLayer,
  LineLayer,
  MapView,
  ShapeSource,
  UserLocation,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { THEME } from "@/theme";

interface MapStop {
  id: string;
  name: string;
  lat?: number;
  lng?: number;
}

interface MapBus {
  busId: string;
  name: string;
  lat?: number;
  lng?: number;
  occupancy?: string;
}

interface LinuskuMapProps {
  buses: MapBus[];
  stops: MapStop[];
  routePoints: [number, number][];
  selectedStopId?: string;
  focusPoint?: { lat: number; lng: number; zoom?: number } | null;
  showUserLocation: boolean;
  onSelectStop: (stopId: string) => void;
}

const CITY_RASTER_STYLE = JSON.stringify({
  version: 8,
  sources: {
    carto: {
      type: "raster",
      tiles: [
        "https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
        "https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
        "https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
      ],
      tileSize: 256,
      attribution: "© OpenStreetMap © CARTO",
    },
  },
  layers: [
    {
      id: "carto-voyager",
      type: "raster",
      source: "carto",
      minzoom: 0,
      maxzoom: 20,
    },
  ],
});

const SATELLITE_RASTER_STYLE = JSON.stringify({
  version: 8,
  sources: {
    esri: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution: "Tiles © Esri",
    },
  },
  layers: [
    {
      id: "esri-satellite",
      type: "raster",
      source: "esri",
      minzoom: 0,
      maxzoom: 19,
    },
  ],
});

const INITIAL_CENTER: [number, number] = [98.6556, 3.563];
const CAMPUS_BOUNDS = {
  ne: [98.662, 3.5705] as [number, number],
  sw: [98.646, 3.5565] as [number, number],
};

interface StopProperties {
  stopId: string;
  label: string;
  selected: number;
}

interface BusProperties {
  busId: string;
  label: string;
}

export function LinuskuMap({
  buses,
  stops,
  routePoints,
  selectedStopId,
  focusPoint,
  showUserLocation,
  onSelectStop,
}: LinuskuMapProps) {
  const cameraRef = useRef<CameraRef | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [mapMode, setMapMode] = useState<"city" | "satellite">("city");

  const routeShape = useMemo<Feature<LineString> | null>(() => {
    const points =
      routePoints.length >= 2
        ? routePoints
        : stops
            .filter(
              (stop): stop is MapStop & { lat: number; lng: number } =>
                Number.isFinite(stop.lat) && Number.isFinite(stop.lng)
            )
            .map((stop) => [stop.lat, stop.lng] as [number, number]);
    const coordinates = points
      .filter(
        (point) =>
          Array.isArray(point) &&
          Number.isFinite(point[0]) &&
          Number.isFinite(point[1])
      )
      .map(([lat, lng]) => [lng, lat] as [number, number]);

    if (coordinates.length < 2) return null;
    return {
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates },
    };
  }, [routePoints, stops]);

  const stopShape = useMemo<FeatureCollection<Point, StopProperties>>(
    () => ({
      type: "FeatureCollection",
      features: stops
        .filter(
          (stop): stop is MapStop & { lat: number; lng: number } =>
            Number.isFinite(stop.lat) && Number.isFinite(stop.lng)
        )
        .map((stop) => ({
          type: "Feature",
          id: stop.id,
          properties: {
            stopId: stop.id,
            label: stop.name,
            selected: stop.id === selectedStopId ? 1 : 0,
          },
          geometry: {
            type: "Point",
            coordinates: [stop.lng, stop.lat],
          },
        })),
    }),
    [stops, selectedStopId]
  );

  const busShape = useMemo<FeatureCollection<Point, BusProperties>>(
    () => ({
      type: "FeatureCollection",
      features: buses
        .filter(
          (bus): bus is MapBus & { lat: number; lng: number } =>
            Number.isFinite(bus.lat) && Number.isFinite(bus.lng)
        )
        .map((bus) => ({
          type: "Feature",
          id: bus.busId,
          properties: { busId: bus.busId, label: bus.name || bus.busId },
          geometry: {
            type: "Point",
            coordinates: [bus.lng, bus.lat],
          },
        })),
    }),
    [buses]
  );

  useEffect(() => {
    if (!focusPoint) return;
    cameraRef.current?.setCamera({
      centerCoordinate: [focusPoint.lng, focusPoint.lat],
      zoomLevel: focusPoint.zoom || 17,
      animationDuration: 450,
    });
  }, [focusPoint]);

  return (
    <View style={styles.container}>
      <MapView
        style={StyleSheet.absoluteFill}
        mapStyle={mapMode === "satellite" ? SATELLITE_RASTER_STYLE : CITY_RASTER_STYLE}
        attributionEnabled
        compassEnabled
        logoEnabled={false}
        onDidFinishLoadingMap={() => {
          setMapLoaded(true);
          setMapError(false);
        }}
        onDidFailLoadingMap={() => setMapError(true)}
      >
        <Camera
          ref={cameraRef}
          defaultSettings={{ centerCoordinate: INITIAL_CENTER, zoomLevel: 15.8 }}
          minZoomLevel={14.5}
          maxZoomLevel={19}
          maxBounds={CAMPUS_BOUNDS}
        />
        {routeShape ? (
          <ShapeSource id="linusku-route" shape={routeShape}>
            <LineLayer
              id="linusku-route-outer"
              style={{
                lineColor: "#003622",
                lineWidth: 7,
                lineOpacity: 0.9,
                lineCap: "round",
                lineJoin: "round",
              }}
            />
            <LineLayer
              id="linusku-route-inner"
              style={{
                lineColor: "#d1ee7c",
                lineWidth: 3,
                lineOpacity: 0.95,
                lineDasharray: [2, 2],
                lineCap: "round",
                lineJoin: "round",
              }}
            />
          </ShapeSource>
        ) : null}
        <ShapeSource
          id="linusku-stops"
          shape={stopShape}
          onPress={(event) => {
            const stopId = event.features[0]?.properties?.stopId;
            if (typeof stopId === "string") onSelectStop(stopId);
          }}
          hitbox={{ width: 44, height: 44 }}
        >
          <CircleLayer
            id="linusku-stop-markers"
            style={{
              circleRadius: ["case", ["==", ["get", "selected"], 1], 8, 5.5],
              circleColor: "#ffffff",
              circleStrokeColor: ["case", ["==", ["get", "selected"], 1], "#10b981", "#134e35"],
              circleStrokeWidth: ["case", ["==", ["get", "selected"], 1], 3.5, 2.5],
            }}
          />
        </ShapeSource>
        <ShapeSource id="linusku-buses" shape={busShape}>
          <CircleLayer
            id="linusku-bus-halo"
            style={{
              circleRadius: 15,
              circleColor: "#134e35",
              circleOpacity: 0.22,
            }}
          />
          <CircleLayer
            id="linusku-bus-markers"
            style={{
              circleRadius: 8.5,
              circleColor: "#134e35",
              circleStrokeColor: "#ffffff",
              circleStrokeWidth: 2.5,
            }}
          />
        </ShapeSource>
        {showUserLocation ? (
          <UserLocation visible androidRenderMode="gps" minDisplacement={5} />
        ) : null}
      </MapView>

      {!mapLoaded && !mapError ? (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator color={THEME.emerald} />
          <Text style={styles.statusText}>Memuat peta Carto LINUSKU...</Text>
        </View>
      ) : null}
      {mapError ? (
        <View style={styles.errorOverlay} pointerEvents="none">
          <Text style={styles.errorText}>
            Peta gagal dimuat. Periksa koneksi internet lalu coba lagi.
          </Text>
        </View>
      ) : null}

      <Pressable
        style={styles.mapModeToggle}
        onPress={() => setMapMode((cur) => (cur === "city" ? "satellite" : "city"))}
        accessibilityRole="button"
        accessibilityLabel="Ganti tampilan peta kota atau satelit"
      >
        <Ionicons
          name={mapMode === "city" ? "layers-outline" : "map-outline"}
          size={15}
          color={THEME.textInk}
        />
        <Text style={styles.mapModeText}>
          {mapMode === "city" ? "Satelit" : "Peta"}
        </Text>
      </Pressable>

      {selectedStopId ? (
        <View style={styles.selectionPill} pointerEvents="none">
          <Text style={styles.selectionText} numberOfLines={1}>
            {stops.find((stop) => stop.id === selectedStopId)?.name || "Halte dipilih"}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 360,
    borderRadius: THEME.radius.card,
    overflow: "hidden",
    backgroundColor: THEME.bgMuted,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: THEME.bgSurface2,
  },
  statusText: { fontSize: 11, color: THEME.textSubtle },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    backgroundColor: THEME.bgSurface2,
  },
  errorText: {
    fontSize: 12,
    textAlign: "center",
    color: THEME.textSubtle,
  },
  mapModeToggle: {
    position: "absolute",
    top: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.94)",
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  mapModeText: { fontSize: 11, fontWeight: "700", color: THEME.textInk },
  selectionPill: {
    position: "absolute",
    top: 10,
    left: 10,
    maxWidth: "65%",
    backgroundColor: THEME.bgCanvas,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.emerald,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  selectionText: { fontSize: 10.5, fontWeight: "700", color: THEME.emerald },
});
