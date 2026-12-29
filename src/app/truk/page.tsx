'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { DesktopHeader } from '@/components/DesktopHeader';
import type { CompartmentData } from '@/components/CompartmentBars';
import type { FleetRouteOverlay, MapHubItem } from '@/components/KelapaNiasMap';
import {
  CheckCircleBoldDuotone,
  DangerTriangleBoldDuotone,
  DeliveryBoldDuotone,
  RefreshLinear,
} from '@/components/icons';
import { TruckFleetCards } from '@/components/truk/TruckFleetCards';
import { TruckKpiGrid } from '@/components/truk/TruckKpiGrid';
import { TruckPickupList } from '@/components/truk/TruckPickupList';
import {
  INITIAL_SPEEDS,
  type DispatchLogItem,
  type RouteStop,
  type RouteSummary,
  type TruckId,
} from '@/components/truk/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  buildStreetGridWaypoints,
  interpolateAlongRoadPath,
  type LatLng,
} from '@/lib/geo';
import { useLanguage } from '@/lib/i18n';
import { computeZoneFleetRoutes } from '@/lib/route-optimizer';

const KelapaNiasMap = dynamic(
  () => import('@/components/KelapaNiasMap').then((mod) => mod.KelapaNiasMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] w-full items-center justify-center rounded-card border border-border bg-subtle">
        <span className="font-mono text-xs text-ink-muted">Memuat peta armada...</span>
      </div>
    ),
  },
);

/**
 * Dashboard Armada Truk (/truk) untuk petugas pengangkut sampah.
 * Mengatur 4 truk zona (TRK-01 sampai TRK-04) mengikuti jalan aspal asli via OSRM,
 * memperbarui kapasitas dan rute secara real-time via SSE, serta menyediakan aksi Tandai Angkut.
 */
