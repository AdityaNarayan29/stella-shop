import { routes } from '@stella-shop/contracts';
import { describe, expect, it } from 'vitest';
import { accountGuard } from '@/lib/auth/account-guard';

const now = 1_800_000_000;
const b64url = (value: string) => Buffer.from(value, 'utf8').toString('base64url');
const token = (payload: unknown) => `${b64url('{"alg":"HS256"}')}.${b64url(JSON.stringify(payload))}.sig`;
const valid = token({ actor_id: 'cus_1', exp: now + 3600 });
const expired = token({ actor_id: 'cus_1', exp: now - 1 });

describe('accountGuard', () => {
  it.each([
    ['/account', '', '/account/login?next=%2Faccount'],
    ['/account/orders', '?page=2', '/account/login?next=%2Faccount%2Forders%3Fpage%3D2'],
    ['/account/orders/order_1', '', '/account/login?next=%2Faccount%2Forders%2Forder_1'],
  ])('redirects %s%s without a cookie to %s', (pathname, search, location) => {
    expect(accountGuard({ pathname, search, jwt: undefined, now })).toEqual({
      action: 'redirect',
      location,
      clearJwt: false,
    });
    expect(location).toBe(routes.login(pathname + search));
  });

  it.each(['/account/login', '/account/register', '/account/login/', '/account/register/'])(
    'never redirects guest page %s',
    (pathname) => {
      for (const jwt of [undefined, valid, expired, 'garbage']) {
        expect(accountGuard({ pathname, search: '?next=%2Faccount', jwt, now })).toEqual({ action: 'next' });
      }
    },
  );

  it.each(['/', '/cart', '/accounts', '/account-help', '/p/account', '/checkout'])(
    'leaves non-/account path %s alone',
    (pathname) => {
      expect(accountGuard({ pathname, search: '', jwt: undefined, now })).toEqual({ action: 'next' });
    },
  );

  it('redirects and clears a malformed cookie', () => {
    expect(accountGuard({ pathname: '/account/orders', search: '', jwt: 'not-a-jwt', now })).toEqual({
      action: 'redirect',
      location: routes.login('/account/orders'),
      clearJwt: true,
    });
  });

  it('redirects and clears an expired token', () => {
    expect(accountGuard({ pathname: '/account', search: '', jwt: expired, now })).toEqual({
      action: 'redirect',
      location: routes.login('/account'),
      clearJwt: true,
    });
  });

  it('clears an empty cookie value', () => {
    expect(accountGuard({ pathname: '/account', search: '', jwt: '', now })).toMatchObject({
      clearJwt: true,
    });
  });

  it('passes a well-formed unexpired token through', () => {
    expect(accountGuard({ pathname: '/account/orders/order_1', search: '', jwt: valid, now })).toEqual({
      action: 'next',
    });
  });
});
