import './globals.css';
import type { Metadata } from 'next';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { I18nProvider } from '@/lib/i18n/useI18n';

export const metadata: Metadata = {
  title: 'Veyra Clash MVP',
  description: 'Duelo elemental 1v1 con quickplay online',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <I18nProvider>
          <LanguageSwitcher />
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
