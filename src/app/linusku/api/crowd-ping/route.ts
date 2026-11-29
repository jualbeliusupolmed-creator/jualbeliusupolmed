import { NextRequest, NextResponse } from 'next/server';
import type { OccupancyLevel } from '@/data/usuRoutes';
import {
  getActiveCrowdClusters,
  ingestPassengerPing,
  removePassengerPing,
} from '@/lib/linusCrowdCluster';
import { getSupabaseAdminClient, isSupabaseAdminConfigured } from '@/lib/linuskuSupabaseServer';

export async function GET() {
  const clusters = getActiveCrowdClusters();
  return NextResponse.json({
    buses: clusters,
    count: clusters.length,
    updatedAt: new Date().toISOString(),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const sessionId = String(body.sessionId || '').trim().slice(0, 64);
    if (!sessionId) {
      return NextResponse.json({ error: 'sessionId wajib diisi.' }, { status: 400 });
    }

    if (body.action === 'stop') {
      removePassengerPing(sessionId);
      const admin = getSupabaseAdminClient();
      if (isSupabaseAdminConfigured && admin) {
        await admin.from('linus_crowd_pings').delete().eq('session_id', sessionId);
      }
      return NextResponse.json({ ok: true, stopped: true });
    }

    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const speedKmh = body.speedKmh !== undefined ? Number(body.speedKmh) : 0;
    const capacityStatus = (body.capacityStatus || 'medium') as OccupancyLevel;

    const result = ingestPassengerPing({
      sessionId,
      lat,
      lng,
      speedKmh,
      capacityStatus,
    });

    if (!result.accepted || !result.cluster) {
      return NextResponse.json(
        { accepted: false, reason: result.reason || 'Sinyal GPS ditolak.' },
        { status: 422 }
      );
    }

    // Best-effort persist to Supabase if migration is applied
    const admin = getSupabaseAdminClient();
    if (isSupabaseAdminConfigured && admin) {
      try {
        await admin.from('linus_crowd_pings').upsert(
          {
            session_id: sessionId,
            cluster_id: result.cluster.busId,
            lat,
            lng,
            speed_kmh: Number.isFinite(speedKmh) ? speedKmh : 0,
            capacity_status: capacityStatus,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'session_id' }
        );
      } catch {
        // fallback to in-memory cluster store if table not yet migrated
      }
    }

    return NextResponse.json({
      accepted: true,
      cluster: result.cluster,
      activeClustersCount: getActiveCrowdClusters().length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memproses sinyal GPS.' },
      { status: 500 }
    );
  }
}
