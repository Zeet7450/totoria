'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const STOP_NODE_COLORS = ['#15803D', '#CA8A04', '#B91C1C', '#475569'] as const;

export interface FleetRouteStop {
  id: string;
  maxFillPercent: number;
}

interface FleetRouteTrackProps {
  fleetId: string;
  fleetColor: string;
  stops: FleetRouteStop[];
}

/**
 * Jalur rute jemput OSRM yang sejajar presisi (dot tepat di atas label monospace)
 * menggunakan satu grid N kolom dengan garis SVG terpasang dari titik tengah dot pertama
 * ke dot terakhir. Setiap titik dapat diklik untuk menampilkan detail aksi armada.
 */
export function FleetRouteTrack({
  fleetId,
  fleetColor,
  stops,
}: FleetRouteTrackProps) {
  const { t } = useLanguage();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedId(null);
  }, [fleetId]);

  const nodes = [
    ...stops.map((stop, idx) => ({
      id: stop.id,
      maxFillPercent: stop.maxFillPercent,
      color: STOP_NODE_COLORS[idx % STOP_NODE_COLORS.length],
      isReset: false,
      label: `${stop.id}${stop.maxFillPercent > 0 ? ` · ${stop.maxFillPercent}%` : ''}`,
    })),
    {
      id: 'RESET',
      maxFillPercent: 0,
      color: '#0F172A',
      isReset: true,
      label: t('Reset 0%', 'Reset 0%'),
    },
  ];

  const count = nodes.length;
  const edgeInsetPct = 100 / (count * 2);
  const selectedNode = nodes.find((n) => n.id === selectedId) ?? null;

  return (
    <div className="mt-3 space-y-2.5">
      <div className="relative">
        {/* Connector line pinned strictly from center of first dot to center of last dot */}
        {count > 1 ? (
          <svg
            viewBox="0 0 100 6"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{
              left: `${edgeInsetPct}%`,
              right: `${edgeInsetPct}%`,
              width: `${100 - edgeInsetPct * 2}%`,
            }}
            className="pointer-events-none absolute top-[9px] h-[6px]"
          >
            <line
              x1="0"
              y1="3"
              x2="100"
              y2="3"
              stroke="#CBD5E1"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
            />
            <line
              x1="0"
              y1="3"
              x2="100"
              y2="3"
              stroke={fleetColor || '#0369A1'}
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
              data-route-flow
              className="totoria-route-flow"
            />
          </svg>
        ) : null}

        <div
          className="relative grid"
          style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
          role="group"
          aria-label={t(
            `Titik rute jemput ${fleetId}`,
            `${fleetId} pickup route stops`,
          )}
        >
          {nodes.map((node) => {
            const isSelected = selectedId === node.id;
            return (
              <button
                key={node.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  setSelectedId((prev) => (prev === node.id ? null : node.id))
                }
                className="group flex flex-col items-center gap-2 rounded-tag py-0.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
              >
                <span
                  data-stop-node
                  className={cn(
                    'relative z-10 h-3 w-3 rounded-full ring-2 ring-surface transition-transform duration-150',
                    isSelected ? 'scale-125 ring-ink-primary' : 'group-hover:scale-110',
                  )}
                  style={{ backgroundColor: node.color }}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'whitespace-nowrap font-mono text-[11px] tabular-nums transition-colors',
                    isSelected
                      ? 'font-bold text-ink-primary'
                      : node.isReset
                        ? 'font-semibold text-ink-primary'
                        : 'text-ink-secondary group-hover:text-ink-primary',
                  )}
                >
                  {node.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedNode ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-surface px-3 py-2 font-mono text-[11px] text-ink-secondary tabular-nums"
        >
          {selectedNode.isReset ? (
            <span>
              {t(
                'Reset 0% · Konfirmasi pengosongan slot langsung menyinkronkan dashboard RT.',
                'Reset 0% · Emptying confirmation syncs the RT dashboard live.',
              )}
            </span>
          ) : (
            <span>
              <strong className="text-ink-primary">{selectedNode.id}</strong>{' '}
              &middot; {selectedNode.maxFillPercent}% &middot;{' '}
              {t(
                'Masuk rute OSRM (slot ≥ 80%) → dikosongkan ke 0%',
                'Queued on OSRM route (slot ≥ 80%) → reset to 0%',
              )}
            </span>
          )}
        </div>
      ) : null}
    </div>
  );
}
