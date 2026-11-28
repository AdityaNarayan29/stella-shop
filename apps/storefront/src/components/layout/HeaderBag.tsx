import { Badge } from '@hire-stella/ui';
import { HEADER_TEST_IDS, type HeaderBagProps, routes } from '@stella-shop/contracts';
import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { MiniBag } from '@/components/cart/MiniBag';

export function bagLabel(itemCount: number): string {
  return `Bag, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;
}

/**
 * Header slot (props fixed in contracts/src/routes.ts): a link to the bag with the item count, plus the mini-bag
 * Drawer that opens after an add to bag. The count comes from the server (the add action revalidates the layout).
 */
export function HeaderBag({ itemCount }: HeaderBagProps) {
  const label = bagLabel(itemCount);

  return (
    <>
      <Link
        href={routes.cart()}
        aria-label={label}
        title={label}
        className="hs-iconbtn hs-iconbtn--ghost hs-iconbtn--md relative"
      >
        <ShoppingBag strokeWidth={1.5} aria-hidden />
        {itemCount > 0 && (
          <Badge
            tone="neutral"
            data-testid={HEADER_TEST_IDS.bagCount}
            aria-hidden
            className="pointer-events-none absolute -top-1 -end-1"
          >
            {itemCount > 99 ? '99+' : itemCount}
          </Badge>
        )}
      </Link>
      <MiniBag />
    </>
  );
}
