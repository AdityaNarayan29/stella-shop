import type { ProductVariant } from '@stella-shop/contracts';
import { PriceTag } from '@/components/catalog/PriceTag';

export interface ProductPriceProps {
  variant: Pick<ProductVariant, 'price' | 'original_price' | 'on_sale' | 'discount_percent'>;
}

/**
 * Selected variant's price on the product page: formatMoney price in body colour; when on sale, the struck-through
 * original price (muted) and an outline "-N%" badge. Never orange.
 */
export function ProductPrice({ variant }: ProductPriceProps) {
  return (
    <PriceTag
      price={variant.price}
      original_price={variant.original_price}
      on_sale={variant.on_sale}
      discount_percent={variant.discount_percent}
      size="lg"
    />
  );
}
