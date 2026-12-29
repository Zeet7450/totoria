'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { DesktopHeader } from '@/components/DesktopHeader';
import type { CompartmentData } from '@/components/CompartmentBars';
import type { FleetRouteOverlay, MapHubItem } from '@/components/KelapaNiasMap';
import {
  CpuBoltLinear,
  DangerTriangleBoldDuotone,
  DeliveryBoldDuotone,
  RefreshLinear,
} from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  buildStreetGridWaypoints,
  interpolateAlongRoadPath,
  type LatLng,
} from '@/lib/geo';
import { useLanguage } from '@/lib/i18n';
import { formatCategoryLabel } from '@/lib/labels';
import { computeZoneFleetRoutes, type ZoneFleetRoute } from '@/lib/route-optimizer';

const KelapaNiasMap = dynamic(
  () => import('@/components/KelapaNiasMap').then((mod) => mod.KelapaNiasMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[540px] w-full items-center justify-center rounded-card border border-[#1E293B] bg-[#111827]">
        <span className="font-mono text-xs text-slate-400">Memuat peta simulator...</span>
      </div>
    ),
  },
);

interface StreamLogEntry {
  id: string;
  ts: string;
  event: string;
  payload: string;
}

const SLOTS = [
  { key: 'ORGANIK', color: '#22C55E' },
  { key: 'ANORGANIK', color: '#EAB308' },
  { key: 'B3', color: '#EF4444' },
  { key: 'RESIDU', color: '#94A3B8' },
] as const;

type SlotKey = (typeof SLOTS)[number]['key'];
type TruckId = ZoneFleetRoute['id'];

const INITIAL_SPEEDS: Record<TruckId, number> = {
  'TRK-01': 24,
  'TRK-02': 22,
  'TRK-03': 26,
  'TRK-04': 20,
};

/**
 * Konsol simulator Digital Twin (dark mode) untuk menguji pergerakan 4 truk zona
 * dan mengirim lonjakan sensor IoT 4 kompartemen secara real-time melalui SSE.
 * Halaman ini khusus untuk peran RT dan TRUK agar pengujian tidak tercampur tampilan warga.
 */
