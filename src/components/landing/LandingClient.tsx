'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRightLinear, CloseCircleLinear, MenuLinear, TotoriaMark } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';
import { useLandingMotion, type LandingSectionId } from '@/hooks/useLandingMotion';
import { CIVIC_EASE, gsap, prefersMotion, useGSAP } from '@/lib/gsap';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { LandingProblemSection } from './LandingProblemSection';
import {
  LandingRolesAndNetwork,
  type ComplexCoverageItem,
  type FleetScheduleItem,
} from './LandingRolesAndNetwork';
import { LandingSlotSimulator } from './LandingSlotSimulator';
import { LandingWorkflowSection } from './LandingWorkflowSection';

export interface LandingPageData {
  totalHubs: number;
  totalCompartments: number;
  needsPickupCount: number;
  totalHouseholds: number;
  complexes: ComplexCoverageItem[];
  fleets: FleetScheduleItem[];
  sessionRole: 'WARGA' | 'RT' | 'TRUK' | null;
}

const NAV_LINKS: ReadonlyArray<{
  href: Exclude<LandingSectionId, null>;
  id: string;
  en: string;
}> = [
  { href: '#masalah', id: 'Konteks', en: 'Context' },
  { href: '#sistem', id: 'Micro-Hub', en: '4-Slot Hub' },
  { href: '#alur', id: 'Alur', en: 'Workflow' },
  { href: '#wilayah', id: 'Wilayah', en: 'Network' },
];

const INGUB_BARS = [
  { key: 'ORGANIK', color: '#15803D', id: 'Organik', en: 'Organic', pct: 86 },
  { key: 'ANORGANIK', color: '#CA8A04', id: 'Anorganik', en: 'Inorganic', pct: 99 },
  { key: 'B3', color: '#B91C1C', id: 'B3', en: 'Hazardous', pct: 15 },
  { key: 'RESIDU', color: '#475569', id: 'Residu', en: 'Residual', pct: 48 },
] as const;

/**
 * Halaman depan publik Totoria (/).
 * Mengusung desain Technical Civic Utility terang dengan grid master max-w-[1240px]:
 * - Navbar putih arsitektural dengan indikator garis bawah aktif 2px.
 * - Hero Split-Stage 12 kolom dengan panel telemetri 4 slot langsung di atas lipatan.
 * - Bahasa otomatis mengikuti pengaturan browser pengguna tanpa tombol manual publik.
 * - Footer arsitektural 12 kolom dengan pita datum Ingub DKI No. 5/2026.
 */
