import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { pointInKelapaGading } from '@/lib/geo';
import { getStorageAdapter } from '@/lib/adapters/storage';
import { getOrganicVerifier, type OrganicMethod } from '@/lib/adapters/verifier';
import { broadcastSse } from '@/lib/sse-bus';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const ALLOWED_METHODS: readonly OrganicMethod[] = ['KOMPOSTER', 'BIOPORI', 'MAGGOT'];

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
 * Mengambil daftar bukti olah organik (`GET /api/organic-proof`).
 * Warga hanya menerima foto miliknya sendiri, sedangkan pengurus RT menerima seluruh
 * laporan warga untuk keperluan audit dan galeri dokumentasi.
 */
export async function GET() {
  const guard = await requireRole(['WARGA', 'RT']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const proofs = await prisma.organicProof.findMany({
    where: guard.user.role === 'WARGA' ? { userId: guard.user.id } : undefined,
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          household: { select: { kkNumber: true, rt: true, rw: true, address: true } },
        },
      },
    },
  });

  return NextResponse.json({ proofs });
}

/**
 * Mengunggah foto bukti pengolahan sampah organik rumah tangga (`POST /api/organic-proof`).
 * Memeriksa MIME, magic-byte gambar, batas ukuran 5 MB, geofence Kelapa Gading, serta hash
 * SHA-256 anti-duplikat (409) sebelum menyimpan file dan meneruskannya ke antrean audit RT.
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
    return NextResponse.json(
      { error: 'Form multipart/form-data tidak valid.' },
      { status: 400 },
    );
  }

  const photo = formData.get('photo');
  const rawLat = formData.get('lat');
  const rawLng = formData.get('lng');
  const rawMethod = formData.get('method');

  if (!(photo instanceof File)) {
    return NextResponse.json({ error: 'File foto (photo) wajib diunggah.' }, { status: 400 });
  }

  const ext = ALLOWED_MIMES[photo.type];
  if (!ext) {
    return NextResponse.json(
      { error: 'Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.' },
      { status: 400 },
    );
  }

  if (photo.size <= 0 || photo.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: 'Ukuran foto harus antara 1 byte dan 5 MB.' },
      { status: 400 },
    );
  }

  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      { error: 'Koordinat GPS (lat, lng) wajib berupa angka valid.' },
      { status: 400 },
    );
  }

  if (!pointInKelapaGading(lat, lng)) {
    return NextResponse.json(
      {
        error:
          'Lokasi GPS berada di luar wilayah Kecamatan Kelapa Gading.',
      },
      { status: 400 },
    );
  }

  const methodStr = typeof rawMethod === 'string' ? rawMethod.toUpperCase() : '';
  if (!(ALLOWED_METHODS as readonly string[]).includes(methodStr)) {
    return NextResponse.json(
      { error: 'Metode pengolahan harus KOMPOSTER, BIOPORI, atau MAGGOT.' },
      { status: 400 },
    );
  }
  const method = methodStr as OrganicMethod;

  const buffer = Buffer.from(await photo.arrayBuffer());
  if (!hasValidImageMagicBytes(buffer, photo.type)) {
    return NextResponse.json(
      { error: 'Isi file gambar tidak sesuai dengan MIME type.' },
      { status: 400 },
    );
  }

  // Deteksi duplikat file via SHA-256 hash
  const sha256Hash = createHash('sha256').update(buffer).digest('hex');
  const existing = await prisma.organicProof.findUnique({ where: { sha256Hash } });
  if (existing) {
    return NextResponse.json(
      {
        error: 'Foto duplikat terdeteksi (SHA-256 hash sudah pernah diunggah sebelumnya).',
        sha256Hash,
      },
      { status: 409 },
    );
  }

  const storage = getStorageAdapter();
  const saved = await storage.save({
    buffer,
    filename: `${sha256Hash}.${ext}`,
    contentType: photo.type,
  });

  const verifier = getOrganicVerifier();
  const verification = await verifier.verify({
    buffer,
    contentType: photo.type,
    method,
  });

  const proof = await prisma.organicProof.create({
    data: {
      userId: guard.user.id,
      imageUrl: saved.imageUrl,
      sha256Hash,
      method,
      lat,
      lng,
      insideFence: true,
      aiLabel: verification.aiLabel,
      aiConfidence: verification.aiConfidence,
      rtStatus: verification.rtStatus,
    },
  });

  broadcastSse('compliance_alert', {
    type: 'NEW_ORGANIC_PROOF',
    proofId: proof.id,
    userId: guard.user.id,
    userName: guard.user.name,
    method,
    aiLabel: proof.aiLabel,
  });

  return NextResponse.json(
    {
      proof,
      storageDriver: saved.driver,
      verifierProvider: verification.provider,
    },
    { status: 201 },
  );
}
