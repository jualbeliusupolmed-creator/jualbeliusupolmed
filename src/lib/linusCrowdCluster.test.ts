import { describe, expect, it } from 'vitest';
import {
  CLUSTER_TTL_MS,
  distanceMeters,
  getActiveCrowdClusters,
  ingestPassengerPing,
  isInsideUsuCrowdBounds,
  removePassengerPing,
} from './linusCrowdCluster';

describe('linusCrowdCluster', () => {
  it('validates USU Padang Bulan bounding box', () => {
    expect(isInsideUsuCrowdBounds(3.5625, 98.656)).toBe(true);
    expect(isInsideUsuCrowdBounds(3.5, 98.656)).toBe(false);
    expect(isInsideUsuCrowdBounds(3.5625, 98.7)).toBe(false);
  });

  it('rejects new pedestrian pings with speed < 5 km/h', () => {
    const res = ingestPassengerPing({
      sessionId: 'ped-1',
      lat: 3.5625,
      lng: 98.656,
      speedKmh: 2.5,
      nowMs: 1_000_000,
    });
    expect(res.accepted).toBe(false);
    expect(res.reason).toContain('5 km/jam');
  });

  it('clusters two passengers within 30m into one bus centroid', () => {
    const now = 2_000_000;
    const p1 = ingestPassengerPing({
      sessionId: 'pax-a',
      lat: 3.5625,
      lng: 98.656,
      speedKmh: 18,
      capacityStatus: 'medium',
      nowMs: now,
    });
    expect(p1.accepted).toBe(true);
    const clusterId = p1.cluster!.busId;

    // ~11 meters north
    const p2 = ingestPassengerPing({
      sessionId: 'pax-b',
      lat: 3.5626,
      lng: 98.656,
      speedKmh: 20,
      capacityStatus: 'full',
      nowMs: now + 1000,
    });
    expect(p2.accepted).toBe(true);
    expect(p2.cluster!.busId).toBe(clusterId);
    expect(p2.cluster!.passengerCount).toBe(2);
    expect(p2.cluster!.lat).toBeCloseTo(3.56255, 5);
    expect(distanceMeters(3.5625, 98.656, p2.cluster!.lat, p2.cluster!.lng)).toBeLessThan(15);

    // Locked passenger keeps cluster even when bus stops (speed = 0)
    const stopped = ingestPassengerPing({
      sessionId: 'pax-a',
      lat: 3.5625,
      lng: 98.656,
      speedKmh: 0,
      nowMs: now + 5000,
    });
    expect(stopped.accepted).toBe(true);
    expect(stopped.cluster!.busId).toBe(clusterId);

    // Expires after 5 minutes TTL
    const afterTtl = getActiveCrowdClusters(now + CLUSTER_TTL_MS + 10_000);
    expect(afterTtl.some((b) => b.busId === clusterId)).toBe(false);

    removePassengerPing('pax-a');
    removePassengerPing('pax-b');
  });
});
