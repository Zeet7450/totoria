'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useEffect, useMemo, useState } from 'react';
import {
  ALL_KELAPA_GADING_HUBS,
  estimateWalkMinutes,
  getCanalSide,
  manhattanDistanceM,
  pointInKelapaGading,
  pointInKelapaNias,
  type LatLng,
} from '@/lib/geo';
import {
  CheckCircleBoldDuotone,
  CloseCircleLinear,
  EyeIcon,
  EyeOffIcon,
  GoogleIcon,
  InfoCircleLinear,
  MapPointLinear,
  TotoriaMark,
} from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { useLanguage } from '@/lib/i18n';

const RegisterMapPicker = dynamic(() => import('@/components/RegisterMapPicker'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[320px] w-full items-center justify-center rounded-control border border-border bg-subtle text-xs text-ink-secondary">
      Memuat peta wilayah / Loading map...
    </div>
  ),
});

const SORT_CATEGORIES = [
  { color: '#15803D', id: 'Organik', en: 'Organic' },
  { color: '#CA8A04', id: 'Anorganik', en: 'Inorganic' },
  { color: '#B91C1C', id: 'B3', en: 'Hazardous' },
  { color: '#475569', id: 'Residu', en: 'Residual' },
];

/**
 * Halaman pendaftaran warga Totoria dengan alur 2 langkah: pengisian data akun/rumah
 * dilanjutkan verifikasi kode OTP 6 digit yang dikirim ke email. Titik rumah wajib berada
 * di dalam batas wilayah layanan Kecamatan Kelapa Gading.
 */
