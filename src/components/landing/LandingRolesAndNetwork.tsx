'use client';

import Link from 'next/link';
import { useRef, useState, type KeyboardEvent } from 'react';
import {
  CpuBoltBoldDuotone,
  DeliveryBoldDuotone,
  Home2BoldDuotone,
  ShieldCheckBoldDuotone,
} from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';
import { gsap, prefersMotion, useGSAP } from '@/lib/gsap';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface ComplexCoverageItem {
  name: string;
  hubCount: number;
  isPilot: boolean;
}

export interface FleetScheduleItem {
  id: string;
  shortName: string;
  color: string;
  scheduleWindow: string;
  totalHubCount: number;
  dueHubCount: number;
  previewStops: Array<{
    id: string;
    maxFillPercent: number;
  }>;
}

interface LandingRolesAndNetworkProps {
  totalHubs: number;
  totalHouseholds: number;
  complexes: ComplexCoverageItem[];
  fleets: FleetScheduleItem[];
  dashboardHref: string | null;
  sessionRole: 'WARGA' | 'RT' | 'TRUK' | null;
}

type WorkspaceKey = 'warga' | 'rt' | 'truk' | 'simulator';

/**
 * Menampilkan buku besar jaringan wilayah Kelapa Gading (#wilayah),
 * pratinjau 4 ruang kerja interaktif dalam light mode penuh,
 * serta pita tindakan penutup yang terfokus.
 */
