import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dashboard RT',
  robots: { index: false, follow: false },
};

export default function RtLayout({ children }: { children: React.ReactNode }) {
  return children;
}
