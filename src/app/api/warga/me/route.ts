import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { findNearestHubOnSameSide, manhattanDistanceM } from '@/lib/geo';
import { evaluateHubPickup } from '@/lib/route-optimizer';

export async function GET() {
  const guard = await requireRole(['WARGA']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const [user, rawHubs, recentDeposits, recentOrganicProofs] = await Promise.all([
    prisma.user.findUnique({
      where: { id: guard.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        household: {
          include: {
            cases: { orderBy: { createdAt: 'desc' }, take: 5 },
          },
        },
      },
    }),
    prisma.microHub.findMany({
      where: { isActive: true },
      include: { compartments: true },
    }),
    prisma.depositLog.findMany({
      where: { userId: guard.user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { hub: { select: { id: true, name: true } } },
    }),
    prisma.organicProof.findMany({
      where: { userId: guard.user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  if (!user) {
    return NextResponse.json({ error: 'Akun warga tidak ditemukan.' }, { status: 404 });
  }

  const origin = user.household
    ? { lat: user.household.lat, lng: user.household.lng }
    : { lat: -6.15261, lng: 106.91085 };

  const allHubs = rawHubs
    .map((hub) => {
      const status = evaluateHubPickup(hub);
      return {
        id: hub.id,
        name: hub.name,
        complexName: hub.complexName,
        canalSide: hub.canalSide,
        lat: hub.lat,
        lng: hub.lng,
        needsPickup: status.needsPickup,
        triggerReasons: status.triggerReasons,
        maxFillPercent: status.maxFillPercent,
        compartments: hub.compartments,
      };
    })
    .sort((a, b) => manhattanDistanceM(origin, a) - manhattanDistanceM(origin, b));

  const hubs = allHubs;

  const nearestHub = user.household
    ? findNearestHubOnSameSide(
        { lat: user.household.lat, lng: user.household.lng },
        allHubs,
      )
    : null;

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
    },
    household: user.household,
    nearestHub: nearestHub
      ? {
          id: nearestHub.hub.id,
          walkDistanceM: nearestHub.walkDistanceM,
          walkTimeMin: nearestHub.walkTimeMin,
        }
      : null,
    hubs,
    recentDeposits,
    recentOrganicProofs,
  });
}
