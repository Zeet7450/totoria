/**
 * Modul Optimasi Penjemputan & Rute Armada Truk Totoria (Ingub DKI No. 5/2026).
 *
 * Aturan bisnis utama:
 * - Setiap Micro-Hub memiliki 4 kompartemen terpisah: ORGANIK, ANORGANIK, B3, dan RESIDU.
 * - Hub otomatis masuk antrean penjemputan jika salah satu kompartemen mencapai >= 80%
 *   ATAU usia sampah ORGANIK sudah >= 48 jam (untuk mencegah bau/pembusukan).
 * - Slot >= 98% ditandai penuh agar warga diarahkan ke Hub terdekat lain.
 * - Penghematan BBM (0,3 L/km) dan emisi CO2 (0,78 kg/km) dihitung dari selisih jarak
 *   rute statis (mengunjungi semua Hub) dibanding rute dinamis (hanya Hub yang perlu jemput).
 */
import { KELAPA_NIAS_GATE, computeNearestNeighborRoute, manhattanDistanceM } from './geo';

export const WASTE_CATEGORIES = ['ORGANIK', 'ANORGANIK', 'B3', 'RESIDU'] as const;
export type WasteCategory = (typeof WASTE_CATEGORIES)[number];

export const PICKUP_FILL_THRESHOLD_PCT = 80;
export const PICKUP_ORGANIC_AGE_HOURS = 48;
export const FULL_SLOT_BLOCK_PCT = 98;
export const TRUCK_DIESEL_LITER_PER_KM = 0.3;
export const TRUCK_CO2_KG_PER_KM = 0.78;

export interface CompartmentSnapshot {
  category: string;
  fillPercent: number;
  weightGram: number;
  organicAgeHours: number;
}

export interface HubWithCompartments {
  id: string;
  name: string;
  complexName?: string;
  canalSide: string;
  lat: number;
  lng: number;
  compartments: CompartmentSnapshot[];
}

export interface EvaluatedHubPickup {
  needsPickup: boolean;
  triggerReasons: string[];
  maxFillPercent: number;
}

export function evaluateHubPickup(hub: HubWithCompartments): EvaluatedHubPickup {
  const triggerReasons: string[] = [];
  let maxFillPercent = 0;

  for (const comp of hub.compartments) {
    if (comp.fillPercent > maxFillPercent) {
      maxFillPercent = comp.fillPercent;
    }
    if (comp.fillPercent >= PICKUP_FILL_THRESHOLD_PCT) {
      triggerReasons.push(`${comp.category} ${comp.fillPercent}% (>= ${PICKUP_FILL_THRESHOLD_PCT}%)`);
    }
    if (comp.category === 'ORGANIK' && comp.organicAgeHours >= PICKUP_ORGANIC_AGE_HOURS) {
      triggerReasons.push(`ORGANIK ${comp.organicAgeHours} jam (>= ${PICKUP_ORGANIC_AGE_HOURS} jam)`);
    }
  }

  return {
    needsPickup: triggerReasons.length > 0,
    triggerReasons,
    maxFillPercent,
  };
}

export interface DynamicRouteSummary {
  gate: { lat: number; lng: number };
  baselineDistM: number;
  dynamicDistM: number;
  distanceSavedM: number;
  distanceSavedPct: number;
  fuelSavedLiters: number;
  co2SavedKg: number;
  triggeredHubCount: number;
  totalHubCount: number;
  stops: Array<{
    id: string;
    name: string;
    complexName?: string;
    canalSide: string;
    lat: number;
    lng: number;
    triggerReasons: string[];
    maxFillPercent: number;
  }>;
}

