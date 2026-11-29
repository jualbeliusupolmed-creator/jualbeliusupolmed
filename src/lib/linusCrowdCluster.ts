import type { BusPosition, OccupancyLevel } from '@/data/usuRoutes';

// USU Padang Bulan bounding box (3.5530 - 3.5710 LU, 98.6480 - 98.6650 BT)
export const USU_CROWD_BOUNDS = {
  minLat: 3.5530,
  maxLat: 3.5710,
  minLng: 98.6480,
  maxLng: 98.6650,
};

export const CLUSTER_RADIUS_METERS = 30;
export const CLUSTER_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const MIN_JOIN_SPEED_KMH = 5;

export interface PassengerPing {
  sessionId: string;
  clusterId: string;
  lat: number;
  lng: number;
  speedKmh: number;
  capacityStatus: OccupancyLevel;
  updatedAtMs: number;
}

export interface CrowdClusterBus extends BusPosition {
  passengerCount: number;
}

export function isInsideUsuCrowdBounds(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return (
    lat >= USU_CROWD_BOUNDS.minLat &&
    lat <= USU_CROWD_BOUNDS.maxLat &&
    lng >= USU_CROWD_BOUNDS.minLng &&
    lng <= USU_CROWD_BOUNDS.maxLng
  );
}

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const activePings = new Map<string, PassengerPing>();
let clusterSeq = 1;

function pruneExpiredPings(nowMs: number) {
  for (const [sid, ping] of activePings.entries()) {
    if (nowMs - ping.updatedAtMs > CLUSTER_TTL_MS) {
      activePings.delete(sid);
    }
  }
}

export function removePassengerPing(sessionId: string) {
  activePings.delete(sessionId);
}

export function getActiveCrowdClusters(nowMs = Date.now()): CrowdClusterBus[] {
  pruneExpiredPings(nowMs);
  const grouped = new Map<string, PassengerPing[]>();
  for (const ping of activePings.values()) {
    const arr = grouped.get(ping.clusterId) || [];
    arr.push(ping);
    grouped.set(ping.clusterId, arr);
  }

  const buses: CrowdClusterBus[] = [];
  for (const [clusterId, pings] of grouped.entries()) {
    if (pings.length === 0) continue;
    let sumLat = 0;
    let sumLng = 0;
    let maxSpeed = 0;
    let latestMs = 0;
    let latestCapacity: OccupancyLevel = 'medium';

    for (const p of pings) {
      sumLat += p.lat;
      sumLng += p.lng;
      if (p.speedKmh > maxSpeed) maxSpeed = p.speedKmh;
      if (p.updatedAtMs >= latestMs) {
        latestMs = p.updatedAtMs;
        latestCapacity = p.capacityStatus;
      }
    }

    const lat = sumLat / pings.length;
    const lng = sumLng / pings.length;
    buses.push({
      busId: clusterId,
      name: `${clusterId} (${pings.length} penumpang)`,
      lat,
      lng,
      speedKmh: Math.round(maxSpeed),
      heading: 0,
      occupancy: latestCapacity,
      sourceType: 'crowd',
      updatedAt: new Date(latestMs).toISOString(),
      passengerCount: pings.length,
    });
  }

  return buses.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export function ingestPassengerPing(input: {
  sessionId: string;
  lat: number;
  lng: number;
  speedKmh?: number;
  capacityStatus?: OccupancyLevel;
  nowMs?: number;
}): { accepted: boolean; reason?: string; cluster?: CrowdClusterBus } {
  const nowMs = input.nowMs ?? Date.now();
  pruneExpiredPings(nowMs);

  if (!isInsideUsuCrowdBounds(input.lat, input.lng)) {
    activePings.delete(input.sessionId);
    return { accepted: false, reason: 'Di luar area Kampus USU Padang Bulan.' };
  }

  const speedKmh = Number.isFinite(input.speedKmh) ? Math.max(0, Number(input.speedKmh)) : 0;
  const existing = activePings.get(input.sessionId);

  // Initial join requires >= 5 km/h to filter out pedestrians; already-locked passengers keep cluster during stops/ngetem
  if (!existing && speedKmh < MIN_JOIN_SPEED_KMH) {
    return {
      accepted: false,
      reason: 'Kecepatan < 5 km/jam (terdeteksi berjalan kaki). Pastikan bus sedang melaju.',
    };
  }

  const capacityStatus: OccupancyLevel =
    input.capacityStatus === 'low' || input.capacityStatus === 'medium' || input.capacityStatus === 'full'
      ? input.capacityStatus
      : existing?.capacityStatus || 'medium';

  const currentClusters = getActiveCrowdClusters(nowMs);
  let targetClusterId = existing?.clusterId;

  // Check if any active cluster centroid is within 30m
  let bestDist = Infinity;
  for (const cluster of currentClusters) {
    const d = distanceMeters(input.lat, input.lng, cluster.lat, cluster.lng);
    if (d <= CLUSTER_RADIUS_METERS && d < bestDist) {
      bestDist = d;
      targetClusterId = cluster.busId;
    }
  }

  if (!targetClusterId) {
    targetClusterId = `CROWD-${String(clusterSeq).padStart(2, '0')}`;
    clusterSeq += 1;
  }

  activePings.set(input.sessionId, {
    sessionId: input.sessionId,
    clusterId: targetClusterId,
    lat: input.lat,
    lng: input.lng,
    speedKmh,
    capacityStatus,
    updatedAtMs: nowMs,
  });

  const updatedClusters = getActiveCrowdClusters(nowMs);
  const cluster = updatedClusters.find((c) => c.busId === targetClusterId);
  return { accepted: true, cluster };
}
