'use client';

import { Button, Drawer, Text } from '@hire-stella/ui';
import { type LineItemView, routes } from '@stella-shop/contracts';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { closeMiniBag, useMiniBag } from '@/components/cart/mini-bag-store';
import { drawerSide, type TextDirection } from '@/components/common/drawerSide';
import { formatMoney } from '@/lib/format/money';

const THUMBNAIL_SIZE = 64;

function isSvg(src: string): boolean {
  return src.split(/[?#]/)[0]?.toLowerCase().endsWith('.svg') ?? false;
}

function documentDir(): TextDirection {
  return document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr';
}

function MiniBagLine({ line }: { line: LineItemView }) {
  const name = line.variant_title ? `${line.product_title} ${line.variant_title}` : line.product_title;
  return (
    <li className="flex gap-4 border-hs-border border-b py-4 last:border-b-0">
      <div className="size-16 shrink-0 overflow-hidden rounded-hs-card bg-hs-surface-2">
        {line.thumbnail ? (
          <Image
            src={line.thumbnail}
            alt={name}
            width={THUMBNAIL_SIZE}
            height={THUMBNAIL_SIZE}
            sizes={`${THUMBNAIL_SIZE}px`}
            unoptimized={isSvg(line.thumbnail)}
            className="size-full object-cover"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <Text as="p" className="font-medium">
            {line.product_title}
          </Text>
          {line.variant_title && (
            <Text as="p" variant="small" tone="muted">
              {line.variant_title}
            </Text>
          )}
          <Text as="p" variant="small" tone="muted">
            Qty {line.quantity}
          </Text>
        </div>
        <Text as="p" className="shrink-0 text-end">
          {formatMoney(line.total)}
        </Text>
      </div>
    </li>
  );
}

/**
 * Mini-bag Drawer, opened by `openMiniBag(cart)` after a successful add to bag (no toast). Rendered by HeaderBag.
 * Renders nothing until the first add, so the header ships no dialog markup for shoppers who never add.
 */
export function MiniBag() {
  const { open, cart } = useMiniBag();
  const [dir, setDir] = useState<TextDirection>('ltr');

  useEffect(() => {
    if (open) setDir(documentDir());
  }, [open]);

  if (!cart) return null;

  return (
    <Drawer open={open} onClose={closeMiniBag} title="Added to your bag" side={drawerSide(dir)} width={400}>
      <div className="flex flex-col gap-4">
        <ul aria-label="Items in your bag">
          {cart.items.map((line) => (
            <MiniBagLine key={line.id} line={line} />
          ))}
        </ul>
        <div className="flex items-baseline justify-between gap-4 border-hs-border border-t pt-4">
          <Text as="p" className="font-medium">
            Subtotal{' '}
            <Text as="span" variant="small" tone="muted">
              VAT incl.
            </Text>
          </Text>
          <Text as="p" className="font-medium">
            {formatMoney(cart.totals.item_subtotal)}
          </Text>
        </div>
        <div className="flex flex-col gap-2">
          {cart.has_issues ? (
            <Text as="p" variant="small" tone="muted">
              Fix the items in your bag to go to checkout.
            </Text>
          ) : (
            <Link
              href={routes.checkout()}
              onClick={closeMiniBag}
              className="hs-btn hs-btn--primary hs-btn--product hs-btn--full"
            >
              <span className="hs-btn__label">Go to checkout</span>
            </Link>
          )}
          <Link
            href={routes.cart()}
            onClick={closeMiniBag}
            className="hs-btn hs-btn--secondary hs-btn--product hs-btn--full"
          >
            <span className="hs-btn__label">View bag</span>
          </Link>
          <Button variant="tertiary" density="product" arrow="none" onClick={closeMiniBag}>
            Continue shopping
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
