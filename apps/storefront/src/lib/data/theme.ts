import 'server-only';
import type { GetTheme } from '@stella-shop/contracts';
import { DEFAULT_THEME, isTheme } from '@/lib/data/theme-value';
import { getThemeCookie } from '@/lib/medusa/cookies';

export { setTheme } from '@/lib/data/theme-actions';

/** The stella_theme cookie; 'light' when absent or not a known theme. */
export const getTheme: GetTheme = async () => {
  const value = await getThemeCookie();
  return isTheme(value) ? value : DEFAULT_THEME;
};
