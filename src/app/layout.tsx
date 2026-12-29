import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google';
import { AuthSessionProvider } from '@/components/AuthSessionProvider';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-heading',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#F7F7F5',
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: {
    default: 'Totoria · Pilah 4 Kategori & Rute Truk Sensor',
    template: '%s · Totoria',
  },
  description:
    'Platform pemilahan sampah 4 kategori sesuai Ingub DKI No. 5/2026 di Komplek Kelapa Nias: bukti olah organik rumah tangga, pantauan 114 Micro-Hub, dan rute angkut berbasis sensor.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'Totoria',
    images: [
      {
        url: '/images/hero-totoria-cinema.webp',
        width: 1344,
        height: 756,
        alt: 'Totoria Micro-Hub 4 Slot di Kelapa Gading',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/images/hero-totoria-cinema.webp'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-canvas font-sans text-ink-primary antialiased">
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}
