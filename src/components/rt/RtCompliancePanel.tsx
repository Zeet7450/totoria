'use client';

import { CivicEmptyHubSvg } from '@/components/CivicEmptyGraphic';
import { ShieldCheckBoldDuotone } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/lib/i18n';
import { formatComplianceStage } from '@/lib/labels';
import {
  COMPLIANCE_BADGE,
  type ComplianceCaseItem,
  type HouseholdItem,
  type ProfileChangeItem,
} from './types';

interface RtCompliancePanelProps {
  loading: boolean;
  reviewCases: Array<{ household: HouseholdItem; caseItem: ComplianceCaseItem }>;
  profileChanges: ProfileChangeItem[];
  actionBusyId: string | null;
  onResolveCase: (
    caseId: string,
    action: 'APPROVE_100K' | 'APPROVE_200K' | 'DISMISS',
  ) => Promise<void>;
}

/**
 * Panel persetujuan sanksi berjenjang RT dan log audit perubahan data warga.
 * Aturan bisnis penting: denda administratif hanya berlaku setelah disahkan manual oleh
 * pengurus RT, dan setiap ubah nama/alamat/RT-RW wajib lolos verifikasi OTP email.
 */
export function RtCompliancePanel({
  loading,
  reviewCases,
  profileChanges,
  actionBusyId,
  onResolveCase,
}: RtCompliancePanelProps) {
  const { lang, t } = useLanguage();

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-1.5 text-sm">
              <ShieldCheckBoldDuotone size={16} aria-hidden="true" />
              {t('Persetujuan Sanksi RT', 'RT Sanction Approval')}
            </CardTitle>
            {reviewCases.length > 0 ? (
              <Badge variant="b3">
                {reviewCases.length}{' '}
                {t(
                  'tinjauan KK',
                  reviewCases.length === 1 ? 'household review' : 'household reviews',
                )}
              </Badge>
            ) : (
              <span className="whitespace-nowrap text-xs font-medium text-ink-muted">
                {t('Tidak ada tinjauan', 'None pending')}
              </span>
            )}
          </div>
          <CardDescription>
            {t(
              'Denda hanya berlaku setelah disahkan langsung oleh pengurus RT.',
              'Fines only apply after explicit RT officer approval.',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="h-24 animate-pulse rounded-control bg-subtle" />
          ) : reviewCases.length === 0 ? (
            <div className="overflow-hidden rounded-control border border-border bg-canvas p-3">
              <CivicEmptyHubSvg className="mx-auto h-20 w-full max-w-[260px]" />
              <p className="mt-2 text-center text-xs text-ink-secondary">
                {t(
                  'Tidak ada kasus yang menunggu keputusan RT.',
                  'No cases awaiting RT decision.',
                )}
              </p>
            </div>
          ) : (
            reviewCases.map(({ household, caseItem }) => (
              <div
                key={caseItem.id}
                className="space-y-2.5 rounded-control border border-ingub-anorganik-border bg-ingub-anorganik-tint/60 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-ink-primary">
                      {household.user.name}
                    </p>
                    <p className="font-mono text-[10px] tabular-nums text-ink-secondary">
                      KK {household.kkNumber} · RT {household.rt}/RW {household.rw}
                    </p>
                  </div>
                  <Badge variant={COMPLIANCE_BADGE[caseItem.stage] ?? 'neutral'}>
                    {formatComplianceStage(caseItem.stage, lang)}
                  </Badge>
                </div>
                <p className="text-[11px] text-ink-primary">{caseItem.reason}</p>
                <div className="space-y-1.5">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="h-8 px-2 text-xs"
                      disabled={actionBusyId === caseItem.id}
                      onClick={() => void onResolveCase(caseItem.id, 'APPROVE_100K')}
                    >
                      {t('Denda 100rb', 'Fine 100k')}
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="h-8 px-2 text-xs"
                      disabled={actionBusyId === caseItem.id}
                      onClick={() => void onResolveCase(caseItem.id, 'APPROVE_200K')}
                    >
                      {t('Denda 200rb', 'Fine 200k')}
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="h-8 w-full px-2 text-xs"
                    disabled={actionBusyId === caseItem.id}
                    onClick={() => void onResolveCase(caseItem.id, 'DISMISS')}
                  >
                    {t('Batalkan (Patuh)', 'Dismiss Case')}
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm">
              {t('Log Perubahan Data Warga', 'Resident Profile Changes')}
            </CardTitle>
            <Badge variant="canal" className="font-mono text-[10px]">
              {profileChanges.length}
            </Badge>
          </div>
          <CardDescription>
            {t(
              'Riwayat perubahan nama, alamat, dan RT/RW yang sudah lolos OTP email.',
              'Verified name, address, and RT/RW updates approved via email OTP.',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {loading ? (
            <div className="space-y-2">
              <div className="h-14 animate-pulse rounded-control bg-subtle" />
              <div className="h-14 animate-pulse rounded-control bg-subtle" />
            </div>
          ) : profileChanges.length === 0 ? (
            <p className="rounded-control border border-dashed border-border bg-canvas px-3 py-4 text-center text-xs text-ink-muted">
              {t(
                'Belum ada perubahan data warga tercatat.',
                'No verified resident profile changes yet.',
              )}
            </p>
          ) : (
            profileChanges.map((item) => (
              <div
                key={item.id}
                className="space-y-1 rounded-control border border-border bg-canvas p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-ink-primary">
                    {item.newName}
                  </span>
                  <Badge variant="organik" className="text-[9px]">
                    {t('OTP Valid', 'OTP Verified')}
                  </Badge>
                </div>
                {item.oldRt !== item.newRt || item.oldRw !== item.newRw ? (
                  <div className="font-mono text-[10px] tabular-nums text-canal">
                    RT {item.oldRt ?? '-'}/RW {item.oldRw ?? '-'} -&gt; RT {item.newRt ?? '-'}/RW {item.newRw ?? '-'}
                  </div>
                ) : null}
                {item.oldAddress !== item.newAddress && item.newAddress ? (
                  <div className="truncate text-[11px] text-ink-secondary">
                    {item.newAddress}
                  </div>
                ) : null}
                <div className="font-mono text-[10px] tabular-nums text-ink-muted">
                  {new Date(item.createdAt).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </>
  );
}
