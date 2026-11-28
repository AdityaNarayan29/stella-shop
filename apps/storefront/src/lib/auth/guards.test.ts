import type { CustomerView } from '@stella-shop/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const getCustomer = vi.hoisted(() => vi.fn<() => Promise<CustomerView | null>>());
vi.mock('@/lib/data', () => ({ getCustomer }));

class RedirectSignal extends Error {
  constructor(readonly location: string) {
    super(`NEXT_REDIRECT ${location}`);
  }
}
const redirect = vi.hoisted(() =>
  vi.fn((location: string): never => {
    throw new RedirectSignal(location);
  }),
);
vi.mock('next/navigation', () => ({ redirect }));

const getAuthToken = vi.hoisted(() => vi.fn<() => Promise<string | undefined>>());
vi.mock('@/lib/medusa/cookies', () => ({ getAuthToken }));

const { redirectIfSignedIn, requireCustomer } = await import('@/lib/auth/guards');
const { jwtFingerprint } = await import('@/lib/auth/rejected-jwt');

const customer = { id: 'cus_1', email: 'zoe@stella.test' } as CustomerView;

beforeEach(() => {
  getCustomer.mockReset();
  getAuthToken.mockReset().mockResolvedValue(undefined);
  redirect.mockClear();
});

describe('requireCustomer', () => {
  it('redirects to sign in with next=path when signed out', async () => {
    getCustomer.mockResolvedValue(null);
    await expect(requireCustomer('/account/orders?page=2')).rejects.toThrow(RedirectSignal);
    expect(redirect).toHaveBeenCalledWith('/account/login?next=%2Faccount%2Forders%3Fpage%3D2');
  });

  it('marks the redirect with the fingerprint of a jwt cookie the backend rejected (#49)', async () => {
    getCustomer.mockResolvedValue(null);
    getAuthToken.mockResolvedValue('header.payload.badsig');
    await expect(requireCustomer('/account')).rejects.toThrow(RedirectSignal);
    const fingerprint = await jwtFingerprint('header.payload.badsig');
    expect(redirect).toHaveBeenCalledWith(`/account/login?next=%2Faccount&rejected_jwt=${fingerprint}`);
  });

  it('returns the customer when signed in', async () => {
    getCustomer.mockResolvedValue(customer);
    await expect(requireCustomer('/account')).resolves.toBe(customer);
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe('redirectIfSignedIn', () => {
  it('redirects a signed-in customer to /account', async () => {
    getCustomer.mockResolvedValue(customer);
    await expect(redirectIfSignedIn()).rejects.toThrow(RedirectSignal);
    expect(redirect).toHaveBeenCalledWith('/account');
  });

  it('does nothing when signed out', async () => {
    getCustomer.mockResolvedValue(null);
    await expect(redirectIfSignedIn()).resolves.toBeUndefined();
    expect(redirect).not.toHaveBeenCalled();
  });
});
