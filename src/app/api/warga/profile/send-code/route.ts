import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { issueOtp } from '@/lib/otp';

export async function POST() {
  const guard = await requireRole(['WARGA']);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const result = await issueOtp(guard.user.email, 'PROFILE_UPDATE');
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
