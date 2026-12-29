'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  CameraBoldDuotone,
  CameraLinear,
  CategoryIcon,
  Home2BoldDuotone,
  Home2Linear,
  InfoCircleLinear,
  QrCodeBoldDuotone,
  QrCodeLinear,
  RefreshLinear,
  TotoriaMark,
  UserBoldDuotone,
  UserLinear,
} from '@/components/icons';
import { CompartmentBars, type CompartmentData } from '@/components/CompartmentBars';
import { WargaDepositTab } from '@/components/warga/WargaDepositTab';
import { WargaHomeTab } from '@/components/warga/WargaHomeTab';
import { WargaHouseholdOnboarding } from '@/components/warga/WargaHouseholdOnboarding';
import { WargaOrganicTab } from '@/components/warga/WargaOrganicTab';
import { WargaProfileTab } from '@/components/warga/WargaProfileTab';
import { WargaTourAutoStart, startWargaTour } from '@/components/warga/WargaTour';
import type { TabKey, WargaPayload } from '@/components/warga/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/lib/i18n';
import {
  formatCategoryLabel,
  formatOrganicMethod,
  formatProofStatus,
  formatResidentStatus,
} from '@/lib/labels';
import { cn } from '@/lib/utils';

const TABS: {
  key: TabKey;
  labelId: string;
  labelEn: string;
  ActiveIcon: typeof Home2BoldDuotone;
  IdleIcon: typeof Home2Linear;
}[] = [
  { key: 'beranda', labelId: 'Beranda', labelEn: 'Home', ActiveIcon: Home2BoldDuotone, IdleIcon: Home2Linear },
  { key: 'setor', labelId: 'Setor QR', labelEn: 'QR Drop-off', ActiveIcon: QrCodeBoldDuotone, IdleIcon: QrCodeLinear },
  { key: 'organik', labelId: 'Organik', labelEn: 'Organic', ActiveIcon: CameraBoldDuotone, IdleIcon: CameraLinear },
  { key: 'profil', labelId: 'Profil', labelEn: 'Profile', ActiveIcon: UserBoldDuotone, IdleIcon: UserLinear },
];

/**
 * Portal mobile-first untuk warga: menampilkan status kepatuhan rumah tangga,
 * peta Micro-Hub terdekat, pencatatan setoran QR, unggah bukti olah organik, serta
 * pengaturan profil dan izin bepergian dengan pembaruan real-time SSE.
 */
