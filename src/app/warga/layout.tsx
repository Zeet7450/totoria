import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Warga',
  robots: { index: false, follow: false },
};

export default function WargaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
