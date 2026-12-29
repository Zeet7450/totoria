'use client';

import { Card, CardContent } from '@/components/ui/card';
import { useLanguage } from '@/lib/i18n';
import type { ComplianceSummary } from './types';

interface RtKpiGridProps {
  loading: boolean;
  totalHubs: number;
  criticalHubCount: number;
  summary: ComplianceSummary | null;
  pendingProofCount: number;
  reviewCaseCount: number;
}

/**
 * Baris 4 kartu KPI utama di bagian atas Dashboard Pengurus RT.
 * Merangkum total Micro-Hub aktif, Hub yang perlu dijemput, persentase kepatuhan KK,
 * dan jumlah antrean tinjauan (foto organik serta kasus rumah tangga) secara real-time.
 */
export function RtKpiGrid({
  loading,
  totalHubs,
  criticalHubCount,
  summary,
  pendingProofCount,
  reviewCaseCount,
}: RtKpiGridProps) {
  const { t } = useLanguage();

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardContent className="p-4 pt-4 md:p-5 md:pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            {t('Total Hub Aktif', 'Active Hubs')}
          </p>
          <p className="mt-2 font-mono text-[28px] font-bold leading-none tabular-nums text-ink-primary">
            {loading ? '--' : totalHubs}
          </p>
          <p className="mt-2 text-xs text-ink-secondary">
            {t('Zona Utara & Selatan', 'North & South Zones')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 pt-4 md:p-5 md:pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            {t('Hub Perlu Jemput', 'Needs Pickup')}
          </p>
          <p
            className={`mt-2 font-mono text-[28px] font-bold leading-none tabular-nums ${
              criticalHubCount > 0 ? 'text-ingub-b3' : 'text-ingub-organik'
            }`}
          >
            {loading ? '--' : criticalHubCount}
          </p>
          <p className="mt-2 font-mono text-xs tabular-nums text-ink-secondary">
            {t('Slot ≥ 80% atau organik ≥ 48 jam', 'Slot ≥ 80% or organic ≥ 48h')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 pt-4 md:p-5 md:pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            {t('Kepatuhan KK', 'Household Compliance')}
          </p>
          <p className="mt-2 font-mono text-[28px] font-bold leading-none tabular-nums text-ingub-organik">
            {loading ? '--' : `${summary?.compliancePct ?? 0}%`}
          </p>
          <p className="mt-2 text-xs text-ink-secondary">
            {summary
              ? `${summary.PATUH + summary.IZIN_BEPERGIAN}/${summary.totalHouseholds} ${t('KK patuh atau izin', 'compliant or paused')}`
              : t('Memuat ringkasan KK', 'Loading summary')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 pt-4 md:p-5 md:pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            {t('Antrean Tinjauan RT', 'Pending Review')}
          </p>
          <p className="mt-2 font-mono text-[28px] font-bold leading-none tabular-nums text-[#854d0e]">
            {loading ? '--' : pendingProofCount + reviewCaseCount}
          </p>
          <p className="mt-2 text-xs text-ink-secondary">
            <span className="font-mono tabular-nums">{pendingProofCount}</span>{' '}
            {t('foto organik', 'organic photos')} ·{' '}
            <span className="font-mono tabular-nums">{reviewCaseCount}</span>{' '}
            {t('tinjauan KK', reviewCaseCount === 1 ? 'review' : 'reviews')}
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
