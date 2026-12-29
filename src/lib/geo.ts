/**
 * Modul Geospasial Totoria (Kecamatan Kelapa Gading & Pilot RW 017 Kelapa Nias I-XIII).
 *
 * Cara kerja singkat (mudah dipahami non-teknis):
 * 1. Geofence: Memastikan titik rumah saat registrasi dan foto bukti organik benar-benar
 *    berada di wilayah Kecamatan Kelapa Gading.
 * 2. Sekat Kali Betik: Memisahkan wilayah utara dan selatan kanal agar warga selalu
 *    diarahkan ke Micro-Hub di sisi kanal yang sama (tidak perlu menyeberang kanal).
 * 3. Estimasi Jarak: Menghitung jarak jalan kaki/gang (Manhattan) dan jarak garis lurus
 *    (Haversine) sebagai fallback ketika layanan rute jalan OSRM sedang tidak tersedia.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export const KELAPA_NIAS_POLYGON: LatLng[] = [
  { lat: -6.148567, lng: 106.909592 },
  { lat: -6.148407, lng: 106.909632 },
  { lat: -6.148365, lng: 106.909680 },
  { lat: -6.148390, lng: 106.910083 },
  { lat: -6.148465, lng: 106.911409 },
  { lat: -6.148515, lng: 106.912104 },
  { lat: -6.148553, lng: 106.912902 },
  { lat: -6.148976, lng: 106.912976 },
  { lat: -6.149402, lng: 106.913044 },
  { lat: -6.150655, lng: 106.913319 },
  { lat: -6.150797, lng: 106.913355 },
  { lat: -6.151540, lng: 106.913474 },
  { lat: -6.152391, lng: 106.913590 },
  { lat: -6.153586, lng: 106.913755 },
  { lat: -6.154328, lng: 106.913847 },
  { lat: -6.154812, lng: 106.913868 },
  { lat: -6.154726, lng: 106.912446 },
  { lat: -6.154653, lng: 106.911133 },
  { lat: -6.154616, lng: 106.910515 },
  { lat: -6.154586, lng: 106.910219 },
  { lat: -6.154498, lng: 106.909719 },
  { lat: -6.154375, lng: 106.909252 },
  { lat: -6.154228, lng: 106.909288 },
  { lat: -6.152913, lng: 106.909360 },
  { lat: -6.151716, lng: 106.909423 },
  { lat: -6.150583, lng: 106.909485 },
  { lat: -6.149222, lng: 106.909556 }
];

export const KALI_BETIK_LINE: LatLng[] = [
  { lat: -6.15051, lng: 106.90949 },
  { lat: -6.15061, lng: 106.91130 },
  { lat: -6.15073, lng: 106.91334 }
];

export const KELAPA_NIAS_GATE: LatLng = {
  lat: -6.154653,
  lng: 106.911133
};

export interface KelapaNiasHubSeed extends LatLng {
  id: string;
  complexName: string;
  isPilot?: boolean;
  canalSide: 'utara' | 'selatan';
  name: string;
  defaultFill: readonly [number, number, number, number];
  defaultAge: number;
}

// 12 titik Micro-Hub pilot RW 017 Komplek Kelapa Nias I-XIII (verified OSM)
export const KELAPA_NIAS_HUBS: readonly KelapaNiasHubSeed[] = [
  { id: 'H1',  complexName: 'Kelapa Nias', isPilot: true, canalSide: 'utara',   lat: -6.149260, lng: 106.910010, name: 'Simpang Nias XII & Gading Asri V',   defaultFill: [42, 55, 10, 30], defaultAge: 18 },
  { id: 'H2',  complexName: 'Kelapa Nias', isPilot: true, canalSide: 'utara',   lat: -6.149760, lng: 106.911360, name: 'Simpang Nias XI & Gading Asri VI',   defaultFill: [86, 40, 15, 45], defaultAge: 52 },
  { id: 'H3',  complexName: 'Kelapa Nias', isPilot: true, canalSide: 'utara',   lat: -6.149810, lng: 106.912760, name: 'Simpang Nias XI & Gading Asri VII',  defaultFill: [35, 30, 8,  25], defaultAge: 14 },
  { id: 'H4',  complexName: 'Kelapa Nias', isPilot: true, canalSide: 'selatan', lat: -6.151360, lng: 106.909890, name: 'Simpang Nias VIII & Gading Asri I',  defaultFill: [50, 84, 20, 40], defaultAge: 22 },
  { id: 'H5',  complexName: 'Kelapa Nias', isPilot: true, canalSide: 'selatan', lat: -6.151450, lng: 106.911320, name: 'Simpang Nias VIII & Gading Asri VI', defaultFill: [28, 35, 12, 20], defaultAge: 10 },
  { id: 'H6',  complexName: 'Kelapa Nias', isPilot: true, canalSide: 'selatan', lat: -6.151490, lng: 106.912640, name: 'Dekat RPTRA Kelapa Nias IX',         defaultFill: [91, 60, 18, 55], defaultAge: 49 },
  { id: 'H7',  complexName: 'Kelapa Nias', isPilot: true, canalSide: 'selatan', lat: -6.152560, lng: 106.909810, name: 'Simpang Nias V & Gading Asri I',     defaultFill: [40, 45, 5,  32], defaultAge: 16 },
  { id: 'H8',  complexName: 'Kelapa Nias', isPilot: true, canalSide: 'selatan', lat: -6.152640, lng: 106.911270, name: 'Simpang Nias V & Gading Asri VI',    defaultFill: [58, 92, 14, 48], defaultAge: 28 },
  { id: 'H9',  complexName: 'Kelapa Nias', isPilot: true, canalSide: 'selatan', lat: -6.152680, lng: 106.912570, name: 'Simpang Nias V & Gading Asri IV',    defaultFill: [30, 28, 10, 22], defaultAge: 12 },
  { id: 'H10', complexName: 'Kelapa Nias', isPilot: true, canalSide: 'selatan', lat: -6.153760, lng: 106.910000, name: 'Simpang Nias II & Gading Asri I',    defaultFill: [46, 52, 12, 36], defaultAge: 20 },
  { id: 'H11', complexName: 'Kelapa Nias', isPilot: true, canalSide: 'selatan', lat: -6.153800, lng: 106.911170, name: 'Dekat RPTRA Kelapa Nias III',        defaultFill: [82, 74, 25, 88], defaultAge: 44 },
  { id: 'H12', complexName: 'Kelapa Nias', isPilot: true, canalSide: 'selatan', lat: -6.153880, lng: 106.912500, name: 'Simpang Nias II & Gading Asri IV',   defaultFill: [24, 31, 6,  18], defaultAge: 8  }
];

// Helper deterministik untuk membuat grid Micro-Hub realistis (jarak ~150-200m antar titik)
// di tiap komplek perumahan tapak Kecamatan Kelapa Gading (tanpa apartemen).
function buildComplexHubGrid(opts: {
  prefix: string;
  complexName: string;
  rows: number;
  cols: number;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  criticalIndices: number[];
  canalSide: 'utara' | 'selatan';
  seedOffset: number;
}): KelapaNiasHubSeed[] {
  const { prefix, complexName, rows, cols, minLat, maxLat, minLng, maxLng, criticalIndices, canalSide, seedOffset } = opts;
  const hubs: KelapaNiasHubSeed[] = [];
  const criticalSet = new Set(criticalIndices);
  let idx = 1;
  for (let r = 0; r < rows; r++) {
    const lat = rows === 1 ? (minLat + maxLat) / 2 : maxLat - (r / (rows - 1)) * (maxLat - minLat);
    for (let c = 0; c < cols; c++) {
      const lng = cols === 1 ? (minLng + maxLng) / 2 : minLng + (c / (cols - 1)) * (maxLng - minLng);
      const isCritical = criticalSet.has(idx);
      const s = seedOffset + idx * 7;
      const org = isCritical ? 82 + (s % 12) : 22 + (s % 46);
      const ano = isCritical && idx % 2 === 0 ? 81 + (s % 10) : 24 + ((s * 3) % 44);
      const b3 = 6 + (s % 18);
      const res = 18 + ((s * 5) % 42);
      const age = isCritical ? 46 + (s % 12) : 8 + (s % 26);
      hubs.push({
        id: `${prefix}${idx}`,
        complexName,
        canalSide,
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        name: `Simpang ${complexName} Blok ${String.fromCharCode(65 + r)}${c + 1}`,
        defaultFill: [org, ano, b3, res] as const,
        defaultAge: age,
      });
      idx += 1;
    }
  }
  return hubs;
}

// 117 titik Micro-Hub tambahan di 12 komplek perumahan tapak Kelapa Gading (verified OSM bbox)
export const KELAPA_GADING_EXPANSION_HUBS: readonly KelapaNiasHubSeed[] = [
  ...buildComplexHubGrid({ prefix: 'JA',  complexName: 'Janur Asri & Elok',         rows: 4, cols: 3, minLat: -6.1502, maxLat: -6.1446, minLng: 106.9052, maxLng: 106.9088, criticalIndices: [3, 9],   canalSide: 'utara',   seedOffset: 11 }),
  ...buildComplexHubGrid({ prefix: 'BGV', complexName: 'Bukit Gading Villa',        rows: 4, cols: 3, minLat: -6.1578, maxLat: -6.1498, minLng: 106.8974, maxLng: 106.9046, criticalIndices: [2, 10],  canalSide: 'selatan', seedOffset: 23 }),
  ...buildComplexHubGrid({ prefix: 'KDM', complexName: 'Komplek Kodamar',           rows: 4, cols: 3, minLat: -6.1646, maxLat: -6.1574, minLng: 106.8820, maxLng: 106.8886, criticalIndices: [4, 11],  canalSide: 'selatan', seedOffset: 37 }),
  ...buildComplexHubGrid({ prefix: 'VGI', complexName: 'Villa Gading Indah',        rows: 3, cols: 3, minLat: -6.1682, maxLat: -6.1618, minLng: 106.8906, maxLng: 106.8972, criticalIndices: [2, 8],   canalSide: 'selatan', seedOffset: 145 }),
  ...buildComplexHubGrid({ prefix: 'GK',  complexName: 'Gading Kirana',             rows: 3, cols: 3, minLat: -6.1472, maxLat: -6.1414, minLng: 106.8950, maxLng: 106.9012, criticalIndices: [2, 7],   canalSide: 'utara',   seedOffset: 51 }),
  ...buildComplexHubGrid({ prefix: 'KH',  complexName: 'Kelapa Hibrida',            rows: 3, cols: 3, minLat: -6.1476, maxLat: -6.1436, minLng: 106.9022, maxLng: 106.9078, criticalIndices: [1, 8],   canalSide: 'utara',   seedOffset: 63 }),
  ...buildComplexHubGrid({ prefix: 'KL',  complexName: 'Kelapa Lilin & Gading Indah', rows: 3, cols: 3, minLat: -6.1604, maxLat: -6.1566, minLng: 106.9096, maxLng: 106.9132, criticalIndices: [2, 6], canalSide: 'selatan', seedOffset: 79 }),
  ...buildComplexHubGrid({ prefix: 'KP',  complexName: 'Kelapa Puan & Janur Kuning', rows: 3, cols: 4, minLat: -6.1644, maxLat: -6.1608, minLng: 106.9028, maxLng: 106.9118, criticalIndices: [3, 9],  canalSide: 'selatan', seedOffset: 91 }),
  ...buildComplexHubGrid({ prefix: 'KC',  complexName: 'Kelapa Cengkir',            rows: 3, cols: 3, minLat: -6.1684, maxLat: -6.1648, minLng: 106.9052, maxLng: 106.9096, criticalIndices: [2, 7],   canalSide: 'selatan', seedOffset: 103 }),
  ...buildComplexHubGrid({ prefix: 'KK',  complexName: 'Kelapa Kopyor',             rows: 3, cols: 3, minLat: -6.1714, maxLat: -6.1686, minLng: 106.9018, maxLng: 106.9084, criticalIndices: [2, 7],   canalSide: 'selatan', seedOffset: 117 }),
  ...buildComplexHubGrid({ prefix: 'KM',  complexName: 'Kelapa Molek & Gading Kusuma', rows: 3, cols: 3, minLat: -6.1744, maxLat: -6.1716, minLng: 106.9002, maxLng: 106.9068, criticalIndices: [2, 8], canalSide: 'selatan', seedOffset: 131 }),
  ...buildComplexHubGrid({ prefix: 'PI',  complexName: 'Pegangsaan Indah',          rows: 3, cols: 2, minLat: -6.1695, maxLat: -6.1665, minLng: 106.9142, maxLng: 106.9166, criticalIndices: [2, 5],   canalSide: 'selatan', seedOffset: 159 }),
];

export const ALL_KELAPA_GADING_HUBS: readonly KelapaNiasHubSeed[] = [
  ...KELAPA_NIAS_HUBS,
  ...KELAPA_GADING_EXPANSION_HUBS,
];

export const KELAPA_GADING_COMPLEX_NAMES: readonly string[] = Array.from(
  new Set(ALL_KELAPA_GADING_HUBS.map((h) => h.complexName)),
);

export const KELAPA_GADING_BOUNDS = {
  minLat: -6.178,
  maxLat: -6.138,
  minLng: 106.878,
  maxLng: 106.922,
} as const;

export function pointInKelapaGading(lat: number, lng: number): boolean {
  return (
    lat >= KELAPA_GADING_BOUNDS.minLat &&
    lat <= KELAPA_GADING_BOUNDS.maxLat &&
    lng >= KELAPA_GADING_BOUNDS.minLng &&
    lng <= KELAPA_GADING_BOUNDS.maxLng
  );
}

export function buildStreetGridWaypoints<T extends LatLng>(
  points: T[],
): Array<LatLng & Partial<Omit<T, 'lat' | 'lng'>>> {
  if (points.length <= 1) return points.map((p) => ({ ...p }));
  const result: Array<LatLng & Partial<Omit<T, 'lat' | 'lng'>>> = [{ ...points[0] }];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (Math.abs(b.lat - a.lat) > 0.00025 && Math.abs(b.lng - a.lng) > 0.00025) {
      result.push({ lat: a.lat, lng: b.lng } as LatLng & Partial<Omit<T, 'lat' | 'lng'>>);
    }
    result.push({ ...b });
  }
  return result;
}

export function calcHeadingDeg(from: LatLng, to: LatLng): number {
  const dLng = to.lng - from.lng;
  const dLat = to.lat - from.lat;
  if (Math.abs(dLng) < 1e-9 && Math.abs(dLat) < 1e-9) return 0;
  return (Math.atan2(dLng, dLat) * 180) / Math.PI;
}

export function haversineDistanceM(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function interpolateAlongRoadPath(
  path: LatLng[],
  distanceTraveledM: number,
): { lat: number; lng: number; heading: number; totalDistM: number } {
  if (path.length === 0) {
    return { lat: KELAPA_NIAS_GATE.lat, lng: KELAPA_NIAS_GATE.lng, heading: 0, totalDistM: 0 };
  }
  if (path.length === 1) {
    return { lat: path[0].lat, lng: path[0].lng, heading: 0, totalDistM: 0 };
  }

  const cumulative: number[] = [0];
  let totalDistM = 0;
  for (let i = 1; i < path.length; i++) {
    totalDistM += haversineDistanceM(path[i - 1], path[i]);
    cumulative.push(totalDistM);
  }
  if (totalDistM <= 0.1) {
    return { lat: path[0].lat, lng: path[0].lng, heading: 0, totalDistM: 0 };
  }

  const target = ((distanceTraveledM % totalDistM) + totalDistM) % totalDistM;
  for (let i = 1; i < cumulative.length; i++) {
    if (cumulative[i] >= target) {
      const segStart = cumulative[i - 1];
      const segLen = Math.max(0.001, cumulative[i] - segStart);
      const t = (target - segStart) / segLen;
      const a = path[i - 1];
      const b = path[i];
      return {
        lat: a.lat + (b.lat - a.lat) * t,
        lng: a.lng + (b.lng - a.lng) * t,
        heading: calcHeadingDeg(a, b),
        totalDistM,
      };
    }
  }

  const last = path[path.length - 1];
  const prev = path[path.length - 2];
  return { lat: last.lat, lng: last.lng, heading: calcHeadingDeg(prev, last), totalDistM };
}

export function pointInKelapaNias(lat: number, lng: number): boolean {
  let inside = false;
  const poly = KELAPA_NIAS_POLYGON;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const yi = poly[i].lat;
    const xi = poly[i].lng;
    const yj = poly[j].lat;
    const xj = poly[j].lng;
    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function getCanalSide(lat: number, lng: number): 'utara' | 'selatan' {
  const t = (lng - 106.90949) / (106.91334 - 106.90949);
  const canalLat = -6.15051 + t * (-6.15073 - -6.15051);
  return lat > canalLat ? 'utara' : 'selatan';
}

// Jarak jalan kaki mengikuti grid gang komplek (Manhattan distance dalam meter)
export function manhattanDistanceM(a: LatLng, b: LatLng): number {
  const dy = Math.abs(b.lat - a.lat) * 111320;
  const dx =
    Math.abs(b.lng - a.lng) *
    111320 *
    Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return Math.round(dx + dy);
}

export function estimateWalkMinutes(meters: number): number {
  return Number((meters / 75).toFixed(1));
}

export interface HubCandidate extends LatLng {
  id: string;
  name: string;
  canalSide: string;
}

export function findNearestHubOnSameSide<T extends HubCandidate>(
  origin: LatLng,
  hubs: T[]
): { hub: T; walkDistanceM: number; walkTimeMin: number } | null {
  if (hubs.length === 0) return null;
  let pool: T[] = hubs;
  if (pointInKelapaNias(origin.lat, origin.lng)) {
    const side = getCanalSide(origin.lat, origin.lng);
    const sameSide = hubs.filter((h) => h.canalSide === side);
    if (sameSide.length > 0) pool = sameSide;
  }

  let best = pool[0];
  let bestDist = Infinity;
  for (const h of pool) {
    const d = manhattanDistanceM(origin, h);
    if (d < bestDist) {
      bestDist = d;
      best = h;
    }
  }
  return {
    hub: best,
    walkDistanceM: bestDist,
    walkTimeMin: estimateWalkMinutes(bestDist)
  };
}

export function computeNearestNeighborRoute<T extends LatLng & { id: string }>(
  start: LatLng,
  stops: T[]
): { ordered: T[]; totalDistanceM: number } {
  const remaining = [...stops];
  const ordered: T[] = [];
  let cur = start;
  let total = 0;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = manhattanDistanceM(cur, remaining[i]);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    const next = remaining.splice(bestIdx, 1)[0];
    total += bestD;
    cur = next;
    ordered.push(next);
  }
  if (ordered.length > 0) {
    total += manhattanDistanceM(cur, start);
  }
  return { ordered, totalDistanceM: Math.round(total) };
}