export default function TrukDashboardPage() {
  const { data: session } = useSession();
  const { t } = useLanguage();

  const [hubs, setHubs] = useState<MapHubItem[]>([]);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [selectedHubId, setSelectedHubId] = useState<string | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [busyHubId, setBusyHubId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [fleetRunning, setFleetRunning] = useState(true);
  const [selectedTruckId, setSelectedTruckId] = useState<TruckId>('TRK-01');
  const [activeZoneFilter, setActiveZoneFilter] = useState<'ALL' | TruckId>('ALL');
  const [truckSpeeds, setTruckSpeeds] = useState<Record<TruckId, number>>(INITIAL_SPEEDS);
  const [truckDistM, setTruckDistM] = useState<Record<TruckId, number>>({
    'TRK-01': 180,
    'TRK-02': 640,
    'TRK-03': 1120,
    'TRK-04': 420,
  });
  const [roadPaths, setRoadPaths] = useState<Partial<Record<TruckId, LatLng[]>>>({});
  const [dispatchLogs, setDispatchLogs] = useState<DispatchLogItem[]>([]);

  const speedsRef = useRef(truckSpeeds);
  speedsRef.current = truckSpeeds;
  const lastLoggedStopRef = useRef<Record<string, string>>({});

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const hubsRes = await fetch('/api/hubs', { cache: 'no-store' });
      if (!hubsRes.ok) {
        const body = await hubsRes.json().catch(() => ({}));
        throw new Error(body.error || 'Gagal memuat data Micro-Hub.');
      }
      const hubsData = await hubsRes.json();
      setHubs(hubsData.hubs ?? []);
      setRouteSummary(hubsData.routeSummary ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dashboard truk.');
    } finally {
      setLoading(false);
    }
  }, []);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimerRef.current) return;
    refreshTimerRef.current = setTimeout(() => {
      refreshTimerRef.current = null;
      void loadData();
    }, 300);
  }, [loadData]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const es = new EventSource('/api/stream');
    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);

    const onRouteUpdate = (ev: MessageEvent) => {
      try {
        const summary: RouteSummary = JSON.parse(ev.data);
        setRouteSummary(summary);
      } catch {
        scheduleRefresh();
      }
    };

    const onHubUpdate = (ev: MessageEvent) => {
      try {
        const payload = JSON.parse(ev.data) as {
          hubId: string;
          category: string;
          compartment: CompartmentData;
          needsPickup?: boolean;
          triggerReasons?: string[];
        };
        setHubs((prev) =>
          prev.map((hub) => {
            if (hub.id !== payload.hubId) return hub;
            const nextComps = hub.compartments.map((c) =>
              c.category === payload.category ? payload.compartment : c,
            );
            const maxFillPercent = nextComps.reduce(
              (acc, item) => Math.max(acc, item.fillPercent),
              0,
            );
            return {
              ...hub,
              compartments: nextComps,
              needsPickup: payload.needsPickup ?? hub.needsPickup,
              triggerReasons: payload.triggerReasons ?? hub.triggerReasons,
              maxFillPercent,
            };
          }),
        );
      } catch {
        scheduleRefresh();
      }
    };

    es.addEventListener('route_update', onRouteUpdate);
    es.addEventListener('hub_update', onHubUpdate);

    return () => {
      es.close();
      setSseConnected(false);
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };
  }, [scheduleRefresh]);

  const fleetZones = useMemo(() => computeZoneFleetRoutes(hubs), [hubs]);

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
          const data = (await res.json()) as { path?: LatLng[] };
          if (!cancelled && data.path && data.path.length >= 2) {
            setRoadPaths((prev) => ({ ...prev, [zone.id]: data.path }));
          }
        } catch {
          // Fallback grid ditangani otomatis di peta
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

  const fleetOverlays: FleetRouteOverlay[] = useMemo(() => {
    const visible =
      activeZoneFilter === 'ALL'
        ? fleetZones
        : fleetZones.filter((z) => z.id === activeZoneFilter);

    return visible.map((zone) => {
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
    });
  }, [fleetZones, activeZoneFilter, truckDistM, truckSpeeds, roadPaths, fleetRunning]);

  useEffect(() => {
    if (!fleetRunning || fleetZones.length === 0) return;
    const nowStr = new Date().toTimeString().slice(0, 8);
    const additions: DispatchLogItem[] = [];

    for (const overlay of fleetOverlays) {
      for (const stop of overlay.stops) {
        const dLat = (overlay.truckPos.lat - stop.lat) * 111320;
        const dLng = (overlay.truckPos.lng - stop.lng) * 110600;
        if (Math.hypot(dLat, dLng) < 130 && lastLoggedStopRef.current[overlay.id] !== stop.id) {
          lastLoggedStopRef.current[overlay.id] = stop.id;
          const zone = fleetZones.find((z) => z.id === overlay.id);
          additions.push({
            id: `${overlay.id}-${stop.id}-${Date.now()}`,
            time: nowStr,
            truckId: overlay.id,
            color: overlay.color,
            hubId: stop.id,
            text:
              zone && zone.stops.length > 0
                ? `Pengangkutan di ${stop.id}`
                : `Patroli di ${stop.id}`,
          });
          break;
        }
      }
    }

    if (additions.length > 0) {
      setDispatchLogs((prev) => [...additions, ...prev].slice(0, 12));
    }
  }, [fleetRunning, fleetOverlays, fleetZones]);

  const selectedTruck = useMemo(
    () => fleetZones.find((z) => z.id === selectedTruckId) ?? fleetZones[0] ?? null,
    [fleetZones, selectedTruckId],
  );

  const displayedStops = useMemo(() => {
    if (activeZoneFilter === 'ALL') return routeSummary?.stops ?? [];
    return fleetZones.find((z) => z.id === activeZoneFilter)?.stops ?? [];
  }, [activeZoneFilter, routeSummary, fleetZones]);

  function handleSelectTruck(id: string) {
    if (id === 'TRK-01' || id === 'TRK-02' || id === 'TRK-03' || id === 'TRK-04') {
      setSelectedTruckId(id);
    }
  }

  function handleSelectZoneCard(truckId: TruckId) {
    setSelectedTruckId(truckId);
    setActiveZoneFilter((prev) => (prev === truckId ? 'ALL' : truckId));
  }

  async function handleEmptyHub(stop: RouteStop) {
    setBusyHubId(stop.id);
    setActionMessage(null);
    setError(null);
    try {
      const res = await fetch('/api/iot/truck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'EMPTY_HUB',
          hubId: stop.id,
          lat: stop.lat,
          lng: stop.lng,
          speedKmh: truckSpeeds[selectedTruckId],
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Gagal mengosongkan Hub.');
      if (body.routeSummary) setRouteSummary(body.routeSummary);
      setActionMessage(
        t(`${stop.id} sudah diangkut (reset 0%).`, `${stop.id} collected and reset to 0%.`),
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses pengangkutan.');
    } finally {
      setBusyHubId(null);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <DesktopHeader
        title={t('Dashboard Armada Truk', 'Truck Fleet Dashboard')}
        subtitle={t(
          '4 truk zona bergerak otomatis · jadwal harian 1-2 hari berbasis sensor IoT',
          '4 live zone trucks · automated 1-2 day IoT-based collection schedule',
        )}
        roleLabel={t('Petugas Truk', 'Truck Driver')}
        activeNav="truk"
        sseConnected={sseConnected}
        userName={session?.user?.name}
      />

      <main className="px-4 py-6 sm:px-6 lg:pl-[284px] lg:pr-8">
        <div className="space-y-5">
          {error ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-ingub-b3-border bg-ingub-b3-tint px-4 py-3 text-sm text-ingub-b3"
            >
              <span className="inline-flex items-center gap-2">
                <DangerTriangleBoldDuotone size={16} aria-hidden="true" />
                {error}
              </span>
              <Button type="button" variant="secondary" size="sm" onClick={() => void loadData()}>
                <RefreshLinear size={14} aria-hidden="true" />
                {t('Muat Ulang', 'Reload')}
              </Button>
            </div>
          ) : null}

          {actionMessage ? (
            <div className="flex items-center gap-2 rounded-control border border-ingub-organik-border bg-ingub-organik-tint px-4 py-2.5 text-sm text-ingub-organik">
              <CheckCircleBoldDuotone size={16} aria-hidden="true" />
              <span>{actionMessage}</span>
            </div>
          ) : null}

          <TruckKpiGrid routeSummary={routeSummary} />

          <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-heading text-base font-bold text-ink-primary">
                    {t('Peta Rute & Armada 4 Truk', 'Route Map & 4-Truck Fleet')}
                  </h2>
                  <p className="font-mono text-[11px] tabular-nums text-ink-secondary">
                    {t(
                      'Klik truk di peta untuk memilih & mengatur kecepatannya langsung.',
                      'Click any truck on the map to inspect and adjust its speed live.',
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setFleetRunning((prev) => !prev)}
                  >
                    {fleetRunning ? t('Jeda Armada', 'Pause Fleet') : t('Jalankan Armada', 'Run Fleet')}
                  </Button>
                  <Badge variant={fleetRunning ? 'organik' : 'neutral'}>
                    <DeliveryBoldDuotone size={13} aria-hidden="true" />
                    {fleetRunning ? t('Aktif (4)', 'Live (4)') : t('Jeda', 'Paused')}
                  </Badge>
                </div>
              </div>

              <KelapaNiasMap
                hubs={hubs}
                selectedHubId={selectedHubId}
                onSelectHub={setSelectedHubId}
                fleetRoutes={fleetOverlays}
                selectedTruckId={selectedTruckId}
                onSelectTruck={handleSelectTruck}
                focusCenter={{ lat: -6.158, lng: 106.901 }}
                focusZoom={14}
                heightClassName="h-[520px]"
              />

              <TruckFleetCards
                fleetZones={fleetZones}
                selectedTruckId={selectedTruckId}
                activeZoneFilter={activeZoneFilter}
                fleetRunning={fleetRunning}
                truckSpeeds={truckSpeeds}
                onSelectZone={handleSelectZoneCard}
                onResetFilter={() => setActiveZoneFilter('ALL')}
              />
            </div>

            <TruckPickupList
              loading={loading}
              selectedTruck={selectedTruck}
              truckSpeeds={truckSpeeds}
              displayedStops={displayedStops}
              selectedHubId={selectedHubId}
              busyHubId={busyHubId}
              dispatchLogs={dispatchLogs}
              onSpeedChange={(id, speed) =>
                setTruckSpeeds((prev) => ({ ...prev, [id]: speed }))
              }
              onSelectHub={setSelectedHubId}
              onEmptyHub={handleEmptyHub}
            />
          </section>
        </div>
      </main>
    </div>
  );
}
