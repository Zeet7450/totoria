'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { CompartmentBars } from '@/components/CompartmentBars';
import { CameraLinear, InfoCircleLinear, MapPointLinear, QrCodeLinear } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { estimateWalkMinutes, manhattanDistanceM } from '@/lib/geo';
import { useLanguage } from '@/lib/i18n';
import type { HubItem, TabKey, WargaPayload } from './types';

const WargaNearbyMap = dynamic(
  () => import('./WargaNearbyMap').then((mod) => mod.WargaNearbyMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[280px] w-full items-center justify-center rounded-control border border-border bg-subtle sm:h-[320px]">
        <span className="font-mono text-xs text-ink-muted">Memuat peta sekitar...</span>
      </div>
    ),
  },
);

interface ComplianceMeta {
  label: string;
  variant: 'organik' | 'anorganik' | 'b3' | 'canal' | 'neutral';
  desc: string;
}

interface WargaHomeTabProps {
  data: WargaPayload;
  nearestHubObj?: HubItem;
  selectedHubId?: string;
  onSelectHub?: (hubId: string) => void;
  onDropoffAtHub?: (hubId: string) => void;
  complianceInfo: ComplianceMeta;
  onChangeTab: (tab: TabKey) => void;
  onReload: () => Promise<void>;
}

