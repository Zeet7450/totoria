'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { CompostEmblemSvg, OrganicBinEmblemSvg } from '@/components/CivicEmptyGraphic';
import { DesktopHeader } from '@/components/DesktopHeader';
import type { CompartmentData } from '@/components/CompartmentBars';
import type { MapHubItem } from '@/components/KelapaNiasMap';
import {
  CheckCircleBoldDuotone,
  DangerTriangleBoldDuotone,
  RefreshLinear,
} from '@/components/icons';
import { RtCompliancePanel } from '@/components/rt/RtCompliancePanel';
import { RtHubDetailCard } from '@/components/rt/RtHubDetailCard';
import { RtKpiGrid } from '@/components/rt/RtKpiGrid';
import {
  RtOrganicGallery,
  RtOrganicReviewQueue,
  RtProofPreviewModal,
} from '@/components/rt/RtOrganicReviewQueue';
import type {
  ComplianceCaseItem,
  ComplianceSummary,
  GalleryFilter,
  HouseholdItem,
  ProfileChangeItem,
  ProofItem,
  RouteSummary,
} from '@/components/rt/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/lib/i18n';

const KelapaNiasMap = dynamic(
  () => import('@/components/KelapaNiasMap').then((mod) => mod.KelapaNiasMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] w-full items-center justify-center rounded-card border border-border bg-subtle">
        <span className="font-mono text-xs text-ink-muted">Memuat peta...</span>
      </div>
    ),
  },
);

/**
 * Dashboard Pengurus RT (/rt) untuk memantau kapasitas 129 Micro-Hub secara langsung via SSE,
 * memeriksa foto bukti olah organik warga, mengesahkan keputusan sanksi berjenjang, serta
 * meninjau log perubahan data warga yang sudah terverifikasi OTP email.
 */
