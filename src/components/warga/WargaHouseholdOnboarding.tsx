'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { signOut } from 'next-auth/react';
import {
  InfoCircleLinear,
  Logout2Linear,
  MapPointLinear,
  TotoriaMark,
} from '@/components/icons';
import { LanguageToggle } from '@/components/LanguageToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { getCanalSide, pointInKelapaGading, type LatLng } from '@/lib/geo';
import { useLanguage } from '@/lib/i18n';

const RegisterMapPicker = dynamic(() => import('@/components/RegisterMapPicker'), {
  ssr: false,
  loading: () => (
    <div className="flex h-60 w-full items-center justify-center rounded-control border border-border bg-subtle">
      <span className="font-mono text-xs text-ink-muted">Memuat peta lokasi...</span>
    </div>
  ),
});

interface WargaHouseholdOnboardingProps {
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
  onCompleted: () => Promise<void>;
}

const DEFAULT_COORDS: LatLng = { lat: -6.15261, lng: 106.91085 };

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'W';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Halaman onboarding khusus untuk pengguna baru hasil Google OAuth yang belum memiliki
 * data rumah tangga (`Household`). Memisahkan pengisian KK, alamat, RT/RW, dan pin peta
 * Kelapa Gading dari dashboard warga agar pengalaman awal tetap bersih dan terarah.
 */
