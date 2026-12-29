'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { gsap, prefersMotion, useGSAP } from '@/lib/gsap';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { FleetRouteTrack } from './FleetRouteTrack';
import { InteractiveOrganicShowcase } from './InteractiveOrganicShowcase';
import type { FleetScheduleItem } from './LandingRolesAndNetwork';

interface ComplianceStep {
  code: string;
  labelId: string;
  labelEn: string;
  noteId: string;
  noteEn: string;
  toneClass: string;
}

const COMPLIANCE_LADDER: readonly ComplianceStep[] = [
  {
    code: '01',
    labelId: 'Patuh',
    labelEn: 'Compliant',
    noteId: 'Bukti sah masuk',
    noteEn: 'Valid proof logged',
    toneClass: 'border-ingub-organik-border bg-ingub-organik-tint text-ingub-organik',
  },
  {
    code: '02',
    labelId: 'SP1',
    labelEn: 'SP1',
    noteId: 'Pengingat awal RT',
    noteEn: 'Early RT reminder',
    toneClass: 'border-ingub-anorganik-border bg-ingub-anorganik-tint text-ingub-anorganik-ink',
  },
  {
    code: '03',
    labelId: 'Review RT',
    labelEn: 'RT Review',
    noteId: 'Verifikasi manual',
    noteEn: 'Manual review',
    toneClass: 'border-canal-border bg-canal-tint text-canal',
  },
  {
    code: '04',
    labelId: 'Denda Rp100rb/200rb',
    labelEn: 'Fine Rp100k/200k',
    noteId: 'Keputusan resmi RT',
    noteEn: 'Official RT approval',
    toneClass: 'border-ingub-b3-border bg-ingub-b3-tint text-ingub-b3',
  },
];

interface LandingWorkflowSectionProps {
  fleets: FleetScheduleItem[];
}

/**
 * Alur kerja hulu ke hilir 3 peran RBAC (Warga, RT/RW, Armada Truk)
 * dalam mode terang konsisten sesuai token Ingub DKI No. 5/2026.
 */
