import { EmptyState, Text } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import { ShoppingBag } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CartLineItem } from '@/components/cart/CartLineItem';
import { CartSummary } from '@/components/cart/CartSummary';
import { getCart } from '@/lib/data';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { absolute: 'Your bag | Stella Shop' },
    robots: { index: false, follow: false },
  };
}

/** /cart (PRD F5): the bag's lines newest first, and a summary beside them from 1024 px. */
export default async function CartPage() {
  const cart = await getCart();

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
        <Text as="h1" variant="h1" className="font-display">
          Your bag
        </Text>
        <EmptyState
          icon={<ShoppingBag strokeWidth={1.5} aria-hidden />}
          title="Your bag is empty."
          description="Find something you like and add it to your bag."
          action={
            <Link href={routes.home()} className="hs-btn hs-btn--secondary hs-btn--product">
              Browse categories
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <Text as="h1" variant="h1" className="font-display">
        Your bag
      </Text>
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <ul aria-label="Items in your bag" className="flex flex-col">
          {cart.items.map((line) => (
            <CartLineItem key={line.id} line={line} />
          ))}
        </ul>
        <div className="lg:sticky lg:top-24">
          <CartSummary cart={cart} />
        </div>
      </div>
    </div>
  );
}
