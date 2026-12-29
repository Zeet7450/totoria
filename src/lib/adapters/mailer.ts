export type OtpPurpose = 'REGISTER' | 'PROFILE_UPDATE';

export interface SendCodeResult {
  sentVia: 'resend' | 'resend_sandbox' | 'demo';
  deliveredTo?: string;
  demoCode?: string;
}

async function sendViaResend(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  return fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      subject: params.subject,
      text: params.text,
      html: params.html,
    }),
  });
}

/**
 * Mengirim email OTP melalui Resend API.
 * Keamanan: demoCode HANYA dikembalikan jika ALLOW_OTP_DEMO_CODE=true pada environment non-production,
 * sehingga kode verifikasi tidak pernah bocor di HTTP response pada mode produksi atau fallback sandbox.
 */
export async function sendVerificationEmail(
  email: string,
  code: string,
  purpose: OtpPurpose = 'REGISTER',
): Promise<SendCodeResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim() || 'Totoria <onboarding@resend.dev>';
  const fallbackEmail = process.env.RESEND_FALLBACK_EMAIL?.trim();
  const allowDemoCode =
    process.env.ALLOW_OTP_DEMO_CODE === 'true' && process.env.NODE_ENV !== 'production';

  if (!apiKey) {
    // Mode offline/lokal saat RESEND_API_KEY belum dikonfigurasi
    return allowDemoCode ? { sentVia: 'demo', demoCode: code } : { sentVia: 'demo' };
  }

  const isProfile = purpose === 'PROFILE_UPDATE';
  const subject = isProfile
    ? `Kode Verifikasi Ubah Data Diri Totoria: ${code}`
    : `Kode Verifikasi Pendaftaran Totoria: ${code}`;
  const actionText = isProfile
    ? 'Gunakan kode berikut untuk mengonfirmasi perubahan data diri (nama, alamat, RT/RW) Anda. Setelah berhasil, perubahan otomatis tercatat di log pengurus RW/RT.'
    : 'Gunakan kode berikut untuk memverifikasi email pendaftaran akun Totoria Anda.';

  const text = `Halo,\n\n${actionText}\n\nKode OTP: ${code}\n\nKode berlaku selama 5 menit (maksimal 3 kali permintaan per 6 jam). Abaikan email ini jika Anda tidak merasa melakukan permintaan ini.`;
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:440px;margin:0 auto;padding:24px;border:1px solid #e2e6e2;border-radius:12px;">
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:20px;">Totoria</h2>
    <p style="margin:0 0 16px;color:#475569;font-size:14px;line-height:1.5;">${actionText}</p>
    <div style="font-family:ui-monospace,monospace;font-size:28px;font-weight:700;letter-spacing:6px;text-align:center;background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0;border-radius:8px;padding:14px;">${code}</div>
    <p style="margin:16px 0 0;color:#64748b;font-size:12px;line-height:1.5;">Kode berlaku <strong>5 menit</strong> (maksimal 3 permintaan dalam 6 jam). Abaikan email ini jika Anda tidak meminta kode verifikasi.</p>
  </div>`;

  const res = await sendViaResend({ apiKey, from, to: email, subject, text, html });
  if (res.ok) {
    return { sentVia: 'resend', deliveredTo: email };
  }

  // Tangani pembatasan testing recipient onboarding@resend.dev secara aman tanpa membocorkan OTP ke klien
  if (res.status === 403 && fallbackEmail && fallbackEmail.toLowerCase() !== email.toLowerCase()) {
    const sandboxSubject = `[Totoria Sandbox - untuk ${email}] ${subject}`;
    const sandboxRes = await sendViaResend({
      apiKey,
      from,
      to: fallbackEmail,
      subject: sandboxSubject,
      text: `[Tujuan asli: ${email}]\n\n${text}`,
      html,
    });
    if (sandboxRes.ok) {
      return allowDemoCode
        ? { sentVia: 'resend_sandbox', deliveredTo: fallbackEmail, demoCode: code }
        : { sentVia: 'resend_sandbox', deliveredTo: fallbackEmail };
    }
  }

  const detail = await res.text().catch(() => '');
  throw new Error(`Resend gagal mengirim email (${res.status}): ${detail}`);
}
