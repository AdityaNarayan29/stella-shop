import { EmptyState, Text } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import { PackageOpen } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AccountNav } from '@/components/account/AccountNav';
import { OrderSummaryList } from '@/components/account/OrderSummaryList';
import { requireCustomer } from '@/lib/auth/guards';
import { listCustomerOrders } from '@/lib/data';

/** Orders shown on the overview (PRD F9: the 3 most recent). */
const RECENT_ORDERS = 3;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Your account',
    robots: { index: false, follow: false },
  };
}

/** /account (PRD F9 Overview): greeting, email, the most recent orders and a link to all of them. */
export default async function AccountPage() {
  // The guard runs first: a signed-out visitor is redirected before any order read.
  const customer = await requireCustomer(routes.account());
  const { orders } = await listCustomerOrders({ page: 1 });
  const recent = orders.slice(0, RECENT_ORDERS);
  const firstName = customer.first_name.trim();

  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-2">
        <Text as="h1" variant="h1" className="font-display">
          {firstName ? `Hello, ${firstName}` : 'Your account'}
        </Text>
        <Text tone="muted" className="break-all">
          {customer.email}
        </Text>
      </header>

      <AccountNav current="overview" />

      <section aria-labelledby="recent-orders-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Text as="h2" variant="h3" id="recent-orders-heading">
            Recent orders
          </Text>
          {recent.length > 0 && (
            <Link
              href={routes.orders()}
              className="text-hs-text font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-hs-signal"
            >
              View all orders
            </Link>
          )}
        </div>

        {recent.length > 0 ? (
          <OrderSummaryList orders={recent} />
        ) : (
          <EmptyState
            icon={<PackageOpen strokeWidth={1.5} aria-hidden />}
            title="You have no orders yet."
            description="When you place an order, it shows up here."
            action={
              <Link href={routes.home()} className="hs-btn hs-btn--secondary hs-btn--product">
                Browse categories
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}
