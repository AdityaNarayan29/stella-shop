import { Accordion, Text } from '@hire-stella/ui';
import type { CartView, LineItemView } from '@stella-shop/contracts';
import Image from 'next/image';
import { formatMoney } from '@/lib/format/money';

export interface CheckoutOrderSummaryProps {
  cart: Pick<CartView, 'items' | 'totals' | 'shipping_method'>;
}

export const CHECKOUT_LINE_IMAGE_SIZES = '64px';

function SummaryLine({ line }: { line: LineItemView }) {
  const imageAlt = line.variant_title ? `${line.product_title}, ${line.variant_title}` : line.product_title;
  return (
    <li className="flex items-start gap-3">
      <div className="rounded-hs-card bg-hs-surface-2 relative size-16 shrink-0 overflow-hidden">
        {line.thumbnail ? (
          <Image
            src={line.thumbnail}
            alt={imageAlt}
            fill
            sizes={CHECKOUT_LINE_IMAGE_SIZES}
            unoptimized={line.thumbnail.toLowerCase().endsWith('.svg')}
            className="object-contain"
          />
        ) : (
          <div aria-hidden="true" className="bg-hs-surface-2 absolute inset-0" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Text as="p" variant="small" className="text-hs-text font-semibold">
          {line.product_title}
        </Text>
        {line.variant_title !== null && (
          <Text variant="small" tone="muted">
            {line.variant_title}
          </Text>
        )}
        <Text variant="small" tone="muted">
          Qty {line.quantity}
        </Text>
      </div>
      <Text as="p" variant="small" className="text-hs-text text-end font-semibold">
        <span className="sr-only">Line total </span>
        {formatMoney(line.total)}
      </Text>
    </li>
  );
}

function TotalsRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt>
        <Text as="span" variant={strong ? 'body' : 'small'} className={strong ? 'font-semibold' : undefined}>
          {label}
        </Text>
      </dt>
      <dd className="text-end">
        <Text as="span" variant={strong ? 'body' : 'small'} className="text-hs-text font-semibold">
          {value}
        </Text>
      </dd>
    </div>
  );
}

function SummaryBody({ cart }: CheckoutOrderSummaryProps) {
  const { totals } = cart;
  return (
    <div className="flex flex-col gap-4">
      <ul aria-label="Items in your order" className="flex flex-col gap-3">
        {cart.items.map((line) => (
          <SummaryLine key={line.id} line={line} />
        ))}
      </ul>
      <dl className="border-hs-border flex flex-col gap-2 border-t pt-4">
        <TotalsRow label="Subtotal" value={formatMoney(totals.item_subtotal)} />
        <TotalsRow
          label="Delivery"
          value={cart.shipping_method ? formatMoney(totals.shipping_total) : 'Choose a delivery option'}
        />
        <TotalsRow label="VAT included" value={formatMoney(totals.tax_total)} />
        <TotalsRow label="Total" value={formatMoney(totals.total)} strong />
      </dl>
    </div>
  );
}

/**
 * Order summary beside the checkout form (PRD F6): lines and totals, all from the cart (no client maths).
 * Below 1024 px it is a collapsed Accordion "Show order summary (<total>)"; from 1024 px a sticky aside. Render it
 * before the form in the page's grid and give the grid's form column the first slot at `lg` (e.g. `lg:order-first`
 * on the form) so it sits above the form on mobile and beside it on desktop.
 */
export function CheckoutOrderSummary({ cart }: CheckoutOrderSummaryProps) {
  return (
    <>
      <div className="lg:hidden">
        <Accordion
          className="rounded-hs-card bg-hs-surface border-hs-border border"
          items={[
            {
              id: 'order-summary',
              title: `Show order summary (${formatMoney(cart.totals.total)})`,
              content: <SummaryBody cart={cart} />,
            },
          ]}
        />
      </div>
      <aside
        aria-label="Order summary"
        className="rounded-hs-card bg-hs-surface border-hs-border hidden flex-col gap-4 border p-6 lg:sticky lg:top-6 lg:flex"
      >
        <Text as="h2" variant="h3">
          Order summary
        </Text>
        <SummaryBody cart={cart} />
      </aside>
    </>
  );
}
