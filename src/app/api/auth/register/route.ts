import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  findNearestHubOnSameSide,
  getCanalSide,
  pointInKelapaGading,
} from '@/lib/geo';
import { findValidOtp } from '@/lib/otp';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120),
  email: z.string().trim().email('Format email tidak valid').max(160),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter').max(128),
  kkNumber: z
    .string()
    .trim()
    .regex(/^\d{6,20}$/, 'Nomor KK harus berupa 6-20 digit angka'),
  address: z.string().trim().min(5, 'Alamat lengkap wajib diisi').max(255),
  rt: z.string().trim().regex(/^\d{1,3}$/, 'Nomor RT harus berupa 1-3 digit angka'),
  rw: z.string().trim().regex(/^\d{1,3}$/, 'Nomor RW harus berupa 1-3 digit angka'),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  verificationCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Kode verifikasi harus 6 digit angka'),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validasi registrasi gagal.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const email = data.email.toLowerCase();

  // Terima titik lokasi rumah di wilayah Kecamatan Kelapa Gading
  if (!pointInKelapaGading(data.lat, data.lng)) {
    return NextResponse.json(
      {
        error: 'Lokasi GPS berada di luar wilayah Kecamatan Kelapa Gading.',
      },
      { status: 400 },
    );
  }

  const existingEmail = await prisma.user.findUnique({ where: { email } });
  if (existingEmail) {
    return NextResponse.json(
      { error: 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.' },
      { status: 409 },
    );
  }

  const existingKk = await prisma.household.findUnique({
    where: { kkNumber: data.kkNumber },
  });
  if (existingKk) {
    return NextResponse.json(
      { error: 'Nomor KK sudah terdaftar pada sistem.' },
      { status: 409 },
    );
  }

  const validCode = await findValidOtp(email, 'REGISTER', data.verificationCode);
  if (!validCode) {
    return NextResponse.json(
      { error: 'Kode verifikasi tidak valid atau sudah kedaluwarsa (batas 5 menit). Klik Kirim Kode lagi.' },
      { status: 400 },
    );
  }

  const canalSide = getCanalSide(data.lat, data.lng);
  const passwordHash = await bcrypt.hash(data.password, 10);

  // Registrasi publik dikunci strictly ke role WARGA
  const created = await prisma.$transaction(async (tx) => {
    await tx.verificationCode.update({
      where: { id: validCode.id },
      data: { used: true },
    });
    return tx.user.create({
      data: {
        name: data.name,
        email,
        passwordHash,
        role: 'WARGA',
        household: {
          create: {
            kkNumber: data.kkNumber,
            address: data.address,
            rt: data.rt.padStart(3, '0'),
            rw: data.rw.padStart(3, '0'),
            lat: data.lat,
            lng: data.lng,
            canalSide,
            complianceState: 'PATUH',
          },
        },
      },
      select: { id: true },
    });
  });

  const hubs = await prisma.microHub.findMany({
    where: { isActive: true },
    select: { id: true, name: true, canalSide: true, lat: true, lng: true },
  });
  const nearest = findNearestHubOnSameSide({ lat: data.lat, lng: data.lng }, hubs);

  return NextResponse.json(
    {
      userId: created.id,
      canalSide,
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
