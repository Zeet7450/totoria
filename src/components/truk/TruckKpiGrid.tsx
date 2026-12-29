'use client';

import { Card, CardContent } from '@/components/ui/card';
import { useLanguage } from '@/lib/i18n';
import type { RouteSummary } from './types';

interface TruckKpiGridProps {
  routeSummary: RouteSummary | null;
}

/**
 * Baris 4 kartu KPI utama untuk Dashboard Armada Truk.
 * Menampilkan perbandingan jarak rute dinamis terhadap rute statis, jumlah Hub yang perlu
 * dijemput, estimasi penghematan BBM solar (0,3 L/km), dan pengurangan emisi CO2 (0,78 kg/km).
 */
export function TruckKpiGrid({ routeSummary }: TruckKpiGridProps) {
  const { t } = useLanguage();

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardContent className="p-4 pt-4 md:p-5 md:pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            {t('Jarak Rute Hari Ini', 'Today Route Distance')}
          </p>
          <p className="mt-2 font-mono text-[26px] font-bold leading-none tabular-nums text-ink-primary">
            {routeSummary ? `${(routeSummary.dynamicDistM / 1000).toFixed(2)} km` : '--'}
          </p>
          <p className="mt-2 font-mono text-xs tabular-nums text-ingub-organik">
            {routeSummary
              ? `${t('Biasa', 'Baseline')} ${(routeSummary.baselineDistM / 1000).toFixed(2)} km · ${t('Hemat', 'Saved')} ${routeSummary.distanceSavedPct}%`
              : t('Memuat perbandingan jarak', 'Loading comparison')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 pt-4 md:p-5 md:pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            {t('Hub Perlu Jemput', 'Hubs to Collect')}
          </p>
          <p className="mt-2 font-mono text-[28px] font-bold leading-none tabular-nums text-ingub-b3">
            {routeSummary
              ? `${routeSummary.triggeredHubCount} / ${routeSummary.totalHubCount}`
              : '--'}
          </p>
          <p className="mt-2 text-xs text-ink-secondary">
            {t('Isi >= 80% atau organik >= 48 jam', 'Fill >= 80% or organic >= 48h')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 pt-4 md:p-5 md:pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            {t('Perkiraan Hemat BBM', 'Est. Fuel Saved')}
          </p>
          <p className="mt-2 font-mono text-[28px] font-bold leading-none tabular-nums text-ink-primary">
            {routeSummary ? `${routeSummary.fuelSavedLiters.toFixed(2)} L` : '--'}
          </p>
          <p className="mt-2 text-xs text-ink-secondary">
            {t('Asumsi solar 0,3 L/km', 'Assumes 0.3 L/km diesel')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 pt-4 md:p-5 md:pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            {t('Emisi CO₂ Berkurang', 'CO₂ Avoided')}
          </p>
          <p className="mt-2 font-mono text-[28px] font-bold leading-none tabular-nums text-ingub-organik">
            {routeSummary ? `${routeSummary.co2SavedKg.toFixed(2)}` : '--'}
          </p>
          <p className="mt-2 text-xs text-ink-secondary">
            {t('kg CO₂e (0,78 kg/km)', 'kg CO₂e (0.78 kg/km)')}
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
