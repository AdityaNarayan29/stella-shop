import type { ProductVariant } from '@stella-shop/contracts';
import { CircleAlert, CircleCheck, CircleSlash } from 'lucide-react';

export interface StockStateProps {
  variant: Pick<ProductVariant, 'in_stock' | 'max_quantity'>;
}

/** max_quantity is 10 when stock is not managed, so anything below it is a real (managed) stock count. */
const LOW_STOCK_BELOW = 10;

/** Stock line for the selected variant: icon plus text, never colour alone. */
export function StockState({ variant }: StockStateProps) {
  const { in_stock: inStock, max_quantity: max } = variant;
  const [Icon, label] = !inStock
    ? [CircleSlash, 'Out of stock']
    : max > 0 && max < LOW_STOCK_BELOW
      ? [CircleAlert, `Only ${max} left`]
      : [CircleCheck, 'In stock'];
  return (
    <p className={`flex items-center gap-2 ${inStock ? 'text-hs-text' : 'text-hs-text-muted'}`}>
      <Icon aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0" />
      <span>{label}</span>
    </p>
  );
}