export function LandingWorkflowSection({ fleets }: LandingWorkflowSectionProps) {
  const { t } = useLanguage();
  const [selectedFleetId, setSelectedFleetId] = useState<string>(fleets[0]?.id ?? 'TRK-01');

  const sectionRef = useRef<HTMLDivElement | null>(null);
  const fleetPanelRef = useRef<HTMLDivElement | null>(null);
  const fleetTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeFleet = fleets.find((f) => f.id === selectedFleetId) ?? fleets[0] ?? null;
  const activeStops = activeFleet?.previewStops ?? [];

  const { contextSafe } = useGSAP(() => {}, { scope: sectionRef });

  const animateFleetPanel = contextSafe(() => {
    if (!prefersMotion() || !fleetPanelRef.current) return;
    gsap.fromTo(
      fleetPanelRef.current,
      { y: 4, opacity: 0.85 },
      {
        y: 0,
        opacity: 1,
        duration: 0.2,
        ease: 'power2.out',
        force3D: true,
        overwrite: 'auto',
        clearProps: 'transform,opacity',
      },
    );
    const nodes = fleetPanelRef.current.querySelectorAll('[data-stop-node]');
    if (nodes.length > 0) {
      gsap.fromTo(
        nodes,
        { scale: 0.72, transformOrigin: 'center center' },
        {
          scale: 1,
          duration: 0.22,
          stagger: 0.035,
          ease: 'back.out(2)',
          clearProps: 'transform',
        },
      );
    }
  });

  function selectFleet(nextFleetId: string) {
    if (nextFleetId === selectedFleetId) return;
    setSelectedFleetId(nextFleetId);
    animateFleetPanel();
  }

  function handleFleetKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (fleets.length === 0) return;
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (index + 1) % fleets.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (index - 1 + fleets.length) % fleets.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = fleets.length - 1;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      selectFleet(fleets[nextIndex].id);
      fleetTabRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <div ref={sectionRef} id="alur" className="scroll-mt-20">
      {/* Stage 1: Warga (/warga) */}
      <section
        data-reveal-band="organic"
        className="border-b border-border bg-surface py-16 sm:py-24"
      >
        <InteractiveOrganicShowcase />
      </section>

      {/* Stage 2: Pengurus RT/RW (/rt) */}
      <section
        data-reveal-band="rt"
        className="border-b border-border bg-canvas py-16 sm:py-24"
      >
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-10">
          <div data-reveal-item className="space-y-6 lg:col-span-5">
            <div className="space-y-3">
              <p className="font-mono text-xs font-semibold tabular-nums tracking-wide text-canal">
                {t('Pengurus RT/RW · Audit', 'RT/RW Desk · Audit')}
              </p>
              <h2 className="text-balance font-heading text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-ink-primary sm:text-4xl">
                {t(
                  'Peta 27 simpul & audit manual RT.',
                  '27-vertex map & manual RT review.',
                )}
              </h2>
              <p className="max-w-[54ch] text-pretty text-[15px] leading-relaxed text-ink-secondary">
                {t(
                  'Pantau batas asli OSM Komplek Kelapa Nias dan sekat Kali Betik. Antrean foto organik menggunakan dataset berlabel sebelum sanksi diputuskan pengurus.',
                  'Track the 27-vertex OSM Kelapa Nias boundary and Kali Betik canal split. The organic photo queue uses a labeled dataset before any RT-approved sanction.',
                )}
              </p>
            </div>

            {/* 4-step manual compliance ladder */}
            <div className="space-y-2.5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {t(
                  'Tangga Kepatuhan Manual (Tanpa Auto-Denda)',
                  'Manual Compliance Ladder (No Auto-Fines)',
                )}
              </p>
              <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {COMPLIANCE_LADDER.map((step) => (
                  <li
                    key={step.code}
                    className="flex items-start gap-2.5 rounded-card border border-border bg-surface p-3 shadow-card"
                  >
                    <span
                      className={cn(
                        'inline-flex shrink-0 items-center rounded-tag border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums',
                        step.toneClass,
                      )}
                    >
                      {step.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-ink-primary">
                        {t(step.labelId, step.labelEn)}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-ink-secondary">
                        {t(step.noteId, step.noteEn)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div data-reveal-item className="lg:col-span-7">
            <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
              <img
                src="/images/rt-command-scene.webp"
                alt={t(
                  'Pengurus RT meninjau peta pemilahan sampah warga Komplek Kelapa Nias',
                  'Neighborhood RT officer reviewing the Kelapa Nias waste sorting map',
                )}
                width={1152}
                height={864}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Stage 3: Armada Truk (/truk) - 100% Light Architectural Telemetry Band */}
      <section
        data-reveal-band="fleet"
        className="border-b border-border bg-surface py-16 sm:py-24"
      >
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-10">
          {/* Text first in DOM so heading always precedes image on mobile */}
          <div data-reveal-item className="space-y-6 lg:order-2 lg:col-span-5">
            <div className="space-y-3">
              <p className="font-mono text-xs font-semibold tabular-nums tracking-wide text-ingub-organik">
                {t('Armada Truk · Rute OSRM', 'Truck Fleet · OSRM Routing')}
              </p>
              <h2 className="text-balance font-heading text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-ink-primary sm:text-4xl">
                {t(
                  'Truk hanya melaju ke titik penuh.',
                  'Trucks roll only when hubs need pickup.',
                )}
              </h2>
              <p className="max-w-[54ch] text-pretty text-[15px] leading-relaxed text-ink-secondary">
                {t(
                  'Sensor ultrasonik mengirim isi slot secara langsung. Armada mengikuti rute jalan terpendek OSRM saat slot ≥ 80% atau organik ≥ 48 jam.',
                  'Ultrasonic sensors stream fill levels live. Zone trucks follow the shortest OSRM road route when a slot hits ≥ 80% or organic reaches ≥ 48 hours.',
                )}
              </p>
            </div>

            {/* Interactive 4-zone fleet selector (light tokens) */}
            {fleets.length > 0 ? (
              <div className="space-y-3">
                <div
                  role="tablist"
                  aria-label={t('Pilih armada truk zona', 'Select zone truck fleet')}
                  className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2"
                >
                  {fleets.map((fleet, index) => {
                    const isSelected = activeFleet?.id === fleet.id;
                    return (
                      <button
                        key={fleet.id}
                        ref={(el) => {
                          fleetTabRefs.current[index] = el;
                        }}
                        id={`fleet-tab-${fleet.id}`}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        aria-controls="fleet-dispatch-panel"
                        tabIndex={isSelected ? 0 : -1}
                        onClick={() => selectFleet(fleet.id)}
                        onKeyDown={(e) => handleFleetKeyDown(e, index)}
                        className={cn(
                          'flex min-h-[44px] items-center justify-between gap-2 rounded-control border px-3 py-2 text-left transition-[border-color,background-color,color,box-shadow] duration-150 ease-civic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik motion-reduce:transition-none',
                          isSelected
                            ? 'border-border-strong bg-surface text-ink-primary shadow-card'
                            : 'border-transparent bg-subtle text-ink-secondary hover:text-ink-primary',
                        )}
                      >
                        <span className="inline-flex items-center gap-2 font-mono text-xs font-bold">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: fleet.color }}
                            aria-hidden="true"
                          />
                          {fleet.id}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                          {fleet.dueHubCount}/{fleet.totalHubCount}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeFleet ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-canvas px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-ink-primary">{activeFleet.shortName}</span>
                    <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                      {activeFleet.scheduleWindow}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Clean emission & fuel baseline (locale-aware) */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-4 font-mono text-xs tabular-nums text-ink-secondary">
              <span>
                <strong className="text-ink-primary">{t('0,3 L/km', '0.3 L/km')}</strong>{' '}
                {t('basis solar', 'diesel')}
              </span>
              <span>
                <strong className="text-ingub-organik">
                  {t('0,78 kg CO₂e/km', '0.78 kg CO₂e/km')}
                </strong>{' '}
                {t('emisi dihindari', 'avoided')}
              </span>
            </div>
          </div>

          <div data-reveal-item className="lg:order-1 lg:col-span-7">
            <div className="overflow-hidden rounded-card border border-border bg-canvas shadow-card">
              <img
                src="/images/fleet-street-scene.webp"
                alt={t(
                  'Truk pengangkut sampah bersih melintas di jalan perumahan teduh Jakarta',
                  'Clean collection truck driving along a leafy Jakarta residential street',
                )}
                width={1344}
                height={756}
                loading="lazy"
                className="aspect-[16/9] w-full object-cover"
              />

              {/* Pixel-aligned interactive OSRM route footer */}
              <div
                ref={fleetPanelRef}
                id="fleet-dispatch-panel"
                role="tabpanel"
                aria-labelledby={activeFleet ? `fleet-tab-${activeFleet.id}` : undefined}
                className="border-t border-border bg-canvas px-4 py-4 sm:px-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-ink-primary">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: activeFleet?.color ?? '#15803D' }}
                      aria-hidden="true"
                    />
                    {activeFleet?.id ?? 'TRK-01'} · {activeFleet?.shortName ?? 'OSRM'}
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-ingub-organik">
                    {activeFleet
                      ? t(
                          `${activeFleet.dueHubCount} dari ${activeFleet.totalHubCount} Hub siap jemput`,
                          `${activeFleet.dueHubCount} of ${activeFleet.totalHubCount} hubs due`,
                        )
                      : t('Pemicu ≥ 80% / 48 jam', 'Trigger ≥ 80% / 48h')}
                  </span>
                </div>

                <FleetRouteTrack
                  fleetId={activeFleet?.id ?? 'TRK-01'}
                  fleetColor={activeFleet?.color ?? '#15803D'}
                  stops={activeStops}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
