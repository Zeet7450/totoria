import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Simulator Digital Twin',
  robots: { index: false, follow: false },
};

export default function SimulatorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
