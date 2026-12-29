'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { CompartmentBars, type CompartmentData } from '@/components/CompartmentBars';
import { CategoryIcon } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { gsap, prefersMotion, useGSAP } from '@/lib/gsap';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { InteractiveMicroHubStage, type SlotKey } from './InteractiveMicroHubStage';

interface SlotMeta {
  key: SlotKey;
  colorHex: string;
  iconBoxClass: string;
  shortId: string;
  shortEn: string;
  examplesId: string;
  examplesEn: string;
  destinationId: string;
  destinationEn: string;
}

const INITIAL_SLOT: SlotKey = 'ANORGANIK';
const INITIAL_FILLS: Record<SlotKey, number> = {
  ORGANIK: 86,
  ANORGANIK: 99,
  B3: 15,
  RESIDU: 48,
};
const INITIAL_ORGANIC_AGE = 52;

const SLOTS: readonly SlotMeta[] = [
  {
    key: 'ORGANIK',
    colorHex: '#15803D',
    iconBoxClass: 'border-ingub-organik-border bg-ingub-organik-tint text-ingub-organik',
    shortId: 'Organik',
    shortEn: 'Organic',
    examplesId: 'Sisa makan, kulit buah, sayur, daun.',
    examplesEn: 'Food scraps, fruit peels, greens, leaves.',
    destinationId: 'Komposter, biopori, atau Maggot BSF.',
    destinationEn: 'Composter, biopore, or BSF maggot.',
  },
  {
    key: 'ANORGANIK',
    colorHex: '#CA8A04',
    iconBoxClass: 'border-ingub-anorganik-border bg-ingub-anorganik-tint text-ingub-anorganik-ink',
    shortId: 'Anorganik',
    shortEn: 'Inorganic',
    examplesId: 'Botol plastik bersih, kertas, kardus, kaleng.',
    examplesEn: 'Clean plastic bottles, paper, cardboard, cans.',
    destinationId: 'Bank Sampah dan mitra daur ulang.',
    destinationEn: 'Waste bank and certified recyclers.',
  },
  {
    key: 'B3',
    colorHex: '#B91C1C',
    iconBoxClass: 'border-ingub-b3-border bg-ingub-b3-tint text-ingub-b3',
    shortId: 'B3',
    shortEn: 'B3',
    examplesId: 'Baterai, lampu neon, obat lama, aerosol.',
    examplesEn: 'Batteries, neon bulbs, expired meds, aerosols.',
    destinationId: 'TPS B3 khusus agar aman dari saluran air.',
    destinationEn: 'Dedicated hazardous station away from drains.',
  },
  {
    key: 'RESIDU',
    colorHex: '#475569',
    iconBoxClass: 'border-ingub-residu-border bg-ingub-residu-tint text-ingub-residu',
    shortId: 'Residu',
    shortEn: 'Residual',
    examplesId: 'Popok, tisu kotor, styrofoam, bungkus foil.',
    examplesEn: 'Diapers, soiled tissue, styrofoam, foil.',
    destinationId: 'Fasilitas RDF atau pengolahan termal.',
    destinationEn: 'RDF facility or thermal plant.',
  },
];

function getThresholdTier(slot: SlotKey, fill: number, ageHours: number): 'full' | 'due' | 'open' {
  if (fill >= 98) return 'full';
  if (fill >= 80 || (slot === 'ORGANIK' && ageHours >= 48)) return 'due';
  return 'open';
}

/**
 * Simulator interaktif 4 slot Micro-Hub sesuai standar pemilahan DKI.
 * Dirancang sebagai satu bench perangkat keras utuh tanpa kartu bertumpuk,
 * sehingga sisi kiri (unit fisik) dan kanan (telemetri + slider) selalu seimbang.
 */
