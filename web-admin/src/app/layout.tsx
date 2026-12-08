import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GresStat Admin',
  description: 'Admin dashboard untuk sinkronisasi data statistik BPS Kabupaten Gresik',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}