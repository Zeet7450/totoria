import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * Mengambil ringkasan kepatuhan rumah tangga, kasus sanksi, jumlah foto menunggu tinjauan,
 * dan log perubahan data warga yang lolos OTP (`GET /api/rt/compliance`).
 * Khusus untuk peran Pengurus RT agar privasi data KK warga tetap terjaga.
 */
export async function GET() {
  const guard = await requireRole(['RT']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const [households, pendingProofs, profileChanges] = await Promise.all([
    prisma.household.findMany({
      orderBy: [{ rt: 'asc' }, { kkNumber: 'asc' }],
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            deposits: {
              orderBy: { createdAt: 'desc' },
              take: 5,
            },
            organicProofs: {
              orderBy: { createdAt: 'desc' },
              take: 5,
            },
          },
        },
        cases: {
          orderBy: { createdAt: 'desc' },
        },
      },
    }),
    prisma.organicProof.count({ where: { rtStatus: 'PENDING_RT' } }),
    prisma.profileChangeLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        user: { select: { name: true, email: true } },
      },
    }),
  ]);

  const counts = {
    totalHouseholds: households.length,
    PATUH: 0,
    SP1: 0,
    REVIEW_RT: 0,
    DENDA_100K: 0,
    DENDA_200K: 0,
    IZIN_BEPERGIAN: 0,
    pendingProofs,
  };

  for (const hh of households) {
    switch (hh.complianceState) {
      case 'PATUH':
        counts.PATUH += 1;
        break;
      case 'SP1':
        counts.SP1 += 1;
        break;
      case 'REVIEW_RT':
        counts.REVIEW_RT += 1;
        break;
      case 'DENDA_100K':
        counts.DENDA_100K += 1;
        break;
      case 'DENDA_200K':
        counts.DENDA_200K += 1;
        break;
      case 'IZIN_BEPERGIAN':
        counts.IZIN_BEPERGIAN += 1;
        break;
    }
  }

  const compliancePct =
    counts.totalHouseholds > 0
      ? Number(
          (((counts.PATUH + counts.IZIN_BEPERGIAN) / counts.totalHouseholds) * 100).toFixed(1),
        )
      : 100;

  return NextResponse.json({
    summary: { ...counts, compliancePct },
    households,
    profileChanges,
  });
}