export function LandingSlotSimulator() {
  const { t } = useLanguage();
  const [activeSlot, setActiveSlot] = useState<SlotKey>(INITIAL_SLOT);
  const [fills, setFills] = useState<Record<SlotKey, number>>(() => ({ ...INITIAL_FILLS }));
  const [organicAgeHours, setOrganicAgeHours] = useState<number>(INITIAL_ORGANIC_AGE);

  const sectionRef = useRef<HTMLElement | null>(null);
  const badgeRef = useRef<HTMLDivElement | null>(null);
  const readoutRef = useRef<HTMLDivElement | null>(null);
  const panelDetailRef = useRef<HTMLDivElement | null>(null);
  const prevTierRef = useRef<'full' | 'due' | 'open'>(
    getThresholdTier(INITIAL_SLOT, INITIAL_FILLS[INITIAL_SLOT], INITIAL_ORGANIC_AGE),
  );

  const { contextSafe } = useGSAP(() => {}, { scope: sectionRef });

  useEffect(() => {
    const onSelectEvent = (e: Event) => {
      const detail = (e as CustomEvent<SlotKey>).detail;
      if (detail === 'ORGANIK' || detail === 'ANORGANIK' || detail === 'B3' || detail === 'RESIDU') {
        setActiveSlot(detail);
        prevTierRef.current = getThresholdTier(detail, fills[detail], organicAgeHours);
      }
    };
    window.addEventListener('totoria:select-slot', onSelectEvent);
    return () => window.removeEventListener('totoria:select-slot', onSelectEvent);
  }, [fills, organicAgeHours]);

  const animatePanelSettle = contextSafe(() => {
    if (!prefersMotion() || !panelDetailRef.current) return;
    gsap.fromTo(
      panelDetailRef.current,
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
  });

  const animateThresholdDetent = contextSafe(() => {
    if (!prefersMotion()) return;
    if (badgeRef.current) {
      gsap.fromTo(
        badgeRef.current,
        { scale: 0.94 },
        { scale: 1, duration: 0.24, ease: 'back.out(2)', clearProps: 'transform' },
      );
    }
    if (readoutRef.current) {
      gsap.fromTo(
        readoutRef.current,
        { scale: 1.04 },
        { scale: 1, duration: 0.18, ease: 'power2.out', clearProps: 'transform' },
      );
    }
  });

  function selectSlot(nextSlot: SlotKey) {
    if (nextSlot === activeSlot) return;
    setActiveSlot(nextSlot);
    prevTierRef.current = getThresholdTier(nextSlot, fills[nextSlot], organicAgeHours);
    animatePanelSettle();
  }

  function handleFillChange(nextVal: number) {
    const nextTier = getThresholdTier(activeSlot, nextVal, organicAgeHours);
    setFills((prev) => ({ ...prev, [activeSlot]: nextVal }));
    if (nextTier !== prevTierRef.current) {
      prevTierRef.current = nextTier;
      animateThresholdDetent();
    }
  }

  function handleOrganicAgeChange(hours: number) {
    const nextTier = getThresholdTier(activeSlot, fills[activeSlot], hours);
    setOrganicAgeHours(hours);
    if (activeSlot === 'ORGANIK' && nextTier !== prevTierRef.current) {
      prevTierRef.current = nextTier;
      animateThresholdDetent();
    }
  }

  const selectedMeta = SLOTS.find((s) => s.key === activeSlot) ?? SLOTS[0];
  const currentFill = fills[activeSlot];

  const compartments: CompartmentData[] = useMemo(
    () =>
      SLOTS.map((s) => ({
        category: s.key,
        fillPercent: fills[s.key],
        weightGram: fills[s.key] * 250,
        organicAgeHours: s.key === 'ORGANIK' ? organicAgeHours : 0,
      })),
    [fills, organicAgeHours],
  );

  const openSlots = 4 - SLOTS.filter((s) => fills[s.key] >= 98).length;
  const needsPickup =
    SLOTS.some((s) => fills[s.key] >= 80) || organicAgeHours >= 48;

  const selectedStatus =
    currentFill >= 98
      ? {
          variant: 'b3' as const,
          label: t(
            `Penuh ≥ 98% · ${openSlots} slot tetap buka`,
            `Full ≥ 98% · ${openSlots} slots still open`,
          ),
        }
      : currentFill >= 80 || (activeSlot === 'ORGANIK' && organicAgeHours >= 48)
        ? {
            variant: 'anorganik' as const,
            label: t('Masuk rute jemput', 'Queued for pickup'),
          }
        : {
            variant: 'organik' as const,
            label: t('Siap terima setor', 'Open for drop-off'),
          };

  const rangeStyle = {
    '--range-accent': selectedMeta.colorHex,
    '--range-track': `linear-gradient(to right, ${selectedMeta.colorHex} 0%, ${selectedMeta.colorHex} ${currentFill}%, #E2E6E2 ${currentFill}%, #E2E6E2 100%)`,
  } as CSSProperties;

  return (
    <section
      ref={sectionRef}
      id="sistem"
      data-reveal-section="sistem"
      className="scroll-mt-20 bg-canvas py-16 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        {/* Aligned 12-col editorial header */}
        <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs font-semibold tabular-nums tracking-wide text-ingub-organik">
              {t('Micro-Hub 4 Slot', '4-Slot Micro-Hub')}
            </p>
            <h2 className="mt-2.5 text-balance font-heading text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-ink-primary sm:text-4xl">
              {t('Satu penuh, tiga tetap buka.', 'One full, three stay open.')}
            </h2>
          </div>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between lg:col-span-5 lg:flex-col lg:items-end lg:gap-2">
            <p className="max-w-[54ch] text-pretty text-sm leading-relaxed text-ink-secondary lg:text-right">
              {t(
                'Pilih warna lalu geser kapasitas untuk melihat respons sensor.',
                'Pick a slot and slide its fill level to test sensor response.',
              )}
            </p>
          </div>
        </div>

        {/* Unified Hardware Bench: CSS grid places 4-slot tabs directly above slider on mobile */}
        <div
          data-reveal-bench
          className="mt-10 overflow-hidden rounded-card border border-border bg-surface shadow-card"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Area A: Full-height straight-on interactive hardware stage */}
            <div className="flex flex-col justify-between border-b border-border bg-canvas px-4 py-5 sm:px-6 sm:py-6 lg:col-span-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:border-b-0 lg:border-r">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs font-semibold text-ink-primary">
                  H2 · Simpang Nias XI
                </span>
                <Badge
                  variant={needsPickup ? 'anorganik' : 'organik'}
                  className="font-mono tabular-nums"
                >
                  {needsPickup
                    ? t('Antre Truk', 'Truck Queued')
                    : t('Normal', 'Normal')}
                </Badge>
              </div>

              <div className="my-auto flex items-center justify-center py-4 sm:py-6">
                <InteractiveMicroHubStage
                  activeSlot={activeSlot}
                  fills={fills}
                  organicAgeHours={organicAgeHours}
                  onSelectSlot={selectSlot}
                />
              </div>
            </div>

            {/* Area C: Tactile slider + synchronized live bars + micro-spec */}
            <div
              id="landing-slot-panel"
              role="tabpanel"
              aria-labelledby={`landing-slot-tab-${activeSlot}`}
              className="flex flex-col justify-between gap-6 bg-surface p-5 sm:p-8 lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1"
            >
              {/* Top control cluster */}
              <div ref={panelDetailRef} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control border',
                        selectedMeta.iconBoxClass,
                      )}
                    >
                      <CategoryIcon category={selectedMeta.key} size={18} />
                    </span>
                    <div ref={readoutRef}>
                      <div className="font-heading text-base font-bold text-ink-primary">
                        {t(selectedMeta.shortId, selectedMeta.shortEn)}
                      </div>
                      <div className="font-mono text-xs font-semibold tabular-nums text-ink-secondary">
                        {currentFill}% · {((currentFill * 250) / 1000).toFixed(1)} kg
                      </div>
                    </div>
                  </div>

                  <div ref={badgeRef}>
                    <Badge variant={selectedStatus.variant} className="max-w-full whitespace-normal">
                      {selectedStatus.label}
                    </Badge>
                  </div>
                </div>

                <div>
                  <label htmlFor="landing-slot-slider" className="sr-only">
                    {t('Atur isi slot', 'Adjust slot fill')} {t(selectedMeta.shortId, selectedMeta.shortEn)}
                  </label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[80%] top-1/2 z-0 h-4 w-[1.5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-border-strong"
                    />
                    <input
                      id="landing-slot-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={currentFill}
                      onChange={(e) => handleFillChange(Number(e.target.value))}
                      style={rangeStyle}
                      className="totoria-range relative z-10 -my-1 w-full cursor-pointer"
                    />
                  </div>
                  <div className="relative mt-0.5 h-4 font-mono text-[11px] tabular-nums text-ink-muted">
                    <span className="absolute left-0 top-0">0%</span>
                    <span className="absolute left-[80%] top-0 -translate-x-1/2 whitespace-nowrap font-semibold text-ink-secondary">
                      <span className="hidden sm:inline">{t('Jemput ≥ 80%', 'Pickup ≥ 80%')}</span>
                      <span className="sm:hidden">≥ 80%</span>
                    </span>
                    <span className="absolute right-0 top-0">100%</span>
                  </div>
                </div>

                {activeSlot === 'ORGANIK' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-control bg-canvas px-3.5 py-2.5">
                    <span className="text-xs font-medium text-ink-secondary">
                      {t('Usia organik (batas 48 jam)', 'Organic age (48h limit)')}
                    </span>
                    <div className="inline-flex h-11 items-center rounded-control bg-subtle p-1 sm:h-9">
                      {[18, 52].map((hours) => {
                        const isAgeActive = organicAgeHours === hours;
                        return (
                          <button
                            key={hours}
                            type="button"
                            aria-pressed={isAgeActive}
                            onClick={() => handleOrganicAgeChange(hours)}
                            className={cn(
                              'inline-flex h-full min-w-[52px] items-center justify-center rounded-tag px-3 font-mono text-xs font-semibold tabular-nums transition-[background-color,color,box-shadow] duration-150 ease-civic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik motion-reduce:transition-none sm:min-w-0',
                              isAgeActive
                                ? 'bg-surface text-ink-primary shadow-card'
                                : 'text-ink-secondary hover:text-ink-primary',
                            )}
                          >
                            {hours} {t('jam', 'h')}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Middle synchronized 4-bar telemetry */}
              <div className="border-y border-border py-5">
                <CompartmentBars compartments={compartments} compact />
              </div>

              {/* Bottom crisp 2-col micro-spec */}
              <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                <div>
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    {t('Isi Slot', 'Accepted')}
                  </div>
                  <p className="mt-1 leading-relaxed text-ink-primary">
                    {t(selectedMeta.examplesId, selectedMeta.examplesEn)}
                  </p>
                </div>
                <div>
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    {t('Hilir', 'Destination')}
                  </div>
                  <p className="mt-1 leading-relaxed text-ink-primary">
                    {t(selectedMeta.destinationId, selectedMeta.destinationEn)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
