'use client';

import { Alert, Button, Loader, NumberInput, Text } from '@hire-stella/ui';
import { type ActionResult, type CartView, type LineItemView, routes } from '@stella-shop/contracts';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { removeLineItem, updateLineItem } from '@/lib/data/cart-actions';
import { formatMoney } from '@/lib/format/money';

/** Hard cap per line (PRD F4/F5); the variant's stock may lower it. */
const MAX_PER_LINE = 10;

export const CART_LINE_IMAGE_SIZES = '96px';

/** PRD F5 copy for a line that blocks checkout. */
export function issueMessage(line: Pick<LineItemView, 'issue' | 'max_quantity'>): string | null {
  switch (line.issue) {
    case 'out_of_stock':
      return 'This item is out of stock. Remove it to continue.';
    case 'exceeds_stock':
      return `Only ${line.max_quantity} left. Lower the quantity to continue.`;
    case 'unavailable':
      return 'This item is no longer available. Remove it to continue.';
    default:
      return null;
  }
}

export interface CartLineItemProps {
  line: LineItemView;
}

/**
 * One bag line: thumbnail, title link, variant, unit price, quantity stepper, Remove and line total. Quantity
 * changes and Remove run the cart Server Actions in a transition (controls disabled with a loader meanwhile); the
 * actions refresh the page, so totals come back from Medusa. Quantity 0 is not allowed: Remove is the way out.
 */
export function CartLineItem({ line }: CartLineItemProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(line.quantity);
  const [serverQuantity, setServerQuantity] = useState(line.quantity);

  // Follow the server's quantity after a refresh (or another tab's change).
  if (serverQuantity !== line.quantity) {
    setServerQuantity(line.quantity);
    setQuantity(line.quantity);
  }

  const max = Math.max(1, Math.min(MAX_PER_LINE, line.max_quantity));
  const title = line.product_title;
  const imageAlt = line.variant_title ? `${title} ${line.variant_title}` : title;
  const issue = issueMessage(line);

  const run = (action: () => Promise<ActionResult<CartView>>, onError?: () => void) => {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error.message);
        onError?.();
      }
    });
  };

  const onQuantityChange = (next: number) => {
    if (next === quantity || next < 1) return;
    setQuantity(next);
    run(
      () => updateLineItem({ lineId: line.id, quantity: next }),
      () => setQuantity(line.quantity),
    );
  };

  const onRemove = () => run(() => removeLineItem({ lineId: line.id }));

  return (
    <li className="border-hs-border flex flex-col gap-3 border-b py-4" aria-busy={pending || undefined}>
      <div className="flex gap-4">
        <div className="rounded-hs-card bg-hs-surface-2 relative size-20 shrink-0 overflow-hidden sm:size-24">
          {line.thumbnail ? (
            <Image
              src={line.thumbnail}
              alt={imageAlt}
              fill
              sizes={CART_LINE_IMAGE_SIZES}
              unoptimized={line.thumbnail.toLowerCase().endsWith('.svg')}
              className="object-contain"
            />
          ) : (
            <div aria-hidden="true" className="bg-hs-surface-2 absolute inset-0" />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-1">
              <Text as="h2" variant="body" className="font-semibold">
                <Link
                  href={routes.product(line.product_handle, line.variant_id)}
                  className="focus-visible:outline-hs-signal underline-offset-4 hover:underline focus-visible:outline-2"
                >
                  {title}
                </Link>
              </Text>
              {line.variant_title !== null && (
                <Text variant="small" tone="muted">
                  {line.variant_title}
                </Text>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Text as="span" variant="small" className="text-hs-text">
                  <span className="sr-only">Unit price </span>
                  {formatMoney(line.unit_price)}
                </Text>
                {line.original_unit_price !== null && (
                  <Text as="span" variant="small">
                    <span className="sr-only">Original price </span>
                    <span className="text-hs-text-muted line-through">
                      {formatMoney(line.original_unit_price)}
                    </span>
                  </Text>
                )}
              </div>
            </div>
            <Text as="p" variant="body" className="text-hs-text text-end font-semibold">
              <span className="sr-only">Line total </span>
              {formatMoney(line.total)}
            </Text>
          </div>

          <fieldset disabled={pending} className="m-0 flex flex-wrap items-end gap-3 border-0 p-0">
            <legend className="sr-only">{`Change ${title}`}</legend>
            <NumberInput
              label={
                <>
                  <span aria-hidden="true">Quantity</span>
                  <span className="sr-only">{`Quantity for ${title}`}</span>
                </>
              }
              value={quantity}
              min={1}
              max={max}
              onChange={onQuantityChange}
              className="w-36"
            />
            <Button
              variant="tertiary"
              density="product"
              arrow="none"
              onClick={onRemove}
              aria-label={`Remove ${title}`}
            >
              Remove
            </Button>
            {pending && <Loader size="sm" label={`Updating ${title}`} />}
          </fieldset>
        </div>
      </div>

      {issue && <Alert tone="signal">{issue}</Alert>}
      {error && <Alert tone="signal">{error}</Alert>}
    </li>
  );
}
