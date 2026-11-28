import 'server-only';
import { type CustomerView, routes } from '@stella-shop/contracts';
import { redirect } from 'next/navigation';
import { jwtFingerprint, withRejectedJwt } from '@/lib/auth/rejected-jwt';
import { getCustomer } from '@/lib/data';
import { getAuthToken } from '@/lib/medusa/cookies';

/**
 * For customer pages: returns the signed-in customer or redirects to sign in, coming back to `path` afterwards.
 * A token still in the cookie was rejected by the backend; the redirect carries its fingerprint so the proxy
 * clears the cookie (Server Components cannot).
 */
export async function requireCustomer(path: string): Promise<CustomerView> {
  const customer = await getCustomer();
  if (customer === null) {
    const location = routes.login(path);
    const jwt = await getAuthToken();
    redirect(jwt ? withRejectedJwt(location, await jwtFingerprint(jwt)) : location);
  }
  return customer;
}

/** For guest-only pages (sign in, create account): sends a signed-in customer to their account. */
export async function redirectIfSignedIn(): Promise<void> {
  const customer = await getCustomer();
  if (customer !== null) redirect(routes.account());
}
