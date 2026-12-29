import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Armada Truk',
  robots: { index: false, follow: false },
};

export default function TrukLayout({ children }: { children: React.ReactNode }) {
  return children;
}
