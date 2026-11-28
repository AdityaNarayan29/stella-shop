import { routes } from '@stella-shop/contracts';
import { isJwtUsable } from '@/lib/jwt';

export interface AccountGuardInput {
  /** Request pathname, e.g. `/account/orders`. */
  pathname: string;
  /** Request search string including the leading `?`, or `''`. */
  search: string;
  /** Raw `_stella_jwt` cookie value; undefined when the cookie is absent. */
  jwt: string | undefined;
  /** Current Unix time in seconds. */
  now: number;
}

export type AccountGuardResult =
  | { action: 'next' }
  | { action: 'redirect'; location: string; clearJwt: boolean };

const GUEST_PAGES = new Set([routes.login(), routes.register()]);

function stripTrailingSlash(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

/**
 * The proxy's /account guard (cookie presence + a decodable, unexpired token). Pure so the proxy can compose it
 * with other concerns (CSP nonce). Guest-only redirects are left to the pages (`redirectIfSignedIn`): a token with
 * a bad signature looks valid here and would otherwise loop between /account and /account/login.
 */
export function accountGuard({ pathname, search, jwt, now }: AccountGuardInput): AccountGuardResult {
  const path = stripTrailingSlash(pathname);
  const account = routes.account();
  if (path !== account && !path.startsWith(`${account}/`)) return { action: 'next' };
  if (GUEST_PAGES.has(path)) return { action: 'next' };
  if (jwt && isJwtUsable(jwt, now)) return { action: 'next' };
  return { action: 'redirect', location: routes.login(pathname + search), clearJwt: jwt !== undefined };
}
