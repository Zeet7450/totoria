import type { Metadata } from 'next';
import { LoginClient } from './LoginClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Masuk',
  description: 'Masuk ke dashboard Totoria untuk warga, pengurus RT, atau petugas armada.',
};

export default function LoginPage() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );
  return <LoginClient googleEnabled={googleEnabled} />;
}
