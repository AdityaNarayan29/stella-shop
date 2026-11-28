import { Montserrat, Poppins } from 'next/font/google';

/**
 * Self-hosted brand fonts (next/font downloads them at build time; the CSP allows no remote fonts). Exposed as the
 * HireStella font variables on <html>. Never import @hire-stella/ui/fonts.css.
 */
export const displayFont = Poppins({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  display: 'swap',
  variable: '--hs-font-display',
});

export const bodyFont = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--hs-font-body',
});

export const fontVariables = `${displayFont.variable} ${bodyFont.variable}`;
