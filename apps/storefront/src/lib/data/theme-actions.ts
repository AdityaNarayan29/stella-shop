'use server';
import 'server-only';
import type { SetTheme } from '@stella-shop/contracts';
import { isTheme } from '@/lib/data/theme-value';
import { setThemeCookie } from '@/lib/medusa/cookies';

/** Server Actions take untrusted input, so the theme is validated before it reaches the cookie. */
export const setTheme: SetTheme = async (theme) => {
  if (!isTheme(theme)) {
    return {
      ok: false,
      error: {
        code: 'validation',
        message: 'Choose the light or dark theme.',
        fieldErrors: { theme: 'Choose light or dark.' },
      },
    };
  }
  await setThemeCookie(theme);
  return { ok: true, data: theme };
};
