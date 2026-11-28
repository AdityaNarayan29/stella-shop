import { routes } from '@stella-shop/contracts';

/**
 * Clearing a `_stella_jwt` the backend rejected (issue #49). The proxy only decodes the token, so a well-formed,
 * unexpired token with a bad signature passes it; `requireCustomer` then sees the 401 while a Server Component
 * renders, where cookies are read-only. It redirects to sign in with this parameter set to the token's fingerprint,
 * and the proxy, which can write cookies, deletes the cookie on that request when the fingerprint matches.
 *
 * The fingerprint ties the parameter to the exact cookie value, so a crafted link cannot sign a visitor out: the
 * cookie is httpOnly and nobody else knows its hash. It is a truncated SHA-256, so the URL never carries the token.
 * Pure and isomorphic (Web Crypto only) so it runs in the proxy and in server code.
 */
export const REJECTED_JWT_PARAM = 'rejected_jwt';

const FINGERPRINT_BYTES = 16;

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** URL-safe fingerprint of a token: base64url of the first 16 bytes of its SHA-256. */
export async function jwtFingerprint(jwt: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(jwt));
  return toBase64Url(new Uint8Array(digest).slice(0, FINGERPRINT_BYTES));
}

/** Adds the rejected-token fingerprint to a sign-in location such as `routes.login(next)`. */
export function withRejectedJwt(location: string, fingerprint: string): string {
  const separator = location.includes('?') ? '&' : '?';
  return `${location}${separator}${REJECTED_JWT_PARAM}=${encodeURIComponent(fingerprint)}`;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export interface RejectedJwtInput {
  /** Request pathname. */
  pathname: string;
  /** Request search string including the leading `?`, or `''`. */
  search: string;
  /** Raw `_stella_jwt` cookie value; undefined when the cookie is absent. */
  jwt: string | undefined;
}

export type RejectedJwtResult =
  | { action: 'next' }
  | { action: 'redirect'; location: string; clearJwt: boolean };

/**
 * For the proxy: on the sign-in page with the rejected-token parameter, redirects to the same URL without it and
 * clears the cookie when the fingerprint matches the cookie. Anything else passes through.
 */
export async function rejectedJwtGuard({
  pathname,
  search,
  jwt,
}: RejectedJwtInput): Promise<RejectedJwtResult> {
  const path = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (path !== routes.login()) return { action: 'next' };
  const params = new URLSearchParams(search);
  const fingerprint = params.get(REJECTED_JWT_PARAM);
  if (fingerprint === null) return { action: 'next' };

  params.delete(REJECTED_JWT_PARAM);
  const rest = params.toString();
  const location = rest ? `${pathname}?${rest}` : pathname;
  const clearJwt = jwt !== undefined && constantTimeEqual(await jwtFingerprint(jwt), fingerprint);
  return { action: 'redirect', location, clearJwt };
}
