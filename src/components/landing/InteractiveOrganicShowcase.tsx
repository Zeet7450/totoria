'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { gsap, prefersMotion, useGSAP } from '@/lib/gsap';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

type OrganicMethodKey = 'KOMPOSTER' | 'BIOPORI' | 'MAGGOT';

interface OrganicMethodMeta {
  key: OrganicMethodKey;
  labelId: string;
  labelEn: string;
  sceneImage: string;
  sceneAltId: string;
  sceneAltEn: string;
  thumbImage: string;
  thumbAltId: string;
  thumbAltEn: string;
  thumbWidth: number;
  thumbHeight: number;
  cycleId: string;
  cycleEn: string;
  hashPreview: string;
  descId: string;
  descEn: string;
}

const ORGANIC_METHODS: readonly OrganicMethodMeta[] = [
  {
    key: 'KOMPOSTER',
    labelId: 'Komposter',
    labelEn: 'Composter',
    sceneImage: '/images/composter-home-scene.webp',
    sceneAltId: 'Teras rumah modern di Kelapa Gading dengan unit komposter organik tertutup',
    sceneAltEn: 'Sunlit modern Kelapa Gading home terrace with a closed organic composter',
    thumbImage: '/images/composter-unit.webp',
    thumbAltId: 'Unit komposter rumah tangga dengan tutup hijau',
    thumbAltEn: 'Household composter unit with forest-green lid',
    thumbWidth: 636,
    thumbHeight: 779,
    cycleId: '4-6 minggu',
    cycleEn: '4-6 weeks',
    hashPreview: 'sha256:9f2c...81a4',
    descId: 'Wadah tertutup di teras untuk mengolah sisa dapur jadi kompos taman.',
    descEn: 'Closed terrace bin turning kitchen scraps into garden compost.',
  },
  {
    key: 'BIOPORI',
    labelId: 'Biopori',
    labelEn: 'Biopore',
    sceneImage: '/images/biopore-home-scene.webp',
    sceneAltId: 'Teras rumah modern di Kelapa Gading dengan pipa resapan biopori berlubang pada ceruk kerikil',
    sceneAltEn: 'Sunlit modern Kelapa Gading home terrace with a perforated biopore absorption pipe in a pebble border',
    thumbImage: '/images/biopori-unit.webp',
    thumbAltId: 'Pipa resapan biopori berlubang dengan penutup hijau',
    thumbAltEn: 'Perforated biopore absorption tube with slotted green lid',
    thumbWidth: 437,
    thumbHeight: 774,
    cycleId: '3-5 minggu',
    cycleEn: '3-5 weeks',
    hashPreview: 'sha256:4b8e...20d7',
    descId: 'Lubang resapan halaman yang menyerap hujan sekaligus mengurai organik.',
    descEn: 'Yard absorption tube that drains rain while breaking down scraps.',
  },
  {
    key: 'MAGGOT',
    labelId: 'Maggot',
    labelEn: 'Maggot',
    sceneImage: '/images/maggot-home-scene.webp',
    sceneAltId: 'Teras rumah modern di Kelapa Gading dengan kotak biokonversi Maggot BSF tiga tingkat',
    sceneAltEn: 'Sunlit modern Kelapa Gading home terrace with a three-tier vented Maggot BSF bioconversion box',
    thumbImage: '/images/maggot-bsf-box.webp',
    thumbAltId: 'Kotak budidaya Maggot BSF tiga tingkat berventilasi',
    thumbAltEn: 'Three-tier vented Black Soldier Fly maggot bioconversion box',
    thumbWidth: 960,
    thumbHeight: 720,
    cycleId: '24-48 jam',
    cycleEn: '24-48 hours',
    hashPreview: 'sha256:c7a1...53f9',
    descId: 'Kotak larva Black Soldier Fly untuk mengurai sisa makanan harian lebih cepat.',
    descEn: 'Black Soldier Fly box that digests daily kitchen scraps fast.',
  },
];

/**
 * Showcase interaktif pengolahan organik rumah tangga (Stage 1 di #alur).
 * Klik tab Komposter/Biopori/Maggot, pill pada foto, atau gambar langsung untuk mengganti
 * foto utama 4:3, serta tombol Cek Verifikasi untuk simulasi validasi geofence & SHA-256.
 */