export function WargaHouseholdOnboarding({
  user,
  onCompleted,
}: WargaHouseholdOnboardingProps) {
  const { t } = useLanguage();
  const [kkNumber, setKkNumber] = useState('');
  const [address, setAddress] = useState('');
  const [rt, setRt] = useState('012');
  const [rw, setRw] = useState('017');
  const [coords, setCoords] = useState<LatLng>(DEFAULT_COORDS);
  const [gpsNote, setGpsNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const insideArea = pointInKelapaGading(coords.lat, coords.lng);
  const canalSide = getCanalSide(coords.lat, coords.lng);

  function handleUseGps() {
    setGpsNote(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsNote(t('Browser tidak mendukung GPS.', 'GPS is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setGpsNote(null);
      },
      () => {
        setGpsNote(
          t(
            'Izin GPS ditolak. Klik langsung pada peta untuk menentukan lokasi rumah.',
            'GPS permission denied. Tap directly on the map to place your home pin.',
          ),
        );
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!insideArea) {
      setError(
        t(
          'Pin lokasi rumah harus berada di dalam wilayah Kecamatan Kelapa Gading.',
          'Your home pin must be located inside Kelapa Gading.',
        ),
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/warga/household', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kkNumber,
          address,
          rt,
          rw,
          lat: coords.lat,
          lng: coords.lng,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? t('Gagal menyimpan data rumah.', 'Failed to save home details.'));
        return;
      }
      await onCompleted();
    } catch {
      setError(t('Gagal terhubung ke server.', 'Unable to reach server.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex min-h-[44px] items-center gap-2.5">
            <TotoriaMark size={34} decorative />
            <span className="font-heading text-lg font-bold tracking-tight text-ink-primary">
              Totoria
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <LanguageToggle />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="min-h-[40px] gap-1.5"
              onClick={() => signOut({ callbackUrl: '/login' })}
            >
              <Logout2Linear size={15} aria-hidden="true" />
              <span>{t('Keluar', 'Sign out')}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:py-10">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ingub-organik">
            {t('Langkah 2 dari 2 · Data Rumah Tangga', 'Step 2 of 2 · Household Profile')}
          </p>
          <h1 className="text-balance font-heading text-2xl font-bold tracking-tight text-ink-primary sm:text-[28px]">
            {t('Lengkapi Data Rumah Tangga', 'Complete Your Household Profile')}
          </h1>
          <p className="text-sm text-ink-secondary">
            {t(
              'Lengkapi nomor KK, alamat, dan titik rumah agar kami dapat menentukan Micro-Hub terdekat Anda.',
              'Enter your family card number, address, and home pin so we can assign your nearest Micro-Hub.',
            )}
          </p>
        </div>

        {/* Verified Google account summary */}
        <Card className="bg-surface">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex min-w-0 items-center gap-3">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-10 w-10 shrink-0 rounded-full border border-border object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ingub-organik-border bg-ingub-organik-tint font-heading text-xs font-bold text-ingub-organik">
                  {getInitials(user.name)}
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-ink-primary">{user.name}</div>
                <div className="truncate font-mono text-xs text-ink-muted">{user.email}</div>
              </div>
            </div>
            <Badge variant="organik">
              {t('Akun Google Terverifikasi', 'Google Account Verified')}
            </Badge>
          </CardContent>
        </Card>

        <Card className="bg-surface">
          <CardContent className="p-5 sm:p-6">
            <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-control border border-ingub-b3-border bg-ingub-b3-tint p-3 text-xs text-ingub-b3"
                  >
                    <InfoCircleLinear size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="onb-kk">
                    {t('Nomor Kartu Keluarga (KK)', 'Family Card (KK)')}
                  </Label>
                  <Input
                    id="onb-kk"
                    required
                    inputMode="numeric"
                    className="h-11 font-mono tabular-nums"
                    placeholder="3172060101900009"
                    value={kkNumber}
                    onChange={(e) => setKkNumber(e.target.value.replace(/\D/g, ''))}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="onb-addr">{t('Alamat Lengkap', 'Full Address')}</Label>
                  <Input
                    id="onb-addr"
                    required
                    minLength={5}
                    className="h-11"
                    placeholder={t(
                      'Jl. Kelapa Nias Blok B No. 8',
                      'Jl. Kelapa Nias Block B No. 8',
                    )}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="onb-rt">RT</Label>
                    <Input
                      id="onb-rt"
                      required
                      inputMode="numeric"
                      maxLength={3}
                      className="h-11 font-mono tabular-nums"
                      value={rt}
                      onChange={(e) => setRt(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="onb-rw">RW</Label>
                    <Input
                      id="onb-rw"
                      required
                      inputMode="numeric"
                      maxLength={3}
                      className="h-11 font-mono tabular-nums"
                      value={rw}
                      onChange={(e) => setRw(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  size="mobile"
                  className="w-full"
                  disabled={saving || !insideArea}
                >
                  {saving
                    ? t('Menyimpan...', 'Saving...')
                    : t('Simpan & Masuk ke Beranda', 'Save & Continue to Home')}
                </Button>
              </div>

              <div className="space-y-2.5 lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-xs font-semibold text-ink-primary">
                    {t('Pilih Titik Lokasi Rumah', 'Pin Your Home Location')}
                  </Label>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="h-9 gap-1.5 text-xs"
                    onClick={handleUseGps}
                  >
                    <MapPointLinear size={14} aria-hidden="true" />
                    <span>{t('Gunakan GPS', 'Use GPS')}</span>
                  </Button>
                </div>

                <RegisterMapPicker value={coords} onChange={setCoords} />

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-subtle/60 px-3 py-2 font-mono text-[11px] tabular-nums">
                  <span className="text-ink-secondary">
                    {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)} ·{' '}
                    {canalSide === 'utara'
                      ? t('Utara Kali Betik', 'North Kali Betik')
                      : t('Selatan Kali Betik', 'South Kali Betik')}
                  </span>
                  <Badge variant={insideArea ? 'organik' : 'b3'}>
                    {insideArea
                      ? t('Area Kelapa Gading', 'Inside Kelapa Gading')
                      : t('Di luar area', 'Outside area')}
                  </Badge>
                </div>

                {gpsNote ? (
                  <p className="text-xs text-ink-secondary">{gpsNote}</p>
                ) : (
                  <p className="text-xs text-ink-muted">
                    {t(
                      'Klik pada peta untuk memindahkan pin hijau ke lokasi rumah Anda.',
                      'Click on the map to move the green pin to your home location.',
                    )}
                  </p>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
