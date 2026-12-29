'use client';

import { CompartmentBars } from '@/components/CompartmentBars';
import type { MapHubItem } from '@/components/KelapaNiasMap';
import { MapPointBoldDuotone } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/lib/i18n';
import { formatTriggerReason } from '@/lib/labels';

interface RtHubDetailCardProps {
  selectedHub: MapHubItem | null;
}

/**
 * Panel detail 4 kompartemen untuk Micro-Hub yang sedang dipilih di peta atau daftar RT.
 * Judul disusun dalam 2 baris lega agar nama simpang panjang tidak terhimpit di samping foto unit,
 * serta menampilkan alasan pemicu penjemputan (isi >= 80% atau usia organik >= 48 jam).
 */
export function RtHubDetailCard({ selectedHub }: RtHubDetailCardProps) {
  const { lang, t } = useLanguage();

  return (
    <Card>
      <CardHeader className="space-y-2 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <MapPointBoldDuotone size={16} className="shrink-0 text-ingub-organik" aria-hidden="true" />
            <span className="font-mono text-xs font-bold text-ink-primary">
              {selectedHub ? selectedHub.id : '--'}
            </span>
            {selectedHub?.complexName ? (
              <span className="truncate text-xs text-ink-muted">· {selectedHub.complexName}</span>
            ) : null}
          </div>
          {selectedHub ? (
            selectedHub.needsPickup ? (
              <Badge variant="b3" className="shrink-0">
                {t('Perlu Jemput', 'Pickup Due')}
              </Badge>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-medium text-ink-secondary">
                <span className="h-2 w-2 rounded-full bg-ingub-organik" aria-hidden="true" />
                {t('Kapasitas normal', 'Normal')}
              </span>
            )
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-sm leading-snug">
              {selectedHub
                ? selectedHub.name
                : t('Pilih Micro-Hub', 'Select Micro-Hub')}
            </CardTitle>
            {selectedHub ? (
              <CardDescription className="mt-0.5 font-mono text-[11px] tabular-nums">
                {selectedHub.lat.toFixed(6)}, {selectedHub.lng.toFixed(6)}
              </CardDescription>
            ) : null}
          </div>
          <img
            src="/images/microhub-4slot.webp"
            alt={t('Unit Micro-Hub 4-slot', '4-slot Micro-Hub unit')}
            width={842}
            height={527}
            loading="lazy"
            className="h-11 w-auto shrink-0 object-contain"
          />
        </div>
      </CardHeader>

      <CardContent>
        {selectedHub ? (
          <div className="space-y-3">
            <CompartmentBars compartments={selectedHub.compartments} />
            {selectedHub.triggerReasons.length > 0 ? (
              <div className="rounded-control border border-ingub-b3-border bg-ingub-b3-tint p-2.5 text-[11px] text-ingub-b3">
                <p className="font-semibold">
                  {t('Alasan masuk rute jemput:', 'Pickup trigger reasons:')}
                </p>
                <ul className="mt-1 list-disc pl-4 font-mono tabular-nums">
                  {selectedHub.triggerReasons.map((reason) => (
                    <li key={reason}>{formatTriggerReason(reason, lang)}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="h-32 animate-pulse rounded-control bg-subtle" />
        )}
      </CardContent>
    </Card>
  );
}