export default function SimulatorPage() {
  const { data: session } = useSession();
  const { lang, t } = useLanguage();

  const [hubs, setHubs] = useState<MapHubItem[]>([]);
  const [selectedHubId, setSelectedHubId] = useState<string>('H2');
  const [fillValues, setFillValues] = useState<Record<SlotKey, number>>({
    ORGANIK: 86,
    ANORGANIK: 40,
    B3: 15,
    RESIDU: 45,
  });
  const [organicAgeHours, setOrganicAgeHours] = useState<number>(52);

  // 4-truck always-ready live simulation
  const [fleetRunning, setFleetRunning] = useState<boolean>(true);
  const [selectedTruckId, setSelectedTruckId] = useState<TruckId>('TRK-01');
  const [truckSpeeds, setTruckSpeeds] = useState<Record<TruckId, number>>(INITIAL_SPEEDS);
  const [truckDistM, setTruckDistM] = useState<Record<TruckId, number>>({
    'TRK-01': 160,
    'TRK-02': 580,
    'TRK-03': 980,
    'TRK-04': 360,
  });
  const [roadPaths, setRoadPaths] = useState<Partial<Record<TruckId, LatLng[]>>>({});

  const [sseConnected, setSseConnected] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [sendingTelemetry, setSendingTelemetry] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<StreamLogEntry[]>([]);

  const speedsRef = useRef(truckSpeeds);
  speedsRef.current = truckSpeeds;
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seqRef = useRef(0);

  const appendLog = useCallback((event: string, data: unknown) => {
    seqRef.current += 1;
    const ts = new Date().toTimeString().slice(0, 8);
    const entry: StreamLogEntry = {
      id: `${Date.now()}-${seqRef.current}`,
      ts,
      event,
      payload: typeof data === 'string' ? data : JSON.stringify(data),
    };
    setLogs((prev) => [entry, ...prev].slice(0, 40));
  }, []);

  const syncSlidersFromHub = useCallback((hub: MapHubItem | undefined) => {
    if (!hub) return;
    const next: Record<SlotKey, number> = {
      ORGANIK: 0,
      ANORGANIK: 0,
      B3: 0,
      RESIDU: 0,
    };
    let age = 0;
    for (const c of hub.compartments) {
      if (c.category in next) next[c.category as SlotKey] = c.fillPercent;
      if (c.category === 'ORGANIK') age = c.organicAgeHours;
    }
    setFillValues(next);
    setOrganicAgeHours(age);
  }, []);

  const loadHubs = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/hubs', { cache: 'no-store' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Gagal memuat data hub untuk simulator.');
      }
      const data = await res.json();
      const loadedHubs: MapHubItem[] = data.hubs ?? [];
      setHubs(loadedHubs);
      return loadedHubs;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat simulator.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimerRef.current) return;
    refreshTimerRef.current = setTimeout(() => {
      refreshTimerRef.current = null;
      void loadHubs();
    }, 300);
  }, [loadHubs]);

  useEffect(() => {
    void loadHubs().then((loaded) => {
      const target = loaded.find((h) => h.id === 'H2') ?? loaded[0];
      if (target) {
        setSelectedHubId(target.id);
        syncSlidersFromHub(target);
      }
    });
  }, [loadHubs, syncSlidersFromHub]);

  useEffect(() => {
    const es = new EventSource('/api/stream');
    es.onopen = () => {
      setSseConnected(true);
      appendLog('sse_connected', { stream: '/api/stream', status: 'LIVE' });
    };
    es.onerror = () => setSseConnected(false);

    const onHubUpdate = (ev: MessageEvent) => {
      try {
        const payload = JSON.parse(ev.data) as {
          hubId: string;
          category: string;
          compartment: CompartmentData;
          needsPickup?: boolean;
          triggerReasons?: string[];
        };
        appendLog('hub_update', {
          hubId: payload.hubId,
          category: payload.category,
          fill: payload.compartment.fillPercent,
        });
        setHubs((prev) =>
          prev.map((hub) => {
            if (hub.id !== payload.hubId) return hub;
            const nextComps = hub.compartments.map((c) =>
              c.category === payload.category ? payload.compartment : c,
            );
            return {
              ...hub,
              compartments: nextComps,
              needsPickup: payload.needsPickup ?? hub.needsPickup,
              triggerReasons: payload.triggerReasons ?? hub.triggerReasons,
              maxFillPercent: nextComps.reduce((m, c) => Math.max(m, c.fillPercent), 0),
            };
          }),
        );
      } catch {
        scheduleRefresh();
      }
    };

    es.addEventListener('hub_update', onHubUpdate);
    return () => {
      es.close();
      setSseConnected(false);
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, [appendLog, scheduleRefresh]);

  const fleetZones = useMemo(() => computeZoneFleetRoutes(hubs), [hubs]);

  // Fetch real OSRM road-snapped driving geometry for each of the 4 zone trucks
  const fleetRouteKey = useMemo(
    () =>
      fleetZones
        .map((z) => {
          const active = z.stops.length > 0 ? z.stops : z.patrolStops;
          return `${z.id}:${active.map((s) => s.id).join(',')}`;
        })
        .join('|'),
    [fleetZones],
  );

  useEffect(() => {
    if (fleetZones.length === 0) return;
    let cancelled = false;

    async function fetchAllRoads() {
      for (let i = 0; i < fleetZones.length; i++) {
        const zone = fleetZones[i];
        const activeStops = zone.stops.length > 0 ? zone.stops : zone.patrolStops;
        if (activeStops.length === 0) continue;
        const points = [
          zone.depot,
          ...activeStops.map((s) => ({ lat: s.lat, lng: s.lng })),
          zone.depot,
        ];
        try {
          const res = await fetch('/api/route-geometry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profile: 'driving', points }),
          });
          if (!res.ok) continue;
          const data = (await res.json()) as { path?: LatLng[]; source?: string };
          if (!cancelled && data.path && data.path.length >= 2) {
            setRoadPaths((prev) => ({ ...prev, [zone.id]: data.path }));
            appendLog('osrm_route', { truckId: zone.id, pts: data.path.length, src: data.source });
          }
        } catch {
          // Graceful fallback handled in map
        }
        if (i < fleetZones.length - 1) {
          await new Promise((r) => setTimeout(r, 140));
        }
      }
    }

    void fetchAllRoads();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fleetRouteKey]);

  // Smooth distance-normalized motion along real OSRM road curves
  useEffect(() => {
    if (!fleetRunning || fleetZones.length === 0) return;
    const tickMs = 350;
    const timeScale = 4.5;
    const timer = setInterval(() => {
      setTruckDistM((prev) => {
        const s = speedsRef.current;
        const dt = (tickMs / 1000) * timeScale;
        return {
          'TRK-01': prev['TRK-01'] + ((s['TRK-01'] * 1000) / 3600) * dt,
          'TRK-02': prev['TRK-02'] + ((s['TRK-02'] * 1000) / 3600) * dt,
          'TRK-03': prev['TRK-03'] + ((s['TRK-03'] * 1000) / 3600) * dt,
          'TRK-04': prev['TRK-04'] + ((s['TRK-04'] * 1000) / 3600) * dt,
        };
      });
    }, tickMs);
    return () => clearInterval(timer);
  }, [fleetRunning, fleetZones.length]);

  const fleetOverlays: FleetRouteOverlay[] = useMemo(
    () =>
      fleetZones.map((zone) => {
        const activeStops = zone.stops.length > 0 ? zone.stops : zone.patrolStops;
        const speed = truckSpeeds[zone.id];
        const osrmPath = roadPaths[zone.id];
        const fallbackPath = buildStreetGridWaypoints([
          zone.depot,
          ...activeStops.map((s) => ({ lat: s.lat, lng: s.lng })),
          zone.depot,
        ]).map((p) => ({ lat: p.lat, lng: p.lng }));
        const activePath = osrmPath && osrmPath.length >= 2 ? osrmPath : fallbackPath;
        const sample = interpolateAlongRoadPath(activePath, truckDistM[zone.id]);

        return {
          id: zone.id,
          label: `${zone.id} · ${fleetRunning ? `${speed} km/j` : 'Jeda'}`,
          color: zone.color,
          depot: zone.depot,
          stops: activeStops,
          roadPath: osrmPath,
          truckPos: { lat: sample.lat, lng: sample.lng },
          truckHeading: sample.heading,
        };
      }),
    [fleetZones, truckDistM, truckSpeeds, roadPaths, fleetRunning],
  );

  const selectedTruck = useMemo(
    () => fleetZones.find((z) => z.id === selectedTruckId) ?? fleetZones[0] ?? null,
    [fleetZones, selectedTruckId],
  );

  const handleSelectHub = useCallback(
    (hubId: string) => {
      setSelectedHubId(hubId);
      syncSlidersFromHub(hubs.find((h) => h.id === hubId));
    },
    [hubs, syncSlidersFromHub],
  );

  function handleSelectTruck(id: string) {
    if (id === 'TRK-01' || id === 'TRK-02' || id === 'TRK-03' || id === 'TRK-04') {
      setSelectedTruckId(id);
      appendLog('truck_focus', { truckId: id, speedKmh: truckSpeeds[id] });
    }
  }

  async function sendAllTelemetry(overrides?: { fill?: Record<SlotKey, number>; age?: number }) {
    const fills = overrides?.fill ?? fillValues;
    const age = overrides?.age ?? organicAgeHours;
    setSendingTelemetry(true);
    setError(null);
    try {
      await Promise.all(
        SLOTS.map(async (slot) => {
          const pct = fills[slot.key];
          const res = await fetch('/api/iot/telemetry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              hubId: selectedHubId,
              category: slot.key,
              fillPercent: pct,
              weightGram: Math.round(pct * 250),
              organicAgeHours: slot.key === 'ORGANIK' ? age : 0,
              source: 'SIMULATOR',
            }),
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(body.error || `Gagal kirim telemetri ${slot.key}`);
        }),
      );
      appendLog('telemetry_sent', { hubId: selectedHubId, fills, age });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim telemetri.');
    } finally {
      setSendingTelemetry(false);
    }
  }

  const complexGroups = useMemo(
    () => Array.from(new Set(hubs.map((h) => h.complexName ?? 'Kelapa Nias'))),
    [hubs],
  );

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100">
      {/* Banner status mode simulasi Digital Twin */}
      <div className="sticky top-0 z-40 border-b border-slate-800 bg-[#0F172A] px-4 py-2 text-center font-mono text-[11px] font-semibold tracking-wider text-[#FEF08A] lg:ml-64">
        {t(
          'DIGITAL TWIN SIMULATOR · MODE SIMULASI IOT & ARMADA 4 TRUK',
          'DIGITAL TWIN SIMULATOR · LIVE IOT & 4-TRUCK FLEET MODE',
        )}
      </div>

      <DesktopHeader
        dark
        title={t('Simulator Sensor IoT', 'IoT Sensor Simulator')}
        subtitle={t(
          'Uji 4 truk bersamaan, atur kecepatan tiap truk, dan kirim telemetri 4 slot',
          'Test 4 live trucks, tune per-truck speed, and stream 4-slot telemetry',
        )}
        roleLabel="SIMULATOR"
        activeNav="simulator"
        sseConnected={sseConnected}
        userName={session?.user?.name}
      />

      <main className="px-4 py-6 sm:px-6 lg:pl-[284px] lg:pr-8">
        <div className="space-y-5">
          {error ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-red-900 bg-red-950/70 px-4 py-2.5 text-xs text-red-200"
            >
              <span className="inline-flex items-center gap-2">
                <DangerTriangleBoldDuotone size={15} aria-hidden="true" />
                {error}
              </span>
              <Button type="button" variant="secondary" size="sm" onClick={() => setError(null)}>
                {t('Tutup', 'Close')}
              </Button>
            </div>
          ) : null}

          {loading ? (
            <div
              aria-label={t('Memuat simulator', 'Loading simulator')}
              className="grid grid-cols-1 gap-5 lg:grid-cols-12"
            >
              <div className="space-y-4 lg:col-span-8">
                <div className="h-[520px] animate-pulse rounded-card border border-[#1E293B] bg-[#111827]" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-24 animate-pulse rounded-card border border-[#1E293B] bg-[#111827]"
                    />
                  ))}
                </div>
              </div>
              <div className="space-y-4 lg:col-span-4">
                <div className="h-36 animate-pulse rounded-card border border-[#1E293B] bg-[#111827]" />
                <div className="h-80 animate-pulse rounded-card border border-[#1E293B] bg-[#111827]" />
                <div className="h-44 animate-pulse rounded-card border border-[#1E293B] bg-[#020617]" />
              </div>
            </div>
          ) : hubs.length === 0 ? (
            <div className="rounded-card border border-[#1E293B] bg-[#111827] px-6 py-12 text-center">
              <p className="font-heading text-base font-bold text-white">
                {t('Belum ada data Micro-Hub', 'No Micro-Hub data available')}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {t(
                  'Muat ulang untuk menyambungkan simulator ke database hub.',
                  'Reload to connect the simulator to the hub database.',
                )}
              </p>
              <button
                type="button"
                onClick={() => void loadHubs()}
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-control border border-[#334155] bg-[#1E293B] px-3 text-xs font-semibold text-slate-100 hover:bg-[#334155] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <RefreshLinear size={14} aria-hidden="true" />
                {t('Muat Ulang', 'Reload')}
              </button>
            </div>
          ) : (
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* 8-Col Live Dark-Mode Map + 4-Truck Selector */}
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-heading text-base font-bold text-white">
                    {t(
                      `Peta Simulasi 4 Truk & ${hubs.length} Hub`,
                      `4-Truck & ${hubs.length}-Hub Simulation Map`,
                    )}
                  </h2>
                  <p className="font-mono text-[11px] text-slate-400">
                    {t(
                      'Klik truk di peta untuk langsung mengarahkan panel kontrol kecepatan di kanan.',
                      'Click any truck on the map to target its speed control on the right.',
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFleetRunning((prev) => {
                        appendLog('fleet_toggle', { running: !prev });
                        return !prev;
                      });
                    }}
                    className={`rounded-control px-3 py-1.5 font-mono text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      fleetRunning
                        ? 'border border-amber-500/60 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                        : 'bg-[#15803D] text-white hover:bg-[#166534]'
                    }`}
                  >
                    {fleetRunning
                      ? t('Jeda Semua (4)', 'Pause All (4)')
                      : t('Jalankan Semua (4)', 'Run All (4)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadHubs()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-control border border-[#334155] bg-[#1E293B] px-2.5 text-xs font-medium text-slate-200 hover:bg-[#334155] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <RefreshLinear size={13} aria-hidden="true" />
                    {t('Segarkan', 'Refresh')}
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-card border border-[#1E293B]">
                <KelapaNiasMap
                  hubs={hubs}
                  selectedHubId={selectedHubId}
                  onSelectHub={handleSelectHub}
                  fleetRoutes={fleetOverlays}
                  selectedTruckId={selectedTruckId}
                  onSelectTruck={handleSelectTruck}
                  focusCenter={{ lat: -6.158, lng: 106.901 }}
                  focusZoom={14}
                  heightClassName="h-[520px]"
                />
              </div>

              {/* Grid 2x2 agar nama komplek dan jam operasional tidak terpotong elipsis */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {fleetZones.map((zone) => {
                  const selected = zone.id === selectedTruckId;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => handleSelectTruck(zone.id)}
                      className={`rounded-card border p-3.5 text-left transition-colors ${
                        selected
                          ? 'border-[#38BDF8] bg-[#1E293B]'
                          : 'border-[#1E293B] bg-[#111827] hover:border-[#334155]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-white">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: zone.color }}
                          />
                          {zone.id}
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-emerald-400">
                          {fleetRunning ? `${truckSpeeds[zone.id]} km/j` : t('Jeda', 'Paused')}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] font-semibold leading-snug text-slate-200">
                        {zone.shortName}
                      </p>
                      <p className="mt-1 font-mono text-[11px] leading-snug tabular-nums text-slate-400">
                        {zone.scheduleWindow}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4-Col Dark Control Panel: Truck Speed + 4-Slot IoT + Live Terminal Log */}
            <div className="space-y-4 lg:col-span-4">
              {/* Selected Truck Speed Panel */}
              <div className="rounded-card border border-[#1E293B] bg-[#111827] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <DeliveryBoldDuotone size={16} className="text-[#38BDF8]" aria-hidden="true" />
                    <h3 className="font-heading text-sm font-bold text-white">
                      {t('Kontrol Truk Aktif', 'Active Truck Control')}
                    </h3>
                  </div>
                  {selectedTruck ? (
                    <span
                      className="rounded-tag px-2 py-0.5 font-mono text-[10px] font-bold text-white"
                      style={{ backgroundColor: selectedTruck.color }}
                    >
                      {selectedTruck.id}
                    </span>
                  ) : null}
                </div>

                {selectedTruck ? (
                  <div className="mt-3 space-y-3">
                    <div className="rounded-control border border-[#1E293B] bg-[#0F172A] px-3 py-2 text-xs">
                      <div className="font-semibold text-slate-100">{selectedTruck.name}</div>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                        {t('Jadwal:', 'Window:')} {selectedTruck.scheduleWindow} · {t('Tiap 1–2 hari', 'Every 1–2d')}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="sim-truck-speed" className="text-slate-300">
                          {t('Kecepatan Truk', 'Truck Speed')}
                        </label>
                        <span className="font-mono font-bold tabular-nums text-[#38BDF8]">
                          {truckSpeeds[selectedTruck.id]} km/j
                        </span>
                      </div>
                      <input
                        id="sim-truck-speed"
                        type="range"
                        min={10}
                        max={50}
                        step={2}
                        value={truckSpeeds[selectedTruck.id]}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setTruckSpeeds((prev) => ({ ...prev, [selectedTruck.id]: val }));
                        }}
                        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#334155] accent-[#38BDF8]"
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              {/* 4-Slot IoT Sensor Sliders */}
              <div className="rounded-card border border-[#1E293B] bg-[#111827] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CpuBoltLinear size={16} className="text-[#FACC15]" aria-hidden="true" />
                    <h3 className="font-heading text-sm font-bold text-white">
                      {t('Sensor IoT 4 Slot', '4-Slot IoT Sensors')}
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">{selectedHubId}</span>
                </div>

                <div className="mt-3 space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="sim-hub-select"
                      className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400"
                    >
                      {t('Target Micro-Hub', 'Target Micro-Hub')}
                    </label>
                    <select
                      id="sim-hub-select"
                      value={selectedHubId}
                      onChange={(e) => handleSelectHub(e.target.value)}
                      className="h-9 w-full rounded-control border border-[#334155] bg-[#0F172A] px-2.5 font-mono text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
                    >
                      {complexGroups.map((complex) => (
                        <optgroup key={complex} label={complex}>
                          {hubs
                            .filter((h) => (h.complexName ?? 'Kelapa Nias') === complex)
                            .map((hub) => (
                              <option key={hub.id} value={hub.id}>
                                {hub.id} · {hub.name}
                              </option>
                            ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  {SLOTS.map((slot) => {
                    const val = fillValues[slot.key];
                    const label = formatCategoryLabel(slot.key, lang);
                    return (
                      <div key={slot.key} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="inline-flex items-center gap-1.5 text-slate-200">
                            <span
                              className="h-2 w-2 rounded-[2px]"
                              style={{ backgroundColor: slot.color }}
                            />
                            {label}
                          </span>
                          <span className="font-mono font-bold tabular-nums text-white">{val}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          aria-label={t(
                            `Kapasitas slot ${label} (%)`,
                            `${label} slot fill (%)`,
                          )}
                          value={val}
                          onChange={(e) =>
                            setFillValues((prev) => ({ ...prev, [slot.key]: Number(e.target.value) }))
                          }
                          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#334155]"
                        />
                      </div>
                    );
                  })}

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-300">{t('Usia Organik', 'Organic Age')}</span>
                      <span className="font-mono font-bold tabular-nums text-amber-400">
                        {organicAgeHours} {t('jam', 'h')}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={72}
                      aria-label={t('Usia sampah organik (jam)', 'Organic waste age (hours)')}
                      value={organicAgeHours}
                      onChange={(e) => setOrganicAgeHours(Number(e.target.value))}
                      className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#334155] accent-amber-400"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={sendingTelemetry}
                      onClick={() => void sendAllTelemetry()}
                      className="h-9 rounded-control bg-[#15803D] text-xs font-semibold text-white transition-colors hover:bg-[#166534] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-50"
                    >
                      {sendingTelemetry ? t('Mengirim...', 'Sending...') : t('Kirim Sensor', 'Send Telemetry')}
                    </button>
                    <button
                      type="button"
                      disabled={sendingTelemetry}
                      onClick={() => {
                        const crit = { ORGANIK: 90, ANORGANIK: 74, B3: 30, RESIDU: 85 };
                        setFillValues(crit);
                        setOrganicAgeHours(52);
                        void sendAllTelemetry({ fill: crit, age: 52 });
                      }}
                      className="h-9 rounded-control border border-red-800 bg-red-950/60 text-xs font-semibold text-red-300 transition-colors hover:bg-red-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-50"
                    >
                      {t('Set Kritis 90%', 'Set Critical 90%')}
                    </button>
                  </div>
                </div>
              </div>

              {/* Dark Terminal Event Log */}
              <div className="rounded-card border border-[#1E293B] bg-[#020617] p-4">
                <div className="flex items-center justify-between gap-2 pb-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {t('Log Telemetri Live', 'Live Telemetry Log')}
                  </span>
                  <span className="font-mono text-[10px] text-emerald-400">
                    {sseConnected ? '● SSE LIVE' : '○ SYNC'}
                  </span>
                </div>
                <div className="max-h-36 space-y-1 overflow-y-auto font-mono text-[10px] text-slate-300">
                  {logs.length === 0 ? (
                    <p className="text-slate-500">Menunggu event SSE...</p>
                  ) : (
                    logs.map((entry) => (
                      <div key={entry.id} className="truncate">
                        <span className="text-slate-500">[{entry.ts}]</span>{' '}
                        <span className="text-[#38BDF8]">{entry.event}</span>{' '}
                        <span className="text-slate-300">{entry.payload}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>
          )}
        </div>
      </main>
    </div>
  );
}