export function RegisterClient({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const { t } = useLanguage();

  const [step, setStep] = useState<'form' | 'verify'>('form');
  const [mapOpen, setMapOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [kkNumber, setKkNumber] = useState('');
  const [address, setAddress] = useState('');
  const [rt, setRt] = useState('012');
  const [rw, setRw] = useState('017');
  const [pin, setPin] = useState<LatLng>({ lat: -6.15261, lng: 106.91085 });

  const [verificationCode, setVerificationCode] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [codeInfo, setCodeInfo] = useState<{
    sentVia: 'resend' | 'resend_sandbox' | 'demo';
    deliveredTo?: string;
    demoCode?: string;
    remainingRequests?: number;
  } | null>(null);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  useEffect(() => {
    if (!mapOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMapOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mapOpen]);

  const preview = useMemo(() => {
    const inside = pointInKelapaGading(pin.lat, pin.lng);
    const inPilot = pointInKelapaNias(pin.lat, pin.lng);
    const side = getCanalSide(pin.lat, pin.lng);
    const pool = inPilot
      ? ALL_KELAPA_GADING_HUBS.filter((h) => h.isPilot && h.canalSide === side)
      : ALL_KELAPA_GADING_HUBS;
    let best = pool[0] ?? ALL_KELAPA_GADING_HUBS[0];
    let bestDist = Infinity;
    for (const h of pool) {
      const d = manhattanDistanceM(pin, h);
      if (d < bestDist) {
        bestDist = d;
        best = h;
      }
    }
    return {
      inside,
      side,
      hub: best,
      distM: bestDist,
      walkMin: estimateWalkMinutes(bestDist),
    };
  }, [pin]);

  async function requestEmailCode(): Promise<boolean> {
    setError(null);
    setVerifyMessage(null);
    setSendingCode(true);
    try {
      const res = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const json = (await res.json()) as {
        error?: string;
        sentVia?: 'resend' | 'resend_sandbox' | 'demo';
        deliveredTo?: string;
        demoCode?: string;
        remainingRequests?: number;
      };
      if (!res.ok) {
        setError(json.error ?? t('Gagal mengirim kode verifikasi.', 'Failed to send code.'));
        return false;
      }
      setCodeInfo({
        sentVia: json.sentVia ?? 'demo',
        deliveredTo: json.deliveredTo,
        demoCode: json.demoCode,
        remainingRequests: json.remainingRequests,
      });
      setVerifyMessage(
        t(
          'Kode 6 digit baru sudah dikirim. Berlaku 5 menit.',
          'A new 6-digit code was sent. Valid for 5 minutes.',
        ),
      );
      return true;
    } catch {
      setError(t('Terjadi gangguan jaringan saat mengirim kode.', 'Network error while sending code.'));
      return false;
    } finally {
      setSendingCode(false);
    }
  }

  async function handleFormContinue(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!preview.inside) {
      setError(
        t(
          'Titik rumah berada di luar wilayah layanan RW 017. Klik Atur di Peta untuk menggeser pin.',
          'Home pin is outside RW 017 service area. Click Adjust on Map to move the pin.',
        ),
      );
      return;
    }

    if (password !== confirmPassword) {
      setError(
        t(
          'Konfirmasi kata sandi tidak cocok. Periksa kembali kedua kolom sandi.',
          'Password confirmation does not match.',
        ),
      );
      return;
    }

    const ok = await requestEmailCode();
    if (ok) {
      setVerificationCode('');
      setStep('verify');
    }
  }

  async function handleVerifyAndRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setVerifyMessage(null);

    if (verificationCode.trim().length !== 6) {
      setError(
        t('Masukkan 6 digit kode dari email Anda.', 'Enter the 6-digit code from your email.'),
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email: email.trim().toLowerCase(),
          password,
          kkNumber,
          address,
          rt,
          rw,
          lat: pin.lat,
          lng: pin.lng,
          verificationCode: verificationCode.trim(),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? t('Verifikasi atau pendaftaran gagal.', 'Verification failed.'));
        return;
      }

      const loginRes = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });
      if (loginRes?.error) {
        router.push('/login');
        return;
      }
      router.push('/warga');
      router.refresh();
    } catch {
      setError(t('Terjadi gangguan jaringan saat mendaftar.', 'Network error while registering.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-surface lg:grid lg:grid-cols-12">
      {/* Left Pane: Exact visual continuity with /login */}
      <section className="relative overflow-hidden bg-ink-primary lg:sticky lg:top-0 lg:col-span-6 lg:h-screen">
        <img
          src="/images/hero-kelapa-gading.webp"
          alt={t(
            'Suasana jalan lingkungan perumahan di Kelapa Gading, Jakarta dengan unit Micro-Hub 4 warna',
            'Everyday Kelapa Gading, Jakarta residential street with a 4-category neighborhood Micro-Hub',
          )}
          width={1152}
          height={864}
          fetchPriority="high"
          decoding="async"
          className="h-64 w-full object-cover sm:h-80 lg:h-full"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-black/80"
        />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5 lg:p-8">
          <Link href="/" className="flex min-h-[44px] items-center gap-3 drop-shadow-sm">
            <TotoriaMark size={38} />
            <div>
              <div className="font-heading text-lg font-bold leading-none tracking-tight text-white">
                Totoria
              </div>
              <div className="mt-1 text-xs text-white/90">
                {t('Pilah mudah, lingkungan bersih', 'Sort simply, live cleaner')}
              </div>
            </div>
          </Link>
        </div>

        <div className="absolute inset-x-0 bottom-0 space-y-4 p-5 text-white sm:p-7 lg:p-10 xl:p-12">
          <div className="max-w-lg space-y-2">
            <h2 className="text-balance font-heading text-2xl font-bold leading-[1.12] tracking-tight sm:text-3xl lg:text-4xl">
              {t('Pilah dari rumah, jemput saat penuh.', 'Sort at home, collect when full.')}
            </h2>
            <p className="text-xs leading-relaxed text-white/95 sm:text-sm">
              {t(
                'Setor sampah terpilah ke Micro-Hub terdekat, pantau kapasitas slot langsung dari HP.',
                'Drop sorted waste at your nearest Micro-Hub and track slot capacity live.',
              )}
            </p>
          </div>

          <div className="hidden items-center gap-6 border-t border-white/15 pt-4 text-xs font-medium text-white/90 lg:flex">
            {SORT_CATEGORIES.map((cat) => (
              <span key={cat.id} className="inline-flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-[2px]"
                  style={{ backgroundColor: cat.color }}
                  aria-hidden="true"
                />
                <span>{t(cat.id, cat.en)}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Right Pane: Seamless 2-step Sign Up (Form -> Auto-OTP Verification) */}
      <main className="flex flex-col justify-center bg-surface px-5 py-8 sm:px-10 lg:col-span-6 lg:min-h-screen lg:px-14">
        {step === 'form' ? (
          <div className="mx-auto w-full max-w-[440px] space-y-5">
            <div className="space-y-1.5">
              <h1 className="text-balance font-heading text-2xl font-bold tracking-tight text-ink-primary lg:text-[28px]">
                {t('Daftar ke Totoria', 'Sign up for Totoria')}
              </h1>
              <p className="text-sm text-ink-secondary">
                {t(
                  'Isi data di bawah, lalu kami kirim kode verifikasi ke email Anda.',
                  'Fill in your details and we will email a verification code.',
                )}
              </p>
            </div>

            {googleEnabled ? (
              <div className="space-y-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="mobile"
                  className="w-full gap-2.5 bg-surface font-semibold text-ink-primary hover:bg-subtle"
                  disabled={sendingCode}
                  onClick={() => signIn('google', { callbackUrl: '/warga' })}
                >
                  <GoogleIcon size={18} />
                  <span>{t('Daftar dengan Google', 'Sign up with Google')}</span>
                </Button>

                <div className="flex items-center gap-3 text-xs text-ink-muted">
                  <span className="h-px flex-1 bg-border" />
                  <span>{t('atau isi data akun', 'or enter account details')}</span>
                  <span className="h-px flex-1 bg-border" />
                </div>
              </div>
            ) : null}

            <form onSubmit={handleFormContinue} className="space-y-3.5">
              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-control border border-ingub-b3-border bg-ingub-b3-tint px-3 py-2.5 text-xs text-ingub-b3"
                >
                  <InfoCircleLinear size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="reg-name">{t('Nama Lengkap', 'Full Name')}</Label>
                <Input
                  id="reg-name"
                  required
                  minLength={2}
                  className="h-11 md:h-11"
                  placeholder="Budi Santoso"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-email">Email</Label>
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  required
                  className="h-11 md:h-11"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-password">{t('Kata Sandi', 'Password')}</Label>
                  <div className="relative">
                    <Input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      className="h-11 pr-11 md:h-11"
                      placeholder={t('Minimal 8 karakter', 'At least 8 characters')}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? t('Sembunyikan kata sandi', 'Hide password')
                          : t('Lihat kata sandi', 'Show password')
                      }
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-muted hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
                    >
                      {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-confirm-password">
                    {t('Konfirmasi Sandi', 'Confirm Password')}
                  </Label>
                  <div className="relative">
                    <Input
                      id="reg-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      aria-invalid={passwordsMismatch || undefined}
                      aria-describedby={passwordsMismatch ? 'reg-password-mismatch' : undefined}
                      className="h-11 pr-11 md:h-11"
                      placeholder={t('Ulangi kata sandi', 'Re-enter password')}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword
                          ? t('Sembunyikan konfirmasi sandi', 'Hide confirm password')
                          : t('Lihat konfirmasi sandi', 'Show confirm password')
                      }
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-muted hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik"
                    >
                      {showConfirmPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              {passwordsMismatch ? (
                <p
                  id="reg-password-mismatch"
                  role="alert"
                  className="text-[11px] font-medium text-ingub-b3"
                >
                  {t('Konfirmasi kata sandi tidak cocok.', 'Passwords do not match.')}
                </p>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="reg-kk">{t('Nomor KTP / KK', 'KTP / Family Card (KK)')}</Label>
                <Input
                  id="reg-kk"
                  required
                  inputMode="numeric"
                  className="h-11 font-mono tabular-nums md:h-11"
                  placeholder="3172060101900001"
                  value={kkNumber}
                  onChange={(e) => setKkNumber(e.target.value.replace(/\D/g, ''))}
                />
                <p className="text-[11px] text-ink-muted">
                  {t(
                    'Digunakan untuk verifikasi 1 akun per rumah tangga (KK) pada sistem RW.',
                    'Used to verify 1 account per household (KK) in the RW system.',
                  )}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-address">{t('Alamat Lengkap', 'Full Address')}</Label>
                <Input
                  id="reg-address"
                  required
                  className="h-11 md:h-11"
                  placeholder={t('Contoh: Jl. Mawar Blok B No. 8', 'Example: Jl. Mawar Block B No. 8')}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-rt">RT</Label>
                  <Input
                    id="reg-rt"
                    required
                    inputMode="numeric"
                    maxLength={3}
                    className="h-11 font-mono tabular-nums md:h-11"
                    placeholder="012"
                    value={rt}
                    onChange={(e) => setRt(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-rw">RW</Label>
                  <Input
                    id="reg-rw"
                    required
                    inputMode="numeric"
                    maxLength={3}
                    className="h-11 font-mono tabular-nums md:h-11"
                    placeholder="017"
                    value={rw}
                    onChange={(e) => setRw(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              </div>

              {/* Tombol opsional untuk membuka peta pin rumah tanpa lompatan layout */}
              <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-canvas p-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-primary">
                    <MapPointLinear size={14} className="shrink-0 text-canal" aria-hidden="true" />
                    <span className="truncate font-mono tabular-nums">
                      {preview.hub.id} · {preview.distM} m ({preview.walkMin} {t('mnt', 'min')})
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-ink-secondary">
                    {preview.inside
                      ? `${t('Wilayah RW 017 · ', 'RW 017 Area · ')}${preview.side === 'utara' ? t('Zona Utara', 'North Zone') : t('Zona Selatan', 'South Zone')}`
                      : t('Pin di luar batas RW 017', 'Pin outside RW 017 boundary')}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="min-h-[44px] shrink-0 md:min-h-9"
                  onClick={() => setMapOpen(true)}
                >
                  {t('Atur di Peta', 'Adjust Pin')}
                </Button>
              </div>

              <Button
                type="submit"
                size="mobile"
                className="w-full"
                disabled={sendingCode || passwordsMismatch || !preview.inside}
              >
                {sendingCode
                  ? t('Mengirim kode...', 'Sending code...')
                  : t('Daftar', 'Sign Up')}
              </Button>
            </form>

            <p className="text-center text-xs text-ink-secondary">
              {t('Sudah punya akun?', 'Already have an account?')}{' '}
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center font-semibold text-ingub-organik underline-offset-2 hover:underline md:min-h-0"
              >
                {t('Masuk', 'Sign In')}
              </Link>
            </p>
          </div>
        ) : (
          /* Step 2: Instagram/Facebook-style Email OTP Verification */
          <div className="mx-auto w-full max-w-[420px] space-y-6">
            <div className="space-y-2">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-card border border-ingub-organik-border bg-ingub-organik-tint text-ingub-organik">
                <CheckCircleBoldDuotone size={22} aria-hidden="true" />
              </div>
              <h1 className="text-balance font-heading text-2xl font-bold tracking-tight text-ink-primary lg:text-[28px]">
                {t('Cek email Anda', 'Check your email')}
              </h1>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {t(
                  `Masukkan 6 digit kode verifikasi yang baru dikirim ke `,
                  `Enter the 6-digit verification code sent to `,
                )}
                <strong className="font-mono text-xs text-ink-primary">
                  {codeInfo?.deliveredTo ?? email}
                </strong>
                .
              </p>
            </div>

            {codeInfo?.demoCode &&
            (codeInfo.sentVia === 'resend_sandbox' || codeInfo.sentVia === 'demo') ? (
              <div className="rounded-control border border-ingub-organik-border bg-ingub-organik-tint px-3.5 py-2.5 text-xs text-ingub-organik">
                {codeInfo.sentVia === 'resend_sandbox'
                  ? t('Resend Sandbox · Kode uji: ', 'Resend Sandbox · Code: ')
                  : t('Mode lokal · Kode uji: ', 'Local mode · Code: ')}
                <strong className="font-mono tracking-widest">{codeInfo.demoCode}</strong>
              </div>
            ) : null}

            <form onSubmit={handleVerifyAndRegister} className="space-y-4">
              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-control border border-ingub-b3-border bg-ingub-b3-tint px-3 py-2.5 text-xs text-ingub-b3"
                >
                  <InfoCircleLinear size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : null}

              {verifyMessage && !error ? (
                <p className="text-xs text-ingub-organik">{verifyMessage}</p>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="reg-code">
                  {t('Kode Verifikasi (6 digit)', 'Verification Code (6 digits)')}
                </Label>
                <Input
                  id="reg-code"
                  required
                  autoFocus
                  inputMode="numeric"
                  maxLength={6}
                  className="h-12 text-center font-mono text-xl font-bold tracking-[0.4em] tabular-nums"
                  placeholder="000000"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
                <p className="font-mono text-[11px] tabular-nums text-ink-secondary">
                  {t(
                    `Berlaku 5 menit · Sisa ${codeInfo?.remainingRequests ?? 0}/3 permintaan dalam 6 jam.`,
                    `Valid 5 min · ${codeInfo?.remainingRequests ?? 0}/3 requests left in 6 hours.`,
                  )}
                </p>
              </div>

              <Button type="submit" size="mobile" className="w-full" disabled={submitting}>
                {submitting
                  ? t('Memverifikasi...', 'Verifying...')
                  : t('Verifikasi & Masuk', 'Verify & Continue')}
              </Button>
            </form>

            <div className="flex items-center justify-between border-t border-border pt-4 text-xs">
              <button
                type="button"
                disabled={sendingCode}
                onClick={() => void requestEmailCode()}
                className="min-h-[44px] font-semibold text-ingub-organik hover:underline disabled:opacity-50"
              >
                {sendingCode ? t('Mengirim...', 'Sending...') : t('Kirim ulang kode', 'Resend code')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  setError(null);
                  setVerifyMessage(null);
                }}
                className="min-h-[44px] font-medium text-ink-secondary hover:text-ink-primary hover:underline"
              >
                {t('Ubah data', 'Edit details')}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* On-demand RW 017 Boundary & House Pin Map Modal */}
      {mapOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('Pilih titik rumah di peta RW 017', 'Pin home location in RW 017')}
          onClick={() => setMapOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/60 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-card border border-border bg-surface shadow-floating"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <h2 className="font-heading text-base font-bold text-ink-primary">
                  {t('Atur Titik Rumah (RW 017)', 'Pin Home Location (RW 017)')}
                </h2>
                <p className="text-xs text-ink-secondary">
                  {t(
                    'Ketuk di dalam garis biru untuk mencocokkan Micro-Hub terdekat.',
                    'Tap inside the blue boundary to match the nearest Micro-Hub.',
                  )}
                </p>
              </div>
              <button
                type="button"
                aria-label={t('Tutup peta', 'Close map')}
                onClick={() => setMapOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-control text-ink-muted hover:bg-subtle hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik md:h-9 md:w-9"
              >
                <CloseCircleLinear size={20} />
              </button>
            </div>

            <div className="space-y-3 p-5">
              <div className="overflow-hidden rounded-control border border-border [&_.leaflet-container]:h-[320px]">
                <RegisterMapPicker value={pin} onChange={setPin} />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-canal" />
                  {t('Batas RW 017 (Kelapa Nias)', 'RW 017 Boundary')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t-2 border-dashed border-canal" />
                  {t('Sekat Kali Betik (Utara/Selatan)', 'Kali Betik Divider')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-ingub-organik" />
                  {t('Pin Rumah Anda', 'Your Home Pin')}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-canvas px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-ink-primary">
                    {preview.hub.id} · {preview.hub.name}
                  </div>
                  <div className="font-mono text-[11px] tabular-nums text-ingub-organik">
                    {preview.distM} m / {preview.walkMin} {t('mnt jalan kaki', 'min walk')} ·{' '}
                    {preview.side === 'utara' ? t('Utara', 'North') : t('Selatan', 'South')}
                  </div>
                </div>
                <Badge variant={preview.inside ? 'organik' : 'b3'}>
                  {preview.inside ? t('Dalam RW', 'Inside') : t('Di Luar RW', 'Outside')}
                </Badge>
              </div>

              <Button type="button" size="mobile" className="w-full" onClick={() => setMapOpen(false)}>
                {t('Simpan Titik Rumah', 'Save Home Pin')}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
