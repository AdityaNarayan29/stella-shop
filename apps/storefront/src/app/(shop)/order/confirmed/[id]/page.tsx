import { Alert, Text } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import { CircleCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { OrderDetails } from '@/components/account/OrderDetails';
import { getOrder } from '@/lib/data';

interface ConfirmedPageProps {
  params: Promise<{ id: string }>;
}

/** One backend read per request, shared by generateMetadata and the page. */
const loadOrder = cache((id: string) => getOrder(id));

/**
 * Resolves before streaming, so an unknown id, or an order this browser did not place and the signed-in customer
 * does not own, is a real HTTP 404 (PRD F8).
 */
export async function generateMetadata({ params }: ConfirmedPageProps): Promise<Metadata> {
  const { id } = await params;
  const order = await loadOrder(id);
  if (!order) notFound();
  return { title: `Order #${order.display_id} placed`, robots: { index: false, follow: false } };
}

/** PRD F8: the confirmation for the order this browser just placed. */
export default async function OrderConfirmedPage({ params }: ConfirmedPageProps) {
  const { id } = await params;
  const order = await loadOrder(id);
  if (!order) notFound();

  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2">
        <CircleCheck size={40} strokeWidth={1.5} aria-hidden className="text-hs-text" />
        <Text as="h1" variant="h2" className="font-display">
          Thank you, your order is placed.
        </Text>
        <Text tone="muted">We have your order. Delivery details are below.</Text>
      </div>
      <Alert tone="info">Save this page. This demo store does not send emails.</Alert>
      <OrderDetails order={order} />
      <Link href={routes.home()} className="hs-btn hs-btn--primary hs-btn--product self-start">
        <span className="hs-btn__label">Continue shopping</span>
      </Link>
    </div>
  );
}
