import { LandingClient, type LandingPageData } from '@/components/landing/LandingClient';
import { getSessionUser } from '@/lib/auth';
import { ALL_KELAPA_GADING_HUBS } from '@/lib/geo';
import { prisma } from '@/lib/prisma';
import {
  computeZoneFleetRoutes,
  evaluateHubPickup,
  type HubWithCompartments,
} from '@/lib/route-optimizer';

export const dynamic = 'force-dynamic';

/**
 * Halaman depan publik Totoria (/).
 * Mengambil snapshot live Micro-Hub dan rumah tangga dari PostgreSQL Neon tanpa mewajibkan
 * login, serta memakai fallback deterministik dari konfigurasi peta bila database sementara
 * tidak dapat dijangkau.
 */
export default async function HomePage() {
  const user = await getSessionUser();

  let hubList: HubWithCompartments[] = [];
  let totalHouseholds = 0;

  try {
    const [dbHubs, hhCount] = await Promise.all([
      prisma.microHub.findMany({
        where: { isActive: true },
        include: { compartments: true },
      }),
      prisma.household.count(),
    ]);
    hubList = dbHubs.map((h) => ({
      id: h.id,
      name: h.name,
      complexName: h.complexName,
      canalSide: h.canalSide,
      lat: h.lat,
      lng: h.lng,
      compartments: h.compartments.map((c) => ({
        category: c.category,
        fillPercent: c.fillPercent,
        weightGram: c.weightGram,
        organicAgeHours: c.organicAgeHours,
      })),
    }));
    totalHouseholds = hhCount;
  } catch {
    hubList = ALL_KELAPA_GADING_HUBS.map((h) => ({
      id: h.id,
      name: h.name,
      complexName: h.complexName,
      canalSide: h.canalSide,
      lat: h.lat,
      lng: h.lng,
      compartments: [
        { category: 'ORGANIK', fillPercent: h.defaultFill[0], weightGram: h.defaultFill[0] * 250, organicAgeHours: h.defaultAge },
        { category: 'ANORGANIK', fillPercent: h.defaultFill[1], weightGram: h.defaultFill[1] * 250, organicAgeHours: 0 },
        { category: 'B3', fillPercent: h.defaultFill[2], weightGram: h.defaultFill[2] * 250, organicAgeHours: 0 },
        { category: 'RESIDU', fillPercent: h.defaultFill[3], weightGram: h.defaultFill[3] * 250, organicAgeHours: 0 },
      ],
    }));
  }

  if (hubList.length === 0) {
    hubList = ALL_KELAPA_GADING_HUBS.map((h) => ({
      id: h.id,
      name: h.name,
      complexName: h.complexName,
      canalSide: h.canalSide,
      lat: h.lat,
      lng: h.lng,
      compartments: [
        { category: 'ORGANIK', fillPercent: h.defaultFill[0], weightGram: h.defaultFill[0] * 250, organicAgeHours: h.defaultAge },
        { category: 'ANORGANIK', fillPercent: h.defaultFill[1], weightGram: h.defaultFill[1] * 250, organicAgeHours: 0 },
        { category: 'B3', fillPercent: h.defaultFill[2], weightGram: h.defaultFill[2] * 250, organicAgeHours: 0 },
        { category: 'RESIDU', fillPercent: h.defaultFill[3], weightGram: h.defaultFill[3] * 250, organicAgeHours: 0 },
      ],
    }));
  }

  const complexCountMap = new Map<string, number>();
  let needsPickupCount = 0;

  for (const hub of hubList) {
    const complexName = hub.complexName ?? 'Kelapa Nias';
    complexCountMap.set(complexName, (complexCountMap.get(complexName) ?? 0) + 1);
    if (evaluateHubPickup(hub).needsPickup) {
      needsPickupCount += 1;
    }
  }

  const complexes = Array.from(complexCountMap.entries())
    .map(([name, hubCount]) => ({
      name,
      hubCount,
      isPilot: name === 'Kelapa Nias',
    }))
    .sort((a, b) => (a.isPilot ? -1 : b.isPilot ? 1 : b.hubCount - a.hubCount));

  const fleets = computeZoneFleetRoutes(hubList).map((z) => {
    const sourceStops = z.stops.length > 0 ? z.stops : z.patrolStops;
    return {
      id: z.id,
      shortName: z.shortName,
      color: z.color,
      scheduleWindow: z.scheduleWindow,
      totalHubCount: z.totalHubCount,
      dueHubCount: z.stops.length,
      previewStops: sourceStops.slice(0, 3).map((s) => ({
        id: s.id,
        maxFillPercent: s.maxFillPercent,
      })),
    };
  });

  const data: LandingPageData = {
    totalHubs: hubList.length,
    totalCompartments: hubList.length * 4,
    needsPickupCount,
    totalHouseholds,
    complexes,
    fleets,
    sessionRole: user?.role ?? null,
  };

  return <LandingClient data={data} />;
}
