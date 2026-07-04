import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Veyra Clash MVP',
  description: 'Prototipo local de duelo 1v1',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
