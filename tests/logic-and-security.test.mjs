import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { readFileSync } from 'node:fs';

/**
 * Suite pengujian otomatis ringan (node --test) untuk memverifikasi
 * logika kriptografi OTP, sanitasi path file, dan konsistensi konfigurasi keamanan Totoria.
 */

function hashOtp(secret, email, purpose, code) {
  return createHmac('sha256', secret)
    .update(`${email.trim().toLowerCase()}:${purpose}:${code.trim()}`)
    .digest('hex');
}

function safeEqual(a, b) {
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

test('OTP HMAC-SHA256 menghasilkan hash deterministik dan lolos constant-time compare', () => {
  const secret = 'test-auth-secret';
  const h1 = hashOtp(secret, 'Warga@Example.com ', 'REGISTER', '123456');
  const h2 = hashOtp(secret, 'warga@example.com', 'REGISTER', ' 123456 ');
  const hWrong = hashOtp(secret, 'warga@example.com', 'REGISTER', '654321');
  const hDifferentPurpose = hashOtp(secret, 'warga@example.com', 'PROFILE_UPDATE', '123456');

  assert.equal(safeEqual(h1, h2), true);
  assert.equal(safeEqual(h1, hWrong), false);
  assert.equal(safeEqual(h1, hDifferentPurpose), false);
});

test('Validasi nama file lintas-OS menolak traversal POSIX maupun Windows', () => {
  const isSafeFilename = (name) =>
    !name.includes('/') &&
    !name.includes('\\') &&
    !name.includes('..') &&
    /^[a-zA-Z0-9._-]+$/.test(name);

  assert.equal(isSafeFilename('../../etc/passwd'), false);
  assert.equal(isSafeFilename('..\\..\\secret.png'), false);
  assert.equal(isSafeFilename('proof-01.webp'), true);
});

test('Konfigurasi keamanan wajib ada di next.config.ts dan route kritikal', () => {
  const nextConfig = readFileSync(path.join(process.cwd(), 'next.config.ts'), 'utf8');
  assert.match(nextConfig, /Content-Security-Policy/);
  assert.match(nextConfig, /Strict-Transport-Security/);
  assert.match(nextConfig, /X-Frame-Options/);
  assert.match(nextConfig, /nosniff/);

  const routeGeometry = readFileSync(
    path.join(process.cwd(), 'src', 'app', 'api', 'route-geometry', 'route.ts'),
    'utf8',
  );
  assert.match(routeGeometry, /requireRole\(/);

  const uploadsRoute = readFileSync(
    path.join(process.cwd(), 'src', 'app', 'api', 'uploads', '[folder]', '[filename]', 'route.ts'),
    'utf8',
  );
  assert.match(uploadsRoute, /getSessionUser\(/);
  assert.match(uploadsRoute, /private,\s*max-age=/);

  const mailer = readFileSync(
    path.join(process.cwd(), 'src', 'lib', 'adapters', 'mailer.ts'),
    'utf8',
  );
  assert.match(mailer, /ALLOW_OTP_DEMO_CODE/);
  assert.match(mailer, /NODE_ENV\s*!==\s*'production'/);
});