export default function WargaPage() {
  const { lang, t } = useLanguage();
  const [tab, setTab] = useState<TabKey>('beranda');
  const [data, setData] = useState<WargaPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sseOnline, setSseOnline] = useState(false);
  const [selectedHubId, setSelectedHubId] = useState('');

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch('/api/warga/me', { cache: 'no-store' });
      const json = (await res.json()) as WargaPayload & { error?: string };
      if (!res.ok) {
        setError(json.error ?? t('Gagal memuat data warga.', 'Failed to load resident data.'));
        return;
      }
      setData(json);
      setSelectedHubId((prev) => prev || json.nearestHub?.id || json.hubs[0]?.id || '');
    } catch {
      setError(t('Gagal terhubung ke server.', 'Unable to reach server.'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const hasHousehold = Boolean(data?.household);

  useEffect(() => {
    if (!hasHousehold) return;
    const es = new EventSource('/api/stream');
    es.onopen = () => setSseOnline(true);
    es.onerror = () => setSseOnline(false);

    es.addEventListener('hub_update', (evt) => {
      try {
        const payload = JSON.parse((evt as MessageEvent).data) as {
          hubId: string;
          category: string;
          compartment: CompartmentData;
          needsPickup?: boolean;
          triggerReasons?: string[];
        };
        setData((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            hubs: prev.hubs.map((hub) => {
              if (hub.id !== payload.hubId) return hub;
              const nextComps = hub.compartments.map((c) =>
                c.category === payload.category ? payload.compartment : c,
              );
              return {
                ...hub,
                compartments: nextComps,
                needsPickup: payload.needsPickup ?? hub.needsPickup,
                triggerReasons: payload.triggerReasons ?? hub.triggerReasons,
              };
            }),
          };
        });
      } catch {
        // Ignore malformed SSE frame
      }
    });

    es.addEventListener('compliance_alert', (evt) => {
      try {
        const payload = JSON.parse((evt as MessageEvent).data) as { type?: string };
        if (
          payload.type === 'ORGANIC_PROOF_REVIEWED' ||
          payload.type === 'COMPLIANCE_CASE_RESOLVED'
        ) {
          void loadData();
        }
      } catch {
        // Ignore malformed alert
      }
    });

    return () => {
      es.close();
      setSseOnline(false);
    };
  }, [hasHousehold, loadData]);

  const nearestHubObj = data?.hubs.find((h) => h.id === data.nearestHub?.id) ?? data?.hubs[0];
  const stateKey = data?.household?.complianceState ?? 'PATUH';
  const complianceInfo = {
    label: formatResidentStatus(stateKey, lang),
    variant: (
      stateKey === 'PATUH'
        ? 'organik'
        : stateKey === 'IZIN_BEPERGIAN'
          ? 'canal'
          : stateKey === 'DENDA_100K' || stateKey === 'DENDA_200K'
            ? 'b3'
            : 'anorganik'
    ) as 'organik' | 'anorganik' | 'b3' | 'canal' | 'neutral',
    desc:
      stateKey === 'PATUH'
        ? t(
            'Terima kasih, rumah Anda sudah aktif memilah dan mengolah sampah organik.',
            'Thank you. Your household is actively sorting and processing organic waste.',
          )
        : stateKey === 'SP1'
          ? t(
              'Belum ada aktivitas organik 7 hari terakhir. Setor organik ke Hub atau kirim foto kompos.',
              'No organic activity in the last 7 days. Drop off organics or send a compost photo.',
            )
          : stateKey === 'REVIEW_RT'
            ? t(
                'Status rumah Anda sedang ditinjau pengurus RT sebelum ada keputusan.',
                'Your status is being reviewed by your RT officer before any decision.',
              )
            : stateKey === 'IZIN_BEPERGIAN'
              ? t(
                  'Peringatan dijeda selama masa izin bepergian Anda aktif.',
                  'Reminders are paused while your travel pause is active.',
                )
              : t(
                  'Silakan hubungi pengurus RT untuk konfirmasi penyelesaian status rumah tangga.',
                  'Please contact your RT officer to resolve your household compliance status.',
                ),
  };

  const initials = (data?.user?.name ?? 'WG')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const tabTitles: Record<TabKey, { title: string; sub: string }> = {
    beranda: {
      title: t('Beranda Warga', 'Resident Home'),
      sub: t(
        'Pantau status rumah dan isi 4 slot Micro-Hub terdekat.',
        'Check your status and live capacity at the nearest Micro-Hub.',
      ),
    },
    setor: {
      title: t('Setor Sampah', 'Waste Drop-off'),
      sub: t(
        'Catat setoran ke slot warna yang masih tersedia.',
        'Record a drop-off into any open color slot.',
      ),
    },
    organik: {
      title: t('Bukti Organik', 'Organic Proof'),
      sub: t(
        'Kirim foto kompos, biopori, atau maggot langsung dari rumah.',
        'Send live compost, biopore, or maggot photos from home.',
      ),
    },
    profil: {
      title: t('Profil & Pengaturan', 'Profile & Settings'),
      sub: t(
        'Atur bahasa, lihat data KK, dan ajukan izin bepergian.',
        'Change language, view household details, and pause reminders while traveling.',
      ),
    },
  };

  if (!loading && data && !data.household) {
    return <WargaHouseholdOnboarding user={data.user} onCompleted={loadData} />;
  }

  return (
    <div className="min-h-screen bg-canvas pb-28 md:pb-8">
      {/* Desktop Left Sidebar (>= md) */}
      <aside
        aria-label={t('Sidebar navigasi warga', 'Resident navigation sidebar')}
        className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface md:flex"
      >
        <div className="flex h-16 items-center gap-3 border-b border-border px-5">
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="Totoria">
            <TotoriaMark size={36} decorative />
            <div className="min-w-0">
              <div className="truncate font-heading text-lg font-bold leading-none tracking-tight text-ink-primary">
                Totoria
              </div>
              <div className="mt-1 truncate text-[11px] text-ink-secondary">
                {data?.household
                  ? `RT ${data.household.rt}/RW ${data.household.rw} · ${
                      data.household.canalSide === 'utara'
                        ? t('Utara', 'North')
                        : t('Selatan', 'South')
                    }`
                  : t('Pilah mudah, lingkungan bersih', 'Sort simply, live cleaner')}
              </div>
            </div>
          </Link>
        </div>

        <nav
          id="tour-nav"
          className="flex-1 space-y-1 px-3 py-5"
          aria-label={t('Menu utama warga', 'Resident main menu')}
        >
          <div className="px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
            {t('Menu Utama', 'Menu')}
          </div>
          {TABS.filter((item) => item.key !== 'profil').map((item) => {
            const active = tab === item.key;
            const Icon = active ? item.ActiveIcon : item.IdleIcon;
            return (
              <button
                key={item.key}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setTab(item.key)}
                className={cn(
                  'flex h-10 w-full items-center gap-2.5 rounded-control px-3 text-left text-sm font-medium transition-colors',
                  active
                    ? 'bg-ingub-organik-tint font-semibold text-ingub-organik'
                    : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary',
                )}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{t(item.labelId, item.labelEn)}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom-pinned Settings & Profile block */}
        <div className="space-y-2.5 border-t border-border bg-canvas/60 p-3">
          <div className="flex items-center gap-1.5 px-1 text-[11px] text-ink-muted">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                sseOnline ? 'bg-ingub-organik' : 'bg-ink-muted/60',
              )}
            />
            <span>{sseOnline ? t('Terhubung', 'Online') : t('Menyinkronkan', 'Syncing')}</span>
          </div>

          <button
            type="button"
            aria-current={tab === 'profil' ? 'page' : undefined}
            onClick={() => setTab('profil')}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-control border p-2.5 text-left transition-colors',
              tab === 'profil'
                ? 'border-ink-primary bg-surface shadow-card'
                : 'border-border bg-surface hover:border-border-strong',
            )}
          >
            {data?.user?.avatarUrl ? (
              <img
                src={data.user.avatarUrl}
                alt={data.user.name}
                loading="lazy"
                className="h-9 w-9 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink-primary font-mono text-xs font-bold text-white">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-ink-primary">
                {data?.user?.name ?? t('Akun Warga', 'Resident')}
              </div>
              <div className="truncate text-[11px] text-ink-muted">
                {t('Profil & Pengaturan', 'Profile & Settings')}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Header (< md) */}
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-sm md:hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="Totoria">
            <TotoriaMark size={34} decorative />
            <div className="min-w-0">
              <div className="truncate font-heading text-[15px] font-bold leading-tight text-ink-primary">
                Totoria
              </div>
              <div className="truncate text-[11px] text-ink-secondary">
                {data?.household
                  ? `RT ${data.household.rt} / RW ${data.household.rw} · ${
                      data.household.canalSide === 'utara'
                        ? t('Utara', 'North')
                        : t('Selatan', 'South')
                    }`
                  : t('Pilah mudah, lingkungan bersih', 'Sort simply, live cleaner')}
              </div>
            </div>
          </Link>

          <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                sseOnline ? 'bg-ingub-organik' : 'bg-ink-muted/60',
              )}
            />
            <span>{sseOnline ? t('Online', 'Online') : t('Sync', 'Sync')}</span>
          </span>
        </div>
      </header>

      {/* Desktop Title Strip */}
      <div className="hidden border-b border-border bg-surface px-6 py-4 md:block md:pl-[280px]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="truncate font-heading text-xl font-bold tracking-tight text-ink-primary">
              {tabTitles[tab].title}
            </h1>
            <p className="truncate text-xs text-ink-secondary">{tabTitles[tab].sub}</p>
          </div>
          {tab === 'beranda' ? (
            <div className="flex shrink-0 items-center gap-2">
              <Button type="button" size="sm" onClick={() => setTab('setor')}>
                <QrCodeLinear size={15} aria-hidden="true" />
                <span>{t('Setor ke Hub', 'Drop off')}</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setTab('organik')}
              >
                <CameraLinear size={15} aria-hidden="true" />
                <span>{t('Bukti Organik', 'Organic Proof')}</span>
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <main id="main-content" className="w-full px-4 pb-12 pt-4 md:py-6 md:pl-[280px] md:pr-6">
        <div className="space-y-5">
          {loading ? (
            <div className="space-y-3" aria-label={t('Memuat data warga', 'Loading resident data')}>
              <div className="h-24 animate-pulse rounded-card border border-border bg-surface" />
              <div className="h-64 animate-pulse rounded-card border border-border bg-surface" />
              <div className="h-14 animate-pulse rounded-card border border-border bg-surface" />
            </div>
          ) : error ? (
            <Card>
              <CardContent className="space-y-3 pt-4">
                <div className="flex items-start gap-2 text-sm text-ingub-b3">
                  <InfoCircleLinear size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
                <Button variant="secondary" onClick={() => void loadData()}>
                  <RefreshLinear size={16} aria-hidden="true" />
                  <span>{t('Muat Ulang', 'Reload')}</span>
                </Button>
              </CardContent>
            </Card>
          ) : data ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
              <div className="space-y-4 lg:col-span-7">
                {tab === 'beranda' ? (
                  <WargaHomeTab
                    data={data}
                    nearestHubObj={nearestHubObj}
                    selectedHubId={selectedHubId}
                    onSelectHub={setSelectedHubId}
                    onDropoffAtHub={(id) => {
                      setSelectedHubId(id);
                      setTab('setor');
                    }}
                    complianceInfo={complianceInfo}
                    onChangeTab={setTab}
                  />
                ) : null}

                {tab === 'setor' ? (
                  <WargaDepositTab
                    data={data}
                    selectedHubId={selectedHubId}
                    onSelectHubId={setSelectedHubId}
                    onReload={loadData}
                  />
                ) : null}

                {tab === 'organik' ? (
                  <WargaOrganicTab data={data} onReload={loadData} />
                ) : null}

                {tab === 'profil' ? (
                  <WargaProfileTab
                    data={data}
                    complianceInfo={complianceInfo}
                    onReload={loadData}
                    onStartTour={() => {
                      setTab('beranda');
                      setTimeout(() => startWargaTour(lang), 250);
                    }}
                  />
                ) : null}
              </div>

              {/* Persistent Desktop Context Rail (>= lg) */}
              <aside className="hidden space-y-4 lg:sticky lg:top-28 lg:col-span-5 lg:block">
                {tab !== 'beranda' ? (
                  <>
                    <Card>
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between gap-2">
                          <CardTitle className="text-sm">
                            {t('Status Kepatuhan', 'Compliance Status')}
                          </CardTitle>
                          <Badge variant={complianceInfo.variant}>{complianceInfo.label}</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2 text-xs">
                        <div className="font-heading text-base font-bold text-ink-primary">
                          {data.user.name}
                        </div>
                        {data.household ? (
                          <div className="font-mono text-[11px] tabular-nums text-ink-secondary">
                            KK {data.household.kkNumber} · RT {data.household.rt}/RW {data.household.rw}
                          </div>
                        ) : null}
                        <p className="leading-relaxed text-ink-secondary">{complianceInfo.desc}</p>
                      </CardContent>
                    </Card>

                    {nearestHubObj ? (
                      <Card>
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <CardTitle className="text-sm">
                                {nearestHubObj.id} · {t('Hub Terdekat', 'Nearest Hub')}
                              </CardTitle>
                              <CardDescription className="text-xs">
                                {nearestHubObj.name}
                              </CardDescription>
                            </div>
                            <Badge variant={nearestHubObj.needsPickup ? 'b3' : 'organik'}>
                              {nearestHubObj.needsPickup
                                ? t('Truk', 'Pickup')
                                : t('Siap Setor', 'Open')}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <CompartmentBars compartments={nearestHubObj.compartments} compact />
                          <div className="flex items-center justify-between border-t border-border pt-2 font-mono text-[11px] tabular-nums text-ink-secondary">
                            <span>
                              {data.nearestHub?.walkDistanceM ?? '-'} m {t('jalan kaki', 'walk')}
                            </span>
                            <span className="font-semibold text-ingub-organik">
                              {data.nearestHub?.walkTimeMin ?? '-'} {t('mnt', 'min')}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    ) : null}
                  </>
                ) : null}

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{t('Setoran Terbaru', 'Recent Drop-offs')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {data.recentDeposits.length === 0 ? (
                      <p className="text-xs text-ink-muted">
                        {t('Belum ada setoran tercatat.', 'No drop-offs recorded yet.')}
                      </p>
                    ) : (
                      <div className="divide-y divide-border">
                        {data.recentDeposits.slice(0, 4).map((dep) => (
                          <div
                            key={dep.id}
                            className="flex items-center justify-between py-2 text-xs"
                          >
                            <span className="flex items-center gap-1.5 font-medium text-ink-primary">
                              <CategoryIcon category={dep.category} size={14} />
                              <span>
                                {dep.hubId} · {formatCategoryLabel(dep.category, lang)}
                              </span>
                            </span>
                            <span className="font-mono font-semibold tabular-nums text-ink-primary">
                              {dep.weightGram} g
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {tab === 'beranda' ? (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">
                        {t('Riwayat Bukti Organik', 'Organic Proof History')}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {data.recentOrganicProofs.length === 0 ? (
                        <p className="text-xs text-ink-muted">
                          {t(
                            'Belum ada foto bukti organik yang dikirim.',
                            'No organic proof photos submitted yet.',
                          )}
                        </p>
                      ) : (
                        <div className="divide-y divide-border">
                          {data.recentOrganicProofs.slice(0, 3).map((proof) => (
                            <div
                              key={proof.id}
                              className="flex items-center justify-between gap-2 py-2 text-xs"
                            >
                              <span className="font-medium text-ink-primary">
                                {formatOrganicMethod(proof.method, lang)}
                              </span>
                              <Badge
                                variant={
                                  proof.rtStatus === 'APPROVED'
                                    ? 'organik'
                                    : proof.rtStatus === 'REJECTED'
                                      ? 'b3'
                                      : 'anorganik'
                                }
                              >
                                {formatProofStatus(proof.rtStatus, lang)}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ) : null}
              </aside>
            </div>
          ) : null}
        </div>
      </main>

      {/* Auto-start driver.js tour once for first-time residents */}
      <WargaTourAutoStart ready={!loading && hasHousehold && tab === 'beranda'} lang={lang} />

      {/* Fixed Bottom Navigation (< 768px, exactly 4 tabs, min 64px height + safe area) */}
      <nav
        aria-label={t('Navigasi Bawah Warga', 'Resident Bottom Navigation')}
        className="fixed inset-x-0 bottom-0 z-30 h-auto min-h-16 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="mx-auto grid min-h-16 max-w-md grid-cols-4 px-1">
          {TABS.map((item) => {
            const active = tab === item.key;
            const Icon = active ? item.ActiveIcon : item.IdleIcon;
            return (
              <button
                key={item.key}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setTab(item.key)}
                className={cn(
                  'flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-control text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik',
                  active ? 'text-ingub-organik' : 'text-ink-muted',
                )}
              >
                <Icon size={20} aria-hidden="true" />
                <span>{t(item.labelId, item.labelEn)}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
