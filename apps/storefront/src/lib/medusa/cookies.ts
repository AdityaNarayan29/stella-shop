import 'server-only';
import { COOKIES } from '@stella-shop/contracts';
import { cookies } from 'next/headers';
import { env } from '@/lib/env';

export type CookieKey = keyof typeof COOKIES;

export type CookieOptions = {
  httpOnly: boolean;
  sameSite: 'lax';
  secure: boolean;
  path: '/';
  maxAge: number;
};

/** Flags for a contract cookie: httpOnly (except the theme cookie the toggle reads), Lax, Secure in production. */
export function cookieOptions(key: CookieKey): CookieOptions {
  return {
    httpOnly: key !== 'theme',
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
    maxAge: COOKIES[key].maxAgeSeconds,
  };
}

/** Reads a contract cookie; undefined when absent or empty. */
export async function getCookie(key: CookieKey): Promise<string | undefined> {
  const store = await cookies();
  const value = store.get(COOKIES[key].name)?.value;
  return value ? value : undefined;
}

/** Sets a contract cookie. Only callable from a Server Action or Route Handler. */
export async function setCookie(key: CookieKey, value: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIES[key].name, value, cookieOptions(key));
}

/** Expires a contract cookie with the same flags it was set with. Only callable from a Server Action or Route Handler. */
export async function deleteCookie(key: CookieKey): Promise<void> {
  const store = await cookies();
  store.set(COOKIES[key].name, '', { ...cookieOptions(key), maxAge: 0 });
}

export const getCartId = () => getCookie('cartId');
export const setCartId = (id: string) => setCookie('cartId', id);
export const deleteCartId = () => deleteCookie('cartId');

export const getAuthToken = () => getCookie('jwt');
export const setAuthToken = (token: string) => setCookie('jwt', token);
export const deleteAuthToken = () => deleteCookie('jwt');

export const getLastOrderId = () => getCookie('lastOrder');
export const setLastOrderId = (id: string) => setCookie('lastOrder', id);
export const deleteLastOrderId = () => deleteCookie('lastOrder');

export const getThemeCookie = () => getCookie('theme');
export const setThemeCookie = (theme: string) => setCookie('theme', theme);
export const deleteThemeCookie = () => deleteCookie('theme');

/** `{ authorization: 'Bearer <jwt>' }` when the customer is signed in, otherwise `{}`. */
export async function authHeaders(): Promise<{ authorization: string } | Record<string, never>> {
  const token = await getAuthToken();
  return token ? { authorization: `Bearer ${token}` } : {};
}