export function computeDynamicRoute(hubs: HubWithCompartments[]): DynamicRouteSummary {
  const baseline = computeNearestNeighborRoute(KELAPA_NIAS_GATE, hubs);

  const triggered = hubs
    .map((hub) => {
      const status = evaluateHubPickup(hub);
      return { hub, status };
    })
    .filter((entry) => entry.status.needsPickup);

  const dynamic = computeNearestNeighborRoute(
    KELAPA_NIAS_GATE,
    triggered.map((entry) => entry.hub),
  );

  const baselineDistM = baseline.totalDistanceM;
  const dynamicDistM = dynamic.totalDistanceM;
  const distanceSavedM = Math.max(0, baselineDistM - dynamicDistM);
  const distanceSavedPct =
    baselineDistM > 0 ? Number(((distanceSavedM / baselineDistM) * 100).toFixed(1)) : 0;
  const kmSaved = distanceSavedM / 1000;
  const fuelSavedLiters = Number((kmSaved * TRUCK_DIESEL_LITER_PER_KM).toFixed(3));
  const co2SavedKg = Number((kmSaved * TRUCK_CO2_KG_PER_KM).toFixed(3));

  const reasonById = new Map(triggered.map((e) => [e.hub.id, e.status]));

  return {
    gate: KELAPA_NIAS_GATE,
    baselineDistM,
    dynamicDistM,
    distanceSavedM,
    distanceSavedPct,
    fuelSavedLiters,
    co2SavedKg,
    triggeredHubCount: triggered.length,
    totalHubCount: hubs.length,
    stops: dynamic.ordered.map((hub) => ({
      id: hub.id,
      name: hub.name,
      complexName: hub.complexName,
      canalSide: hub.canalSide,
      lat: hub.lat,
      lng: hub.lng,
      triggerReasons: reasonById.get(hub.id)?.triggerReasons ?? [],
      maxFillPercent: reasonById.get(hub.id)?.maxFillPercent ?? 0,
    })),
  };
}

export interface ZoneFleetRoute {
  id: 'TRK-01' | 'TRK-02' | 'TRK-03' | 'TRK-04';
  name: string;
  shortName: string;
  color: string;
  depot: { lat: number; lng: number };
  scheduleWindow: string;
  complexes: readonly string[];
  totalHubCount: number;
  baselineDistM: number;
  dynamicDistM: number;
  estMinutes: number;
  stops: DynamicRouteSummary['stops'];
  patrolStops: DynamicRouteSummary['stops'];
}

const ZONE_FLEET_DEFS: ReadonlyArray<{
  id: ZoneFleetRoute['id'];
  name: string;
  shortName: string;
  color: string;
  depot: { lat: number; lng: number };
  scheduleWindow: string;
  complexes: readonly string[];
}> = [
  {
    id: 'TRK-01',
    name: 'Truk 1 · Utara & Nias',
    shortName: 'Nias & Janur Asri',
    color: '#15803D',
    depot: KELAPA_NIAS_GATE,
    scheduleWindow: '06:30-08:00 & 16:00-17:15',
    complexes: ['Kelapa Nias', 'Janur Asri & Elok'],
  },
  {
    id: 'TRK-02',
    name: 'Truk 2 · Barat Laut',
    shortName: 'Hibrida & Kirana',
    color: '#0369A1',
    depot: { lat: -6.1462, lng: 106.9022 },
    scheduleWindow: '06:45-08:15 & 16:15-17:30',
    complexes: ['Kelapa Hibrida', 'Gading Kirana'],
  },
  {
    id: 'TRK-03',
    name: 'Truk 3 · Barat',
    shortName: 'BGV, Kodamar & Vila Gading',
    color: '#0F766E',
    depot: { lat: -6.1578, lng: 106.8974 },
    scheduleWindow: '07:00-08:30 & 16:00-17:20',
    complexes: ['Bukit Gading Villa', 'Komplek Kodamar', 'Villa Gading Indah'],
  },
  {
    id: 'TRK-04',
    name: 'Truk 4 · Selatan',
    shortName: 'Lilin, Puan, Kopyor & Pegangsaan',
    color: '#B45309',
    depot: { lat: -6.1644, lng: 106.9062 },
    scheduleWindow: '06:30-08:15 & 16:00-17:30',
    complexes: [
      'Kelapa Lilin & Gading Indah',
      'Kelapa Puan & Janur Kuning',
      'Kelapa Cengkir',
      'Kelapa Kopyor',
      'Kelapa Molek & Gading Kusuma',
      'Pegangsaan Indah',
    ],
  },
];

