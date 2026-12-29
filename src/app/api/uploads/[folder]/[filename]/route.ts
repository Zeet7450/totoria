import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';

const ALLOWED_FOLDERS = new Set(['avatars', 'organic']);
const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

/**
 * GET /api/uploads/[folder]/[filename]
 * Menyajikan foto unggahan warga (avatar & bukti pengolahan organik) secara terautentikasi.
 * Melindungi dari path traversal melalui allowlist folder dan path.basename, serta mencegah
 * caching publik di CDN/proxy bersama dengan Cache-Control: private.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ folder: string; filename: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Autentikasi diperlukan untuk mengakses file unggahan.' },
      { status: 401 },
    );
  }

  const { folder, filename } = await context.params;
  if (!ALLOWED_FOLDERS.has(folder)) {
    return NextResponse.json({ error: 'Folder tidak valid.' }, { status: 400 });
  }

  // Tolak karakter pemisah path (POSIX & Windows) serta urutan '..' secara ketat lintas-OS
  if (
    filename.includes('/') ||
    filename.includes('\\') ||
    filename.includes('..') ||
    !/^[a-zA-Z0-9._-]+$/.test(filename)
  ) {
    return NextResponse.json({ error: 'Nama file tidak valid.' }, { status: 400 });
  }

  const safeName = path.basename(filename);
  const ext = path.extname(safeName).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ error: 'Format file tidak didukung.' }, { status: 400 });
  }

  const filePath = path.join(process.cwd(), 'public', 'uploads', folder, safeName);
  try {
    const buffer = await readFile(filePath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 404 });
  }
}
