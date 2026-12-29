import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { buildStreetGridWaypoints, haversineDistanceM, type LatLng } from '@/lib/geo';

/**
 * Schema validasi payload rute OSRM.
 * Membatasi jumlah titik (2..40) untuk mencegah penyalahgunaan kuota upstream OSRM.
 */
const requestSchema = z.object({
  profile: z.enum(['driving', 'foot']).default('driving'),
  points: z
    .array(
      z.object({
        lat: z.number().finite().min(-90).max(90),
        lng: z.number().finite().min(-180).max(180),
      }),
    )
    .min(2)
    .max(40),
});

interface CachedRoute {
  path: LatLng[];
  distanceM: number;
  durationSec: number;
}

const MAX_CACHE = 200;
const routeCache = new Map<string, CachedRoute>();

function buildCacheKey(profile: string, points: LatLng[]): string {
  const coords = points.map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(';');
  return `${profile}:${coords}`;
}

/**
 * Fallback lokal berbasis grid jalan apabila layanan OSRM publik sedang tidak dapat diakses.
 */
function estimateFallback(points: LatLng[]): CachedRoute {
  const path = buildStreetGridWaypoints(points).map((p) => ({ lat: p.lat, lng: p.lng }));
  let distanceM = 0;
  for (let i = 1; i < path.length; i++) {
    distanceM += haversineDistanceM(path[i - 1], path[i]);
  }
  return {
    path,
    distanceM: Math.round(distanceM),
    durationSec: Math.round(distanceM / 6),
  };
}

/**
 * POST /api/route-geometry
 * Proxy terautentikasi ke OSRM untuk menghasilkan geometri jalan aspal (driving/foot).
 * Memerlukan sesi aktif (WARGA, RT, atau TRUK) agar endpoint tidak disalahgunakan anonim.
 */
export async function POST(req: Request) {
  const guard = await requireRole(['WARGA', 'RT', 'TRUK']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Koordinat rute tidak valid.' }, { status: 400 });
  }

  const { profile, points } = parsed.data;
  const key = buildCacheKey(profile, points);
  const cached = routeCache.get(key);
  if (cached) {
    return NextResponse.json({ ...cached, source: 'osrm-cache' });
  }

  const coordStr = points.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
  const osrmUrl = `https://router.project-osrm.org/route/v1/${profile}/${coordStr}?overview=full&geometries=geojson`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(osrmUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'TotoriaRouter/1.0' },
      cache: 'no-store',
    });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`OSRM HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      routes?: Array<{
        distance?: number;
        duration?: number;
        geometry?: { coordinates?: Array<[number, number]> };
      }>;
    };

    const route = data.routes?.[0];
    const coords = route?.geometry?.coordinates;
    if (!coords || coords.length < 2) {
      throw new Error('OSRM returned empty geometry');
    }

    const result: CachedRoute = {
      path: coords.map(([lng, lat]) => ({ lat, lng })),
      distanceM: Math.round(route?.distance ?? 0),
      durationSec: Math.round(route?.duration ?? 0),
    };

    if (routeCache.size >= MAX_CACHE) {
      const oldest = routeCache.keys().next().value;
      if (oldest) routeCache.delete(oldest);
    }
    routeCache.set(key, result);

    return NextResponse.json({ ...result, source: 'osrm' });
  } catch {
    return NextResponse.json({ ...estimateFallback(points), source: 'fallback' });
  }
}
