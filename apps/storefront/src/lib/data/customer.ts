import 'server-only';
import type { GetCustomer } from '@stella-shop/contracts';
import { authHeaders, deleteAuthToken } from '@/lib/medusa/cookies';
import { type MedusaCustomer, toCustomerView } from '@/lib/medusa/mappers/customer';
import { sdk } from '@/lib/medusa/sdk';

export { login, logout, register } from '@/lib/data/customer-actions';

function isUnauthorized(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 401;
}

/**
 * Clears the expired jwt cookie. Next forbids cookie writes while a Server Component renders; the stale cookie is
 * then harmless (every request still answers 401 → null) and the next Server Action or login replaces it.
 */
async function clearAuthToken(): Promise<void> {
  try {
    await deleteAuthToken();
  } catch {
    // Rendering: cookies are read-only here.
  }
}

export const getCustomer: GetCustomer = async () => {
  const headers = await authHeaders();
  if (!('authorization' in headers)) return null;
  try {
    const { customer } = await sdk.client.fetch<{ customer: MedusaCustomer }>('/store/customers/me', {
      headers,
      cache: 'no-store',
    });
    return toCustomerView(customer);
  } catch (error) {
    if (isUnauthorized(error)) {
      await clearAuthToken();
      return null;
    }
    throw error;
  }
};
