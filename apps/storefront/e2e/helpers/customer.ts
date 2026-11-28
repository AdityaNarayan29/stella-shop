import { randomUUID } from 'node:crypto';
import type { BrowserContext } from '@playwright/test';
import { COOKIES } from '@stella-shop/contracts';
import { E2E_BASE_URL } from './env';
import { backendRequest, storeRequest } from './http';

export interface TestCustomer {
  id: string;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}

export const DEFAULT_TEST_PASSWORD = 'Stella-e2e-pass-1';

/** A unique address per call, as docs/CONVENTIONS.md requires: e2e+<uuid>@stella.test. */
export function uniqueEmail(): string {
  return `e2e+${randomUUID()}@stella.test`;
}

/** Registers an emailpass identity and creates the customer through the Store API. */
export async function createCustomerViaApi(
  input: { email?: string; password?: string; first_name?: string; last_name?: string } = {},
): Promise<TestCustomer> {
  const email = input.email ?? uniqueEmail();
  const password = input.password ?? DEFAULT_TEST_PASSWORD;
  const first_name = input.first_name ?? 'Layla';
  const last_name = input.last_name ?? 'Haddad';

  const { token } = await backendRequest<{ token: string }>('/auth/customer/emailpass/register', {
    body: { email, password },
  });
  const { customer } = await storeRequest<{ customer: { id: string } }>('/store/customers', {
    body: { email, first_name, last_name },
    token,
  });
  return { id: customer.id, email, password, first_name, last_name };
}

/** Customer JWT from POST /auth/customer/emailpass. */
export async function customerToken(customer: Pick<TestCustomer, 'email' | 'password'>): Promise<string> {
  const { token } = await backendRequest<{ token: string }>('/auth/customer/emailpass', {
    body: { email: customer.email, password: customer.password },
  });
  return token;
}

/**
 * Cookie attributes from src/lib/medusa/cookies.ts: httpOnly, SameSite=Lax, path /, contract max age. `next start`
 * runs in production mode, so the app marks them Secure; browsers accept that on https and on localhost.
 */
export function contractCookie(key: 'jwt' | 'cartId' | 'lastOrder', value: string) {
  const url = new URL(E2E_BASE_URL);
  const secure = url.protocol === 'https:' || url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  return {
    name: COOKIES[key].name,
    value,
    domain: url.hostname,
    path: '/',
    httpOnly: true,
    secure,
    sameSite: 'Lax' as const,
    expires: Math.floor(Date.now() / 1000) + COOKIES[key].maxAgeSeconds,
  };
}

/** Signs the customer in and stores the JWT as the _stella_jwt cookie on the browser context. Returns the JWT. */
export async function loginViaApi(
  context: BrowserContext,
  customer: Pick<TestCustomer, 'email' | 'password'>,
): Promise<string> {
  const token = await customerToken(customer);
  await context.addCookies([contractCookie('jwt', token)]);
  return token;
}