export function InteractiveOrganicShowcase() {
  const { t } = useLanguage();
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneImgRef = useRef<HTMLImageElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [method, setMethod] = useState<OrganicMethodKey>('KOMPOSTER');

  const activeIndex = ORGANIC_METHODS.findIndex((m) => m.key === method);
  const activeMethod = ORGANIC_METHODS[activeIndex] ?? ORGANIC_METHODS[0];

  const { contextSafe } = useGSAP({ scope: rootRef });

  const animateSwap = contextSafe(() => {
    if (!prefersMotion()) return;
    if (sceneImgRef.current) {
      gsap.fromTo(
        sceneImgRef.current,
        { opacity: 0.85, scale: 0.992 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.26,
          ease: 'power2.out',
          force3D: true,
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
      );
    }
    if (panelRef.current) {
      gsap.fromTo(
        panelRef.current,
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
    }
  });

  function selectMethod(nextMethod: OrganicMethodKey) {
    if (nextMethod === method) return;
    setMethod(nextMethod);
    animateSwap();
  }

  function cycleMethod() {
    const nextIdx = (activeIndex + 1) % ORGANIC_METHODS.length;
    selectMethod(ORGANIC_METHODS[nextIdx].key);
  }

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (index + 1) % ORGANIC_METHODS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (index - 1 + ORGANIC_METHODS.length) % ORGANIC_METHODS.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = ORGANIC_METHODS.length - 1;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      selectMethod(ORGANIC_METHODS[nextIndex].key);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <div
      ref={rootRef}
      className="mx-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:px-10"
    >
      {/* Text & Controls first in DOM so heading precedes image on mobile */}
      <div data-reveal-item className="space-y-6 lg:order-2 lg:col-span-5">
        <div className="space-y-3">
          <p className="font-mono text-xs font-semibold tabular-nums tracking-wide text-ingub-organik">
            {t('Warga · Olah di Rumah', 'Resident · Home Compost')}
          </p>
          <h2 className="text-balance font-heading text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-ink-primary sm:text-4xl">
            {t(
              'Kompos dari rumah, sah lewat satu foto.',
              'Compost at home, verified in one photo.',
            )}
          </h2>
          <p className="max-w-[54ch] text-pretty text-[15px] leading-relaxed text-ink-secondary">
            {t(
              'Foto langsung dari kamera aplikasi. Lokasi dicocokkan dan file duplikat ditolak sebelum masuk audit RT.',
              'Snap live in the app. Coordinates are matched and duplicate files are blocked before RT review.',
            )}
          </p>
        </div>

        {/* Segmented 3-method switcher */}
        <div className="space-y-3">
          <div
            role="tablist"
            aria-label={t('Pilih metode pengolahan organik', 'Choose organic method')}
            className="grid grid-cols-3 rounded-control bg-subtle p-1"
          >
            {ORGANIC_METHODS.map((item, index) => {
              const active = item.key === method;
              return (
                <button
                  key={item.key}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`organic-method-tab-${item.key}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls="organic-method-panel"
                  tabIndex={active ? 0 : -1}
                  onClick={() => selectMethod(item.key)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={cn(
                    'min-h-[44px] whitespace-nowrap rounded-tag px-2 text-xs font-semibold transition-[background-color,color,box-shadow] duration-150 ease-civic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik motion-reduce:transition-none sm:h-9 sm:min-h-0',
                    active
                      ? 'bg-surface text-ink-primary shadow-card'
                      : 'text-ink-secondary hover:text-ink-primary',
                  )}
                >
                  {t(item.labelId, item.labelEn)}
                </button>
              );
            })}
          </div>

          <div
            ref={panelRef}
            id="organic-method-panel"
            role="tabpanel"
            aria-labelledby={`organic-method-tab-${method}`}
            className="flex items-center gap-4 rounded-card border border-border bg-canvas p-3.5 shadow-card"
          >
            <img
              src={activeMethod.thumbImage}
              alt={t(activeMethod.thumbAltId, activeMethod.thumbAltEn)}
              width={activeMethod.thumbWidth}
              height={activeMethod.thumbHeight}
              loading="lazy"
              className="h-16 w-16 shrink-0 rounded-control bg-surface object-contain p-1.5"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs leading-relaxed text-ink-secondary sm:text-[13px]">
                {t(activeMethod.descId, activeMethod.descEn)}
              </p>
              <p className="font-mono text-[11px] font-medium text-ink-muted tabular-nums">
                {t('Siklus urai:', 'Cycle:')} {t(activeMethod.cycleId, activeMethod.cycleEn)}
              </p>
            </div>
          </div>
        </div>

        {/* Quiet verification strip */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[11px] font-medium text-ink-secondary">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-1.5 w-1.5 rounded-full bg-ingub-organik" aria-hidden="true" />
            {t('Geofence Kelapa Gading', 'Kelapa Gading Geofence')}
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-1.5 w-1.5 rounded-full bg-ink-muted" aria-hidden="true" />
            SHA-256
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-1.5 w-1.5 rounded-full bg-canal" aria-hidden="true" />
            {t('Izin Bepergian', 'Travel Pause')}
          </span>
        </div>
      </div>

      {/* Interactive Large 4:3 Scene Stage */}
      <div data-reveal-item className="lg:order-1 lg:col-span-7">
        <div className="overflow-hidden rounded-card border border-border bg-canvas shadow-card">
          <button
            type="button"
            onClick={cycleMethod}
            aria-label={t(
              `Foto ${activeMethod.labelId}. Klik untuk ganti metode.`,
              `${activeMethod.labelEn} scene photo. Click to switch method.`,
            )}
            className="group relative block w-full overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ingub-organik"
          >
            <img
              ref={sceneImgRef}
              src={activeMethod.sceneImage}
              alt={t(activeMethod.sceneAltId, activeMethod.sceneAltEn)}
              width={1152}
              height={864}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-civic group-hover:scale-[1.015] motion-reduce:transform-none motion-reduce:transition-none"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink-primary/45 via-ink-primary/10 to-transparent" />
            <span className="pointer-events-none absolute left-3.5 top-3.5 rounded-tag border border-border bg-surface/95 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wide text-ink-primary shadow-card backdrop-blur-sm tabular-nums">
              {activeMethod.key === 'KOMPOSTER'
                ? t('KOMPOSTER · TERAS RUMAH', 'COMPOSTER · HOME TERRACE')
                : activeMethod.key === 'BIOPORI'
                  ? t('BIOPORI · RESAPAN HALAMAN', 'BIOPORE · YARD ABSORPTION')
                  : t('MAGGOT BSF · BIOKONVERSI', 'BSF MAGGOT · BIOCONVERSION')}
            </span>
            <span className="pointer-events-none absolute right-3.5 top-3.5 rounded-tag border border-border bg-surface/95 px-2.5 py-1 font-mono text-[10px] font-semibold text-ink-primary shadow-card backdrop-blur-sm">
              {t('Klik untuk ganti', 'Click to switch')} ({activeIndex + 1}/3)
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
