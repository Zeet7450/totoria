import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser, isValidDeviceKey } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  WASTE_CATEGORIES,
  computeDynamicRoute,
  evaluateHubPickup,
} from '@/lib/route-optimizer';
import { broadcastSse } from '@/lib/sse-bus';

const telemetrySchema = z.object({
  hubId: z.string().trim().min(1),
  category: z.enum(WASTE_CATEGORIES),
  fillPercent: z.number().int().min(0).max(100),
  weightGram: z.number().int().min(0).max(500000),
  organicAgeHours: z.number().int().min(0).max(2000).optional(),
  source: z.enum(['SIMULATOR', 'ESP32']).optional(),
});

/**
 * Menerima telemetri sensor kapasitas 4 kompartemen (`POST /api/iot/telemetry`).
 * Bisa diakses perangkat ESP32 dengan header `x-device-key` valid atau sesi `RT`/`TRUK`
 * dari halaman `/simulator`, lalu menghitung ulang rute truk dan menyiarkan event SSE.
 */
export async function POST(req: Request) {
  const deviceAuthorized = isValidDeviceKey(req);
  if (!deviceAuthorized) {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Autentikasi atau header x-device-key valid diperlukan.' },
        { status: 401 },
      );
    }
    if (user.role !== 'RT' && user.role !== 'TRUK') {
      return NextResponse.json(
        { error: 'Akses ditolak. Endpoint telemetri khusus RT, TRUK, atau perangkat IoT.' },
        { status: 403 },
      );
    }
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = telemetrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data telemetri IoT tidak valid.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { hubId, category, fillPercent, weightGram, organicAgeHours, source } = parsed.data;

  const hub = await prisma.microHub.findUnique({ where: { id: hubId } });
  if (!hub) {
    return NextResponse.json({ error: `Micro-Hub ${hubId} tidak ditemukan.` }, { status: 404 });
  }

  const resolvedAge = category === 'ORGANIK' ? (organicAgeHours ?? 0) : 0;
  const resolvedSource = source ?? (deviceAuthorized ? 'ESP32' : 'SIMULATOR');

  const { event, compartment } = await prisma.$transaction(async (tx) => {
    const logged = await tx.telemetryEvent.create({
      data: {
        hubId,
        category,
        fillPercent,
        weightGram,
        organicAgeHours: resolvedAge,
        source: resolvedSource,
      },
    });

    const updated = await tx.hubCompartment.upsert({
      where: { hubId_category: { hubId, category } },
      update: {
        fillPercent,
        weightGram,
        organicAgeHours: resolvedAge,
      },
      create: {
        hubId,
        category,
        fillPercent,
        weightGram,
        organicAgeHours: resolvedAge,
      },
    });

    return { event: logged, compartment: updated };
  });

  const allHubs = await prisma.microHub.findMany({
    where: { isActive: true },
    include: { compartments: true },
  });
  const updatedHub = allHubs.find((h) => h.id === hubId);
  const hubStatus = updatedHub ? evaluateHubPickup(updatedHub) : null;
  const routeSummary = computeDynamicRoute(allHubs);

  broadcastSse('hub_update', {
    hubId,
    category,
    compartment,
    needsPickup: hubStatus?.needsPickup ?? false,
    triggerReasons: hubStatus?.triggerReasons ?? [],
    source: resolvedSource,
  });
  broadcastSse('route_update', routeSummary);

  if (hubStatus?.needsPickup) {
    broadcastSse('compliance_alert', {
      type: 'HUB_PICKUP_TRIGGERED',
      hubId,
      category,
      fillPercent,
      organicAgeHours: resolvedAge,
      reasons: hubStatus.triggerReasons,
    });
  }

  return NextResponse.json({
    event,
    compartment,
    needsPickup: hubStatus?.needsPickup ?? false,
    triggerReasons: hubStatus?.triggerReasons ?? [],
    routeSummary,
  });
}
