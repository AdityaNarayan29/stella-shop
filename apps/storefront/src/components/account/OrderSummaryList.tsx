import { StatusTag } from '@hire-stella/ui';
import { type OrderSummary, routes } from '@stella-shop/contracts';
import Link from 'next/link';
import { formatDate } from '@/lib/format/date';
import { formatMoney } from '@/lib/format/money';

export interface OrderSummaryListProps {
  orders: OrderSummary[];
}

export function itemCountLabel(count: number): string {
  return count === 1 ? '1 item' : `${count} items`;
}

/**
 * Order rows for /account and /account/orders (PRD F9: number, date, status, item count, total). Each row is one
 * link to the order, so its accessible name reads the whole row starting with "Order #<display_id>". The page
 * renders the empty state; this list renders nothing for no orders.
 */
export function OrderSummaryList({ orders }: OrderSummaryListProps) {
  if (orders.length === 0) return null;

  return (
    <ul className="flex flex-col gap-3">
      {orders.map((order) => (
        <li key={order.id}>
          <Link
            href={routes.order(order.id)}
            className="rounded-hs-card border-hs-border bg-hs-surface hover:border-hs-border-hover flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border p-4 focus-visible:outline-2 focus-visible:outline-hs-signal"
          >
            <span className="flex flex-col gap-1">
              <span className="font-medium">Order #{order.display_id}</span>
              <time dateTime={order.created_at} className="text-hs-text-muted text-sm">
                {formatDate(order.created_at)}
              </time>
            </span>
            <StatusTag status={order.status.tag}>{order.status.label}</StatusTag>
            <span className="flex flex-col gap-1 text-end">
              <span className="font-medium">{formatMoney(order.total)}</span>
              <span className="text-hs-text-muted text-sm">{itemCountLabel(order.item_count)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
