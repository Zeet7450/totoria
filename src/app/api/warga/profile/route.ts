import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { findValidOtp } from '@/lib/otp';
import { prisma } from '@/lib/prisma';
import { broadcastSse } from '@/lib/sse-bus';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120),
  address: z.string().trim().min(5, 'Alamat lengkap minimal 5 karakter').max(255).optional(),
  rt: z.string().trim().regex(/^\d{1,3}$/, 'Nomor RT harus berupa 1-3 digit angka').optional(),
  rw: z.string().trim().regex(/^\d{1,3}$/, 'Nomor RW harus berupa 1-3 digit angka').optional(),
  verificationCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Kode verifikasi 6 digit wajib diisi untuk mengubah data diri'),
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

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data profil tidak valid atau kode verifikasi belum diisi (6 digit).', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { name, address, rt, rw, verificationCode } = parsed.data;

  const validCode = await findValidOtp(guard.user.email, 'PROFILE_UPDATE', verificationCode);
  if (!validCode) {
    return NextResponse.json(
      { error: 'Kode verifikasi tidak valid atau sudah kedaluwarsa (batas 5 menit). Klik Kirim Kode lagi.' },
      { status: 400 },
    );
  }

  const existingUser = await prisma.user.findUnique({
    where: { id: guard.user.id },
    select: { id: true, name: true },
  });
  const existingHousehold = await prisma.household.findUnique({
    where: { userId: guard.user.id },
  });

  const nextAddress = existingHousehold ? (address ?? existingHousehold.address) : null;
  const nextRt = existingHousehold ? (rt ? rt.padStart(3, '0') : existingHousehold.rt) : null;
  const nextRw = existingHousehold ? (rw ? rw.padStart(3, '0') : existingHousehold.rw) : null;

  const { updatedUser, updatedHousehold, changeLog } = await prisma.$transaction(async (tx) => {
    await tx.verificationCode.update({
      where: { id: validCode.id },
      data: { used: true },
    });

    const user = await tx.user.update({
      where: { id: guard.user.id },
      data: { name },
      select: { id: true, name: true, email: true, role: true, avatarUrl: true },
    });

    let hh = existingHousehold;
    if (existingHousehold && nextAddress !== null && nextRt !== null && nextRw !== null) {
      hh = await tx.household.update({
        where: { id: existingHousehold.id },
        data: {
          address: nextAddress,
          rt: nextRt,
          rw: nextRw,
        },
      });
    }

    const log = await tx.profileChangeLog.create({
      data: {
        userId: guard.user.id,
        oldName: existingUser?.name ?? name,
        newName: name,
        oldAddress: existingHousehold?.address ?? null,
        newAddress: nextAddress,
        oldRt: existingHousehold?.rt ?? null,
        newRt: nextRt,
        oldRw: existingHousehold?.rw ?? null,
        newRw: nextRw,
        verifiedBy: 'EMAIL_OTP',
      },
    });

    return { updatedUser: user, updatedHousehold: hh, changeLog: log };
  });

  // Notify RT/RW dashboard and the resident in real time
  broadcastSse('compliance_alert', {
    type: 'PROFILE_CHANGE_LOGGED',
    userId: guard.user.id,
    userName: updatedUser.name,
    oldRt: changeLog.oldRt,
    newRt: changeLog.newRt,
    oldRw: changeLog.oldRw,
    newRw: changeLog.newRw,
    logId: changeLog.id,
  });

  return NextResponse.json({
    user: updatedUser,
    household: updatedHousehold,
    changeLog,
  });
}
