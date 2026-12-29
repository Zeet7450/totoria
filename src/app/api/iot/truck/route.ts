import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser, isValidDeviceKey } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { computeDynamicRoute } from '@/lib/route-optimizer';
import { broadcastSse } from '@/lib/sse-bus';

const truckActionSchema = z.object({
  truckRunId: z.string().trim().min(1).optional(),
  lat: z.number().finite().min(-90).max(90).optional(),
  lng: z.number().finite().min(-180).max(180).optional(),
  speedKmh: z.number().int().min(0).max(120).optional(),
  action: z.enum(['START', 'MOVE', 'EMPTY_HUB', 'COMPLETE']),
  hubId: z.string().trim().min(1).optional(),
});

async function authorizeTruckOrDevice(req: Request) {
  if (isValidDeviceKey(req)) {
    return { ok: true as const };
  }
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false as const,
      status: 401 as const,
      error: 'Autentikasi atau header x-device-key valid diperlukan.',
    };
  }
  if (user.role !== 'RT' && user.role !== 'TRUK') {
    return {
      ok: false as const,
      status: 403 as const,
      error: 'Akses ditolak. Endpoint truk khusus RT, TRUK, atau perangkat IoT.',
    };
  }
  return { ok: true as const };
}

/**
 * Mengambil status perjalanan truk terakhir dan ringkasan rute dinamis (`GET /api/iot/truck`).
 * Khusus perangkat IoT dengan `x-device-key` atau pengguna dengan peran RT dan TRUK.
 */
export async function GET(req: Request) {
  const authResult = await authorizeTruckOrDevice(req);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const [truckRun, hubs] = await Promise.all([
    prisma.truckRun.findFirst({ orderBy: { updatedAt: 'desc' } }),
    prisma.microHub.findMany({ where: { isActive: true }, include: { compartments: true } }),
  ]);

  return NextResponse.json({
    truckRun,
    routeSummary: computeDynamicRoute(hubs),
  });
}

/**
 * Memproses aksi operasional armada truk (`POST /api/iot/truck`), termasuk `EMPTY_HUB`
 * untuk mereset seluruh 4 kompartemen Hub terpilih ke 0% setelah pengangkutan selesai.
 * Setiap perubahan langsung dihitung ulang ke rute dinamis dan disiarkan melalui SSE.
 */
export async function POST(req: Request) {
  const authResult = await authorizeTruckOrDevice(req);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = truckActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data pergerakan truk tidak valid.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { truckRunId, lat, lng, speedKmh, action, hubId } = parsed.data;

  let run = truckRunId
    ? await prisma.truckRun.findUnique({ where: { id: truckRunId } })
    : await prisma.truckRun.findFirst({ orderBy: { updatedAt: 'desc' } });

  if (!run) {
    const fallbackDriver = await prisma.user.findFirst({ where: { role: 'TRUK' } });
    if (!fallbackDriver) {
      return NextResponse.json(
        { error: 'Akun petugas truk belum tersedia.' },
        { status: 404 },
      );
    }
    run = await prisma.truckRun.create({
      data: { driverId: fallbackDriver.id, status: 'IDLE' },
    });
  }

  let emptiedHubId: string | null = null;
  if (action === 'EMPTY_HUB') {
    if (!hubId) {
      return NextResponse.json(
        { error: 'Parameter hubId wajib diisi untuk aksi EMPTY_HUB.' },
        { status: 400 },
      );
    }
    const targetHub = await prisma.microHub.findUnique({ where: { id: hubId } });
    if (!targetHub) {
      return NextResponse.json({ error: `Micro-Hub ${hubId} tidak ditemukan.` }, { status: 404 });
    }

    await prisma.hubCompartment.updateMany({
      where: { hubId },
      data: {
        fillPercent: 0,
        weightGram: 0,
        organicAgeHours: 0,
        lastEmptiedAt: new Date(),
      },
    });
    emptiedHubId = hubId;

    const emptiedComps = await prisma.hubCompartment.findMany({ where: { hubId } });
    for (const comp of emptiedComps) {
      broadcastSse('hub_update', {
        hubId,
        category: comp.category,
        compartment: comp,
        needsPickup: false,
        triggerReasons: [],
        emptied: true,
      });
    }
  }

  const allHubs = await prisma.microHub.findMany({
    where: { isActive: true },
    include: { compartments: true },
  });
  const routeSummary = computeDynamicRoute(allHubs);

  const nextStatus =
    action === 'START' || action === 'MOVE' || action === 'EMPTY_HUB'
      ? 'RUNNING'
      : 'COMPLETED';

  const updatedRun = await prisma.truckRun.update({
    where: { id: run.id },
    data: {
      status: nextStatus,
      currentLat: lat ?? run.currentLat,
      currentLng: lng ?? run.currentLng,
      speedKmh: speedKmh ?? run.speedKmh,
      baselineDistM: routeSummary.baselineDistM,
      dynamicDistM: routeSummary.dynamicDistM,
      stopsJson: JSON.stringify(routeSummary.stops.map((s) => s.id)),
    },
  });

  broadcastSse('truck_move', {
    truckRunId: updatedRun.id,
    status: updatedRun.status,
    lat: updatedRun.currentLat,
    lng: updatedRun.currentLng,
    speedKmh: updatedRun.speedKmh,
    action,
    hubId: emptiedHubId,
  });
  broadcastSse('route_update', routeSummary);

  return NextResponse.json({
    truckRun: updatedRun,
    emptiedHubId,
    routeSummary,
  });
}
