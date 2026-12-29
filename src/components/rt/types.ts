/**
 * Tipe data bersama untuk seluruh sub-komponen Dashboard Pengurus RT (/rt).
 * Dipusatkan di satu file agar kontrak data antara halaman utama dan komponen anak selalu selaras.
 */
export interface RouteSummary {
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

export interface ProofItem {
  id: string;
  imageUrl: string;
  method: string;
  lat: number;
  lng: number;
  insideFence: boolean;
  aiLabel: string | null;
  aiConfidence: number | null;
  rtStatus: string;
  rtNote: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    household: {
      kkNumber: string;
      rt: string;
      rw: string;
      address: string;
    } | null;
  };
}

export interface ComplianceCaseItem {
  id: string;
  stage: string;
  reason: string;
  fineAmount: number;
  note: string | null;
  createdAt: string;
}

export interface HouseholdItem {
  id: string;
  kkNumber: string;
  rt: string;
  rw: string;
  address: string;
  complianceState: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  cases: ComplianceCaseItem[];
}

export interface ComplianceSummary {
  totalHouseholds: number;
  PATUH: number;
  SP1: number;
  REVIEW_RT: number;
  DENDA_100K: number;
  DENDA_200K: number;
  IZIN_BEPERGIAN: number;
  pendingProofs: number;
  compliancePct: number;
}

export interface ProfileChangeItem {
  id: string;
  oldName: string;
  newName: string;
  oldAddress: string | null;
  newAddress: string | null;
  oldRt: string | null;
  newRt: string | null;
  oldRw: string | null;
  newRw: string | null;
  verifiedBy: string;
  createdAt: string;
  user: { name: string; email: string };
}

export type GalleryFilter = 'ALL' | 'KOMPOSTER' | 'BIOPORI' | 'MAGGOT';

export const COMPLIANCE_BADGE: Record<string, 'organik' | 'anorganik' | 'b3' | 'residu' | 'neutral'> = {
  PATUH: 'organik',
  IZIN_BEPERGIAN: 'neutral',
  SP1: 'anorganik',
  REVIEW_RT: 'anorganik',
  DENDA_100K: 'b3',
  DENDA_200K: 'b3',
};
