import '@hire-stella/ui/styles.css';
import './globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// Placeholder root layout; E1-T9 replaces it with the full shell (fonts, theme, header, footer).
export const metadata: Metadata = {
  title: 'Stella Shop',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>{children}</body>
    </html>
  );
}