export default function RtDashboardPage() {
  const { data: session } = useSession();
  const { t } = useLanguage();

  const [hubs, setHubs] = useState<MapHubItem[]>([]);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [proofs, setProofs] = useState<ProofItem[]>([]);
  const [households, setHouseholds] = useState<HouseholdItem[]>([]);
  const [profileChanges, setProfileChanges] = useState<ProfileChangeItem[]>([]);
  const [summary, setSummary] = useState<ComplianceSummary | null>(null);
  const [selectedHubId, setSelectedHubId] = useState<string | null>(null);
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>('ALL');
  const [previewProof, setPreviewProof] = useState<ProofItem | null>(null);
  const [complexFilter, setComplexFilter] = useState<string>('Kelapa Nias');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [hubsRes, complianceRes, proofsRes] = await Promise.all([
        fetch('/api/hubs', { cache: 'no-store' }),
        fetch('/api/rt/compliance', { cache: 'no-store' }),
        fetch('/api/organic-proof', { cache: 'no-store' }),
      ]);

      if (!hubsRes.ok) {
        const body = await hubsRes.json().catch(() => ({}));
        throw new Error(body.error || 'Gagal memuat data Micro-Hub.');
      }
      if (!complianceRes.ok) {
        const body = await complianceRes.json().catch(() => ({}));
        throw new Error(body.error || 'Gagal memuat data kepatuhan KK.');
      }
      if (!proofsRes.ok) {
        const body = await proofsRes.json().catch(() => ({}));
        throw new Error(body.error || 'Gagal memuat antrean bukti organik.');
      }

      const [hubsData, complianceData, proofsData] = await Promise.all([
        hubsRes.json(),
        complianceRes.json(),
        proofsRes.json(),
      ]);

      const nextHubs: MapHubItem[] = hubsData.hubs ?? [];
      setHubs(nextHubs);
      setRouteSummary(hubsData.routeSummary ?? null);
      setSummary(complianceData.summary ?? null);
      setHouseholds(complianceData.households ?? []);
      setProfileChanges(complianceData.profileChanges ?? []);
      setProofs(proofsData.proofs ?? []);

      setSelectedHubId((prev) => {
        if (prev && nextHubs.some((h) => h.id === prev)) return prev;
        const critical = nextHubs.find((h) => h.needsPickup);
        return critical?.id ?? nextHubs[0]?.id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dashboard RT.');
    } finally {
      setLoading(false);
    }
  }, []);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimerRef.current) return;
    refreshTimerRef.current = setTimeout(() => {
      refreshTimerRef.current = null;
      void loadAll();
    }, 300);
  }, [loadAll]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const es = new EventSource('/api/stream');
    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);

    const onHubUpdate = (ev: MessageEvent) => {
      try {
        const payload = JSON.parse(ev.data) as {
          hubId: string;
          category: string;
          compartment: CompartmentData;
          needsPickup?: boolean;
          triggerReasons?: string[];
        };
        setHubs((prev) =>
          prev.map((hub) => {
            if (hub.id !== payload.hubId) return hub;
            const nextComps = hub.compartments.map((c) =>
              c.category === payload.category ? payload.compartment : c,
            );
            const maxFill = Math.max(0, ...nextComps.map((c) => c.fillPercent));
            return {
              ...hub,
              compartments: nextComps,
              needsPickup: payload.needsPickup ?? hub.needsPickup,
              triggerReasons: payload.triggerReasons ?? hub.triggerReasons,
              maxFillPercent: maxFill,
            };
          }),
        );
      } catch {
        scheduleRefresh();
      }
    };

    const onRouteUpdate = (ev: MessageEvent) => {
      try {
        const nextRoute: RouteSummary = JSON.parse(ev.data);
        setRouteSummary(nextRoute);
      } catch {
        scheduleRefresh();
      }
    };

    es.addEventListener('hub_update', onHubUpdate);
    es.addEventListener('route_update', onRouteUpdate);
    es.addEventListener('compliance_alert', scheduleRefresh);

    return () => {
      es.close();
      setSseConnected(false);
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };
  }, [scheduleRefresh]);

  const selectedHub = useMemo(
    () => hubs.find((h) => h.id === selectedHubId) ?? hubs[0] ?? null,
    [hubs, selectedHubId],
  );

  const pendingProofs = useMemo(
    () => proofs.filter((p) => p.rtStatus === 'PENDING_RT'),
    [proofs],
  );

  const complexOptions = useMemo(
    () => Array.from(new Set(hubs.map((h) => h.complexName ?? 'Kelapa Nias'))),
    [hubs],
  );

  const matrixHubs = useMemo(
    () =>
      complexFilter === 'ALL'
        ? hubs
        : hubs.filter((h) => (h.complexName ?? 'Kelapa Nias') === complexFilter),
    [hubs, complexFilter],
  );

  const filteredGalleryProofs = useMemo(
    () =>
      galleryFilter === 'ALL'
        ? proofs
        : proofs.filter((p) => p.method === galleryFilter),
    [proofs, galleryFilter],
  );

  const reviewCases = useMemo(() => {
    const items: Array<{ household: HouseholdItem; caseItem: ComplianceCaseItem }> = [];
    for (const hh of households) {
      for (const c of hh.cases) {
        if (c.stage === 'REVIEW_RT' || c.stage === 'SP1') {
          items.push({ household: hh, caseItem: c });
        }
      }
    }
    return items;
  }, [households]);

  const criticalHubCount = useMemo(
    () => hubs.filter((h) => h.needsPickup).length,
    [hubs],
  );

  const organicStats = useMemo(() => {
    let totalOrganicGram = 0;
    let organicReadyHubCount = 0;
    for (const hub of hubs) {
      const org = hub.compartments.find((c) => c.category === 'ORGANIK');
      if (org) {
        totalOrganicGram += org.weightGram;
        if (org.fillPercent >= 80 || org.organicAgeHours >= 48) {
          organicReadyHubCount += 1;
        }
      }
    }
    const approvedProofCount = proofs.filter((p) => p.rtStatus === 'APPROVED').length;
    const totalOrganicKg = Number((totalOrganicGram / 1000).toFixed(1));
    const estimatedCompostKg = Number(((totalOrganicKg + approvedProofCount * 2.5) * 0.35).toFixed(1));
    return {
      totalOrganicKg,
      estimatedCompostKg,
      organicReadyHubCount,
    };
  }, [hubs, proofs]);

  async function handleReviewProof(proofId: string, decision: 'APPROVED' | 'REJECTED') {
    setActionBusyId(proofId);
    setActionMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/rt/organic-proof/${proofId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          note:
            decision === 'APPROVED'
              ? 'Foto pengolahan organik sudah sesuai.'
              : 'Foto belum jelas atau tidak sesuai metode.',
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Gagal memperbarui status bukti.');
      setActionMessage(
        decision === 'APPROVED'
          ? t('Bukti organik disetujui. Status warga kembali Patuh.', 'Proof approved. Resident is compliant.')
          : t('Bukti organik ditolak.', 'Organic proof rejected.'),
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses audit bukti.');
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleResolveCase(
    caseId: string,
    action: 'APPROVE_100K' | 'APPROVE_200K' | 'DISMISS',
  ) {
    setActionBusyId(caseId);
    setActionMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/rt/compliance/${caseId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          note:
            action === 'DISMISS'
              ? 'Kasus dibatalkan oleh pengurus RT; KK dinyatakan Patuh.'
              : `Keputusan sanksi administratif disahkan RT (${action}).`,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Gagal menyelesaikan kasus.');
      setActionMessage(t('Keputusan RT sudah disimpan.', 'RT decision saved.'));
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses kasus.');
    } finally {
      setActionBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <DesktopHeader
        title={t('Dashboard Pengurus RT', 'RT Officer Dashboard')}
        subtitle={t('Area Pilot Kelapa Nias · Kepatuhan Organik', 'Kelapa Nias Pilot · Organic Compliance')}
        roleLabel={t('Pengurus RT', 'RT Officer')}
        activeNav="rt"
        sseConnected={sseConnected}
        userName={session?.user?.name}
      />

      <main className="px-4 py-6 sm:px-6 lg:pl-[284px] lg:pr-8">
        <div className="space-y-5">
          {error ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-ingub-b3-border bg-ingub-b3-tint px-4 py-3 text-sm text-ingub-b3"
            >
              <span className="inline-flex items-center gap-2">
                <DangerTriangleBoldDuotone size={16} aria-hidden="true" />
                {error}
              </span>
              <Button type="button" variant="secondary" size="sm" onClick={() => void loadAll()}>
                <RefreshLinear size={14} aria-hidden="true" />
                {t('Muat Ulang', 'Reload')}
              </Button>
            </div>
          ) : null}

          {actionMessage ? (
            <div className="flex items-center gap-2 rounded-control border border-ingub-organik-border bg-ingub-organik-tint px-4 py-2.5 text-sm text-ingub-organik">
              <CheckCircleBoldDuotone size={16} aria-hidden="true" />
              <span>{actionMessage}</span>
            </div>
          ) : null}

          <RtKpiGrid
            loading={loading}
            totalHubs={hubs.length}
            criticalHubCount={criticalHubCount}
            summary={summary}
            pendingProofCount={pendingProofs.length}
            reviewCaseCount={reviewCases.length}
          />

          <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-heading text-base font-bold text-ink-primary">
                    {t(
                      `Peta Jaringan Micro-Hub (${hubs.length} Titik)`,
                      `Micro-Hub Network Map (${hubs.length} Hubs)`,
                    )}
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    {t(
                      'Fokus otomatis ke area terdekat. Zoom keluar untuk sebaran semua komplek, zoom masuk untuk detail 4 slot.',
                      'Auto-focused on nearest area. Zoom out for all complexes, zoom in for 4-slot detail.',
                    )}
                  </p>
                </div>
                {routeSummary ? (
                  <Badge variant="organik" className="font-mono tabular-nums">
                    {routeSummary.triggeredHubCount} {t('titik jemput aktif', 'active stops')}
                  </Badge>
                ) : null}
              </div>

              <KelapaNiasMap
                hubs={hubs}
                selectedHubId={selectedHubId}
                onSelectHub={setSelectedHubId}
                routeStops={routeSummary?.stops}
                heightClassName="h-[520px]"
              />

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">
                    {t(
                      'Pemantauan Kompos & Efektivitas Organik',
                      'Compost & Organic Yield Monitoring',
                    )}
                  </CardTitle>
                  <CardDescription>
                    {t(
                      'Pantau serapan sampah organik Hub dan estimasi hasil pupuk kompos siap pakai.',
                      'Track Hub organic intake and estimated usable compost fertilizer output.',
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="flex items-center gap-3 rounded-control border border-border bg-canvas p-3">
                      <OrganicBinEmblemSvg className="h-11 w-11 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-ink-secondary">
                          {t('Organik Terkumpul', 'Organic Collected')}
                        </p>
                        <p className="font-mono text-lg font-bold tabular-nums text-ink-primary">
                          {loading ? '--' : `${organicStats.totalOrganicKg} kg`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-control border border-ingub-organik-border bg-ingub-organik-tint/50 p-3">
                      <CompostEmblemSvg className="h-11 w-11 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-ingub-organik">
                          {t('Estimasi Pupuk Kompos', 'Est. Compost Yield')}
                        </p>
                        <p className="font-mono text-lg font-bold tabular-nums text-ingub-organik">
                          {loading ? '--' : `${organicStats.estimatedCompostKg} kg`}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col justify-center rounded-control border border-border bg-canvas p-3">
                      <p className="text-[11px] font-medium text-ink-secondary">
                        {t('Hub Organik Siap Jemput', 'Organic Hubs Ready')}
                      </p>
                      <p className="font-mono text-lg font-bold tabular-nums text-ink-primary">
                        {loading ? '--' : `${organicStats.organicReadyHubCount} / ${hubs.length}`}
                      </p>
                      <p className="text-[10px] text-ink-secondary">
                        {t('≥ 80% penuh atau ≥ 48 jam', '≥ 80% full or ≥ 48h')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-sm">
                        {t(
                          `Ringkasan Micro-Hub (${matrixHubs.length}/${hubs.length})`,
                          `Micro-Hub Summary (${matrixHubs.length}/${hubs.length})`,
                        )}
                      </CardTitle>
                      <CardDescription>
                        {t(
                          'Angka menunjukkan slot tertinggi di masing-masing Hub.',
                          'Values show the highest slot fill in each Hub.',
                        )}
                      </CardDescription>
                    </div>
                    <select
                      aria-label={t('Filter komplek Micro-Hub', 'Filter Micro-Hub complex')}
                      value={complexFilter}
                      onChange={(e) => setComplexFilter(e.target.value)}
                      className="h-9 rounded-control border border-border-strong bg-white px-2.5 text-xs font-medium text-ink-primary focus:outline-none focus:ring-2 focus:ring-ink-primary"
                    >
                      {complexOptions.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                      <option value="ALL">
                        {t(`Semua Komplek (${hubs.length})`, `All Complexes (${hubs.length})`)}
                      </option>
                    </select>
                  </div>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <div key={i} className="h-16 animate-pulse rounded-control bg-subtle" />
                      ))}
                    </div>
                  ) : matrixHubs.length === 0 ? (
                    <p className="rounded-control border border-dashed border-border bg-canvas px-4 py-8 text-center text-xs text-ink-secondary">
                      {t(
                        'Tidak ada Micro-Hub untuk filter komplek ini.',
                        'No Micro-Hubs match this complex filter.',
                      )}
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                      {matrixHubs.map((hub) => {
                        const active = hub.id === selectedHub?.id;
                        return (
                          <button
                            key={hub.id}
                            type="button"
                            onClick={() => setSelectedHubId(hub.id)}
                            className={`rounded-control border p-2.5 text-left transition-colors ${
                              active
                                ? 'border-ink-primary bg-subtle'
                                : hub.needsPickup
                                  ? 'border-ingub-b3-border bg-ingub-b3-tint'
                                  : 'border-border bg-surface hover:bg-subtle'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs font-bold text-ink-primary">
                                {hub.id}
                              </span>
                              <span
                                className={`font-mono text-[11px] font-semibold tabular-nums ${
                                  hub.needsPickup ? 'text-ingub-b3' : 'text-ink-muted'
                                }`}
                              >
                                {hub.maxFillPercent}%
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[10px] text-ink-secondary">
                              {hub.complexName ?? (hub.canalSide === 'utara' ? t('Utara', 'North') : t('Selatan', 'South'))}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              <RtOrganicGallery
                loading={loading}
                proofs={filteredGalleryProofs}
                galleryFilter={galleryFilter}
                onFilterChange={setGalleryFilter}
                onPreview={setPreviewProof}
              />
            </div>

            <div className="space-y-4 lg:col-span-4">
              <RtHubDetailCard selectedHub={selectedHub} />

              <RtOrganicReviewQueue
                loading={loading}
                pendingProofs={pendingProofs}
                actionBusyId={actionBusyId}
                onPreview={setPreviewProof}
                onReview={handleReviewProof}
              />

              <RtCompliancePanel
                loading={loading}
                reviewCases={reviewCases}
                profileChanges={profileChanges}
                actionBusyId={actionBusyId}
                onResolveCase={handleResolveCase}
              />
            </div>
          </section>
        </div>
      </main>

      <RtProofPreviewModal proof={previewProof} onClose={() => setPreviewProof(null)} />
    </div>
  );
}
