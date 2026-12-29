'use client';

import { useEffect } from 'react';
import { CivicEmptyHubSvg } from '@/components/CivicEmptyGraphic';
import { CameraLinear, CheckCircleBoldDuotone, CloseCircleLinear } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/lib/i18n';
import { formatOrganicMethod } from '@/lib/labels';
import type { GalleryFilter, ProofItem } from './types';

interface RtOrganicReviewQueueProps {
  loading: boolean;
  pendingProofs: ProofItem[];
  actionBusyId: string | null;
  onPreview: (proof: ProofItem) => void;
  onReview: (proofId: string, decision: 'APPROVED' | 'REJECTED') => Promise<void>;
}

/**
 * Antrean pemeriksaan foto bukti olah organik yang menunggu keputusan pengurus RT.
 * Pengurus dapat memperbesar foto lalu menekan Setujui (status warga kembali Patuh) atau Tolak.
 */
export function RtOrganicReviewQueue({
  loading,
  pendingProofs,
  actionBusyId,
  onPreview,
  onReview,
}: RtOrganicReviewQueueProps) {
  const { lang, t } = useLanguage();

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-1.5 text-sm">
            <CameraLinear size={16} aria-hidden="true" />
            {t('Pemeriksaan Foto Organik', 'Organic Photo Review')}
          </CardTitle>
          {pendingProofs.length > 0 ? (
            <Badge variant="anorganik">
              {pendingProofs.length} {t('perlu cek', 'to review')}
            </Badge>
          ) : (
            <span className="whitespace-nowrap text-xs font-medium text-ink-muted">
              {t('Tuntas', 'All reviewed')}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="max-h-[380px] space-y-3 overflow-y-auto">
        {loading ? (
          <div className="h-28 animate-pulse rounded-control bg-subtle" />
        ) : pendingProofs.length === 0 ? (
          <div className="overflow-hidden rounded-control border border-border bg-canvas p-3">
            <CivicEmptyHubSvg className="mx-auto h-20 w-full max-w-[260px]" />
            <p className="mt-2 text-center text-xs text-ink-secondary">
              {t(
                'Semua foto organik sudah diperiksa.',
                'All organic proof photos have been reviewed.',
              )}
            </p>
          </div>
        ) : (
          pendingProofs.map((proof) => (
            <div
              key={proof.id}
              className="space-y-2.5 rounded-control border border-border bg-canvas p-3"
            >
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() => onPreview(proof)}
                  className="shrink-0 overflow-hidden rounded-control border border-border transition-opacity hover:opacity-85"
                  aria-label={t('Perbesar foto bukti organik', 'Enlarge organic proof photo')}
                >
                  <img
                    src={proof.imageUrl}
                    alt={t(
                      `Bukti ${formatOrganicMethod(proof.method, lang)} oleh ${proof.user.name}`,
                      `${formatOrganicMethod(proof.method, lang)} proof by ${proof.user.name}`,
                    )}
                    width={64}
                    height={64}
                    loading="lazy"
                    decoding="async"
                    className="h-16 w-16 object-cover"
                  />
                </button>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="truncate text-xs font-semibold text-ink-primary">
                      {proof.user.name}
                    </p>
                    <Badge variant="organik">
                      {formatOrganicMethod(proof.method, lang)}
                    </Badge>
                  </div>
                  <p className="font-mono text-[10px] tabular-nums text-ink-muted">
                    {proof.lat.toFixed(5)}, {proof.lng.toFixed(5)}
                  </p>
                  <p className="text-[11px] text-ink-secondary">
                    {proof.aiLabel
                      ? `${t('Pra-cek:', 'Pre-check:')} ${proof.aiLabel}`
                      : t('Status: Menunggu tinjauan', 'Status: Awaiting review')}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={actionBusyId === proof.id}
                  onClick={() => void onReview(proof.id, 'APPROVED')}
                >
                  <CheckCircleBoldDuotone size={14} aria-hidden="true" />
                  {t('Setujui', 'Approve')}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={actionBusyId === proof.id}
                  onClick={() => void onReview(proof.id, 'REJECTED')}
                >
                  <CloseCircleLinear size={14} aria-hidden="true" />
                  {t('Tolak', 'Reject')}
                </Button>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

interface RtOrganicGalleryProps {
  loading: boolean;
  proofs: ProofItem[];
  galleryFilter: GalleryFilter;
  onFilterChange: (filter: GalleryFilter) => void;
  onPreview: (proof: ProofItem) => void;
}

/**
 * Galeri dokumentasi pengolahan sampah organik rumah tangga (Komposter, Biopori, Maggot BSF)
 * dengan filter kategori untuk memantau partisipasi warga RT secara transparan.
 */
export function RtOrganicGallery({
  loading,
  proofs,
  galleryFilter,
  onFilterChange,
  onPreview,
}: RtOrganicGalleryProps) {
  const { lang, t } = useLanguage();

  const filterOptions: ReadonlyArray<{ key: GalleryFilter; id: string; en: string }> = [
    { key: 'ALL', id: 'Semua', en: 'All' },
    { key: 'KOMPOSTER', id: 'Komposter', en: 'Composter' },
    { key: 'BIOPORI', id: 'Biopori', en: 'Biopore' },
    { key: 'MAGGOT', id: 'Maggot BSF', en: 'BSF Maggot' },
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-sm">
              {t(
                'Galeri Dokumentasi Olah Organik Warga',
                'Resident Organic Documentation Gallery',
              )}
            </CardTitle>
            <CardDescription>
              {t(
                `${proofs.length} foto dokumentasi pengolahan sampah organik rumah tangga (komposter, biopori, & biokonversi).`,
                `${proofs.length} household organic processing documentation photos (composter, biopore, & bioconversion).`,
              )}
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {filterOptions.map((opt) => (
              <button
                key={opt.key}
                type="button"
                aria-pressed={galleryFilter === opt.key}
                onClick={() => onFilterChange(opt.key)}
                className={`whitespace-nowrap rounded-control border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik ${
                  galleryFilter === opt.key
                    ? 'border-ink-primary bg-ink-primary text-white'
                    : 'border-border bg-surface text-ink-secondary hover:bg-subtle'
                }`}
              >
                {t(opt.id, opt.en)}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-control bg-subtle" />
            ))}
          </div>
        ) : proofs.length === 0 ? (
          <p className="py-8 text-center text-xs text-ink-muted">
            {t('Belum ada foto untuk kategori ini.', 'No photos in this category yet.')}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {proofs.map((proof) => (
              <button
                key={proof.id}
                type="button"
                onClick={() => onPreview(proof)}
                className="group overflow-hidden rounded-control border border-border bg-canvas text-left transition-colors hover:border-ink-primary"
              >
                <div className="overflow-hidden bg-subtle">
                  <img
                    src={proof.imageUrl}
                    alt={t(
                      `Dokumentasi ${formatOrganicMethod(proof.method, lang)} oleh ${proof.user.name}`,
                      `${formatOrganicMethod(proof.method, lang)} documentation by ${proof.user.name}`,
                    )}
                    width={320}
                    height={112}
                    loading="lazy"
                    decoding="async"
                    className="h-28 w-full object-cover transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
                  />
                </div>
                <div className="space-y-1 p-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-semibold text-ink-primary">
                      {proof.user.name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] text-ink-muted">
                      {formatOrganicMethod(proof.method, lang)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-medium ${
                        proof.rtStatus === 'APPROVED'
                          ? 'text-ingub-organik'
                          : proof.rtStatus === 'REJECTED'
                            ? 'text-ingub-b3'
                            : 'text-[#854d0e]'
                      }`}
                    >
                      {proof.rtStatus === 'APPROVED'
                        ? t('Disetujui', 'Approved')
                        : proof.rtStatus === 'REJECTED'
                          ? t('Ditolak', 'Rejected')
                          : t('Perlu cek', 'Review')}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface RtProofPreviewModalProps {
  proof: ProofItem | null;
  onClose: () => void;
}

/**
 * Dialog pratinjau ukuran besar untuk memeriksa keaslian foto bukti organik warga beserta
 * koordinat GPS, metode pengolahan, dan catatan hasil audit RT.
 */
export function RtProofPreviewModal({ proof, onClose }: RtProofPreviewModalProps) {
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!proof) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [proof, onClose]);

  if (!proof) return null;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('Pratinjau foto dokumentasi organik', 'Organic documentation photo preview')}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-card border border-border bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={proof.imageUrl}
          alt={t(
            `Dokumentasi ${formatOrganicMethod(proof.method, lang)} oleh ${proof.user.name}`,
            `${formatOrganicMethod(proof.method, lang)} documentation by ${proof.user.name}`,
          )}
          width={640}
          height={420}
          decoding="async"
          className="max-h-[60vh] w-full object-cover"
        />
        <div className="space-y-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-sm font-bold text-ink-primary">
                {proof.user.name}
              </h3>
              <p className="font-mono text-[11px] tabular-nums text-ink-muted">
                {formatOrganicMethod(proof.method, lang)} ·{' '}
                {proof.lat.toFixed(5)}, {proof.lng.toFixed(5)}
              </p>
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
              {proof.rtStatus === 'APPROVED'
                ? t('Disetujui', 'Approved')
                : proof.rtStatus === 'REJECTED'
                  ? t('Ditolak', 'Rejected')
                  : t('Perlu cek', 'Review')}
            </Badge>
          </div>
          {proof.rtNote ? (
            <p className="rounded-control border border-border bg-canvas px-3 py-2 text-xs text-ink-secondary">
              {proof.rtNote}
            </p>
          ) : null}
          <div className="flex justify-end pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              {t('Tutup', 'Close')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
