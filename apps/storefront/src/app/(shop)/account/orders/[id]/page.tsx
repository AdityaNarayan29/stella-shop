import { Text } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import { ChevronLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { OrderDetails } from '@/components/account/OrderDetails';
import { requireCustomer } from '@/lib/auth/guards';
import { getCustomerOrder } from '@/lib/data';

interface OrderPageProps {
  params: Promise<{ id: string }>;
}

/** One backend read per request, shared by generateMetadata and the page. */
const loadOrder = cache((id: string) => getCustomerOrder(id));

/**
 * Resolves before the response starts streaming, so it decides the status (#47): a signed-out visitor is
 * redirected to sign in, and an unknown id or another customer's order is a real HTTP 404 with the not-found title.
 */
export async function generateMetadata({ params }: OrderPageProps): Promise<Metadata> {
  const { id } = await params;
  await requireCustomer(routes.order(id));
  const order = await loadOrder(id);
  if (!order) notFound();
  return { title: `Order #${order.display_id}`, robots: { index: false } };
}

/** PRD F9: one of the signed-in customer's orders. Unknown ids and other customers' orders are 404. */
export default async function OrderPage({ params }: OrderPageProps) {
  const { id } = await params;
  await requireCustomer(routes.order(id));
  const order = await loadOrder(id);
  if (!order) notFound();

  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href={routes.orders()}
        className="text-hs-text-muted hover:text-hs-text inline-flex items-center gap-1 self-start focus-visible:outline-2 focus-visible:outline-hs-signal"
      >
        <ChevronLeft size={16} strokeWidth={1.5} aria-hidden className="rtl:rotate-180" />
        All orders
      </Link>
      <Text as="h1" variant="h2">
        Order #{order.display_id}
      </Text>
      <OrderDetails order={order} />
    </div>
  );
}
