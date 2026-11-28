import '@hire-stella/ui/styles.css';
import './globals.css';
import { HireStellaTheme, ToastProvider } from '@hire-stella/ui';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getTheme } from '@/lib/data';
// After the stylesheets, so the next/font variables override the package's :root font fallbacks.
import { fontVariables } from './fonts';

export const metadata: Metadata = {
  title: {
    default: 'Stella Shop',
    template: '%s | Stella Shop',
  },
  description: 'Stella Shop: a demo store for everyday essentials, with original mock data.',
  // No favicon file in the shell yet: an empty icon stops browsers requesting /favicon.ico (a 404 console error).
  icons: { icon: 'data:,' },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const theme = await getTheme();

  return (
    <html lang="en" dir="ltr" className={fontVariables}>
      <body>
        <HireStellaTheme theme={theme} className="flex min-h-dvh flex-col">
          <ToastProvider>{children}</ToastProvider>
        </HireStellaTheme>
      </body>
    </html>
  );
}
