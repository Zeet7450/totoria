import { NextResponse } from 'next/server';
import { z } from 'zod';
import { issueOtp } from '@/lib/otp';
import { prisma } from '@/lib/prisma';

const sendCodeSchema = z.object({
  email: z.string().trim().email('Format email tidak valid').max(160),
});

const IP_WINDOW_MS = 15 * 60 * 1000; // 15 menit
const IP_MAX_REQUESTS = 10;
const ipHits = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

function isIpRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - IP_WINDOW_MS;
  const recent = (ipHits.get(ip) ?? []).filter((ts) => ts >= windowStart);
  if (recent.length >= IP_MAX_REQUESTS) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

/**
 * POST /api/auth/send-code
 * Mengirim OTP 6 digit untuk registrasi warga dengan batas laju per IP dan per email.
 */
export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (isIpRateLimited(ip)) {
    return NextResponse.json(
      { error: 'Terlalu banyak permintaan dari perangkat ini. Silakan tunggu 15 menit.' },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = sendCodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Masukkan alamat email yang valid terlebih dahulu.' },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.' },
      { status: 409 },
    );
  }

  const result = await issueOtp(email, 'REGISTER');
  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error,
        retryAfterSeconds: result.retryAfterSeconds,
        remainingRequests: result.remainingRequests,
      },
      { status: result.status },
    );
  }

  return NextResponse.json({
    ok: true,
    sentVia: result.sentVia,
    ...(result.deliveredTo ? { deliveredTo: result.deliveredTo } : {}),
    ...(result.demoCode ? { demoCode: result.demoCode } : {}),
    remainingRequests: result.remainingRequests,
    expiresInSeconds: result.expiresInSeconds,
  });
}
