import { DescriptionList, StatusTag, Text } from '@hire-stella/ui';
import { type LineItemView, type OrderView, routes } from '@stella-shop/contracts';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatDate } from '@/lib/format/date';
import { formatMoney } from '@/lib/format/money';

export interface OrderDetailsProps {
  order: OrderView;
}

const THUMBNAIL_SIZE = 80;

function isSvg(src: string): boolean {
  return src.split(/[?#]/)[0]?.toLowerCase().endsWith('.svg') ?? false;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <Text as="h2" variant="h4" id={id}>
        {title}
      </Text>
      {children}
    </section>
  );
}

function OrderLine({ line }: { line: LineItemView }) {
  const name = line.variant_title ? `${line.product_title} ${line.variant_title}` : line.product_title;
  return (
    <li className="flex gap-4 border-hs-border border-b py-4 last:border-b-0">
      <div className="size-20 shrink-0 overflow-hidden rounded-hs-card bg-hs-surface-2">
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
      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <Link
            href={routes.product(line.product_handle)}
            className="font-medium text-hs-text hover:underline focus-visible:outline-2 focus-visible:outline-hs-signal"
          >
            {line.product_title}
          </Link>
          {line.variant_title && (
            <Text as="p" variant="small" tone="muted">
              {line.variant_title}
            </Text>
          )}
          <Text as="p" variant="small" tone="muted">
            Quantity: {line.quantity}
          </Text>
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
            {line.original_unit_price && (
              <>
                <span className="sr-only">Original price</span>
                <s className="text-hs-text-muted line-through">{formatMoney(line.original_unit_price)}</s>
              </>
            )}
            <span>
              <span className="sr-only">Unit price</span> {formatMoney(line.unit_price)} each
            </span>
          </p>
        </div>
        <p className="shrink-0 font-medium sm:text-end">
          <span className="sr-only">Line total</span> {formatMoney(line.total)}
        </p>
      </div>
    </li>
  );
}

/**
 * Everything about one placed order (PRD F8/F9), shared by /account/orders/[id] (E6) and the confirmation page
 * (E7). Renders no h1: the page owns it. Server component, view models only.
 */
export function OrderDetails({ order }: OrderDetailsProps) {
  const prefix = `order-${order.id}`;
  const address = order.shipping_address;

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby={`${prefix}-number`} className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Text as="h2" variant="h3" id={`${prefix}-number`}>
          Order #{order.display_id}
        </Text>
        <Text as="p" variant="small" tone="muted">
          Placed on <time dateTime={order.created_at}>{formatDate(order.created_at)}</time>
        </Text>
        <StatusTag status={order.status.tag}>{order.status.label}</StatusTag>
      </section>

      <div className="grid gap-8 sm:grid-cols-2">
        <Section id={`${prefix}-contact`} title="Contact">
          <Text as="p">{order.email}</Text>
        </Section>

        <Section id={`${prefix}-address`} title="Delivery address">
          <address className="flex flex-col not-italic">
            <span>
              {address.first_name} {address.last_name}
            </span>
            <span>{address.address_1}</span>
            {address.address_2 && <span>{address.address_2}</span>}
            <span>{address.city}</span>
            <span>{address.province}</span>
            <span>{address.phone}</span>
          </address>
        </Section>

        <Section id={`${prefix}-delivery`} title="Delivery method">
          <Text as="p">
            {order.shipping_method.name} · {formatMoney(order.shipping_method.price)}
          </Text>
        </Section>

        <Section id={`${prefix}-payment`} title="Payment">
          <Text as="p">{order.payment_label}</Text>
        </Section>
      </div>

      <Section id={`${prefix}-items`} title="Items">
        <ul className="flex flex-col">
          {order.items.map((line) => (
            <OrderLine key={line.id} line={line} />
          ))}
        </ul>
      </Section>

      <Section id={`${prefix}-totals`} title="Totals">
        <DescriptionList
          items={[
            { term: 'Items', detail: formatMoney(order.totals.item_subtotal) },
            { term: 'Delivery', detail: formatMoney(order.totals.shipping_total) },
            { term: 'VAT included', detail: formatMoney(order.totals.tax_total) },
            { term: 'Total', detail: <strong>{formatMoney(order.totals.total)}</strong> },
          ]}
        />
      </Section>
    </div>
  );
}
