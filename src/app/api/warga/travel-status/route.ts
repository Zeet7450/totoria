import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const travelStatusSchema = z.object({
  travelUntil: z.string().datetime({ offset: true }).nullable(),
  note: z.string().trim().max(240).optional().nullable(),
});

export async function PATCH(req: Request) {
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

  const parsed = travelStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Format status izin bepergian tidak valid.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const household = await prisma.household.findUnique({
    where: { userId: guard.user.id },
  });
  if (!household) {
    return NextResponse.json(
      { error: 'Data rumah tangga (KK) belum terdaftar untuk akun ini.' },
      { status: 404 },
    );
  }

  const { travelUntil, note } = parsed.data;
  const parsedDate = travelUntil ? new Date(travelUntil) : null;
  const isFutureTravel = parsedDate !== null && parsedDate.getTime() > Date.now();

  if (parsedDate !== null && !isFutureTravel) {
    return NextResponse.json(
      { error: 'Tanggal selesai izin bepergian harus berada di masa mendatang.' },
      { status: 400 },
    );
  }

  const nextState = isFutureTravel
    ? 'IZIN_BEPERGIAN'
    : household.complianceState === 'IZIN_BEPERGIAN'
      ? 'PATUH'
      : household.complianceState;

  const updated = await prisma.household.update({
    where: { id: household.id },
    data: {
      travelUntil: parsedDate,
      travelNote: isFutureTravel ? (note ?? null) : null,
      complianceState: nextState,
    },
    select: {
      id: true,
      complianceState: true,
      travelUntil: true,
      travelNote: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ household: updated });
}
