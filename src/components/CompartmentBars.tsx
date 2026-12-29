'use client';

import { CategoryIcon } from './icons';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n';

export interface CompartmentData {
  category: string;
  fillPercent: number;
  weightGram: number;
  organicAgeHours: number;
}

const META: Record<
  string,
  {
    labelId: string;
    labelEn: string;
    colorId: string;
    colorEn: string;
    barColor: string;
    trackBg: string;
    badgeText: string;
    borderColor: string;
  }
> = {
  ORGANIK: {
    labelId: 'Organik',
    labelEn: 'Organic',
    colorId: 'Hijau',
    colorEn: 'Green',
    barColor: 'bg-ingub-organik',
    trackBg: 'bg-ingub-organik-tint',
    badgeText: 'text-ingub-organik',
    borderColor: 'border-ingub-organik-border',
  },
  ANORGANIK: {
    labelId: 'Anorganik',
    labelEn: 'Inorganic',
    colorId: 'Kuning',
    colorEn: 'Yellow',
    barColor: 'bg-ingub-anorganik',
    trackBg: 'bg-ingub-anorganik-tint',
    badgeText: 'text-ingub-anorganik-ink',
    borderColor: 'border-ingub-anorganik-border',
  },
  B3: {
    labelId: 'B3 Rumah Tangga',
    labelEn: 'Hazardous (B3)',
    colorId: 'Merah',
    colorEn: 'Red',
    barColor: 'bg-ingub-b3',
    trackBg: 'bg-ingub-b3-tint',
    badgeText: 'text-ingub-b3',
    borderColor: 'border-ingub-b3-border',
  },
  RESIDU: {
    labelId: 'Residu',
    labelEn: 'Residual',
    colorId: 'Abu-abu',
    colorEn: 'Gray',
    barColor: 'bg-ingub-residu',
    trackBg: 'bg-ingub-residu-tint',
    badgeText: 'text-ingub-residu',
    borderColor: 'border-ingub-residu-border',
  },
};

const ORDER = ['ORGANIK', 'ANORGANIK', 'B3', 'RESIDU'];

// Wajib selalu menampilkan 4 baris terpisah (dilarang digabung jadi rata-rata)
export function CompartmentBars({
  compartments,
  compact = false,
}: {
  compartments: CompartmentData[];
  compact?: boolean;
}) {
  const { t } = useLanguage();
  const sorted = [...compartments].sort(
    (a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category),
  );

  return (
    <div className={cn('space-y-2.5', compact && 'space-y-2')}>
      {sorted.map((comp) => {
        const meta = META[comp.category] ?? META.RESIDU;
        const label = t(meta.labelId, meta.labelEn);
        const colorName = t(meta.colorId, meta.colorEn);
        const isCritical = comp.fillPercent >= 80;
        const isFull = comp.fillPercent >= 98;
        const isAgedOrganic =
          comp.category === 'ORGANIK' && comp.organicAgeHours >= 48;

        return (
          <div key={comp.category} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className={cn('flex items-center gap-1.5 font-semibold', meta.badgeText)}>
                <CategoryIcon category={comp.category} size={14} />
                <span>
                  {colorName} · {label}
                </span>
                {isFull ? (
                  <span className="rounded-tag border border-ingub-b3-border bg-ingub-b3-tint px-1.5 py-0.5 text-[10px] font-semibold text-ingub-b3">
                    {t('Penuh', 'Full')}
                  </span>
                ) : isCritical ? (
                  <span className="rounded-tag border border-ingub-b3-border bg-ingub-b3-tint px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-ingub-b3">
                    ≥80%
                  </span>
                ) : null}
                {isAgedOrganic ? (
                  <span className="whitespace-nowrap rounded-tag border border-ingub-anorganik-border bg-ingub-anorganik-tint px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-ingub-anorganik-ink">
                    {comp.organicAgeHours} {t('jam', 'h')}
                  </span>
                ) : null}
              </div>
              <div className="font-mono text-xs font-semibold tabular-nums text-ink-primary">
                {comp.fillPercent}%
                {!compact ? (
                  <span className="ml-1.5 font-normal text-ink-muted">
                    ({(comp.weightGram / 1000).toFixed(1)} kg)
                  </span>
                ) : null}
              </div>
            </div>
            <div
              className={cn(
                'h-2 w-full overflow-hidden rounded-full',
                meta.trackBg,
              )}
              role="progressbar"
              aria-valuenow={comp.fillPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${label} ${comp.fillPercent}%`}
            >
              <div
                className={cn(
                  'h-full w-full origin-left rounded-full transition-transform duration-150 ease-civic motion-reduce:transition-none',
                  meta.barColor,
                )}
                style={{
                  transform: `scaleX(${Math.min(100, Math.max(0, comp.fillPercent)) / 100})`,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
