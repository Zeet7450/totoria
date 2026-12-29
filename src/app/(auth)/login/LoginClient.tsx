'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import {
  DeliveryLinear,
  EyeIcon,
  EyeOffIcon,
  GoogleIcon,
  InfoCircleLinear,
  ShieldCheckLinear,
  TotoriaMark,
  UserLinear,
} from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { useLanguage } from '@/lib/i18n';
import { resolveSafeNextPath } from '@/lib/labels';

const DEMO_ACCOUNTS = [
  {
    labelId: 'Warga',
    labelEn: 'Resident',
    email: 'warga@kelapanias.id',
    icon: UserLinear,
  },
  {
    labelId: 'Pengurus RT',
    labelEn: 'RT Officer',
    email: 'rt@kelapanias.id',
    icon: ShieldCheckLinear,
  },
  {
    labelId: 'Petugas Truk',
    labelEn: 'Truck',
    email: 'truk@kelapanias.id',
    icon: DeliveryLinear,
  },
];

const SORT_CATEGORIES = [
  { color: '#15803D', id: 'Organik', en: 'Organic' },
  { color: '#CA8A04', id: 'Anorganik', en: 'Inorganic' },
  { color: '#B91C1C', id: 'B3', en: 'Hazardous' },
  { color: '#475569', id: 'Residu', en: 'Residual' },
];

function getSafeGoogleCallbackUrl(): string {
  if (typeof window === 'undefined') return '/warga';
  const raw = new URLSearchParams(window.location.search).get('next');
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) {
    return '/warga';
  }
  return raw;
}

/**
 * Halaman masuk (Login) Totoria untuk seluruh peran pengguna (Warga, Pengurus RT, dan Petugas Truk).
 * Mendukung login Google OAuth (bila kunci aktif di `.env`), formulir email/kata sandi, serta
 * 3 tombol akun demo 1-klik untuk area pilot Kelapa Nias.
 */
export function LoginClient({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoEmail, setDemoEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loginWithCredentials(targetEmail: string, targetPassword: string) {
    setError(null);
    const res = await signIn('credentials', {
      email: targetEmail.trim().toLowerCase(),
      password: targetPassword,
      redirect: false,
    });

    if (res?.error) {
      setError(t('Email atau kata sandi tidak valid.', 'Invalid email or password.'));
      return false;
    }

    const sessionRes = await fetch('/api/auth/session');
    const session = (await sessionRes.json()) as { user?: { role?: string } };
    const rawNext =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('next')
        : null;
    router.push(resolveSafeNextPath(rawNext, session?.user?.role));
    router.refresh();
    return true;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await loginWithCredentials(email, password);
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoClick(targetEmail: string) {
    setDemoEmail(targetEmail);
    try {
      await loginWithCredentials(targetEmail, 'Totoria2027!');
    } finally {
      setDemoEmail(null);
    }
  }

  return (
    <div className="min-h-screen w-full bg-surface lg:grid lg:grid-cols-12">
      {/* Left Pane: Full-bleed candid Jakarta neighborhood photography */}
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

        {/* Continuous scrim so top logo and bottom headline remain high-contrast */}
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

        {/* Editorial headline di bagian bawah foto */}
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

      {/* Right Pane: Clean centered authentication surface */}
      <main className="flex flex-col justify-center bg-surface px-5 py-8 sm:px-10 lg:col-span-6 lg:min-h-screen lg:px-14">
        <div className="mx-auto w-full max-w-[400px] space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-balance font-heading text-2xl font-bold tracking-tight text-ink-primary lg:text-[28px]">
              {t('Masuk ke Totoria', 'Sign in to Totoria')}
            </h1>
            <p className="text-sm text-ink-secondary">
              {t(
                'Satu pintu untuk warga, pengurus RT, dan petugas truk.',
                'One entrance for residents, RT officers, and truck crews.',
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
                disabled={loading || demoEmail !== null}
                onClick={() => signIn('google', { callbackUrl: getSafeGoogleCallbackUrl() })}
              >
                <GoogleIcon size={18} />
                <span>{t('Masuk dengan Google', 'Continue with Google')}</span>
              </Button>

              <div className="flex items-center gap-3 text-xs text-ink-muted">
                <span className="h-px flex-1 bg-border" />
                <span>{t('atau email', 'or email')}</span>
                <span className="h-px flex-1 bg-border" />
              </div>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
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
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                className="h-11 md:h-11"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">{t('Kata Sandi', 'Password')}</Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  className="h-11 pr-11 md:h-11"
                  placeholder="••••••••"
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

            <Button
              type="submit"
              size="mobile"
              className="w-full"
              disabled={loading || demoEmail !== null}
            >
              {loading ? t('Memproses...', 'Signing in...') : t('Masuk', 'Sign In')}
            </Button>
          </form>

          <p className="text-center text-xs text-ink-secondary">
            {t('Belum punya akun?', 'No account yet?')}{' '}
            <Link
              href="/register"
              className="inline-flex min-h-[44px] items-center font-semibold text-ingub-organik underline-offset-2 hover:underline md:min-h-0"
            >
              {t('Daftar', 'Sign Up')}
            </Link>
          </p>

          {/* Compact inline demo switcher: label area demo dibatasi di sini saja */}
          <div className="space-y-2.5 border-t border-border pt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink-secondary">
                {t('Coba akun demo', 'Try demo account')}
              </span>
              <span className="font-mono text-[10px] text-ink-muted">
                {t('Pilot Kelapa Nias · 1-klik', 'Kelapa Nias Pilot · 1-click')}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading || demoEmail !== null}
                    onClick={() => handleDemoClick(acc.email)}
                    className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-control border border-border-strong bg-surface px-2 py-2 text-[11px] font-semibold text-ink-primary transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik disabled:opacity-60"
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span className="truncate">
                      {demoEmail === acc.email ? '...' : t(acc.labelId, acc.labelEn)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
