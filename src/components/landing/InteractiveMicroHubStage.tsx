'use client';

import { useRef, type KeyboardEvent } from 'react';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export type SlotKey = 'ORGANIK' | 'ANORGANIK' | 'B3' | 'RESIDU';

interface HotspotSpec {
  key: SlotKey;
  labelId: string;
  labelEn: string;
  colorHex: string;
  ringClass: string;
  fillBarClass: string;
  pillTextClass: string;
  style: {
    left: string;
    top: string;
    width: string;
    height: string;
  };
}

// Exact pixel-measured seams from public/images/microhub-4slot-front.webp (1152x864)
// Top seam: 178px (20.60%), bottom seam: 678px (78.47%) -> height: 57.87%
const HOTSPOTS: readonly HotspotSpec[] = [
  {
    key: 'ORGANIK',
    labelId: 'Organik',
    labelEn: 'Organic',
    colorHex: '#15803D',
    ringClass: 'ring-ingub-organik',
    fillBarClass: 'bg-ingub-organik/18',
    pillTextClass: 'text-ingub-organik border-ingub-organik-border',
    style: { left: '17.23%', top: '20.6%', width: '15.19%', height: '57.87%' },
  },
  {
    key: 'ANORGANIK',
    labelId: 'Anorganik',
    labelEn: 'Inorganic',
    colorHex: '#CA8A04',
    ringClass: 'ring-ingub-anorganik',
    fillBarClass: 'bg-ingub-anorganik/18',
    pillTextClass: 'text-ingub-anorganik-ink border-ingub-anorganik-border',
    style: { left: '33.98%', top: '20.6%', width: '15.2%', height: '57.87%' },
  },
  {
    key: 'B3',
    labelId: 'B3',
    labelEn: 'B3',
    colorHex: '#B91C1C',
    ringClass: 'ring-ingub-b3',
    fillBarClass: 'bg-ingub-b3/18',
    pillTextClass: 'text-ingub-b3 border-ingub-b3-border',
    style: { left: '50.74%', top: '20.6%', width: '15.19%', height: '57.87%' },
  },
  {
    key: 'RESIDU',
    labelId: 'Residu',
    labelEn: 'Residual',
    colorHex: '#475569',
    ringClass: 'ring-ingub-residu',
    fillBarClass: 'bg-ingub-residu/18',
    pillTextClass: 'text-ingub-residu border-ingub-residu-border',
    style: { left: '67.45%', top: '20.6%', width: '15.15%', height: '57.87%' },
  },
];

interface InteractiveMicroHubStageProps {
  activeSlot: SlotKey;
  fills: Record<SlotKey, number>;
  organicAgeHours?: number;
  onSelectSlot: (slot: SlotKey) => void;
}

/**
 * Render tampak depan datar (orthographic) Micro-Hub 4-slot dengan 4 pintu interaktif presisi.
 * Setiap pintu berperan langsung sebagai tab: menampilkan bar kapasitas naik real-time,
 * persentase di bagian atas, serta label kategori & status di bagian bawah.
 */
