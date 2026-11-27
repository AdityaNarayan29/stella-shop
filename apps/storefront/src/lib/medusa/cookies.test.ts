import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const envMock = vi.hoisted(() => ({ env: { NODE_ENV: 'development' as string } }));
vi.mock('@/lib/env', () => envMock);

const jar = vi.hoisted(() => {
  const values = new Map<string, string>();
  return {
    values,
    get: vi.fn((name: string) => (values.has(name) ? { name, value: values.get(name) } : undefined)),
    set: vi.fn((name: string, value: string) => {
      values.set(name, value);
    }),
  };
});
vi.mock('next/headers', () => ({ cookies: async () => jar }));

const cookiesModule = await import('./cookies');
const { authHeaders, deleteCookie, getCookie, setCookie } = cookiesModule;

const DAY = 60 * 60 * 24;

beforeEach(() => {
  jar.values.clear();
  jar.get.mockClear();
  jar.set.mockClear();
  envMock.env.NODE_ENV = 'development';
});

describe('setCookie', () => {
  it.each([
    ['cartId', '_stella_cart_id', 30 * DAY, true],
    ['jwt', '_stella_jwt', 7 * DAY, true],
    ['lastOrder', '_stella_last_order', 60 * 60, true],
    ['theme', 'stella_theme', 365 * DAY, false],
  ] as const)('sets %s as %s with the contract max age and flags', async (key, name, maxAge, httpOnly) => {
    await setCookie(key, 'value-1');
    expect(jar.set).toHaveBeenCalledWith(name, 'value-1', {
      httpOnly,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge,
    });
  });

  it('marks cookies Secure in production', async () => {
    envMock.env.NODE_ENV = 'production';
    await setCookie('jwt', 'token');
    expect(jar.set).toHaveBeenCalledWith('_stella_jwt', 'token', expect.objectContaining({ secure: true }));
  });
});

describe('getCookie and deleteCookie', () => {
  it('reads by the contract name and returns undefined when absent', async () => {
    expect(await getCookie('cartId')).toBeUndefined();
    jar.values.set('_stella_cart_id', 'cart_1');
    expect(await getCookie('cartId')).toBe('cart_1');
  });

  it('expires the cookie with maxAge 0 and the same flags', async () => {
    await deleteCookie('lastOrder');
    expect(jar.set).toHaveBeenCalledWith('_stella_last_order', '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: 0,
    });
  });

  it('exposes named helpers for every contract cookie', async () => {
    await cookiesModule.setCartId('c');
    await cookiesModule.setAuthToken('j');
    await cookiesModule.setLastOrderId('o');
    await cookiesModule.setThemeCookie('dark');
    expect(await cookiesModule.getCartId()).toBe('c');
    expect(await cookiesModule.getAuthToken()).toBe('j');
    expect(await cookiesModule.getLastOrderId()).toBe('o');
    expect(await cookiesModule.getThemeCookie()).toBe('dark');
    await cookiesModule.deleteCartId();
    await cookiesModule.deleteAuthToken();
    await cookiesModule.deleteLastOrderId();
    await cookiesModule.deleteThemeCookie();
    expect(await cookiesModule.getCartId()).toBeUndefined();
    expect(await cookiesModule.getAuthToken()).toBeUndefined();
    expect(await cookiesModule.getLastOrderId()).toBeUndefined();
    expect(await cookiesModule.getThemeCookie()).toBeUndefined();
  });
});

describe('authHeaders', () => {
  it('returns {} when signed out', async () => {
    expect(await authHeaders()).toEqual({});
  });

  it('returns a bearer header from the jwt cookie', async () => {
    jar.values.set('_stella_jwt', 'abc.def');
    expect(await authHeaders()).toEqual({ authorization: 'Bearer abc.def' });
  });
});
