'use client';

import { useState } from 'react';
import { CompostEmblemSvg } from '@/components/CivicEmptyGraphic';
import { CheckCircleBoldDuotone, InfoCircleLinear, UploadLinear } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/input';
import { useLanguage } from '@/lib/i18n';
import { formatOrganicMethod, formatProofStatus } from '@/lib/labels';
import { cn } from '@/lib/utils';
import type { WargaPayload } from './types';

interface WargaOrganicTabProps {
  data: WargaPayload;
  onReload: () => Promise<void>;
}

const METHODS = ['KOMPOSTER', 'BIOPORI', 'MAGGOT'] as const;

export function WargaOrganicTab({ data, onReload }: WargaOrganicTabProps) {
  const { lang, t } = useLanguage();
  const [method, setMethod] = useState<(typeof METHODS)[number]>('KOMPOSTER');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!file) {
      setError(
        t(
          'Ambil foto bukti olah organik terlebih dahulu.',
          'Please capture an organic processing photo first.',
        ),
      );
      return;
    }

    const lat = data.household?.lat ?? -6.15261;
    const lng = data.household?.lng ?? 106.91085;

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      fd.append('method', method);
      fd.append('lat', String(lat));
      fd.append('lng', String(lng));

      const res = await fetch('/api/organic-proof', { method: 'POST', body: fd });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? t('Gagal mengirim foto.', 'Failed to upload photo.'));
        return;
      }

      setSuccess(
        t(
          'Foto berhasil dikirim. Pengurus RT akan segera memeriksa bukti Anda.',
          'Photo sent. Your RT officer will review it shortly.',
        ),
      );
      setFile(null);
      await onReload();
    } catch {
      setError(t('Terjadi gangguan jaringan.', 'Network error occurred.'));
    } finally {
      setLoading(false);
    }
  }

  const approvedCount = data.recentOrganicProofs.filter((p) => p.rtStatus === 'APPROVED').length;
  const estCompostKg = Number((approvedCount * 0.8).toFixed(1));

  return (
    <div className="space-y-4">
      {/* Compact Household Compost Yield Strip */}
      <div className="flex items-center gap-3 rounded-card border border-ingub-organik-border bg-ingub-organik-tint/50 p-3">
        <CompostEmblemSvg className="h-12 w-12 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-ingub-organik">
            {t('Hasil Olah Kompos Rumah', 'Home Compost Output')}
          </p>
          <p className="text-[11px] text-ink-secondary">
            {t(
              `${approvedCount} laporan disetujui · estimasi `,
              `${approvedCount} approved · est. `,
            )}
            <span className="font-mono font-semibold tabular-nums text-ink-primary">
              {estCompostKg} kg
            </span>{' '}
            {t('pupuk kompos siap pakai.', 'compost fertilizer.')}
          </p>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="flex justify-center border-b border-border bg-canvas p-4">
          <img
            src={
              method === 'BIOPORI'
                ? '/images/biopori-unit.webp'
                : method === 'MAGGOT'
                  ? '/images/maggot-bsf-box.webp'
                  : '/images/composter-unit.webp'
            }
            alt={
              method === 'BIOPORI'
                ? t('Ilustrasi unit lubang resapan biopori rumah tangga', 'Household biopore infiltration unit')
                : method === 'MAGGOT'
                  ? t('Ilustrasi kotak biokonversi maggot BSF rumah tangga', 'Household BSF maggot bioconversion box')
                  : t('Ilustrasi wadah komposter sampah organik rumah tangga', 'Household organic waste composter bin')
            }
            width={method === 'BIOPORI' ? 437 : method === 'MAGGOT' ? 960 : 636}
            height={method === 'BIOPORI' ? 774 : method === 'MAGGOT' ? 720 : 779}
            loading="lazy"
            className="h-44 w-auto object-contain"
          />
        </div>
        <CardHeader className="pb-3">
          <CardTitle>{t('Kirim Bukti Olah Organik', 'Submit Organic Proof')}</CardTitle>
          <CardDescription>
            {t(
              'Ambil foto langsung dari kamera di rumah (bukan dari galeri). Lokasi dan keaslian foto dicek otomatis.',
              'Take a live photo from your camera at home (no gallery uploads). Location and uniqueness are checked automatically.',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>{t('Cara Pengolahan', 'Processing Method')}</Label>
              <div className="grid grid-cols-3 gap-2">
                {METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={method === m}
                    onClick={() => setMethod(m)}
                    className={cn(
                      'h-11 rounded-control border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik',
                      method === m
                        ? 'border-ingub-organik bg-ingub-organik-tint text-ingub-organik'
                        : 'border-border bg-surface text-ink-secondary hover:bg-subtle',
                    )}
                  >
                    {formatOrganicMethod(m, lang)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="organic-camera">{t('Foto dari Kamera', 'Camera Photo')}</Label>
              <label
                htmlFor="organic-camera"
                className="flex min-h-[72px] cursor-pointer flex-col items-center justify-center gap-1 rounded-control border border-dashed border-border-strong bg-canvas px-4 py-3 text-center text-xs text-ink-secondary hover:border-ingub-organik hover:bg-ingub-organik-tint/50"
              >
                <UploadLinear size={20} aria-hidden="true" />
                <span className="font-semibold text-ink-primary">
                  {file ? file.name : t('Ambil Foto Sekarang', 'Take Photo Now')}
                </span>
                <span className="font-mono text-[11px] text-ink-muted">
                  {file
                    ? `${Math.round(file.size / 1024)} KB ${t('siap dikirim', 'ready')}`
                    : t('JPG, PNG, atau WebP · Maks 5 MB', 'JPG, PNG, or WebP · Max 5 MB')}
                </span>
              </label>
              <input
                id="organic-camera"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="sr-only"
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                  setError(null);
                }}
              />
            </div>

            <div className="rounded-control border border-border bg-canvas px-3 py-2 font-mono text-[11px] tabular-nums text-ink-secondary">
              {t('Lokasi Rumah Terdaftar:', 'Registered Home Coordinates:')}{' '}
              {data.household
                ? `${data.household.lat.toFixed(5)}, ${data.household.lng.toFixed(5)}`
                : '-'}
            </div>

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-control border border-ingub-b3-border bg-ingub-b3-tint p-3 text-xs text-ingub-b3"
              >
                <InfoCircleLinear size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            {success ? (
              <div className="flex items-start gap-2 rounded-control border border-ingub-organik-border bg-ingub-organik-tint p-3 text-xs text-ingub-organik">
                <CheckCircleBoldDuotone size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{success}</span>
              </div>
            ) : null}

            <Button type="submit" size="mobile" className="w-full" disabled={loading}>
              {loading ? t('Mengirim...', 'Uploading...') : t('Kirim Bukti', 'Send Proof')}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">{t('Riwayat Bukti Anda', 'Your Proof History')}</CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentOrganicProofs.length === 0 ? (
            <div className="rounded-control border border-dashed border-border bg-canvas py-6 text-center text-xs text-ink-muted">
              {t(
                'Belum ada foto bukti yang dikirim.',
                'No organic proof photos submitted yet.',
              )}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data.recentOrganicProofs.map((proof) => (
                <div
                  key={proof.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={proof.imageUrl}
                      alt={formatOrganicMethod(proof.method, lang)}
                      loading="lazy"
                      className="h-14 w-14 shrink-0 rounded-control border border-border object-cover"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-ink-primary">
                        {formatOrganicMethod(proof.method, lang)}
                      </div>
                      <div className="font-mono text-[11px] tabular-nums text-ink-muted">
                        {new Date(proof.createdAt).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}
                      </div>
                      {proof.rtNote ? (
                        <div className="mt-0.5 text-[11px] text-ink-secondary">
                          {t('Catatan RT:', 'RT note:')} {proof.rtNote}
                        </div>
                      ) : null}
                    </div>
                  </div>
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
    </div>
  );
}
