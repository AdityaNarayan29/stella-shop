import { describe, expect, it } from 'vitest';
import {
  jwtFingerprint,
  REJECTED_JWT_PARAM,
  rejectedJwtGuard,
  withRejectedJwt,
} from '@/lib/auth/rejected-jwt';

const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJhY3Rvcl9pZCI6ImN1c194In0.bad';

describe('jwtFingerprint', () => {
  it('is a stable, URL-safe 128-bit hash that does not contain the token', async () => {
    const fingerprint = await jwtFingerprint(jwt);
    expect(fingerprint).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(await jwtFingerprint(jwt)).toBe(fingerprint);
    expect(await jwtFingerprint(`${jwt}x`)).not.toBe(fingerprint);
    expect(fingerprint).not.toContain('eyJ');
  });
});

describe('withRejectedJwt', () => {
  it('appends the marker to a location with or without a query', () => {
    expect(withRejectedJwt('/account/login?next=%2Faccount', 'ab-_')).toBe(
      `/account/login?next=%2Faccount&${REJECTED_JWT_PARAM}=ab-_`,
    );
    expect(withRejectedJwt('/account/login', 'ab')).toBe(`/account/login?${REJECTED_JWT_PARAM}=ab`);
  });
});

describe('rejectedJwtGuard', () => {
  it('redirects without the marker and clears a matching cookie', async () => {
    const search = `?next=%2Faccount%2Forders&${REJECTED_JWT_PARAM}=${await jwtFingerprint(jwt)}`;
    expect(await rejectedJwtGuard({ pathname: '/account/login', search, jwt })).toEqual({
      action: 'redirect',
      location: '/account/login?next=%2Faccount%2Forders',
      clearJwt: true,
    });
  });

  it('redirects without clearing when the cookie is absent or another token', async () => {
    const search = `?${REJECTED_JWT_PARAM}=${await jwtFingerprint(jwt)}`;
    for (const cookie of [undefined, `${jwt}x`]) {
      expect(await rejectedJwtGuard({ pathname: '/account/login/', search, jwt: cookie })).toEqual({
        action: 'redirect',
        location: '/account/login/',
        clearJwt: false,
      });
    }
  });

  it('passes through without the marker or off the sign-in page', async () => {
    const marker = `?${REJECTED_JWT_PARAM}=${await jwtFingerprint(jwt)}`;
    expect(await rejectedJwtGuard({ pathname: '/account/login', search: '?next=%2Faccount', jwt })).toEqual({
      action: 'next',
    });
    expect(await rejectedJwtGuard({ pathname: '/account', search: marker, jwt })).toEqual({ action: 'next' });
    expect(await rejectedJwtGuard({ pathname: '/account/register', search: marker, jwt })).toEqual({
      action: 'next',
    });
  });
});
