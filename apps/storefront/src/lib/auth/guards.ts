import 'server-only';
import { type CustomerView, routes } from '@stella-shop/contracts';
import { redirect } from 'next/navigation';
import { getCustomer } from '@/lib/data';

/** For customer pages: returns the signed-in customer or redirects to sign in, coming back to `path` afterwards. */
export async function requireCustomer(path: string): Promise<CustomerView> {
  const customer = await getCustomer();
  if (customer === null) redirect(routes.login(path));
  return customer;
}

/** For guest-only pages (sign in, create account): sends a signed-in customer to their account. */
export async function redirectIfSignedIn(): Promise<void> {
  const customer = await getCustomer();
  if (customer !== null) redirect(routes.account());
}