export function WargaHomeTab({
  data,
  nearestHubObj,
  selectedHubId,
  onSelectHub,
  onDropoffAtHub,
  complianceInfo,
  onChangeTab,
  onReload,
}: WargaHomeTabProps) {
  const { t } = useLanguage();
  const [gpsPos, setGpsPos] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsNote, setGpsNote] = useState<string | null>(null);

  const activeOrigin = useMemo(
    () =>
      gpsPos ??
      (data.household
        ? { lat: data.household.lat, lng: data.household.lng }
        : { lat: -6.15261, lng: 106.91085 }),
    [gpsPos, data.household],
  );

  const activeHubId = selectedHubId || nearestHubObj?.id || data.hubs[0]?.id || '';
  const activeHub = useMemo(
    () => data.hubs.find((h) => h.id === activeHubId) ?? nearestHubObj ?? data.hubs[0],
    [data.hubs, activeHubId, nearestHubObj],
  );

  const activeWalk = useMemo(() => {
    if (!activeHub) return null;
    const distM = manhattanDistanceM(activeOrigin, activeHub);
    return { distM, min: estimateWalkMinutes(distM) };
  }, [activeOrigin, activeHub]);

  function handleRequestGps() {
    setGpsNote(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsNote(t('Browser tidak mendukung GPS.', 'GPS is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsNote(null);
      },
      () => {
        setGpsNote(
          t(
            'Izin GPS ditolak. Peta tetap menggunakan titik rumah terdaftar.',
            'GPS denied. Map stays centered on your registered home.',
          ),
        );
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  // Inline household onboarding for new Google OAuth residents without a household record
  const [kkNumber, setKkNumber] = useState('');
  const [address, setAddress] = useState('');
  const [rt, setRt] = useState('012');
  const [rw, setRw] = useState('017');
  const [savingHh, setSavingHh] = useState(false);
  const [hhError, setHhError] = useState<string | null>(null);

  async function handleCompleteHousehold(e: React.FormEvent) {
    e.preventDefault();
    setHhError(null);
    setSavingHh(true);
    try {
      const res = await fetch('/api/warga/household', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kkNumber,
          address,
          rt,
          rw,
          lat: -6.15261,
          lng: 106.91085,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setHhError(json.error ?? t('Gagal menyimpan data rumah.', 'Failed to save home details.'));
        return;
      }
      await onReload();
    } catch {
      setHhError(t('Gagal terhubung ke server.', 'Unable to reach server.'));
    } finally {
      setSavingHh(false);
    }
  }

  return (
    <div className="space-y-4">
      {!data.household ? (
        <Card className="border-canal-border bg-canal-tint/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              {t('Lengkapi Data Rumah Anda', 'Complete Your Home Profile')}
            </CardTitle>
            <CardDescription>
              {t(
                'Nama dan email Google Anda sudah terisi otomatis. Lengkapi data rumah di bawah ini.',
                'Your Google name and email are pre-filled. Complete your home details below.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-3 rounded-control border border-border bg-surface px-3 py-2 text-xs">
              <div className="font-semibold text-ink-primary">{data.user.name}</div>
              <div className="font-mono text-[11px] text-ink-muted">{data.user.email}</div>
            </div>
            <form onSubmit={handleCompleteHousehold} className="space-y-3">
              {hhError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-control border border-ingub-b3-border bg-ingub-b3-tint p-2.5 text-xs text-ingub-b3"
                >
                  <InfoCircleLinear size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{hhError}</span>
                </div>
              ) : null}
              <div className="space-y-1">
                <Label htmlFor="onb-kk">{t('Nomor Kartu Keluarga (KK)', 'Family Card (KK)')}</Label>
                <Input
                  id="onb-kk"
                  required
                  inputMode="numeric"
                  className="font-mono tabular-nums"
                  placeholder="3172060101900009"
                  value={kkNumber}
                  onChange={(e) => setKkNumber(e.target.value.replace(/\D/g, ''))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="onb-addr">{t('Alamat Lengkap', 'Full Address')}</Label>
                <Input
                  id="onb-addr"
                  required
                  placeholder={t('Contoh: Jl. Mawar Blok B No. 8', 'Example: Jl. Mawar Block B No. 8')}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label htmlFor="onb-rt">RT</Label>
                  <Input
                    id="onb-rt"
                    required
                    inputMode="numeric"
                    maxLength={3}
                    className="font-mono tabular-nums"
                    value={rt}
                    onChange={(e) => setRt(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="onb-rw">RW</Label>
                  <Input
                    id="onb-rw"
                    required
                    inputMode="numeric"
                    maxLength={3}
                    className="font-mono tabular-nums"
                    value={rw}
                    onChange={(e) => setRw(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              </div>
              <Button type="submit" size="mobile" className="w-full" disabled={savingHh}>
                {savingHh
                  ? t('Menyimpan...', 'Saving...')
                  : t('Simpan Data Rumah', 'Save Home Details')}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card id="tour-compliance">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm text-ink-secondary">
              {t('Status Rumah', 'Household Status')}
            </CardTitle>
            <Badge variant={complianceInfo.variant}>{complianceInfo.label}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="font-heading text-base font-bold text-ink-primary">
            {data.user.name}
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">{complianceInfo.desc}</p>
        </CardContent>
      </Card>

      {data.hubs.length > 0 && activeHub ? (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm">
                  {t('Peta Micro-Hub Sekitar Anda', 'Nearby Micro-Hub Map')}
                </CardTitle>
                <CardDescription>
                  {t(
                    'Ketuk pin Hub di peta untuk melihat isi slot dan rute jalan kaki.',
                    'Tap any Hub pin to check slot capacity and walking route.',
                  )}
                </CardDescription>
              </div>
              <Badge variant="canal" className="font-mono tabular-nums">
                {activeHub.id} · {activeWalk?.distM ?? '-'} m
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <WargaNearbyMap
              origin={activeOrigin}
              hubs={data.hubs}
              selectedHubId={activeHub.id}
              onSelectHub={(id) => onSelectHub?.(id)}
              onRequestGps={handleRequestGps}
              gpsActive={Boolean(gpsPos)}
            />
            {gpsNote ? (
              <p className="text-[11px] text-ink-muted">{gpsNote}</p>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-canvas px-3 py-2 text-xs">
              <div className="min-w-0">
                <div className="truncate font-semibold text-ink-primary">
                  {activeHub.id} · {activeHub.name}
                </div>
                <div className="font-mono text-[11px] tabular-nums text-ink-muted">
                  {activeWalk ? `${activeWalk.distM} m · ~${activeWalk.min} ${t('mnt jalan kaki', 'min walk')}` : '-'}
                  {activeHub.complexName ? ` · ${activeHub.complexName}` : ''}
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => (onDropoffAtHub ? onDropoffAtHub(activeHub.id) : onChangeTab('setor'))}
              >
                <QrCodeLinear size={14} aria-hidden="true" />
                <span>{t(`Setor ke ${activeHub.id}`, `Drop off at ${activeHub.id}`)}</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {nearestHubObj ? (
        <Card id="tour-nearest-hub" className="overflow-hidden">
          <div className="grid grid-cols-1 sm:grid-cols-12">
            <div className="flex items-center justify-center border-b border-border bg-canvas p-3 sm:col-span-5 sm:border-b-0 sm:border-r">
              <img
                src="/images/microhub-4slot.webp"
                alt={t(
                  'Unit Micro-Hub 4 slot berwarna sesuai Ingub DKI No. 5/2026',
                  '4-slot color-coded Micro-Hub unit compliant with DKI Jakarta Ingub No. 5/2026',
                )}
                width={842}
                height={527}
                loading="lazy"
                className="max-h-36 w-auto object-contain"
              />
            </div>
            <div className="space-y-2 p-4 sm:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="canal">
                  <MapPointLinear size={13} aria-hidden="true" />
                  <span>{nearestHubObj.id}</span>
                </Badge>
                {nearestHubObj.needsPickup ? (
                  <Badge variant="b3">{t('Menunggu Truk', 'Pickup Queued')}</Badge>
                ) : (
                  <Badge variant="organik">{t('Siap Setor', 'Open')}</Badge>
                )}
              </div>
              <div>
                <div className="text-xs text-ink-muted">
                  {t('Micro-Hub Terdekat', 'Nearest Micro-Hub')}
                </div>
                <div className="font-heading text-[15px] font-semibold text-ink-primary">
                  {nearestHubObj.name}
                </div>
              </div>
              <div className="flex flex-wrap gap-3 border-t border-border pt-2 font-mono text-xs tabular-nums">
                <span>
                  <strong className="text-ink-primary">
                    {data.nearestHub?.walkDistanceM ?? '-'} m
                  </strong>{' '}
                  <span className="text-ink-muted">{t('jalan kaki', 'walk')}</span>
                </span>
                <span>
                  <strong className="text-ingub-organik">
                    {data.nearestHub?.walkTimeMin ?? '-'} {t('mnt', 'min')}
                  </strong>
                </span>
                <span className="text-canal">
                  {nearestHubObj.canalSide === 'utara'
                    ? t('Zona Utara', 'North Zone')
                    : t('Zona Selatan', 'South Zone')}
                </span>
              </div>
            </div>
          </div>
          <div className="border-t border-border p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                {t('Isi 4 Slot Saat Ini', 'Current 4-Slot Capacity')}
              </h3>
              <span className="text-[11px] text-ink-muted">
                {t('Diperbarui langsung', 'Live updates')}
              </span>
            </div>
            <CompartmentBars compartments={nearestHubObj.compartments} />
          </div>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-6 text-center text-xs text-ink-muted">
            {t(
              'Belum ada Micro-Hub aktif di area Anda.',
              'No active Micro-Hub found in your area.',
            )}
          </CardContent>
        </Card>
      )}

      <div id="tour-quick-actions" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Button
          type="button"
          size="mobile"
          className="w-full"
          onClick={() => onChangeTab('setor')}
        >
          <QrCodeLinear size={18} aria-hidden="true" />
          <span>{t('Setor ke Hub', 'Drop off at Hub')}</span>
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="mobile"
          className="w-full"
          onClick={() => onChangeTab('organik')}
        >
          <CameraLinear size={18} aria-hidden="true" />
          <span>{t('Kirim Foto Kompos', 'Send Compost Photo')}</span>
        </Button>
      </div>
    </div>
  );
}
