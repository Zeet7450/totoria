'use client';

import { useState } from 'react';
import { CategoryIcon, CheckCircleBoldDuotone, InfoCircleLinear } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { useLanguage } from '@/lib/i18n';
import { formatCategoryLabel } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { CATEGORIES, type CategoryKey, type HubItem, type WargaPayload } from './types';

interface WargaDepositTabProps {
  data: WargaPayload;
  selectedHubId: string;
  onSelectHubId: (id: string) => void;
  onReload: () => Promise<void>;
}

export function WargaDepositTab({
  data,
  selectedHubId,
  onSelectHubId,
  onReload,
}: WargaDepositTabProps) {
  const { lang, t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('ORGANIK');
  const [weightGram, setWeightGram] = useState('500');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [altHub, setAltHub] = useState<{
    id: string;
    name: string;
    walkDistanceM: number;
    walkTimeMin: number;
  } | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedHubObj: HubItem | undefined =
    data.hubs.find((h) => h.id === selectedHubId) ?? data.hubs[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setAltHub(null);

    const parsedWeight = Number.parseInt(weightGram, 10);
    if (!Number.isFinite(parsedWeight) || parsedWeight < 50) {
      setError(t('Berat minimal setoran adalah 50 gram.', 'Minimum drop-off weight is 50 grams.'));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/hubs/deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hubId: selectedHubId,
          category: selectedCategory,
          weightGram: parsedWeight,
          qrToken: `qr_${selectedHubId}_${Date.now()}`,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        alternativeHub?: {
          id: string;
          name: string;
          walkDistanceM: number;
          walkTimeMin: number;
        } | null;
      };

      if (res.status === 409) {
        setError(json.error ?? t('Slot ini sudah penuh.', 'This slot is full.'));
        if (json.alternativeHub) setAltHub(json.alternativeHub);
        return;
      }
      if (!res.ok) {
        setError(json.error ?? t('Gagal mencatat setoran.', 'Failed to record drop-off.'));
        return;
      }

      setSuccess(
        t(
          `Setoran ${formatCategoryLabel(selectedCategory, lang)} (${parsedWeight} g) ke ${selectedHubId} sudah tercatat.`,
          `Recorded ${formatCategoryLabel(selectedCategory, lang)} (${parsedWeight} g) drop-off at ${selectedHubId}.`,
        ),
      );
      await onReload();
    } catch {
      setError(t('Terjadi gangguan jaringan.', 'Network error occurred.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>{t('Setor Sampah ke Hub', 'Drop off at Micro-Hub')}</CardTitle>
              <CardDescription className="mt-1">
                {t(
                  'Pilih lokasi Hub dan jenis sampah. Jika satu slot penuh, slot lain tetap bisa dipakai.',
                  'Pick a Hub and waste category. If one slot is full, other slots remain open.',
                )}
              </CardDescription>
            </div>
            <img
              src="/images/qr-badge-tag.webp"
              alt={t('Plakat QR Micro-Hub', 'Micro-Hub QR badge')}
              width={960}
              height={588}
              loading="lazy"
              className="h-14 w-auto shrink-0 object-contain"
            />
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="deposit-hub">{t('Lokasi Micro-Hub', 'Micro-Hub Location')}</Label>
              <select
                id="deposit-hub"
                value={selectedHubId}
                onChange={(e) => {
                  onSelectHubId(e.target.value);
                  setError(null);
                  setAltHub(null);
                }}
                className="flex h-11 w-full rounded-control border border-border-strong bg-surface px-3 text-sm text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600"
              >
                {data.hubs.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.id} - {h.name} ({h.canalSide === 'utara' ? t('Utara', 'North') : t('Selatan', 'South')})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label>{t('Jenis Sampah', 'Waste Category')}</Label>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map((cat) => {
                  const comp = selectedHubObj?.compartments.find((c) => c.category === cat);
                  const pct = comp?.fillPercent ?? 0;
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedCategory(cat);
                        setError(null);
                        setAltHub(null);
                      }}
                      className={cn(
                        'flex min-h-[56px] flex-col items-start justify-between rounded-control border p-2.5 text-left transition-colors duration-150 ease-civic motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik',
                        active
                          ? 'border-ingub-organik bg-ingub-organik-tint text-ink-primary ring-1 ring-ingub-organik'
                          : 'border-border bg-surface text-ink-secondary hover:bg-subtle',
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                        <CategoryIcon category={cat} size={15} />
                        <span>{formatCategoryLabel(cat, lang)}</span>
                      </span>
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-ink-muted">
                        {t('Terisi', 'Fill')} {pct}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deposit-weight">{t('Perkiraan Berat (gram)', 'Estimated Weight (grams)')}</Label>
              <Input
                id="deposit-weight"
                type="number"
                min={50}
                max={50000}
                required
                inputMode="numeric"
                className="font-mono tabular-nums"
                value={weightGram}
                onChange={(e) => setWeightGram(e.target.value)}
              />
              <div className="flex gap-2">
                {[250, 500, 1000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWeightGram(String(preset))}
                    className="h-11 flex-1 rounded-control border border-border bg-subtle font-mono text-xs font-semibold tabular-nums text-ink-primary hover:border-border-strong md:h-9"
                  >
                    {preset} g
                  </button>
                ))}
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="space-y-2 rounded-control border border-ingub-b3-border bg-ingub-b3-tint p-3 text-xs text-ingub-b3"
              >
                <div className="flex items-start gap-2">
                  <InfoCircleLinear size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
                {altHub ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="mobile"
                    className="w-full"
                    onClick={() => {
                      onSelectHubId(altHub.id);
                      setError(null);
                      setAltHub(null);
                    }}
                  >
                    {t(
                      `Pindah ke ${altHub.id} (${altHub.walkDistanceM} m / ${altHub.walkTimeMin} mnt)`,
                      `Switch to ${altHub.id} (${altHub.walkDistanceM} m / ${altHub.walkTimeMin} min)`,
                    )}
                  </Button>
                ) : null}
              </div>
            ) : null}

            {success ? (
              <div className="flex items-start gap-2 rounded-control border border-ingub-organik-border bg-ingub-organik-tint p-3 text-xs text-ingub-organik">
                <CheckCircleBoldDuotone size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{success}</span>
              </div>
            ) : null}

            <Button type="submit" size="mobile" className="w-full" disabled={loading}>
              {loading
                ? t('Menyimpan setoran...', 'Recording drop-off...')
                : t('Catat Setoran', 'Record Drop-off')}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">{t('Riwayat Setoran', 'Drop-off History')}</CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentDeposits.length === 0 ? (
            <div className="rounded-control border border-dashed border-border bg-canvas py-6 text-center text-xs text-ink-muted">
              {t(
                'Belum ada riwayat setoran. Mulai catat setoran pertama Anda di atas.',
                'No drop-offs yet. Record your first drop-off above.',
              )}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data.recentDeposits.map((dep) => (
                <div
                  key={dep.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-semibold text-ink-primary">
                      <CategoryIcon category={dep.category} size={14} />
                      <span>
                        {dep.hubId} · {formatCategoryLabel(dep.category, lang)}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] tabular-nums text-ink-muted">
                      {new Date(dep.createdAt).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}
                    </div>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-ink-primary">
                    {dep.weightGram} g
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
