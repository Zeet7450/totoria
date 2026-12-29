import type { ZoneFleetRoute } from '@/lib/route-optimizer';

/**
 * Tipe data bersama untuk seluruh sub-komponen Dashboard Armada Truk (/truk).
 */
export interface RouteStop {
  id: string;
  name: string;
  complexName?: string;
  canalSide: string;
  lat: number;
  lng: number;
  triggerReasons: string[];
  maxFillPercent: number;
}

export interface RouteSummary {
  gate: { lat: number; lng: number };
  baselineDistM: number;
  dynamicDistM: number;
  distanceSavedM: number;
  distanceSavedPct: number;
  fuelSavedLiters: number;
  co2SavedKg: number;
  triggeredHubCount: number;
  totalHubCount: number;
  stops: RouteStop[];
}

export interface DispatchLogItem {
  id: string;
  time: string;
  truckId: string;
  color: string;
  hubId: string;
  text: string;
}

export type TruckId = ZoneFleetRoute['id'];

export const INITIAL_SPEEDS: Record<TruckId, number> = {
  'TRK-01': 24,
  'TRK-02': 22,
  'TRK-03': 26,
  'TRK-04': 20,
};
