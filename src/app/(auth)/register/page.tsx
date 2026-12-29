import type { Metadata } from 'next';
import { RegisterClient } from './RegisterClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Daftar Warga',
  description: 'Daftarkan rumah tangga Anda dan tentukan titik Micro-Hub terdekat di Kelapa Gading.',
};

export default function RegisterPage() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );
  return <RegisterClient googleEnabled={googleEnabled} />;
}