export function computeZoneFleetRoutes(hubs: HubWithCompartments[]): ZoneFleetRoute[] {
  const assigned = new Map<ZoneFleetRoute['id'], HubWithCompartments[]>(
    ZONE_FLEET_DEFS.map((zone) => [zone.id, []]),
  );

  // Jaminan 100% hub terbagi ke salah satu dari 4 truk (tanpa hub yatim/tertinggal)
  for (const hub of hubs) {
    const complexName = hub.complexName ?? 'Kelapa Nias';
    let targetZone = ZONE_FLEET_DEFS.find((z) => z.complexes.includes(complexName));
    if (!targetZone) {
      targetZone = ZONE_FLEET_DEFS.reduce((best, z) =>
        manhattanDistanceM(hub, z.depot) < manhattanDistanceM(hub, best.depot) ? z : best,
      );
    }
    assigned.get(targetZone.id)!.push(hub);
  }

  return ZONE_FLEET_DEFS.map((zone) => {
    const zoneHubs = assigned.get(zone.id) ?? [];
    const baseline = computeNearestNeighborRoute(zone.depot, zoneHubs);
    const triggered = zoneHubs
      .map((hub) => ({ hub, status: evaluateHubPickup(hub) }))
      .filter((e) => e.status.needsPickup);
    const dynamic = computeNearestNeighborRoute(
      zone.depot,
      triggered.map((e) => e.hub),
    );
    const reasonById = new Map(triggered.map((e) => [e.hub.id, e.status]));
    const estMinutes = Math.round(dynamic.totalDistanceM / 300 + dynamic.ordered.length * 2);

    // Mode patroli: ambil 2 titik representatif dari SETIAP komplek di zona agar semua komplek selalu terlewati
    const byComplex = new Map<string, HubWithCompartments[]>();
    for (const h of zoneHubs) {
      const key = h.complexName ?? 'Kelapa Nias';
      const list = byComplex.get(key) ?? [];
      list.push(h);
      byComplex.set(key, list);
    }
    const patrolSample: HubWithCompartments[] = [];
    for (const list of byComplex.values()) {
      if (list.length <= 2) {
        patrolSample.push(...list);
      } else if (list.length >= 4) {
        patrolSample.push(list[1], list[list.length - 2]);
      } else {
        patrolSample.push(list[0], list[list.length - 1]);
      }
    }
    const patrolRoute = computeNearestNeighborRoute(zone.depot, patrolSample);

    return {
      id: zone.id,
      name: zone.name,
      shortName: zone.shortName,
      color: zone.color,
      depot: zone.depot,
      scheduleWindow: zone.scheduleWindow,
      complexes: zone.complexes,
      totalHubCount: zoneHubs.length,
      baselineDistM: baseline.totalDistanceM,
      dynamicDistM: dynamic.totalDistanceM,
      estMinutes,
      stops: dynamic.ordered.map((hub) => ({
        id: hub.id,
        name: hub.name,
        complexName: hub.complexName,
        canalSide: hub.canalSide,
        lat: hub.lat,
        lng: hub.lng,
        triggerReasons: reasonById.get(hub.id)?.triggerReasons ?? [],
        maxFillPercent: reasonById.get(hub.id)?.maxFillPercent ?? 0,
      })),
      patrolStops: patrolRoute.ordered.map((hub) => ({
        id: hub.id,
        name: hub.name,
        complexName: hub.complexName,
        canalSide: hub.canalSide,
        lat: hub.lat,
        lng: hub.lng,
        triggerReasons: [],
        maxFillPercent: 0,
      })),
    };
  });
}
