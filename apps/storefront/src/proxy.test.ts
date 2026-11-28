// @vitest-environment node
import { COOKIES } from '@stella-shop/contracts';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jwtFingerprint, withRejectedJwt } from '@/lib/auth/rejected-jwt';
import { config, proxy } from '@/proxy';

const NOW_MS = 1_800_000_000_000;
const now = NOW_MS / 1000;
const b64url = (value: string) => Buffer.from(value, 'utf8').toString('base64url');
const token = (payload: unknown) => `${b64url('{"alg":"HS256"}')}.${b64url(JSON.stringify(payload))}.sig`;

function request(path: string, jwt?: string): NextRequest {
  const headers = new Headers();
  if (jwt !== undefined) headers.set('cookie', `${COOKIES.jwt.name}=${jwt}`);
  return new NextRequest(new URL(path, 'http://localhost:3100'), { headers });
}

function expectPassThrough(response: Response) {
  expect(response.headers.get('x-middleware-next')).toBe('1');
  expect(response.headers.get('location')).toBeNull();
  expect(response.headers.get('set-cookie')).toBeNull();
}

function expectJwtDeleted(response: Response) {
  const setCookie = response.headers.get('set-cookie') ?? '';
  expect(setCookie).toContain(`${COOKIES.jwt.name}=;`);
  expect(setCookie).toContain('Path=/');
  expect(setCookie).toMatch(/Expires=Thu, 01 Jan 1970|Max-Age=0/);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW_MS);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('proxy', () => {
  it.each([
    ['/account', 'http://localhost:3100/account/login?next=%2Faccount'],
    ['/account/orders?page=2', 'http://localhost:3100/account/login?next=%2Faccount%2Forders%3Fpage%3D2'],
    ['/account/orders/order_1', 'http://localhost:3100/account/login?next=%2Faccount%2Forders%2Forder_1'],
  ])('redirects %s without a jwt cookie to sign in', async (path, location) => {
    const response = await proxy(request(path));
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(location);
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it.each(['/account/login', '/account/register', '/account/login?next=%2Faccount'])(
    'passes %s through with or without a cookie',
    async (path) => {
      expectPassThrough(await proxy(request(path)));
      expectPassThrough(await proxy(request(path, 'garbage')));
      expectPassThrough(await proxy(request(path, token({ actor_id: 'cus_1', exp: now + 60 }))));
    },
  );

  it('does not touch non-/account paths', async () => {
    expectPassThrough(await proxy(request('/cart')));
    expectPassThrough(await proxy(request('/accounts')));
  });

  it('redirects a malformed jwt and deletes the cookie', async () => {
    const response = await proxy(request('/account/orders', 'not.a.jwt'));
    expect(response.headers.get('location')).toBe(
      'http://localhost:3100/account/login?next=%2Faccount%2Forders',
    );
    expectJwtDeleted(response);
  });

  it('redirects an expired jwt and deletes the cookie', async () => {
    const response = await proxy(request('/account', token({ actor_id: 'cus_1', exp: now - 1 })));
    expect(response.headers.get('location')).toBe('http://localhost:3100/account/login?next=%2Faccount');
    expectJwtDeleted(response);
  });

  it('passes a well-formed unexpired jwt through', async () => {
    expectPassThrough(
      await proxy(request('/account/orders/order_1', token({ actor_id: 'cus_1', exp: now + 60 }))),
    );
  });

  describe('a well-formed jwt the backend rejected (bad signature, #49)', () => {
    const badSignature = token({ actor_id: 'cus_x', exp: 9_999_999_999 });

    it('passes /account through: only the page sees the 401', async () => {
      expectPassThrough(await proxy(request('/account', badSignature)));
    });

    it('clears the cookie on the sign-in redirect from requireCustomer and drops the marker', async () => {
      const location = withRejectedJwt('/account/login?next=%2Faccount', await jwtFingerprint(badSignature));
      const response = await proxy(request(location, badSignature));
      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe('http://localhost:3100/account/login?next=%2Faccount');
      expectJwtDeleted(response);
    });

    it('keeps the cookie when the marker belongs to another token, so a crafted link signs no one out', async () => {
      const other = token({ actor_id: 'cus_y', exp: 9_999_999_999 });
      const location = withRejectedJwt('/account/login?next=%2Faccount', await jwtFingerprint(other));
      const response = await proxy(request(location, badSignature));
      expect(response.headers.get('location')).toBe('http://localhost:3100/account/login?next=%2Faccount');
      expect(response.headers.get('set-cookie')).toBeNull();
    });
  });

  it('matches only /account paths', () => {
    expect(config).toEqual({ matcher: ['/account/:path*'] });
  });
});
