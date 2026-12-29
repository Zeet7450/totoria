import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { findNearestHubOnSameSide } from '@/lib/geo';
import {
  FULL_SLOT_BLOCK_PCT,
  WASTE_CATEGORIES,
  computeDynamicRoute,
  evaluateHubPickup,
} from '@/lib/route-optimizer';
import { broadcastSse } from '@/lib/sse-bus';

const depositSchema = z.object({
  hubId: z.string().trim().min(1),
  category: z.enum(WASTE_CATEGORIES),
  weightGram: z.number().int().min(50, 'Berat minimal 50 gram').max(50000),
  qrToken: z.string().trim().max(200).optional(),
});

/**
 * API setoran sampah QR oleh warga (`POST /api/hubs/deposit`).
 * Menaikkan isi satu kategori kompartemen secara independen dan menyiarkan pembaruan SSE;
 * jika slot terpilih sudah >= 98%, API menolak dengan HTTP 409 beserta saran Hub terdekat
 * tanpa memblokir 3 slot warna lainnya di Hub yang sama.
 */
export async function POST(req: Request) {
  const guard = await requireRole(['WARGA']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = depositSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data setoran tidak valid.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { hubId, category, weightGram, qrToken } = parsed.data;

  const hub = await prisma.microHub.findUnique({
    where: { id: hubId },
    include: { compartments: true },
  });
  if (!hub || !hub.isActive) {
    return NextResponse.json({ error: `Micro-Hub ${hubId} tidak ditemukan.` }, { status: 404 });
  }

  const compartment = hub.compartments.find((c) => c.category === category);
  if (!compartment) {
    return NextResponse.json(
      { error: `Slot ${category} belum dikonfigurasi pada Hub ${hubId}.` },
      { status: 404 },
    );
  }

  // Penuhnya 1 slot tidak memblokir kategori lain di Hub yang sama
  if (compartment.fillPercent >= FULL_SLOT_BLOCK_PCT) {
    const candidateHubs = await prisma.microHub.findMany({
      where: {
        isActive: true,
        id: { not: hubId },
        compartments: {
          some: { category, fillPercent: { lt: FULL_SLOT_BLOCK_PCT } },
        },
      },
      include: { compartments: true },
    });

    const alt = findNearestHubOnSameSide(
      { lat: hub.lat, lng: hub.lng },
      candidateHubs,
    );

    return NextResponse.json(
      {
        error: `Slot ${category} di ${hubId} sudah penuh (${compartment.fillPercent}%). Slot warna lain di ${hubId} tetap dapat digunakan.`,
        hubId,
        category,
        fillPercent: compartment.fillPercent,
        alternativeHub: alt
          ? {
              id: alt.hub.id,
              name: alt.hub.name,
              canalSide: alt.hub.canalSide,
              walkDistanceM: alt.walkDistanceM,
              walkTimeMin: alt.walkTimeMin,
            }
          : null,
      },
      { status: 409 },
    );
  }

  const fillIncrement = Math.max(1, Math.round(weightGram / 180));
  const nextFillPercent = Math.min(100, compartment.fillPercent + fillIncrement);
  const nextWeightGram = compartment.weightGram + weightGram;

  const { deposit, updatedCompartment, updatedCompliance } = await prisma.$transaction(
    async (tx) => {
      const updatedComp = await tx.hubCompartment.update({
        where: { id: compartment.id },
        data: {
          fillPercent: nextFillPercent,
          weightGram: nextWeightGram,
        },
      });

      const createdDeposit = await tx.depositLog.create({
        data: {
          userId: guard.user.id,
          hubId,
          category,
          weightGram,
          qrNonce: qrToken ?? null,
        },
      });

      let complianceState: string | null = null;
      if (category === 'ORGANIK') {
        const hh = await tx.household.findUnique({ where: { userId: guard.user.id } });
        if (hh && hh.complianceState !== 'IZIN_BEPERGIAN') {
          const updatedHh = await tx.household.update({
            where: { id: hh.id },
            data: { complianceState: 'PATUH' },
          });
          complianceState = updatedHh.complianceState;
        } else if (hh) {
          complianceState = hh.complianceState;
        }
      }

      return {
        deposit: createdDeposit,
        updatedCompartment: updatedComp,
        updatedCompliance: complianceState,
      };
    },
  );

  const allHubs = await prisma.microHub.findMany({
    where: { isActive: true },
    include: { compartments: true },
  });
  const updatedHub = allHubs.find((h) => h.id === hubId);
  const hubStatus = updatedHub ? evaluateHubPickup(updatedHub) : null;
  const routeSummary = computeDynamicRoute(allHubs);

  broadcastSse('hub_update', {
    hubId,
    category,
    compartment: updatedCompartment,
    needsPickup: hubStatus?.needsPickup ?? false,
    triggerReasons: hubStatus?.triggerReasons ?? [],
  });
  broadcastSse('route_update', routeSummary);

  if (hubStatus?.needsPickup) {
    broadcastSse('compliance_alert', {
      type: 'HUB_PICKUP_TRIGGERED',
      hubId,
      category,
      fillPercent: nextFillPercent,
      reasons: hubStatus.triggerReasons,
    });
  }

  return NextResponse.json(
    {
      deposit,
      compartment: updatedCompartment,
      needsPickup: hubStatus?.needsPickup ?? false,
      complianceState: updatedCompliance,
      routeSummary,
    },
    { status: 201 },
  );
}
