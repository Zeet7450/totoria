import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  WASTE_CATEGORIES,
  computeDynamicRoute,
  evaluateHubPickup,
} from '@/lib/route-optimizer';

const CATEGORY_ORDER = new Map<string, number>(
  WASTE_CATEGORIES.map((cat, idx) => [cat, idx]),
);

export async function GET() {
  const guard = await requireRole(['WARGA', 'RT', 'TRUK']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const [rawHubs, latestTruckRun] = await Promise.all([
    prisma.microHub.findMany({
      where: { isActive: true },
      orderBy: { id: 'asc' },
      include: { compartments: true },
    }),
    prisma.truckRun.findFirst({
      orderBy: { updatedAt: 'desc' },
    }),
  ]);

  const hubs = rawHubs
    .map((hub) => {
      const compartments = [...hub.compartments].sort(
        (a, b) => (CATEGORY_ORDER.get(a.category) ?? 99) - (CATEGORY_ORDER.get(b.category) ?? 99),
      );
      const status = evaluateHubPickup({ ...hub, compartments });
      return {
        id: hub.id,
        name: hub.name,
        complexName: hub.complexName,
        canalSide: hub.canalSide,
        lat: hub.lat,
        lng: hub.lng,
        isActive: hub.isActive,
        needsPickup: status.needsPickup,
        triggerReasons: status.triggerReasons,
        maxFillPercent: status.maxFillPercent,
        compartments,
      };
    })
    .sort((a, b) => {
      const aPilot = a.complexName === 'Kelapa Nias' ? 0 : 1;
      const bPilot = b.complexName === 'Kelapa Nias' ? 0 : 1;
      if (aPilot !== bPilot) return aPilot - bPilot;
      if (a.complexName !== b.complexName) return a.complexName.localeCompare(b.complexName);
      const na = Number.parseInt(a.id.replace(/\D/g, ''), 10) || 0;
      const nb = Number.parseInt(b.id.replace(/\D/g, ''), 10) || 0;
      return na - nb;
    });

  const routeSummary = computeDynamicRoute(hubs);

  return NextResponse.json({
    hubs,
    routeSummary,
    truckRun: latestTruckRun,
  });
}