export function LandingClient({ data }: { data: LandingPageData }) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const wasMenuOpenRef = useRef(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<LandingSectionId>(null);

  useLandingMotion(containerRef, setActiveSection);

  const dashboardHref =
    data.sessionRole === 'RT'
      ? '/rt'
      : data.sessionRole === 'TRUK'
        ? '/truk'
        : data.sessionRole === 'WARGA'
          ? '/warga'
          : null;

  const canAccessSimulator = data.sessionRole === 'RT' || data.sessionRole === 'TRUK';

  const workspaceHref = (role: 'WARGA' | 'RT' | 'TRUK' | 'SIMULATOR', target: string) => {
    if (role === 'SIMULATOR') {
      return canAccessSimulator ? target : `/login?next=${encodeURIComponent(target)}`;
    }
    return data.sessionRole === role ? target : `/login?next=${encodeURIComponent(target)}`;
  };

  useEffect(() => {
    if (!mobileMenuOpen) {
      document.body.style.overflow = '';
      if (wasMenuOpenRef.current) {
        menuToggleRef.current?.focus();
      }
      wasMenuOpenRef.current = false;
      return;
    }

    wasMenuOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(
      'a[href], button:not([disabled])',
    );
    firstFocusable?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  useGSAP(
    () => {
      if (!mobileMenuOpen || !drawerRef.current || !prefersMotion()) return;
      gsap.fromTo(
        drawerRef.current,
        { y: -6, opacity: 0.9 },
        {
          y: 0,
          opacity: 1,
          duration: 0.18,
          ease: CIVIC_EASE,
          force3D: true,
          clearProps: 'transform,opacity',
        },
      );
    },
    { scope: containerRef, dependencies: [mobileMenuOpen] },
  );

  const footerWorkspaces = [
    {
      label: t('Portal Warga', 'Resident App'),
      path: '/warga',
      href: workspaceHref('WARGA', '/warga'),
    },
    {
      label: t('Pengurus RT', 'RT Command'),
      path: '/rt',
      href: workspaceHref('RT', '/rt'),
    },
    {
      label: t('Armada Truk', 'Fleet Dispatch'),
      path: '/truk',
      href: workspaceHref('TRUK', '/truk'),
    },
    {
      label: t('Digital Twin', 'Digital Twin'),
      path: '/simulator',
      href: workspaceHref('SIMULATOR', '/simulator'),
    },
    {
      label: t('Daftar Warga', 'Register'),
      path: '/register',
      href: '/register',
    },
    {
      label: t('Masuk Demo', 'Demo Sign-In'),
      path: '/login',
      href: '/login',
    },
  ];

  return (
    <div
      id="top"
      ref={containerRef}
      className="min-h-screen overflow-x-clip bg-canvas text-ink-primary"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-primary focus:shadow-floating focus:ring-2 focus:ring-ingub-organik"
      >
        {t('Lewati ke konten utama', 'Skip to main content')}
      </a>

      {/* Architectural White Navbar with 2px Active Underline */}
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-10">
          <a
            href="#top"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik lg:justify-self-start"
          >
            <TotoriaMark size={30} decorative />
            <span className="font-heading text-[17px] font-bold tracking-tight text-ink-primary">
              Totoria
            </span>
          </a>

          <nav
            aria-label={t('Navigasi utama', 'Main navigation')}
            className="hidden h-full items-center gap-7 lg:flex lg:justify-self-center"
          >
            {NAV_LINKS.map((item) => {
              const isActive = activeSection === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'location' : undefined}
                  className={cn(
                    'relative inline-flex h-full items-center text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ingub-organik',
                    isActive
                      ? 'font-semibold text-ink-primary after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-ingub-organik'
                      : 'font-medium text-ink-secondary hover:text-ink-primary',
                  )}
                >
                  {t(item.id, item.en)}
                </a>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 lg:flex lg:justify-self-end">
            {dashboardHref ? (
              <>
                <Link
                  href={canAccessSimulator ? '/simulator' : '#sistem'}
                  className="rounded-control px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
                >
                  {canAccessSimulator ? 'Simulator' : t('Coba Slot', 'Try Slots')}
                </Link>
                <Link
                  href={dashboardHref}
                  className={buttonVariants({ size: 'sm', className: 'h-9 px-4 text-sm' })}
                >
                  {t('Dashboard', 'Dashboard')}
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-control px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
                >
                  {t('Masuk', 'Sign in')}
                </Link>
                <Link
                  href="/register"
                  className={buttonVariants({
                    size: 'sm',
                    className: 'h-9 px-4 text-sm',
                  })}
                >
                  {t('Daftar', 'Sign up')}
                </Link>
              </>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center lg:hidden">
            <button
              ref={menuToggleRef}
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="landing-mobile-menu"
              aria-label={
                mobileMenuOpen
                  ? t('Tutup menu navigasi', 'Close navigation menu')
                  : t('Buka menu navigasi', 'Open navigation menu')
              }
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-border-strong bg-surface text-ink-primary transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
            >
              {mobileMenuOpen ? (
                <CloseCircleLinear size={20} aria-hidden="true" />
              ) : (
                <MenuLinear size={20} />
              )}
            </button>
          </div>
        </div>

        {/* Clean Mobile Drawer + Backdrop */}
        {mobileMenuOpen ? (
          <>
            <div
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-x-0 bottom-0 top-16 z-30 bg-ink-primary/20 backdrop-blur-[1px] lg:hidden"
            />
            <div
              ref={drawerRef}
              id="landing-mobile-menu"
              className="relative z-40 border-t border-border bg-surface px-5 pb-6 pt-3 shadow-floating lg:hidden"
            >
              <nav
                aria-label={t('Navigasi seluler', 'Mobile navigation')}
                className="divide-y divide-border"
              >
                {NAV_LINKS.map((item) => {
                  const isActive = activeSection === item.href;
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'flex min-h-[48px] items-center justify-between px-1 text-[15px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik',
                        isActive
                          ? 'font-semibold text-ingub-organik'
                          : 'font-medium text-ink-primary hover:text-ingub-organik',
                      )}
                    >
                      <span>{t(item.id, item.en)}</span>
                      {isActive ? (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-ingub-organik"
                          aria-hidden="true"
                        />
                      ) : null}
                    </a>
                  );
                })}
              </nav>

              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                {dashboardHref ? (
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileMenuOpen(false)}
                    className={buttonVariants({ size: 'mobile', className: 'col-span-2 w-full' })}
                  >
                    {t('Dashboard', 'Dashboard')}
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className={buttonVariants({
                        variant: 'secondary',
                        size: 'mobile',
                        className: 'w-full',
                      })}
                    >
                      {t('Masuk', 'Sign in')}
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className={buttonVariants({ size: 'mobile', className: 'w-full' })}
                    >
                      {t('Daftar', 'Sign up')}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </>
        ) : null}
      </header>

      <main id="main-content">
        {/* Signature Split-Stage Hero: Full Above-the-Fold Value + Docked 4-Slot Hardware Readout */}
        <section className="bg-canvas py-10 sm:py-12 lg:py-14">
          <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-stretch lg:gap-12 lg:px-10">
            {/* Left 6 cols: Thesis, Actions & 3-Column Civic Proof Datum */}
            <div className="flex flex-col justify-between gap-8 lg:col-span-6 lg:py-2">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    className="flex items-center gap-1"
                    aria-label={t('4 kategori warna pemilahan', '4 sorting color categories')}
                  >
                    {INGUB_BARS.map((bar) => (
                      <span
                        key={bar.id}
                        data-hero-swatch
                        className="h-2 w-3.5 rounded-[2px]"
                        style={{ backgroundColor: bar.color }}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-secondary tabular-nums">
                    INGUB DKI NO. 5/2026 &middot; RW 017 KELAPA NIAS
                  </span>
                </div>

                <h1 className="mt-5 text-balance font-heading text-[2.4rem] font-bold leading-[1.02] tracking-[-0.04em] text-ink-primary sm:text-[3.1rem] lg:text-[3.75rem]">
                  {t('Pilah dari rumah.', 'Sort at home.')}
                  <br />
                  <span className="text-ingub-organik">
                    {t('Jemput saat penuh.', 'Dispatch on cue.')}
                  </span>
                </h1>

                <p className="mt-5 max-w-[46ch] text-pretty text-[15px] leading-relaxed text-ink-secondary sm:text-[17px]">
                  {t(
                    '12 Micro-Hub empat slot berjarak ≤ 1,8 mnt jalan kaki tanpa menyeberangi Kali Betik, verifikasi kompos oleh RT, dan rute truk OSRM berbasis sensor.',
                    '12 four-slot Micro-Hubs within a ≤ 1.8 min walk without crossing Kali Betik, RT-verified composting, and sensor-led OSRM truck routing.',
                  )}
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  {dashboardHref ? (
                    <>
                      <Link
                        href={dashboardHref}
                        className={buttonVariants({
                          size: 'mobile',
                          className: 'h-12 w-full px-6 text-[15px] sm:w-auto',
                        })}
                      >
                        {t('Buka Dashboard', 'Open Dashboard')}
                      </Link>
                      <a
                        href="#sistem"
                        className={buttonVariants({
                          variant: 'secondary',
                          size: 'mobile',
                          className: 'h-12 w-full px-6 text-[15px] sm:w-auto',
                        })}
                      >
                        {t('Uji Simulator 4 Slot', 'Try 4-Slot Simulator')}
                      </a>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/register"
                        className={buttonVariants({
                          size: 'mobile',
                          className: 'h-12 w-full px-6 text-[15px] sm:w-auto',
                        })}
                      >
                        {t('Daftar Warga', 'Register Household')}
                      </Link>
                      <Link
                        href="/login"
                        className={buttonVariants({
                          variant: 'secondary',
                          size: 'mobile',
                          className: 'h-12 w-full px-6 text-[15px] sm:w-auto',
                        })}
                      >
                        {t('Masuk Akun Demo', 'Demo Sign-In')}
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Grounded 3-Column Civic Proof Datum */}
              <div className="grid grid-cols-3 gap-4 border-t border-border pt-6 sm:gap-6">
                <div>
                  <div className="font-mono text-xl font-bold tracking-tight text-ink-primary tabular-nums sm:text-2xl">
                    {t('≤ 1,8 mnt', '≤ 1.8 min')}
                  </div>
                  <div className="mt-1 text-xs leading-snug text-ink-secondary">
                    {t('Jalan kaki ke Hub', 'Walk to Micro-Hub')}
                  </div>
                </div>

                <div>
                  <div className="font-mono text-xl font-bold tracking-tight text-ink-primary tabular-nums sm:text-2xl">
                    {data.totalHubs}
                  </div>
                  <div className="mt-1 text-xs leading-snug text-ink-secondary tabular-nums">
                    {data.complexes.length} {t('komplek aktif', 'active complexes')}
                  </div>
                </div>

                <div>
                  <div
                    className={cn(
                      'font-mono text-xl font-bold tracking-tight tabular-nums sm:text-2xl',
                      data.needsPickupCount > 0
                        ? 'text-ingub-anorganik-ink'
                        : 'text-ingub-organik',
                    )}
                  >
                    {data.needsPickupCount}
                  </div>
                  <div className="mt-1 text-xs leading-snug text-ink-secondary tabular-nums">
                    {t('Siap jemput (≥ 80%)', 'Due now (≥ 80%)')}
                  </div>
                </div>
              </div>
            </div>

            {/* Right 6 cols: Signature Hardware-in-Context Stage */}
            <div className="lg:col-span-6">
              <div className="flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card">
                <div className="relative flex-1 bg-canvas">
                  <img
                    src="/images/hero-totoria-cinema.webp"
                    width={1344}
                    height={756}
                    alt={t(
                      'Sudut perumahan modern Kelapa Gading Jakarta dengan unit Micro-Hub Totoria 4 slot',
                      'Modern Kelapa Gading Jakarta residential corner with a 4-slot Totoria Micro-Hub',
                    )}
                    fetchPriority="high"
                    className="aspect-[16/10] h-full w-full object-cover object-[50%_66%] lg:aspect-[16/11]"
                  />
                  <div className="absolute left-3.5 top-3.5 rounded-tag border border-border bg-surface/95 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wide text-ink-primary tabular-nums backdrop-blur-sm">
                    6&deg;09&apos;S 106&deg;54&apos;E &middot; KELAPA NIAS
                  </div>
                </div>

                {/* Docked Live 4-Slot Hardware Telemetry Panel */}
                <div className="border-t border-border bg-surface p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-ink-primary">
                      <span
                        className="h-2 w-2 rounded-full bg-ingub-organik"
                        aria-hidden="true"
                      />
                      H2 &middot; SIMPANG NIAS XI
                    </span>
                    <span className="font-mono text-[11px] font-medium text-ink-secondary">
                      {t('4 SLOT INDEPENDEN', '4 INDEPENDENT SLOTS')}
                    </span>
                  </div>

                  <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {INGUB_BARS.map((bar) => (
                      <button
                        key={bar.id}
                        type="button"
                        onClick={() => {
                          window.dispatchEvent(
                            new CustomEvent('totoria:select-slot', { detail: bar.key }),
                          );
                          document
                            .getElementById('sistem')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="group space-y-1.5 rounded-control p-1.5 text-left transition-colors hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
                      >
                        <div className="flex items-baseline justify-between gap-1 text-[11px]">
                          <span className="truncate font-medium text-ink-secondary group-hover:text-ink-primary">
                            {t(bar.id, bar.en)}
                          </span>
                          <span
                            className={cn(
                              'font-mono font-bold tabular-nums',
                              bar.pct >= 98 ? 'text-ingub-b3' : 'text-ink-primary',
                            )}
                          >
                            {bar.pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                          <div
                            data-hero-meter
                            className="h-full w-full origin-left rounded-full"
                            style={{
                              backgroundColor: bar.color,
                              transform: `scaleX(${bar.pct / 100})`,
                            }}
                          />
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                    <span className="text-ink-secondary">
                      {t(
                        'Satu slot penuh tidak memblokir slot lain.',
                        'One full slot never blocks the other three.',
                      )}
                    </span>
                    <a
                      href="#sistem"
                      className="inline-flex items-center gap-1 font-mono font-semibold text-ingub-organik transition-colors hover:text-ingub-organik-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
                    >
                      {t('Simulasikan', 'Simulate')}
                      <span aria-hidden="true">&rarr;</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <LandingProblemSection />
        <LandingSlotSimulator />
        <LandingWorkflowSection fleets={data.fleets} />
        <LandingRolesAndNetwork
          totalHubs={data.totalHubs}
          totalHouseholds={data.totalHouseholds}
          complexes={data.complexes}
          fleets={data.fleets}
          dashboardHref={dashboardHref}
          sessionRole={data.sessionRole}
        />
      </main>

      {/* Clean Modern Light Footer */}
      <footer className="border-t border-border bg-surface text-ink-primary">
        {/* Subtle 2px 4-segment Ingub accent rule */}
        <div className="grid h-[2px] w-full grid-cols-4" aria-hidden="true">
          <div className="bg-ingub-organik" />
          <div className="bg-ingub-anorganik" />
          <div className="bg-ingub-b3" />
          <div className="bg-ingub-residu" />
        </div>

        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-10">
          {/* Col 1-5: Identity, Summary & Coordinate Pill */}
          <div className="space-y-4 lg:col-span-5">
            <a
              href="#top"
              className="inline-flex items-center gap-2.5 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
            >
              <TotoriaMark size={30} decorative />
              <span className="font-heading text-lg font-bold tracking-tight text-ink-primary">
                Totoria
              </span>
            </a>

            <p className="max-w-[38ch] text-pretty text-sm leading-relaxed text-ink-secondary">
              {t(
                'Pemilahan empat kategori, audit kompos rumah tangga oleh RT, dan rute truk berbasis sensor untuk Komplek Kelapa Gading.',
                'Four-category source sorting, RT-verified home composting, and sensor-led truck routing for Kelapa Gading neighborhoods.',
              )}
            </p>

            <div className="inline-flex flex-wrap items-center gap-2 rounded-tag border border-border bg-canvas px-3 py-1.5 font-mono text-[11px] font-medium text-ink-secondary tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-ingub-organik" aria-hidden="true" />
              <span>6&deg;09&apos;S 106&deg;54&apos;E</span>
              <span className="text-border-strong">&middot;</span>
              <span>RW 017 Kelapa Nias</span>
            </div>
          </div>

          {/* Col 6-8: Explore */}
          <div className="lg:col-span-3">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              {t('Jelajahi', 'Explore')}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { href: '#masalah', id: 'Konteks Masalah', en: 'Neighborhood Context' },
                { href: '#sistem', id: 'Micro-Hub 4 Slot', en: '4-Slot Micro-Hub' },
                { href: '#alur', id: 'Alur 3 Peran', en: '3-Role Workflow' },
                { href: '#wilayah', id: 'Jaringan Wilayah', en: 'Network Coverage' },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="inline-flex min-h-[32px] items-center font-medium text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
                  >
                    {t(link.id, link.en)}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 9-12: Workspaces (clean minimalist 2-col text links) */}
          <div className="lg:col-span-4">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              {t('Ruang Kerja', 'Workspaces')}
            </h2>
            <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {footerWorkspaces.map((item) => (
                <li key={item.path}>
                  <Link
                    href={item.href}
                    className="group inline-flex min-h-[36px] w-full items-center justify-between gap-2 border-b border-border/70 py-1 font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
                  >
                    <span className="truncate">{item.label}</span>
                    <ArrowUpRightLinear
                      size={13}
                      className="shrink-0 text-ink-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ingub-organik"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Datum Strip */}
        <div className="border-t border-border bg-canvas/50">
          <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-3 px-5 py-5 font-mono text-[11px] text-ink-secondary tabular-nums sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span>&copy; 2026 Totoria &middot; Kelapa Gading</span>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                {INGUB_BARS.map((bar) => (
                  <span
                    key={bar.id}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: bar.color }}
                  />
                ))}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span>
                Ingub DKI No. 5/2026 &middot; {data.totalHubs} Hub &middot; OSRM
              </span>
              <a
                href="#top"
                className="font-semibold text-ink-primary transition-colors hover:text-ingub-organik focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
              >
                {t('Ke atas', 'Back to top')} <span aria-hidden="true">&uarr;</span>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
