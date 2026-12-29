import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { broadcastSse } from '@/lib/sse-bus';

const resolveSchema = z.object({
  action: z.enum(['APPROVE_100K', 'APPROVE_200K', 'DISMISS']),
  note: z.string().trim().max(300).optional(),
});

/**
 * Mengesahkan keputusan pengurus RT atas kasus kepatuhan (`POST /api/rt/compliance/[caseId]/resolve`).
 * Mendukung aksi `APPROVE_100K`, `APPROVE_200K`, atau `DISMISS` (kembali Patuh) dan menolak
 * proses ulang pada kasus yang sudah selesai dengan status HTTP 409.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ caseId: string }> },
) {
  const guard = await requireRole(['RT']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { caseId } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = resolveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Aksi penyelesaian kasus tidak valid.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const existing = await prisma.complianceCase.findUnique({
    where: { id: caseId },
    include: { household: { select: { userId: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Kasus kepatuhan tidak ditemukan.' }, { status: 404 });
  }
  if (existing.stage !== 'REVIEW_RT' && existing.stage !== 'SP1') {
    return NextResponse.json(
      { error: 'Kasus kepatuhan ini sudah diselesaikan sebelumnya.' },
      { status: 409 },
    );
  }

  const { action, note } = parsed.data;
  const stageMap = {
    APPROVE_100K: { stage: 'DENDA_100K', fineAmount: 100000, hhState: 'DENDA_100K' },
    APPROVE_200K: { stage: 'DENDA_200K', fineAmount: 200000, hhState: 'DENDA_200K' },
    DISMISS: { stage: 'RESOLVED', fineAmount: 0, hhState: 'PATUH' },
  } as const;

  const target = stageMap[action];

  const result = await prisma.$transaction(async (tx) => {
    const updatedCase = await tx.complianceCase.update({
      where: { id: caseId },
      data: {
        stage: target.stage,
        fineAmount: target.fineAmount,
        approvedBy: guard.user.id,
        note: note ?? null,
      },
    });

    const updatedHousehold = await tx.household.update({
      where: { id: existing.householdId },
      data: { complianceState: target.hhState },
      select: { id: true, kkNumber: true, complianceState: true },
    });

    return { updatedCase, updatedHousehold };
  });

  broadcastSse('compliance_alert', {
    type: 'COMPLIANCE_CASE_RESOLVED',
    caseId,
    userId: existing.household.userId,
    action,
    stage: target.stage,
    fineAmount: target.fineAmount,
    householdId: existing.householdId,
  });

  return NextResponse.json({
    complianceCase: result.updatedCase,
    household: result.updatedHousehold,
  });
}
