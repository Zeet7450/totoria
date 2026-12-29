import type { CompartmentData } from '@/components/CompartmentBars';

export type TabKey = 'beranda' | 'setor' | 'organik' | 'profil';

export interface HubItem {
  id: string;
  name: string;
  complexName?: string;
  canalSide: string;
  lat: number;
  lng: number;
  needsPickup: boolean;
  triggerReasons: string[];
  maxFillPercent: number;
  compartments: CompartmentData[];
}

export interface DepositItem {
  id: string;
  hubId: string;
  category: string;
  weightGram: number;
  createdAt: string;
  hub: { id: string; name: string };
}

export interface OrganicProofItem {
  id: string;
  imageUrl: string;
  method: string;
  rtStatus: string;
  rtNote: string | null;
  aiLabel: string | null;
  createdAt: string;
}

export interface WargaPayload {
  user: { id: string; name: string; email: string; role: string; avatarUrl: string | null };
  household: {
    id: string;
    kkNumber: string;
    address: string;
    rt: string;
    rw: string;
    lat: number;
    lng: number;
    canalSide: string;
    complianceState: string;
    travelUntil: string | null;
    travelNote: string | null;
  } | null;
  nearestHub: {
    id: string;
    walkDistanceM: number;
    walkTimeMin: number;
  } | null;
  hubs: HubItem[];
  recentDeposits: DepositItem[];
  recentOrganicProofs: OrganicProofItem[];
}

export const CATEGORIES = ['ORGANIK', 'ANORGANIK', 'B3', 'RESIDU'] as const;
export type CategoryKey = (typeof CATEGORIES)[number];
