import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/env', () => ({ env: { STOREFRONT_PROXY_SECRET: 'test-proxy-secret' } }));

const requestHeaders = vi.hoisted(() => new Map<string, string>());
vi.mock('next/headers', () => ({
  headers: async () => ({ get: (name: string) => requestHeaders.get(name) ?? null }),
}));

const { clientIpHeaders, getClientIp } = await import('@/lib/medusa/client-ip');

beforeEach(() => {
  requestHeaders.clear();
});

describe('getClientIp', () => {
  it('prefers x-vercel-forwarded-for over x-real-ip, taking the first value trimmed', async () => {
    requestHeaders.set('x-vercel-forwarded-for', ' 203.0.113.9 , 10.0.0.1');
    requestHeaders.set('x-real-ip', '198.51.100.2');
    await expect(getClientIp()).resolves.toBe('203.0.113.9');
  });

  it('falls back to x-real-ip', async () => {
    requestHeaders.set('x-real-ip', ' 2001:db8::1 ');
    await expect(getClientIp()).resolves.toBe('2001:db8::1');
  });

  it('skips an empty x-vercel-forwarded-for', async () => {
    requestHeaders.set('x-vercel-forwarded-for', ' , ');
    requestHeaders.set('x-real-ip', '198.51.100.2');
    await expect(getClientIp()).resolves.toBe('198.51.100.2');
  });

  it('never reads a raw x-forwarded-for', async () => {
    requestHeaders.set('x-forwarded-for', '198.51.100.1');
    await expect(getClientIp()).resolves.toBeNull();
  });
});

describe('clientIpHeaders', () => {
  it('returns the client IP and the proxy secret together', async () => {
    requestHeaders.set('x-real-ip', '203.0.113.7');
    await expect(clientIpHeaders()).resolves.toEqual({
      'x-stella-client-ip': '203.0.113.7',
      'x-stella-proxy-secret': 'test-proxy-secret',
    });
  });

  it('returns neither header when no client IP is known', async () => {
    await expect(clientIpHeaders()).resolves.toEqual({});
  });
});
