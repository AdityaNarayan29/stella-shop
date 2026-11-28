import { Button, Text } from '@hire-stella/ui';
import { type CartView, routes } from '@stella-shop/contracts';
import Link from 'next/link';
import { formatMoney } from '@/lib/format/money';

export interface CartSummaryProps {
  cart: Pick<CartView, 'totals' | 'has_issues'>;
}

const BLOCKED_ID = 'cart-checkout-blocked';

/**
 * Bag summary (PRD F5): subtotal incl. VAT, delivery note and the page's one primary action. With a problem line
 * "Go to checkout" is a disabled button (not a link) described by a sentence saying why; otherwise it is a link
 * styled as the primary button (never a button inside a link).
 */
export function CartSummary({ cart }: CartSummaryProps) {
  return (
    <section
      aria-labelledby="cart-summary-heading"
      className="rounded-hs-card bg-hs-surface border-hs-border flex flex-col gap-4 border p-4 sm:p-6"
    >
      <Text as="h2" variant="h3" id="cart-summary-heading">
        Summary
      </Text>
      <dl className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <dt>
            <Text as="span">Subtotal (VAT incl.)</Text>
          </dt>
          <dd>
            <Text as="span" className="text-hs-text font-semibold">
              {formatMoney(cart.totals.item_subtotal)}
            </Text>
          </dd>
        </div>
      </dl>
      <Text variant="small" tone="muted">
        Delivery calculated at checkout
      </Text>

      {cart.has_issues ? (
        <div className="flex flex-col gap-2">
          <Button variant="primary" density="product" fullWidth disabled aria-describedby={BLOCKED_ID}>
            Go to checkout
          </Button>
          <Text id={BLOCKED_ID} variant="small" tone="muted">
            Fix the items marked above to go to checkout.
          </Text>
        </div>
      ) : (
        <Link href={routes.checkout()} className="hs-btn hs-btn--primary hs-btn--product hs-btn--full">
          <span className="hs-btn__label">Go to checkout</span>
        </Link>
      )}
    </section>
  );
}
