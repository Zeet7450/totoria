'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import {
  CameraLinear,
  CheckCircleBoldDuotone,
  ClockCircleLinear,
  HelpCircleIcon,
  InfoCircleLinear,
  Logout2Linear,
  SuitcaseLinear,
} from '@/components/icons';
import { LanguageToggle } from '@/components/LanguageToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { WargaPayload } from './types';

interface ComplianceMeta {
  label: string;
  variant: 'organik' | 'anorganik' | 'b3' | 'canal' | 'neutral';
  desc: string;
}

interface WargaProfileTabProps {
  data: WargaPayload;
  complianceInfo: ComplianceMeta;
  onReload: () => Promise<void>;
  onStartTour: () => void;
}

export function WargaProfileTab({
  data,
  complianceInfo,
  onReload,
  onStartTour,
}: WargaProfileTabProps) {
  const { t } = useLanguage();

  // Avatar upload state
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Editable profile & RT/RW state (protected by email OTP re-verification)
  const [name, setName] = useState(data.user.name);
  const [address, setAddress] = useState(data.household?.address ?? '');
  const [rt, setRt] = useState(data.household?.rt ?? '');
  const [rw, setRw] = useState(data.household?.rw ?? '');
  const [profileCode, setProfileCode] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [codeInfo, setCodeInfo] = useState<{
    sentVia: 'resend' | 'resend_sandbox' | 'demo';
    deliveredTo?: string;
    demoCode?: string;
    remainingRequests?: number;
  } | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Travel pause state
  const [travelDate, setTravelDate] = useState(
    data.household?.travelUntil ? data.household.travelUntil.slice(0, 10) : '',
  );
  const [travelNote, setTravelNote] = useState(data.household?.travelNote ?? '');
  const [travelLoading, setTravelLoading] = useState(false);
  const [travelMsg, setTravelMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const initials = (data.user.name || 'WG')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAvatarMsg(null);
    setAvatarBusy(true);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const res = await fetch('/api/warga/avatar', { method: 'POST', body: fd });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAvatarMsg({
          ok: false,
          text: json.error ?? t('Gagal mengunggah foto profil.', 'Failed to upload photo.'),
        });
        return;
      }
      setAvatarMsg({
        ok: true,
        text: t('Foto profil berhasil diperbarui.', 'Profile photo updated.'),
      });
      await onReload();
    } catch {
      setAvatarMsg({
        ok: false,
        text: t('Terjadi gangguan jaringan.', 'Network error occurred.'),
      });
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleRemoveAvatar() {
    setAvatarMsg(null);
    setAvatarBusy(true);
    try {
      const res = await fetch('/api/warga/avatar', { method: 'DELETE' });
      if (!res.ok) {
        setAvatarMsg({
          ok: false,
          text: t('Gagal menghapus foto.', 'Failed to remove photo.'),
        });
        return;
      }
      setAvatarMsg({
        ok: true,
        text: t('Foto profil dihapus.', 'Profile photo removed.'),
      });
      await onReload();
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleSendProfileCode() {
    setCodeError(null);
    setCodeInfo(null);
    setProfileMsg(null);
    setSendingCode(true);
    try {
      const res = await fetch('/api/warga/profile/send-code', { method: 'POST' });
      const json = (await res.json()) as {
        error?: string;
        sentVia?: 'resend' | 'resend_sandbox' | 'demo';
        deliveredTo?: string;
        demoCode?: string;
        remainingRequests?: number;
      };
      if (!res.ok) {
        setCodeError(json.error ?? t('Gagal mengirim kode verifikasi.', 'Failed to send code.'));
        return;
      }
      setCodeInfo({
        sentVia: json.sentVia ?? 'demo',
        deliveredTo: json.deliveredTo,
        demoCode: json.demoCode,
        remainingRequests: json.remainingRequests,
      });
    } catch {
      setCodeError(t('Terjadi gangguan jaringan.', 'Network error occurred.'));
    } finally {
      setSendingCode(false);
    }
  }

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    if (profileCode.trim().length !== 6) {
      setProfileMsg({
        ok: false,
        text: t(
          'Masukkan 6 digit kode verifikasi email sebelum menyimpan perubahan.',
          'Enter the 6-digit email verification code before saving changes.',
        ),
      });
      return;
    }

    setProfileSaving(true);
    try {
      const payload: {
        name: string;
        address?: string;
        rt?: string;
        rw?: string;
        verificationCode: string;
      } = { name, verificationCode: profileCode.trim() };
      if (data.household) {
        payload.address = address;
        payload.rt = rt;
        payload.rw = rw;
      }
      const res = await fetch('/api/warga/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setProfileMsg({
          ok: false,
          text: json.error ?? t('Gagal menyimpan perubahan profil.', 'Failed to save changes.'),
        });
        return;
      }
      setProfileCode('');
      setCodeInfo(null);
      setProfileMsg({
        ok: true,
        text: t(
          'Profil dan RT/RW tersimpan serta otomatis tercatat di log pengurus RW/RT.',
          'Profile and RT/RW saved and logged for your RW/RT officer.',
        ),
      });
      await onReload();
    } catch {
      setProfileMsg({
        ok: false,
        text: t('Terjadi gangguan jaringan.', 'Network error occurred.'),
      });
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleTravelSave(clearMode: boolean) {
    setTravelMsg(null);
    setTravelLoading(true);
    try {
      let travelUntil: string | null = null;
      if (!clearMode) {
        if (!travelDate) {
          setTravelMsg({
            ok: false,
            text: t('Pilih tanggal selesai izin terlebih dahulu.', 'Please pick an end date first.'),
          });
          return;
        }
        travelUntil = `${travelDate}T23:59:59+07:00`;
      }

      const res = await fetch('/api/warga/travel-status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          travelUntil,
          note: clearMode ? null : travelNote.trim() || t('Izin ke luar kota', 'Out of town'),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setTravelMsg({
          ok: false,
          text: json.error ?? t('Gagal menyimpan status izin.', 'Failed to update travel pause.'),
        });
        return;
      }

      setTravelMsg({
        ok: true,
        text: clearMode
          ? t('Izin bepergian dimatikan.', 'Travel pause turned off.')
          : t(
              'Izin bepergian aktif. Peringatan dijeda selama Anda pergi.',
              'Travel pause is active. Reminders are paused while you are away.',
            ),
      });
      await onReload();
    } catch {
      setTravelMsg({
        ok: false,
        text: t('Gangguan jaringan saat menyimpan izin.', 'Network error while saving.'),
      });
    } finally {
      setTravelLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Editable Profile Photo + Name/Address/RT/RW */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              {data.user.avatarUrl ? (
                <img
                  src={data.user.avatarUrl}
                  alt={t('Foto profil warga', 'Resident profile photo')}
                  loading="lazy"
                  className="h-16 w-16 shrink-0 rounded-full border border-border object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink-primary font-mono text-lg font-bold text-white">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <CardTitle className="truncate">{data.user.name}</CardTitle>
                <CardDescription className="truncate font-mono text-[11px]">
                  {data.user.email}
                </CardDescription>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="profile-avatar-input"
                    className={cn(
                      'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3 text-xs font-semibold text-ink-primary transition-colors hover:bg-subtle',
                      avatarBusy && 'pointer-events-none opacity-60',
                    )}
                  >
                    <CameraLinear size={14} aria-hidden="true" />
                    <span>{avatarBusy ? t('Menyimpan...', 'Uploading...') : t('Ganti Foto', 'Change Photo')}</span>
                  </label>
                  <input
                    id="profile-avatar-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => void handleAvatarChange(e)}
                  />
                  {data.user.avatarUrl ? (
                    <button
                      type="button"
                      disabled={avatarBusy}
                      onClick={() => void handleRemoveAvatar()}
                      className="h-9 px-2 text-xs font-medium text-ingub-b3 hover:underline disabled:opacity-60"
                    >
                      {t('Hapus', 'Remove')}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
            <Badge variant={complianceInfo.variant}>{complianceInfo.label}</Badge>
          </div>
          {avatarMsg ? (
            <div
              role={avatarMsg.ok ? 'status' : 'alert'}
              className={cn(
                'mt-2 flex items-center gap-1.5 text-xs',
                avatarMsg.ok ? 'text-ingub-organik' : 'text-ingub-b3',
              )}
            >
              {avatarMsg.ok ? (
                <CheckCircleBoldDuotone size={14} aria-hidden="true" />
              ) : (
                <InfoCircleLinear size={14} aria-hidden="true" />
              )}
              <span>{avatarMsg.text}</span>
            </div>
          ) : null}
        </CardHeader>

        <CardContent>
          <form onSubmit={handleProfileSave} className="space-y-3 border-t border-border pt-4">
            <div className="space-y-1.5">
              <Label htmlFor="prof-name">{t('Nama Lengkap', 'Full Name')}</Label>
              <Input
                id="prof-name"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            {data.household ? (
              <>
                <div className="flex items-center justify-between rounded-control bg-canvas px-3 py-2 text-xs">
                  <span className="text-ink-muted">{t('Nomor KK', 'Family Card')}</span>
                  <span className="font-mono font-semibold tabular-nums text-ink-primary">
                    {data.household.kkNumber}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prof-address">{t('Alamat Lengkap', 'Full Address')}</Label>
                  <Input
                    id="prof-address"
                    required
                    minLength={5}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-rt">RT</Label>
                    <Input
                      id="prof-rt"
                      required
                      inputMode="numeric"
                      maxLength={3}
                      className="font-mono tabular-nums"
                      value={rt}
                      onChange={(e) => setRt(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-rw">RW</Label>
                    <Input
                      id="prof-rw"
                      required
                      inputMode="numeric"
                      maxLength={3}
                      className="font-mono tabular-nums"
                      value={rw}
                      onChange={(e) => setRw(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                </div>
              </>
            ) : null}

            <div className="space-y-2 rounded-control border border-border bg-canvas p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="prof-otp">
                  {t('Verifikasi Ubah Data Diri (OTP Email)', 'Verify Profile Change (Email OTP)')}
                </Label>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={sendingCode}
                  onClick={() => void handleSendProfileCode()}
                >
                  {sendingCode ? t('Mengirim...', 'Sending...') : t('Kirim Kode', 'Send Code')}
                </Button>
              </div>
              <Input
                id="prof-otp"
                inputMode="numeric"
                maxLength={6}
                className="bg-surface font-mono tracking-[0.25em] tabular-nums"
                placeholder="123456"
                value={profileCode}
                onChange={(e) => setProfileCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
              <p className="text-[11px] text-ink-muted">
                {t(
                  'Wajib untuk mengubah nama, alamat, atau RT/RW. Berlaku 5 menit (maks 3x per 6 jam) dan perubahan tercatat di data RW.',
                  'Required to edit name, address, or RT/RW. Valid 5 min (max 3x per 6h) and logged for RW/RT.',
                )}
              </p>
              {codeError ? <p className="text-[11px] text-ingub-b3">{codeError}</p> : null}
              {codeInfo ? (
                <div className="space-y-0.5 rounded-control border border-ingub-organik-border bg-ingub-organik-tint px-2.5 py-2 text-[11px] text-ingub-organik">
                  {codeInfo.sentVia === 'resend' ? (
                    <div>
                      {t(
                        `Kode 6 digit dikirim ke ${codeInfo.deliveredTo ?? data.user.email}.`,
                        `6-digit code sent to ${codeInfo.deliveredTo ?? data.user.email}.`,
                      )}
                    </div>
                  ) : codeInfo.sentVia === 'resend_sandbox' ? (
                    <div>
                      {t('Dikirim via Resend Sandbox ke ', 'Sent via Resend Sandbox to ')}
                      <span className="font-mono">{codeInfo.deliveredTo}</span>
                      {' · '}
                      <strong className="font-mono">{codeInfo.demoCode}</strong>
                    </div>
                  ) : (
                    <div>
                      {t('Mode lokal (Resend belum aktif) · Kode Anda: ', 'Local mode · Code: ')}
                      <strong className="font-mono">{codeInfo.demoCode}</strong>
                    </div>
                  )}
                  <div className="text-[10px] text-ink-secondary">
                    {t(
                      `Berlaku 5 menit · Sisa ${codeInfo.remainingRequests ?? 0}/3 permintaan dalam 6 jam.`,
                      `Valid 5 min · ${codeInfo.remainingRequests ?? 0}/3 left in 6h.`,
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {profileMsg ? (
              <div
                role={profileMsg.ok ? 'status' : 'alert'}
                className={cn(
                  'flex items-center gap-1.5 text-xs',
                  profileMsg.ok ? 'text-ingub-organik' : 'text-ingub-b3',
                )}
              >
                {profileMsg.ok ? (
                  <CheckCircleBoldDuotone size={14} aria-hidden="true" />
                ) : (
                  <InfoCircleLinear size={14} aria-hidden="true" />
                )}
                <span>{profileMsg.text}</span>
              </div>
            ) : null}

            <Button type="submit" size="mobile" variant="secondary" className="w-full" disabled={profileSaving}>
              {profileSaving
                ? t('Menyimpan...', 'Saving...')
                : t('Simpan Perubahan Profil', 'Save Profile Changes')}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Compact Settings: language switcher & replay onboarding tour */}
      <Card>
        <CardContent className="space-y-4 p-4 md:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-ink-primary">
                {t('Bahasa Aplikasi', 'App Language')}
              </div>
              <div className="text-xs text-ink-secondary">
                {t('Pilih Bahasa Indonesia atau Inggris', 'Switch between Indonesian and English')}
              </div>
            </div>
            <LanguageToggle className="shrink-0" />
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
            <div>
              <div className="text-sm font-semibold text-ink-primary">
                {t('Panduan Singkat', 'Quick Guide')}
              </div>
              <div className="text-xs text-ink-secondary">
                {t('Ulangi tur pengenalan fitur utama', 'Replay the onboarding tour')}
              </div>
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={onStartTour}>
              <HelpCircleIcon size={15} />
              <span>{t('Mulai Tur', 'Start Tour')}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Travel Pause Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <SuitcaseLinear size={18} aria-hidden="true" />
            <CardTitle className="text-sm">{t('Izin Bepergian', 'Travel Pause')}</CardTitle>
          </div>
          <CardDescription>
            {t(
              'Aktifkan saat ke luar kota agar tidak menerima peringatan selama bepergian.',
              'Turn this on while out of town so reminders stay paused.',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="travel-date">{t('Sampai Tanggal', 'Pause Until')}</Label>
            <Input
              id="travel-date"
              type="date"
              className="font-mono tabular-nums"
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="travel-note">{t('Catatan (opsional)', 'Note (optional)')}</Label>
            <Textarea
              id="travel-note"
              placeholder={t('Contoh: Mudik libur akhir tahun', 'Example: Holiday trip')}
              value={travelNote}
              onChange={(e) => setTravelNote(e.target.value)}
            />
          </div>

          {travelMsg ? (
            <div
              role={travelMsg.ok ? 'status' : 'alert'}
              className={cn(
                'flex items-start gap-2 rounded-control border p-2.5 text-xs',
                travelMsg.ok
                  ? 'border-ingub-organik-border bg-ingub-organik-tint text-ingub-organik'
                  : 'border-ingub-b3-border bg-ingub-b3-tint text-ingub-b3',
              )}
            >
              <ClockCircleLinear size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{travelMsg.text}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button
              type="button"
              size="mobile"
              disabled={travelLoading}
              onClick={() => handleTravelSave(false)}
            >
              {t('Aktifkan Izin', 'Enable Pause')}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="mobile"
              disabled={travelLoading}
              onClick={() => handleTravelSave(true)}
            >
              {t('Matikan Izin', 'Disable Pause')}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Button
        type="button"
        variant="outlineDestructive"
        size="mobile"
        className="w-full"
        onClick={() => signOut({ callbackUrl: '/login' })}
      >
        <Logout2Linear size={18} aria-hidden="true" />
        <span>{t('Keluar', 'Sign Out')}</span>
      </Button>
    </div>
  );
}