export function InteractiveMicroHubStage({
  activeSlot,
  fills,
  organicAgeHours = 0,
  onSelectSlot,
}: InteractiveMicroHubStageProps) {
  const { t } = useLanguage();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (index + 1) % HOTSPOTS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (index - 1 + HOTSPOTS.length) % HOTSPOTS.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = HOTSPOTS.length - 1;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      onSelectSlot(HOTSPOTS[nextIndex].key);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <div className="flex w-full flex-col items-center">
      <div className="w-full overflow-hidden rounded-control">
        <div className="relative mx-auto aspect-[4/3] w-full origin-center scale-[1.22] select-none">
        <img
          src="/images/microhub-4slot-front.webp"
          alt={t(
            'Tampak depan unit Micro-Hub Totoria dengan 4 pintu pilah warna interaktif',
            'Straight-on front view of the interactive Totoria 4-slot Micro-Hub hardware unit',
          )}
          width={1152}
          height={864}
          loading="lazy"
          className="h-full w-full object-contain"
        />

        <div
          role="tablist"
          aria-label={t('Pilih slot kategori sampah pada unit', 'Select waste category slot on the unit')}
          className="absolute inset-0"
        >
          {HOTSPOTS.map((spot, index) => {
            const isSelected = spot.key === activeSlot;
            const pct = fills[spot.key];
            const slotLabel = t(spot.labelId, spot.labelEn);
            const isFull = pct >= 98;
            const isDue = pct >= 80 || (spot.key === 'ORGANIK' && organicAgeHours >= 48);
            const statusText = isFull
              ? t('Penuh', 'Full')
              : isDue
                ? pct >= 80
                  ? '≥ 80%'
                  : '≥ 48h'
                : t('Buka', 'Open');
            const statusClass = isFull
              ? 'text-ingub-b3'
              : isDue
                ? 'text-ingub-anorganik-ink'
                : 'text-ingub-organik';

            return (
              <button
                key={spot.key}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`landing-slot-tab-${spot.key}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls="landing-slot-panel"
                tabIndex={isSelected ? 0 : -1}
                aria-label={t(
                  `Slot ${slotLabel} ${pct}% (${statusText})`,
                  `${slotLabel} slot ${pct}% (${statusText})`,
                )}
                onClick={() => onSelectSlot(spot.key)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                style={spot.style}
                className={cn(
                  'group absolute overflow-hidden rounded-[4px] transition-[box-shadow,background-color] duration-150 ease-civic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1',
                  spot.ringClass,
                  isSelected
                    ? 'z-10 ring-2'
                    : 'bg-transparent hover:bg-ink-primary/[0.03] hover:ring-1 hover:ring-ink-primary/25',
                )}
              >
                {/* Live rising capacity gauge inside the door */}
                <span
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute inset-x-0 bottom-0 origin-bottom transition-transform duration-200 ease-out',
                    spot.fillBarClass,
                  )}
                  style={{
                    height: '100%',
                    transform: `scaleY(${pct / 100})`,
                    backgroundColor: isSelected ? `${spot.colorHex}26` : `${spot.colorHex}14`,
                  }}
                />

                {/* Top percentage badge */}
                <span
                  className={cn(
                    'pointer-events-none absolute left-1/2 top-[3.5%] z-10 -translate-x-1/2 whitespace-nowrap rounded-tag border bg-surface/95 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums shadow-card backdrop-blur-sm transition-transform duration-150',
                    spot.pillTextClass,
                    isSelected ? 'scale-105' : 'opacity-90 group-hover:scale-105 group-hover:opacity-100',
                  )}
                >
                  {pct}%
                </span>

                {/* Bottom integrated door nameplate (replaces external 4-card strip) */}
                <span
                  className={cn(
                    'pointer-events-none absolute inset-x-[4%] bottom-[3.5%] z-10 flex flex-col items-center justify-center rounded-[4px] border bg-surface/95 px-1 py-1 shadow-card backdrop-blur-sm transition-[border-color,transform] duration-150',
                    isSelected
                      ? 'border-border-strong'
                      : 'border-border/80 group-hover:border-border-strong',
                  )}
                >
                  <span className="flex items-center gap-1 text-[9.5px] font-bold leading-tight text-ink-primary sm:text-[10.5px]">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: spot.colorHex }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{slotLabel}</span>
                  </span>
                  <span
                    className={cn(
                      'mt-0.5 font-mono text-[9px] font-semibold leading-none tabular-nums sm:text-[9.5px]',
                      statusClass,
                    )}
                  >
                    {statusText}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      </div>

      <p className="mt-2 font-mono text-[11px] text-ink-muted">
        {t('Klik pintu slot untuk menginspeksi kapasitas', 'Click any door directly to inspect fill level')}
      </p>
    </div>
  );
}
