'use client';

import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import {
  ArrowUpRightLinear,
  CpuBoltLinear,
  DeliveryLinear,
  Logout2Linear,
  ShieldCheckLinear,
  TotoriaMark,
} from './icons';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n';

export interface DesktopHeaderProps {
  title: string;
  subtitle: string;
  roleLabel: string;
  activeNav: 'rt' | 'truk' | 'simulator';
  sseConnected: boolean;
  userName?: string | null;
  dark?: boolean;
}

export function DesktopHeader({
  title,
  subtitle,
  roleLabel,
  activeNav,
  sseConnected,
  userName,
  dark = false,
}: DesktopHeaderProps) {
  const { data: session } = useSession();
  const { t } = useLanguage();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const showRtLink = role === 'RT' || (!role && activeNav === 'rt');
  const showTrukLink = role === 'TRUK' || (!role && activeNav === 'truk');
  const initials = (userName ?? roleLabel)
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {/* Desktop Left Sidebar (>= lg) */}
      <aside
        aria-label={t('Sidebar navigasi operasional', 'Operational navigation sidebar')}
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r lg:flex',
          dark
            ? 'border-[#1E293B] bg-[#020617] text-slate-100'
            : 'border-border bg-surface text-ink-primary',
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center gap-3 border-b px-5',
            dark ? 'border-[#1E293B]' : 'border-border',
          )}
        >
          <Link href="/" className="flex min-h-[44px] items-center gap-3" aria-label="Totoria">
            <TotoriaMark size={36} decorative />
            <div className="min-w-0">
              <div
                className={cn(
                  'font-heading text-lg font-bold leading-none tracking-tight',
                  dark ? 'text-white' : 'text-ink-primary',
                )}
              >
                Totoria
              </div>
              <div
                className={cn(
                  'mt-1 truncate text-[11px]',
                  dark ? 'text-slate-400' : 'text-ink-secondary',
                )}
              >
                {t('Pilah mudah, lingkungan bersih', 'Sort simply, live cleaner')}
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5" aria-label={t('Menu utama', 'Main menu')}>
          <div
            className={cn(
              'px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-widest',
              dark ? 'text-slate-400' : 'text-ink-muted',
            )}
          >
            {t('Operasional', 'Operations')}
          </div>

          {showRtLink ? (
            <Link
              href="/rt"
              aria-current={activeNav === 'rt' ? 'page' : undefined}
              className={cn(
                'flex h-10 items-center gap-2.5 rounded-control px-3 text-sm font-medium transition-colors',
                activeNav === 'rt'
                  ? 'bg-ingub-organik-tint font-semibold text-ingub-organik'
                  : dark
                    ? 'text-slate-300 hover:bg-[#1E293B] hover:text-white'
                    : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary',
              )}
            >
              <ShieldCheckLinear size={18} aria-hidden="true" />
              <span>{t('Dashboard RT', 'RT Dashboard')}</span>
            </Link>
          ) : null}

          {showTrukLink ? (
            <Link
              href="/truk"
              aria-current={activeNav === 'truk' ? 'page' : undefined}
              className={cn(
                'flex h-10 items-center gap-2.5 rounded-control px-3 text-sm font-medium transition-colors',
                activeNav === 'truk'
                  ? 'bg-ingub-organik-tint font-semibold text-ingub-organik'
                  : dark
                    ? 'text-slate-300 hover:bg-[#1E293B] hover:text-white'
                    : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary',
              )}
            >
              <DeliveryLinear size={18} aria-hidden="true" />
              <span>{t('Rute Truk', 'Truck Routes')}</span>
            </Link>
          ) : null}

          {showRtLink || showTrukLink || activeNav === 'simulator' ? (
            <Link
              href="/simulator"
              aria-current={activeNav === 'simulator' ? 'page' : undefined}
              className={cn(
                'flex h-10 items-center gap-2.5 rounded-control px-3 text-sm font-medium transition-colors',
                activeNav === 'simulator'
                  ? dark
                    ? 'border border-[#334155] bg-[#1E293B] font-semibold text-[#FACC15]'
                    : 'bg-ink-primary font-semibold text-[#FEF08A]'
                  : dark
                    ? 'text-slate-300 hover:bg-[#1E293B] hover:text-white'
                    : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary',
              )}
            >
              <CpuBoltLinear size={18} aria-hidden="true" />
              <span>{t('Simulator IoT', 'IoT Simulator')}</span>
            </Link>
          ) : null}
        </nav>

        {/* Bottom-pinned settings & account */}
        <div
          className={cn(
            'space-y-3 border-t p-4',
            dark ? 'border-[#1E293B] bg-[#0B1120]' : 'border-border bg-canvas/60',
          )}
        >
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-tag border px-2 py-0.5 font-mono text-[10px] font-semibold',
                sseConnected
                  ? dark
                    ? 'border-emerald-800 bg-emerald-950/60 text-emerald-400'
                    : 'border-ingub-organik-border bg-ingub-organik-tint text-ingub-organik'
                  : dark
                    ? 'border-amber-800 bg-amber-950/60 text-amber-300'
                    : 'border-ingub-anorganik-border bg-ingub-anorganik-tint text-[#854d0e]',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  sseConnected ? 'bg-ingub-organik' : 'bg-ingub-anorganik',
                )}
              />
              {sseConnected ? 'LIVE' : 'SYNC'}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold',
                dark ? 'bg-[#1E293B] text-[#38BDF8] ring-1 ring-[#334155]' : 'bg-ink-primary text-white',
              )}
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div
                className={cn(
                  'truncate text-xs font-semibold',
                  dark ? 'text-slate-100' : 'text-ink-primary',
                )}
              >
                {userName ?? roleLabel}
              </div>
              <Badge
                variant="neutral"
                className={cn(
                  'mt-0.5 px-1.5 py-0 font-mono text-[9px]',
                  dark ? 'border-[#334155] bg-[#1E293B] text-slate-300' : '',
                )}
              >
                {roleLabel}
              </Badge>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            className={cn(
              'w-full justify-center',
              dark ? 'border-[#334155] bg-[#0F172A] text-slate-200 hover:bg-[#1E293B]' : '',
            )}
            onClick={() => signOut({ callbackUrl: '/login' })}
          >
            <Logout2Linear size={14} aria-hidden="true" />
            <span>{t('Keluar', 'Sign Out')}</span>
          </Button>
        </div>
      </aside>

      {/* Mobile Compact Header (< lg) with full nav + language toggle */}
      <header
        className={cn(
          'sticky top-0 z-30 border-b backdrop-blur-sm lg:hidden',
          dark ? 'border-[#1E293B] bg-[#020617]/95 text-slate-100' : 'border-border bg-surface/95',
        )}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-2.5">
          <Link href="/" className="flex min-h-[44px] min-w-0 items-center gap-2.5">
            <TotoriaMark size={32} decorative />
            <div className="min-w-0">
              <div
                className={cn(
                  'truncate font-heading text-sm font-bold',
                  dark ? 'text-white' : 'text-ink-primary',
                )}
              >
                {title}
              </div>
              <div className={cn('truncate text-[10px]', dark ? 'text-slate-400' : 'text-ink-secondary')}>
                {subtitle}
              </div>
            </div>
          </Link>
          <Button
            type="button"
            variant="secondary"
            size="mobile"
            className={cn(
              'shrink-0 px-3 text-xs',
              dark ? 'border-[#334155] bg-[#0F172A] text-slate-200 hover:bg-[#1E293B]' : '',
            )}
            onClick={() => signOut({ callbackUrl: '/login' })}
          >
            <Logout2Linear size={14} aria-hidden="true" />
            <span>{t('Keluar', 'Sign Out')}</span>
          </Button>
        </div>

        <div
          className={cn(
            'flex items-center justify-between gap-2 border-t px-4 py-2',
            dark ? 'border-[#1E293B] bg-[#0B1120]' : 'border-border bg-canvas/80',
          )}
        >
          <nav className="flex items-center gap-1.5" aria-label={t('Navigasi mobile', 'Mobile navigation')}>
            {showRtLink ? (
              <Link
                href="/rt"
                aria-current={activeNav === 'rt' ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-1.5 rounded-control px-3 text-xs font-semibold transition-colors',
                  activeNav === 'rt'
                    ? 'bg-ingub-organik-tint text-ingub-organik'
                    : dark
                      ? 'text-slate-300 hover:bg-[#1E293B]'
                      : 'text-ink-secondary hover:bg-subtle',
                )}
              >
                <ShieldCheckLinear size={15} aria-hidden="true" />
                <span>RT</span>
              </Link>
            ) : null}
            {showTrukLink ? (
              <Link
                href="/truk"
                aria-current={activeNav === 'truk' ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-1.5 rounded-control px-3 text-xs font-semibold transition-colors',
                  activeNav === 'truk'
                    ? 'bg-ingub-organik-tint text-ingub-organik'
                    : dark
                      ? 'text-slate-300 hover:bg-[#1E293B]'
                      : 'text-ink-secondary hover:bg-subtle',
                )}
              >
                <DeliveryLinear size={15} aria-hidden="true" />
                <span>{t('Truk', 'Truck')}</span>
              </Link>
            ) : null}
            {showRtLink || showTrukLink || activeNav === 'simulator' ? (
              <Link
                href="/simulator"
                aria-current={activeNav === 'simulator' ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-1.5 rounded-control px-3 text-xs font-semibold transition-colors',
                  activeNav === 'simulator'
                    ? 'border border-[#334155] bg-[#1E293B] text-[#FACC15]'
                    : dark
                      ? 'text-slate-300 hover:bg-[#1E293B]'
                      : 'text-ink-secondary hover:bg-subtle',
                )}
              >
                <CpuBoltLinear size={15} aria-hidden="true" />
                <span>Simulator</span>
              </Link>
            ) : null}
          </nav>

          <div className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-tag border px-2 py-1 font-mono text-[10px] font-semibold',
                sseConnected
                  ? dark
                    ? 'border-emerald-800 bg-emerald-950/60 text-emerald-400'
                    : 'border-ingub-organik-border bg-ingub-organik-tint text-ingub-organik'
                  : dark
                    ? 'border-amber-800 bg-amber-950/60 text-amber-300'
                    : 'border-ingub-anorganik-border bg-ingub-anorganik-tint text-[#854d0e]',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  sseConnected ? 'bg-ingub-organik' : 'bg-ingub-anorganik',
                )}
              />
              {sseConnected ? 'LIVE' : 'SYNC'}
            </span>
          </div>
        </div>
      </header>

      {/* Desktop Full-Bleed Page Title Strip */}
      <div
        className={cn(
          'hidden border-b px-6 py-4 lg:block lg:pl-[288px] lg:pr-8',
          dark ? 'border-[#1E293B] bg-[#0F172A]' : 'border-border bg-surface',
        )}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1
              className={cn(
                'truncate font-heading text-2xl font-bold tracking-tight',
                dark ? 'text-white' : 'text-ink-primary',
              )}
            >
              {title}
            </h1>
            <p className={cn('truncate text-xs', dark ? 'text-slate-400' : 'text-ink-secondary')}>
              {subtitle}
            </p>
          </div>
          {dark ? (
            <Link
              href={role === 'RT' ? '/rt' : '/truk'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control border border-[#334155] bg-[#1E293B] px-3 py-1.5 font-mono text-xs font-semibold text-[#38BDF8] transition-colors hover:bg-[#334155] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            >
              <span>
                {role === 'RT'
                  ? t('Buka Dashboard RT', 'Open RT Dashboard')
                  : t('Buka Rute Truk', 'Open Truck Routes')}
              </span>
              <ArrowUpRightLinear size={14} className="shrink-0" />
            </Link>
          ) : null}
        </div>
      </div>
    </>
  );
}