export function LandingRolesAndNetwork({
  totalHubs,
  totalHouseholds,
  complexes,
  fleets,
  sessionRole,
}: LandingRolesAndNetworkProps) {
  const { t } = useLanguage();
  const [activeKey, setActiveKey] = useState<WorkspaceKey>('warga');
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const previewCardRef = useRef<HTMLDivElement | null>(null);
  const workspaceTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const { contextSafe } = useGSAP({ scope: sectionRef });

  const animatePreviewSettle = contextSafe(() => {
    if (!prefersMotion() || !previewCardRef.current) return;
    gsap.fromTo(
      previewCardRef.current,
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

  const pilotComplex = complexes.find((c) => c.isPilot);
  const expansionComplexes = complexes.filter((c) => !c.isPilot);

  const workspaces = [
    {
      key: 'warga' as const,
      path: '/warga',
      icon: Home2BoldDuotone,
      accentHex: '#15803D',
      title: t('Warga', 'Resident'),
      summary: t('Setor QR, cek slot, unggah foto kompos.', 'QR drop-off, slot check, compost photo.'),
      spec: t(`${totalHubs} Hub · 4 Slot Independen`, `${totalHubs} Hubs · 4 Independent Slots`),
      cta: t('Buka Aplikasi Warga', 'Open Resident App'),
      image: '/images/resident-scan-hub.webp',
      imageWidth: 1152,
      imageHeight: 864,
      imageAlt: t(
        'Warga memindai QR di unit Micro-Hub Totoria pada pagi hari',
        'Resident scanning QR at a Totoria Micro-Hub in morning daylight',
      ),
      isSimulator: false,
    },
    {
      key: 'rt' as const,
      path: '/rt',
      icon: ShieldCheckBoldDuotone,
      accentHex: '#0369A1',
      title: t('Pengurus RT', 'RT Lead'),
      summary: t('Peta live seluruh Hub, audit foto, status KK.', 'Live Hub map, photo audit, household status.'),
      spec: t('Audit Foto · Kepatuhan Transparan', 'Photo Audit · Manual Compliance'),
      cta: t('Buka Dashboard RT', 'Open RT Dashboard'),
      image: '/images/rt-command-scene.webp',
      imageWidth: 1152,
      imageHeight: 864,
      imageAlt: t(
        'Tampak atas kawasan perumahan Kelapa Gading dan saluran Kali Betik yang terpantau pengurus RT',
        'Elevated view of Kelapa Gading residential streets and canal monitored by RT leads',
      ),
      isSimulator: false,
    },
    {
      key: 'truk' as const,
      path: '/truk',
      icon: DeliveryBoldDuotone,
      accentHex: '#854D0E',
      title: t('Armada Truk', 'Fleet Crew'),
      summary: t('Antrean jemput OSRM dan reset kapasitas Hub.', 'OSRM pickup queue and instant capacity reset.'),
      spec: t(`${fleets.length} Armada Zona · Rute OSRM`, `${fleets.length} Zone Trucks · OSRM Routing`),
      cta: t('Buka Navigasi Truk', 'Open Fleet View'),
      image: '/images/fleet-garbage-truck.webp',
      imageWidth: 1152,
      imageHeight: 864,
      imageAlt: t(
        'Petugas armada memeriksa tablet rute di samping truk sampah kompaktor di Kelapa Gading',
        'Fleet operator checking a route tablet beside a green-and-white municipal garbage compactor truck in Kelapa Gading',
      ),
      isSimulator: false,
    },
    {
      key: 'simulator' as const,
      path: '/simulator',
      icon: CpuBoltBoldDuotone,
      accentHex: '#0F172A',
      title: t('Digital Twin', 'Digital Twin'),
      summary: t('Uji lonjakan sensor dan gerak 4 truk live.', 'Test sensor spikes and live 4-truck movement.'),
      spec: t('SSE Real-Time · RT & Truk', 'Live SSE Stream · RT & Fleet'),
      cta: t('Buka Simulator', 'Open Simulator'),
      image: '/images/iot-sensor-module.webp',
      imageWidth: 683,
      imageHeight: 584,
      imageAlt: t(
        'Modul sensor ultrasonik aluminium Digital Twin Totoria di latar belakang terang',
        'Totoria brushed-aluminum Digital Twin ultrasonic sensor module on light canvas',
      ),
      isSimulator: true,
    },
  ];

  const active = workspaces.find((w) => w.key === activeKey) ?? workspaces[0];

  const canAccessDirect =
    (sessionRole === 'WARGA' && active.key === 'warga') ||
    (sessionRole === 'RT' && (active.key === 'rt' || active.key === 'simulator')) ||
    (sessionRole === 'TRUK' && (active.key === 'truk' || active.key === 'simulator'));

  const canAccessSimulator = sessionRole === 'RT' || sessionRole === 'TRUK';

  const activeHref = canAccessDirect
    ? active.path
    : `/login?next=${encodeURIComponent(active.path)}`;

  function selectWorkspace(nextKey: WorkspaceKey) {
    if (nextKey === activeKey) return;
    setActiveKey(nextKey);
    animatePreviewSettle();
  }

  function handleWorkspaceKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      nextIndex = (index + 1) % workspaces.length;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + workspaces.length) % workspaces.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = workspaces.length - 1;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      selectWorkspace(workspaces[nextIndex].key);
      workspaceTabRefs.current[nextIndex]?.focus();
    }
  }

  const telemetrySlots = [
    { label: t('Organik', 'Organic'), val: '86%', dotColor: '#15803D' },
    { label: t('Anorganik', 'Inorganic'), val: '99%', dotColor: '#CA8A04' },
    { label: 'Hazardous (B3)', val: '15%', dotColor: '#B91C1C' },
    { label: t('Residu', 'Residual'), val: '48%', dotColor: '#475569' },
  ];

  return (
    <div ref={sectionRef}>
      <section
        id="wilayah"
        className="scroll-mt-20 bg-canvas py-16 sm:py-24"
      >
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
          {/* Part A: Pilot & District Network Ledger (5/7 asymmetric light mode) */}
          <div data-reveal-band="network">
            <div
              data-reveal-item
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
            >
              <div>
                <p className="font-mono text-xs font-semibold tabular-nums tracking-wide text-ingub-organik">
                  {t('Jaringan Wilayah', 'District Network')}
                </p>
                <h2 className="mt-2.5 text-balance font-heading text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-ink-primary sm:text-4xl">
                  {t('Cakupan pilot dan ekspansi Kelapa Gading.', 'Kelapa Gading pilot and expansion coverage.')}
                </h2>
              </div>
              <p className="font-mono text-xs font-semibold tabular-nums text-ink-secondary">
                {totalHubs} Hub · {totalHubs * 4} Slot · {fleets.length} {t('Armada', 'Fleets')}
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Left 5 cols: Pilot RW 017 */}
              <div
                data-reveal-item
                className="flex flex-col rounded-card border border-ingub-organik-border bg-surface p-6 shadow-card lg:col-span-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-lg font-bold tracking-tight text-ink-primary">
                      {t('Pilot RW 017', 'Pilot RW 017')}
                    </h3>
                    <p className="mt-0.5 text-sm text-ink-secondary">
                      {t('Komplek Kelapa Nias I-XIII', 'Kelapa Nias I-XIII Complex')}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-tag bg-ingub-organik px-2 py-1 font-mono text-[11px] font-semibold text-white">
                    Pilot
                  </span>
                </div>

                <dl className="mt-6 divide-y divide-border border-t border-border text-sm">
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-ink-secondary">
                      {t('Micro-Hub Pilot', 'Pilot Micro-Hubs')}
                    </dt>
                    <dd className="font-mono font-semibold tabular-nums text-ink-primary">
                      {pilotComplex ? `${pilotComplex.hubCount} Hub` : '12 Hub'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-ink-secondary">
                      {t('Geometri Peta', 'Map Geometry')}
                    </dt>
                    <dd className="font-mono font-semibold tabular-nums text-ink-primary">
                      {t('27 simpul OSM', '27 OSM nodes')}
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <dt className="text-ink-secondary">
                      {t('Sekat Wilayah', 'District Divider')}
                    </dt>
                    <dd className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <span className="font-mono font-semibold text-ink-primary">
                        Kali Betik
                      </span>
                      <span className="rounded-tag border border-canal-border bg-canal-tint px-2 py-0.5 font-mono text-[10px] font-semibold text-canal">
                        {t('Utara Nias X-XIII · Selatan Nias I-IX', 'North Nias X-XIII · South Nias I-IX')}
                      </span>
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <dt className="text-ink-secondary">
                      {t('Target Jalan Kaki', 'Walking Target')}
                    </dt>
                    <dd className="sm:text-right">
                      <span className="font-mono font-semibold tabular-nums text-ink-primary">
                        {t('≤ 1,8 mnt', '≤ 1.8 min')}
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {t(
                          '90% rumah tanpa menyeberangi kanal',
                          '90% of homes without crossing the canal',
                        )}
                      </span>
                    </dd>
                  </div>
                  {totalHouseholds > 0 ? (
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-ink-secondary">
                        {t('Rumah Terdaftar', 'Registered Households')}
                      </dt>
                      <dd className="font-mono font-semibold tabular-nums text-ink-primary">
                        {totalHouseholds} KK
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </div>

              {/* Right 7 cols: Kelapa Gading expansion complexes ledger */}
              <div
                data-reveal-item
                className="flex flex-col rounded-card border border-border bg-surface p-6 shadow-card lg:col-span-7"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-border">
                  <h3 className="font-heading text-base font-bold tracking-tight text-ink-primary">
                    {t('Komplek Ekspansi Kelapa Gading', 'Kelapa Gading Expansion Complexes')}
                  </h3>
                  <span className="font-mono text-xs font-semibold tabular-nums text-ink-muted">
                    {expansionComplexes.length} {t('komplek', 'complexes')}
                  </span>
                </div>

                {expansionComplexes.length > 0 ? (
                  <div className="mt-1 grid grid-cols-1 sm:grid-cols-2 sm:gap-x-6">
                    {expansionComplexes.map((complex) => (
                      <div
                        key={complex.name}
                        data-network-row
                        className="flex items-center justify-between gap-3 border-b border-border py-3 text-sm"
                      >
                        <span className="min-w-0 truncate font-medium text-ink-primary">
                          {complex.name}
                        </span>
                        <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-ink-secondary">
                          {complex.hubCount} Hub
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-sm text-ink-muted">
                    {t(
                      'Belum ada komplek ekspansi terdaftar.',
                      'No expansion complexes registered yet.',
                    )}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Part B: Interactive 4-Workspace Preview (100% Light Mode) */}
          <div
            data-reveal-band="workspaces"
            className="mt-16 border-t border-border pt-12 sm:mt-20 sm:pt-14"
          >
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
              <div className="flex flex-col gap-5 lg:col-span-5">
                <div data-reveal-item>
                  <p className="font-mono text-xs font-semibold tabular-nums tracking-wide text-ingub-organik">
                    {t('Ruang Kerja', 'Workspaces')}
                  </p>
                  <h2 className="mt-2.5 text-balance font-heading text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-ink-primary sm:text-4xl">
                    {t('Satu sistem untuk seluruh komplek.', 'One system for the whole neighborhood.')}
                  </h2>

                  <div
                    role="tablist"
                    aria-label={t('Pilih ruang kerja Totoria', 'Select Totoria workspace')}
                    className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:flex-col lg:gap-0 lg:divide-y lg:divide-border lg:border-y lg:border-border"
                  >
                    {workspaces.map((item, index) => {
                      const Icon = item.icon;
                      const isSelected = item.key === activeKey;
                      return (
                        <button
                          key={item.key}
                          ref={(el) => {
                            workspaceTabRefs.current[index] = el;
                          }}
                          id={`workspace-tab-${item.key}`}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          aria-controls="workspace-preview-panel"
                          tabIndex={isSelected ? 0 : -1}
                          onClick={() => selectWorkspace(item.key)}
                          onKeyDown={(e) => handleWorkspaceKeyDown(e, index)}
                          className={cn(
                            'group flex min-h-[64px] w-full items-center gap-3 rounded-control border px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ingub-organik lg:rounded-none lg:border-0 lg:py-3.5',
                            isSelected
                              ? 'border-ink-primary/20 bg-surface shadow-card lg:bg-surface lg:shadow-none'
                              : 'border-border bg-subtle/60 hover:bg-surface lg:bg-transparent lg:hover:bg-surface/70',
                          )}
                        >
                          <span
                            className={cn(
                              'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control border transition-colors lg:h-10 lg:w-10',
                              isSelected
                                ? 'border-border-strong bg-surface shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                                : 'border-border bg-canvas text-ink-muted',
                            )}
                            style={isSelected ? { color: item.accentHex } : undefined}
                          >
                            <Icon size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={cn(
                                  'truncate font-heading text-sm font-bold transition-colors lg:text-[15px]',
                                  isSelected
                                    ? 'text-ink-primary'
                                    : 'text-ink-secondary group-hover:text-ink-primary',
                                )}
                              >
                                {item.title}
                              </span>
                              <span
                                className={cn(
                                  'hidden font-mono text-[11px] lg:inline',
                                  isSelected ? 'text-ink-secondary' : 'text-ink-muted',
                                )}
                              >
                                {item.path}
                              </span>
                            </div>
                            <p className="mt-0.5 hidden text-xs leading-relaxed text-ink-secondary lg:block">
                              {item.summary}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="font-mono text-[11px] text-ink-muted">
                  {t(
                    'Akses dan menu menyesuaikan peran akun secara otomatis.',
                    'Navigation and controls adapt automatically to your account role.',
                  )}
                </p>
              </div>

              {/* Right 7 cols: Active light-mode preview card */}
              <div
                id="workspace-preview-panel"
                role="tabpanel"
                aria-labelledby={`workspace-tab-${activeKey}`}
                data-reveal-item
                className="lg:col-span-7"
              >
                <div
                  ref={previewCardRef}
                  className="overflow-hidden rounded-card border border-border bg-surface text-ink-primary shadow-card"
                >
                  {active.isSimulator ? (
                    <div className="flex aspect-[4/3] w-full flex-col justify-between bg-canvas">
                      <div className="flex items-center justify-between gap-3 bg-[#0F172A] px-4 py-2 font-mono text-[11px] font-semibold text-[#FEF08A]">
                        <span>DIGITAL TWIN SIMULATOR · /simulator</span>
                        <span className="text-[#CBD5E1]">GET /api/stream</span>
                      </div>

                      <div className="flex min-h-0 flex-1 items-center justify-center p-4 sm:p-6">
                        <img
                          src={active.image}
                          alt={active.imageAlt}
                          width={active.imageWidth}
                          height={active.imageHeight}
                          loading="lazy"
                          className="max-h-full w-auto max-w-full object-contain"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 px-4 pb-4 sm:grid-cols-4 sm:gap-2.5 sm:px-5 sm:pb-5">
                        {telemetrySlots.map((slot) => (
                          <div
                            key={slot.label}
                            className="rounded-control border border-border bg-surface px-3 py-2"
                          >
                            <div className="flex items-center justify-between gap-1.5 text-[11px] text-ink-secondary">
                              <span className="truncate">{slot.label}</span>
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: slot.dotColor }}
                                aria-hidden="true"
                              />
                            </div>
                            <div className="mt-1 font-mono text-sm font-bold tabular-nums text-ink-primary">
                              {slot.val}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <img
                      src={active.image}
                      alt={active.imageAlt}
                      width={active.imageWidth}
                      height={active.imageHeight}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  )}

                  <div className="flex flex-col gap-4 border-t border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div>
                      <div className="font-heading text-base font-bold text-ink-primary">
                        {active.title}
                      </div>
                      <div className="mt-0.5 font-mono text-xs tabular-nums text-ink-secondary">
                        {active.spec}
                      </div>
                      {sessionRole && !canAccessDirect ? (
                        <p className="mt-1 text-xs text-ink-muted">
                          {t(
                            'Masuk ulang dengan akun peran terkait',
                            'Switch role on sign-in',
                          )}
                        </p>
                      ) : null}
                    </div>

                    <Link
                      href={activeHref}
                      className={buttonVariants({
                        size: 'mobile',
                        className: 'w-full shrink-0 px-5 sm:w-auto',
                      })}
                    >
                      {active.cta}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Part C: Focused Closing CTA */}
      <section
        data-reveal-closing
        className="border-t border-border bg-surface py-16 sm:py-20"
      >
        <div className="mx-auto flex w-full max-w-[1240px] flex-col justify-between gap-6 px-5 sm:px-8 lg:flex-row lg:items-center lg:px-10">
          <div className="space-y-2">
            <h2 className="text-balance font-heading text-2xl font-bold tracking-[-0.03em] text-ink-primary sm:text-3xl">
              {t('Siap coba Totoria secara langsung?', 'Ready to test Totoria live?')}
            </h2>
            <p className="max-w-[56ch] text-pretty text-sm text-ink-secondary sm:text-[15px]">
              {t(
                'Akun demo Warga, RT, dan Armada tersedia 1-klik di halaman masuk untuk mencoba alur setor, audit foto, dan rute jemput.',
                'One-click Resident, RT, and Fleet demo accounts are ready on sign-in to test drop-off, photo audit, and pickup routing.',
              )}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
            <Link
              href="/register"
              className={buttonVariants({ size: 'mobile' })}
            >
              {t('Daftar Warga', 'Register Household')}
            </Link>
            <Link
              href="/login"
              className={buttonVariants({ variant: 'secondary', size: 'mobile' })}
            >
              {t('Masuk Akun Demo', 'Demo Sign-In')}
            </Link>
            <Link
              href={canAccessSimulator ? '/simulator' : '/login?next=%2Fsimulator'}
              className={buttonVariants({ variant: 'ghost', size: 'mobile' })}
            >
              {t('Buka Simulator IoT', 'Open IoT Simulator')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
