import { Badge, Text } from '@hire-stella/ui';
import type { ProductCard } from '@stella-shop/contracts';
import { formatMoney } from '@/lib/format/money';

export type PriceTagProps = Pick<ProductCard, 'price' | 'original_price' | 'on_sale' | 'discount_percent'> & {
  size?: 'md' | 'lg';
};

/**
 * Current price in body text colour; when on sale, the struck-through original price and a "-N%" outline badge.
 * ProductVariant satisfies the same Pick, so the product page reuses this for the selected variant.
 */
export function PriceTag({ price, original_price, on_sale, discount_percent, size = 'md' }: PriceTagProps) {
  const showOriginal = on_sale && original_price !== null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Text as="span" variant={size === 'lg' ? 'h3' : 'body'} className="text-hs-text font-semibold">
        {formatMoney(price)}
      </Text>
      {showOriginal && (
        <Text as="span" variant={size === 'lg' ? 'body' : 'small'}>
          <span className="sr-only">Original price </span>
          <span className="text-hs-text-muted line-through">{formatMoney(original_price)}</span>
        </Text>
      )}
      {showOriginal && discount_percent !== null && <Badge tone="outline">{`-${discount_percent}%`}</Badge>}
    </div>
  );
}
