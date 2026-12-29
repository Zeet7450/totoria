'use client';

import { useEffect, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/lib/i18n';
import { formatTriggerReason } from '@/lib/labels';
import type { ZoneFleetRoute } from '@/lib/route-optimizer';
import type { DispatchLogItem, RouteStop, TruckId } from './types';

interface TruckPickupListProps {
  loading: boolean;
  selectedTruck: ZoneFleetRoute | null;
  truckSpeeds: Record<TruckId, number>;
  displayedStops: RouteStop[];
  selectedHubId: string | null;
  busyHubId: string | null;
  dispatchLogs: DispatchLogItem[];
  onSpeedChange: (truckId: TruckId, speed: number) => void;
  onSelectHub: (hubId: string) => void;
  onEmptyHub: (stop: RouteStop) => Promise<void>;
}

/**
 * Panel samping kanan pada Dashboard Armada Truk: berisi slider kecepatan truk terpilih,
 * Daftar Jemput berurutan dengan indikator scroll/fade halus di bagian bawah, serta log
 * lintasan truk secara langsung.
 */
export function TruckPickupList({
  loading,
  selectedTruck,
  truckSpeeds,
  displayedStops,
  selectedHubId,
  busyHubId,
  dispatchLogs,
  onSpeedChange,
  onSelectHub,
  onEmptyHub,
}: TruckPickupListProps) {
  const { lang, t } = useLanguage();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) {
      setHasMoreBelow(false);
      return;
    }
    const updateScrollState = () => {
      setHasMoreBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 6);
    };
    updateScrollState();
    const rafId = window.requestAnimationFrame(updateScrollState);
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);
    return () => {
      window.cancelAnimationFrame(rafId);
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [loading, displayedStops.length]);

  return (
    <div className="space-y-4 lg:col-span-4">
      {selectedTruck ? (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: selectedTruck.color }}
                    />
                    <span className="truncate">{t('Kontrol Truk Terpilih', 'Selected Truck')}</span>
                  </CardTitle>
                  <Badge variant="neutral" className="shrink-0 font-mono">
                    {selectedTruck.id}
                  </Badge>
                </div>
                <CardDescription>
                  {selectedTruck.name} · {selectedTruck.shortName}
                </CardDescription>
              </div>
              <img
                src="/images/waste-truck-iso.webp"
                alt={t('Ilustrasi truk pengangkut sampah Totoria', 'Totoria waste collection truck illustration')}
                width={960}
                height={676}
                loading="lazy"
                className="h-12 w-auto shrink-0 object-contain"
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="selected-truck-speed" className="font-medium text-ink-secondary">
                  {t('Kecepatan Truk', 'Truck Speed')}
                </label>
                <span className="font-mono font-bold tabular-nums text-ink-primary">
                  {truckSpeeds[selectedTruck.id]} km/j
                </span>
              </div>
              <input
                id="selected-truck-speed"
                type="range"
                min={10}
                max={50}
                step={2}
                value={truckSpeeds[selectedTruck.id]}
                onChange={(e) => onSpeedChange(selectedTruck.id, Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-border-strong accent-ink-primary"
              />
            </div>
            <div className="rounded-control border border-border bg-canvas px-3 py-2 text-[11px] text-ink-secondary">
              <div className="font-semibold text-ink-primary">
                {t('Jadwal Operasional Nyata', 'Scheduled Collection Window')}
              </div>
              <div className="mt-0.5 font-mono tabular-nums">
                {selectedTruck.scheduleWindow} · {t('Setiap 1-2 hari', 'Every 1-2 days')}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border pb-3.5">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm">{t('Daftar Jemput', 'Pickup Queue')}</CardTitle>
            <span className="whitespace-nowrap rounded-tag border border-border bg-subtle px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-ink-secondary">
              {displayedStops.length} {t('titik', 'stops')}
            </span>
          </div>
          <CardDescription>
            {t(
              'Urutan rute terpendek sesuai zona terpilih.',
              'Shortest route order for selected zone.',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 md:p-0">
          {loading ? (
            <div className="space-y-2 p-4">
              <div className="h-16 animate-pulse rounded-control bg-subtle" />
              <div className="h-16 animate-pulse rounded-control bg-subtle" />
            </div>
          ) : displayedStops.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
              <img
                src="/images/waste-truck-iso.webp"
                alt={t('Truk sampah dalam mode patroli', 'Waste truck on patrol')}
                width={960}
                height={676}
                loading="lazy"
                className="h-12 w-auto object-contain"
              />
              <p className="text-xs text-ink-secondary">
                {t(
                  'Semua Hub zona ini normal; truk tetap berpatroli sesuai jadwal.',
                  'All Hubs in this zone are normal; truck stays on patrol schedule.',
                )}
              </p>
            </div>
          ) : (
            <div className="relative">
              <div
                ref={scrollRef}
                className="max-h-[320px] divide-y divide-border overflow-y-auto pb-8"
              >
                {displayedStops.map((stop, idx) => {
                  const isSelected = selectedHubId === stop.id;
                  return (
                    <div
                      key={stop.id}
                      className={`px-4 py-3 transition-colors md:px-5 ${
                        isSelected
                          ? 'border-l-2 border-l-ink-primary bg-subtle'
                          : 'hover:bg-canvas'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectHub(stop.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink-primary font-mono text-[10px] font-bold text-white">
                              {idx + 1}
                            </span>
                            <span className="font-mono text-xs font-bold text-ink-primary">
                              {stop.id}
                            </span>
                            <span className="truncate text-xs font-medium text-ink-secondary">
                              {stop.name}
                            </span>
                          </div>
                          <p className="mt-1 pl-7 font-mono text-[10px] tabular-nums text-ink-muted">
                            {stop.complexName ? `${stop.complexName} · ` : ''}
                            {t('Maks', 'Max')} {stop.maxFillPercent}%
                          </p>
                        </button>

                        <button
                          type="button"
                          disabled={busyHubId === stop.id}
                          onClick={() => void onEmptyHub(stop)}
                          className="h-8 shrink-0 whitespace-nowrap rounded-control border border-border-strong bg-white px-2.5 text-[11px] font-semibold text-ink-primary transition-colors hover:border-ingub-organik hover:bg-ingub-organik hover:text-white disabled:opacity-50"
                        >
                          {busyHubId === stop.id ? '...' : t('Tandai Angkut', 'Mark Collected')}
                        </button>
                      </div>

                      <div className="mt-1.5 flex flex-wrap gap-1 pl-7">
                        {stop.triggerReasons.map((reason) => (
                          <Badge
                            key={reason}
                            variant="b3"
                            className="px-1.5 py-0.5 font-mono text-[10px] font-medium"
                          >
                            {formatTriggerReason(reason, lang)}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Indikator fade halus agar daftar panjang tidak terlihat terpotong kasar */}
              {hasMoreBelow ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 flex h-10 items-end justify-center bg-gradient-to-t from-surface via-surface/90 to-transparent pb-1.5"
                >
                  <span className="font-mono text-[10px] font-medium text-ink-muted">
                    {t('Gulir untuk melihat titik lain', 'Scroll for more stops')}
                  </span>
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">
            {t('Catatan Jadwal & Log Jalan', 'Schedule & Live Dispatch Log')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {dispatchLogs.length === 0 ? (
            <p className="text-xs text-ink-muted">
              {t('Menunggu catatan titik lintasan armada...', 'Waiting for live truck waypoints...')}
            </p>
          ) : (
            dispatchLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="flex items-center gap-2 rounded-control border border-border bg-canvas px-2.5 py-1.5 font-mono text-[10px] text-ink-secondary"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: log.color }}
                />
                <span className="tabular-nums text-ink-muted">{log.time}</span>
                <span className="font-bold text-ink-primary">{log.truckId}</span>
                <span className="truncate">{log.text}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
