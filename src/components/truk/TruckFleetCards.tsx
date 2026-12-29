'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/lib/i18n';
import type { ZoneFleetRoute } from '@/lib/route-optimizer';
import type { TruckId } from './types';

interface TruckFleetCardsProps {
  fleetZones: ZoneFleetRoute[];
  selectedTruckId: TruckId;
  activeZoneFilter: 'ALL' | TruckId;
  fleetRunning: boolean;
  truckSpeeds: Record<TruckId, number>;
  onSelectZone: (truckId: TruckId) => void;
  onResetFilter: () => void;
}

/**
 * Daftar 4 kartu armada truk zona (TRK-01 sampai TRK-04) dengan tata letak 2x2 agar
 * nama komplek dan jam operasional tampil utuh tanpa terpotong elipsis di layar desktop.
 * Mengklik kartu akan memilih truk sekaligus memfilter daftar jemput untuk zona tersebut.
 */
export function TruckFleetCards({
  fleetZones,
  selectedTruckId,
  activeZoneFilter,
  fleetRunning,
  truckSpeeds,
  onSelectZone,
  onResetFilter,
}: TruckFleetCardsProps) {
  const { t } = useLanguage();

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm">
              {t(
                'Status Armada 4 Truk (Optimasi Zona DCVRP)',
                '4-Truck Fleet Status (DCVRP Zone Routing)',
              )}
            </CardTitle>
            <CardDescription>
              {t(
                'Setiap truk berjalan terjadwal setiap 1-2 hari mengikuti ambang sensor IoT.',
                'Each truck operates on a 1-2 day schedule triggered by IoT thresholds.',
              )}
            </CardDescription>
          </div>
          {activeZoneFilter !== 'ALL' ? (
            <Button type="button" variant="secondary" size="sm" onClick={onResetFilter}>
              {t('Tampilkan Semua (4)', 'Show All (4)')}
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        {fleetZones.length === 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-control border border-border bg-subtle"
              />
            ))}
          </div>
        ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fleetZones.map((zone) => {
            const isSelected = selectedTruckId === zone.id;
            const isFiltered = activeZoneFilter === zone.id;
            return (
              <button
                key={zone.id}
                type="button"
                aria-pressed={isSelected || isFiltered}
                onClick={() => onSelectZone(zone.id)}
                className={`rounded-control border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik ${
                  isSelected || isFiltered
                    ? 'border-ink-primary bg-subtle'
                    : 'border-border bg-canvas hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-ink-primary">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: zone.color }}
                    />
                    {zone.id}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-ingub-organik">
                    {fleetRunning ? `${truckSpeeds[zone.id]} km/j` : t('Jeda', 'Paused')}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] font-semibold leading-snug text-ink-primary">
                  {zone.shortName}
                </p>
                <p className="mt-1 font-mono text-[11px] tabular-nums text-ink-secondary">
                  {zone.stops.length} {t('titik', 'stops')} · {(zone.dynamicDistM / 1000).toFixed(2)} km
                </p>
                <p className="mt-0.5 font-mono text-[11px] leading-snug tabular-nums text-ink-muted">
                  {zone.scheduleWindow}
                </p>
              </button>
            );
          })}
        </div>
        )}
      </CardContent>
    </Card>
  );
}
