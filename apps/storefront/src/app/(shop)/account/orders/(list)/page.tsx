import { EmptyState, Text } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import { PackageOpen } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AccountNav } from '@/components/account/AccountNav';
import { OrderSummaryList } from '@/components/account/OrderSummaryList';
import { PaginationLinks } from '@/components/common/PaginationLinks';
import { requireCustomer } from '@/lib/auth/guards';
import { listCustomerOrders } from '@/lib/data';

type SearchParams = Record<string, string | string[] | undefined>;

interface OrdersPageProps {
  searchParams: Promise<SearchParams>;
}

/** `?page=` as a whole number ≥ 1; anything else (missing, `abc`, `0`, `1.5`, too large) is page 1. */
function parsePage(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Your orders', robots: { index: false } };
}

/** PRD F9: the signed-in customer's orders, newest first, 10 per page. */
export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const page = parsePage((await searchParams).page);
  await requireCustomer(routes.orders(page));
  const { orders, total, total_pages } = await listCustomerOrders({ page });

  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <Text as="h1" variant="h2">
        Your orders
      </Text>
      <AccountNav current="orders" />
      {total === 0 ? (
        <EmptyState
          icon={<PackageOpen strokeWidth={1.5} aria-hidden />}
          title="You have no orders yet."
          description="Orders you place while signed in appear here."
          action={
            <Link href={routes.home()} className="hs-btn hs-btn--secondary hs-btn--product">
              Browse categories
            </Link>
          }
        />
      ) : orders.length === 0 ? (
        <EmptyState
          title="There are no orders on this page."
          description={`You have ${total === 1 ? '1 order' : `${total} orders`}. Start again from the first page.`}
          action={
            <Link href={routes.orders()} className="hs-btn hs-btn--secondary hs-btn--product">
              Go to page 1
            </Link>
          }
        />
      ) : (
        <>
          <OrderSummaryList orders={orders} />
          {total_pages > 1 && <PaginationLinks page={page} pageCount={total_pages} hrefFor={routes.orders} />}
        </>
      )}
    </div>
  );
}
