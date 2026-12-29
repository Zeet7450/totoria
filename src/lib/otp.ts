import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { prisma } from './prisma';
import { sendVerificationEmail, type OtpPurpose } from './adapters/mailer';

export const OTP_TTL_MS = 5 * 60 * 1000; // 5 menit
export const OTP_MAX_REQUESTS = 3;
export const OTP_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 jam
export const OTP_MAX_FAILED_ATTEMPTS = 5;

const failedAttempts = new Map<string, { count: number; resetAt: number }>();

/**
 * Menghitung hash HMAC-SHA256 untuk kode OTP sehingga database tidak menyimpan OTP plaintext.
 */
export function hashOtpCode(email: string, purpose: OtpPurpose, code: string): string {
  const secret = process.env.AUTH_SECRET || 'totoria-otp-fallback-secret';
  return createHmac('sha256', secret)
    .update(`${email.trim().toLowerCase()}:${purpose}:${code.trim()}`)
    .digest('hex');
}

/**
 * Membandingkan dua string secara constant-time untuk mencegah timing attack.
 */
export function safeEqualHex(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

export type IssueOtpResult =
  | {
      ok: true;
      sentVia: 'resend' | 'resend_sandbox' | 'demo';
      deliveredTo?: string;
      demoCode?: string;
      remainingRequests: number;
      expiresInSeconds: number;
    }
  | {
      ok: false;
      status: 429 | 502;
      error: string;
      retryAfterSeconds?: number;
      remainingRequests: number;
    };

function formatWaitDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.ceil((seconds % 3600) / 60);
  if (hours > 0 && minutes > 0) return `${hours} jam ${minutes} menit`;
  if (hours > 0) return `${hours} jam`;
  return `${Math.max(1, minutes)} menit`;
}

/**
 * Menerbitkan OTP 6 digit baru dengan kebijakan cooldown (maksimal 3 permintaan / 6 jam)
 * dan menyimpan hash HMAC-SHA256 ke tabel VerificationCode.
 */
export async function issueOtp(emailInput: string, purpose: OtpPurpose): Promise<IssueOtpResult> {
  const email = emailInput.trim().toLowerCase();
  const windowStart = new Date(Date.now() - OTP_COOLDOWN_MS);

  const recentCodes = await prisma.verificationCode.findMany({
    where: {
      email,
      purpose,
      createdAt: { gte: windowStart },
    },
    orderBy: { createdAt: 'asc' },
    select: { createdAt: true },
  });

  if (recentCodes.length >= OTP_MAX_REQUESTS) {
    const oldest = recentCodes[0];
    const unlockAtMs = oldest.createdAt.getTime() + OTP_COOLDOWN_MS;
    const retryAfterSeconds = Math.max(1, Math.ceil((unlockAtMs - Date.now()) / 1000));
    return {
      ok: false,
      status: 429,
      error: `Batas 3 permintaan kode sudah tercapai. Silakan tunggu ${formatWaitDuration(retryAfterSeconds)} sebelum meminta kode lagi.`,
      retryAfterSeconds,
      remainingRequests: 0,
    };
  }

  const code = String(randomInt(100000, 999999));
  const hashedCode = hashOtpCode(email, purpose, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  // Reset counter gagal verifikasi saat kode baru diterbitkan
  failedAttempts.delete(`${email}:${purpose}`);

  await prisma.$transaction([
    prisma.verificationCode.updateMany({
      where: { email, purpose, used: false },
      data: { used: true },
    }),
    prisma.verificationCode.create({
      data: { email, purpose, code: hashedCode, expiresAt },
    }),
  ]);

  try {
    const sent = await sendVerificationEmail(email, code, purpose);
    return {
      ok: true,
      sentVia: sent.sentVia,
      ...(sent.deliveredTo ? { deliveredTo: sent.deliveredTo } : {}),
      ...(sent.demoCode ? { demoCode: sent.demoCode } : {}),
      remainingRequests: Math.max(0, OTP_MAX_REQUESTS - (recentCodes.length + 1)),
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error:
        err instanceof Error
          ? err.message
          : 'Gagal mengirim kode verifikasi ke email.',
      remainingRequests: Math.max(0, OTP_MAX_REQUESTS - (recentCodes.length + 1)),
    };
  }
}

/**
 * Memverifikasi OTP secara constant-time dengan proteksi lockout setelah 5 percobaan gagal.
 * Jika batas gagal tercapai, OTP aktif langsung dihanguskan di database.
 */
export async function findValidOtp(emailInput: string, purpose: OtpPurpose, code: string) {
  const email = emailInput.trim().toLowerCase();
  const attemptKey = `${email}:${purpose}`;
  const now = Date.now();

  const tracker = failedAttempts.get(attemptKey);
  if (tracker && tracker.resetAt > now && tracker.count >= OTP_MAX_FAILED_ATTEMPTS) {
    return null;
  }

  const latestActive = await prisma.verificationCode.findFirst({
    where: {
      email,
      purpose,
      used: false,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!latestActive) {
    return null;
  }

  const expectedHash = hashOtpCode(email, purpose, code);
  const isMatch =
    safeEqualHex(latestActive.code, expectedHash) ||
    safeEqualHex(latestActive.code, code.trim());

  if (isMatch) {
    failedAttempts.delete(attemptKey);
    return latestActive;
  }

  const nextCount = tracker && tracker.resetAt > now ? tracker.count + 1 : 1;
  failedAttempts.set(attemptKey, { count: nextCount, resetAt: now + OTP_TTL_MS });

  // Hanguskan kode aktif bila percobaan salah mencapai ambang batas brute-force
  if (nextCount >= OTP_MAX_FAILED_ATTEMPTS) {
    await prisma.verificationCode.update({
      where: { id: latestActive.id },
      data: { used: true },
    });
  }

  return null;
}
