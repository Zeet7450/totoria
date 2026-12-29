import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const MAX_AVATAR_BYTES = 3 * 1024 * 1024; // 3 MB
const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function hasValidImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

/**
 * Mengunggah atau mengganti foto profil warga (`POST /api/warga/avatar`).
 * Memvalidasi format JPG/PNG/WebP, batas 3 MB, serta magic-byte asli sebelum menyimpan
 * file ke penyimpanan lokal privat dan memperbarui URL avatar di database.
 */
export async function POST(req: Request) {
  const guard = await requireRole(['WARGA']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Form upload tidak valid.' }, { status: 400 });
  }

  const file = formData.get('avatar');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File foto profil wajib dipilih.' }, { status: 400 });
  }

  const ext = ALLOWED_MIMES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: 'Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.' },
      { status: 400 },
    );
  }

  if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
    return NextResponse.json(
      { error: 'Ukuran foto maksimal 3 MB.' },
      { status: 400 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!hasValidImageMagicBytes(buffer, file.type)) {
    return NextResponse.json(
      { error: 'Isi file gambar tidak sesuai dengan formatnya.' },
      { status: 400 },
    );
  }

  let avatarUrl: string;
  if (process.env.VERCEL === '1') {
    avatarUrl = `data:${file.type};base64,${buffer.toString('base64')}`;
  } else {
    const dir = path.join(process.cwd(), 'public', 'uploads', 'avatars');
    await mkdir(dir, { recursive: true });
    const safeUserId = guard.user.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `${safeUserId}-${Date.now()}.${ext}`;
    await writeFile(path.join(dir, filename), buffer);
    avatarUrl = `/api/uploads/avatars/${filename}`;
  }

  await prisma.user.update({
    where: { id: guard.user.id },
    data: { avatarUrl },
  });

  return NextResponse.json({ avatarUrl });
}

/**
 * Menghapus foto profil warga saat ini (`DELETE /api/warga/avatar`).
 * Mengosongkan kolom `avatarUrl` sehingga tampilan kembali memakai inisial nama pengguna.
 */
export async function DELETE() {
  const guard = await requireRole(['WARGA']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  await prisma.user.update({
    where: { id: guard.user.id },
    data: { avatarUrl: null },
  });

  return NextResponse.json({ avatarUrl: null });
}
