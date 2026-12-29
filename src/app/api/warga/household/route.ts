import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  findNearestHubOnSameSide,
  getCanalSide,
  pointInKelapaGading,
} from '@/lib/geo';

const householdSchema = z.object({
  kkNumber: z
    .string()
    .trim()
    .regex(/^\d{6,20}$/, 'Nomor KK harus berupa 6-20 digit angka'),
  address: z.string().trim().min(5, 'Alamat lengkap wajib diisi').max(255),
  rt: z.string().trim().regex(/^\d{1,3}$/, 'Nomor RT harus berupa 1-3 digit angka'),
  rw: z.string().trim().regex(/^\d{1,3}$/, 'Nomor RW harus berupa 1-3 digit angka'),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
});

/**
 * Melengkapi data rumah tangga bagi warga baru hasil login Google OAuth (`POST /api/warga/household`).
 * Memvalidasi nomor KK unik, memastikan koordinat berada di Kelapa Gading, dan menentukan
 * sisi Kali Betik serta rekomendasi Micro-Hub terdekat secara otomatis.
 */
export async function POST(req: Request) {
  const guard = await requireRole(['WARGA']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const existingHousehold = await prisma.household.findUnique({
    where: { userId: guard.user.id },
  });
  if (existingHousehold) {
    return NextResponse.json(
      { error: 'Data rumah tangga sudah terdaftar untuk akun ini.' },
      { status: 409 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = householdSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data rumah belum lengkap atau tidak valid.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  if (!pointInKelapaGading(data.lat, data.lng)) {
    return NextResponse.json(
      { error: 'Lokasi GPS berada di luar wilayah Kecamatan Kelapa Gading.' },
      { status: 400 },
    );
  }

  const existingKk = await prisma.household.findUnique({
    where: { kkNumber: data.kkNumber },
  });
  if (existingKk) {
    return NextResponse.json(
      { error: 'Nomor KK sudah terdaftar pada akun lain.' },
      { status: 409 },
    );
  }

  const canalSide = getCanalSide(data.lat, data.lng);
  const household = await prisma.household.create({
    data: {
      userId: guard.user.id,
      kkNumber: data.kkNumber,
      address: data.address,
      rt: data.rt.padStart(3, '0'),
      rw: data.rw.padStart(3, '0'),
      lat: data.lat,
      lng: data.lng,
      canalSide,
      complianceState: 'PATUH',
    },
  });

  const hubs = await prisma.microHub.findMany({
    where: { isActive: true },
    select: { id: true, name: true, canalSide: true, lat: true, lng: true },
  });
  const nearest = findNearestHubOnSameSide({ lat: data.lat, lng: data.lng }, hubs);

  return NextResponse.json(
    {
      household,
      nearestHub: nearest
        ? {
            id: nearest.hub.id,
            name: nearest.hub.name,
            walkDistanceM: nearest.walkDistanceM,
            walkTimeMin: nearest.walkTimeMin,
          }
        : null,
    },
    { status: 201 },
  );
}
