import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { broadcastSse } from '@/lib/sse-bus';

const reviewSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().trim().max(300).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireRole(['RT']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data keputusan audit RT tidak valid.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const existing = await prisma.organicProof.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: 'Bukti organik tidak ditemukan.' }, { status: 404 });
  }
  if (existing.rtStatus !== 'PENDING_RT') {
    return NextResponse.json(
      { error: 'Bukti organik ini sudah ditinjau sebelumnya.' },
      { status: 409 },
    );
  }

  const { decision, note } = parsed.data;

  const updated = await prisma.$transaction(async (tx) => {
    const proof = await tx.organicProof.update({
      where: { id },
      data: {
        rtStatus: decision,
        rtNote: note ?? null,
        reviewedBy: guard.user.id,
        reviewedAt: new Date(),
      },
    });

    if (decision === 'APPROVED') {
      const hh = await tx.household.findUnique({ where: { userId: existing.userId } });
      if (hh) {
        if (hh.complianceState !== 'IZIN_BEPERGIAN') {
          await tx.household.update({
            where: { id: hh.id },
            data: { complianceState: 'PATUH' },
          });
        }
        await tx.complianceCase.updateMany({
          where: {
            householdId: hh.id,
            stage: { in: ['SP1', 'REVIEW_RT'] },
          },
          data: {
            stage: 'RESOLVED',
            approvedBy: guard.user.id,
            note: note ?? 'Bukti pengolahan organik disetujui RT.',
          },
        });
      }
    }

    return proof;
  });

  broadcastSse('compliance_alert', {
    type: 'ORGANIC_PROOF_REVIEWED',
    proofId: updated.id,
    userId: existing.userId,
    decision,
    reviewedBy: guard.user.name,
  });

  return NextResponse.json({ proof: updated });
}
