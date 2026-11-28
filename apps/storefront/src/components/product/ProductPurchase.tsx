'use client';

import { Alert, Button, Text } from '@hire-stella/ui';
import type { ProductDetail, ProductVariant } from '@stella-shop/contracts';
import { routes } from '@stella-shop/contracts';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState, useTransition } from 'react';
import { openMiniBag } from '@/components/cart/mini-bag-store';
import { addToCart } from '@/lib/data/cart-actions';
import { ProductGallery } from './ProductGallery';
import { ProductPrice } from './ProductPrice';
import { QuantityStepper } from './QuantityStepper';
import { StockState } from './StockState';
import { VariantPicker } from './VariantPicker';
import { imageIndexFor, resolveInitialVariant } from './variant-selection';

export interface ProductPurchaseProps {
  product: ProductDetail;
  /** `?variant=` from the URL; resolveInitialVariant falls back to the default variant when it does not match. */
  initialVariantId: string;
}

const quantityCap = (variant: ProductVariant) => Math.max(1, variant.max_quantity);

/**
 * Gallery plus the purchase panel of the product page (PRD F4): brand, price, stock, option pickers, quantity and
 * the page's one primary button, "Add to bag". Changing the variant updates everything in place and rewrites
 * `?variant=` without a reload; a successful add opens the mini-bag (no toast), a refused add shows the reason.
 */
export function ProductPurchase({ product, initialVariantId }: ProductPurchaseProps) {
  const router = useRouter();
  const [selected, setSelected] = useState(() => resolveInitialVariant(product, initialVariantId));
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const purchasable = selected.in_stock && selected.max_quantity > 0;

  const changeVariant = (variant: ProductVariant) => {
    setSelected(variant);
    setQuantity((current) => Math.min(current, quantityCap(variant)));
    setError(null);
    router.replace(routes.product(product.handle, variant.id), { scroll: false });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!purchasable || pending) return;
    const input = { variantId: selected.id, quantity: Math.min(quantity, quantityCap(selected)) };
    startTransition(async () => {
      const result = await addToCart(input);
      if (result.ok) {
        setError(null);
        openMiniBag(result.data);
        return;
      }
      setError(result.error.message);
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <ProductGallery images={product.images} activeIndex={imageIndexFor(product, selected)} />
      <form noValidate onSubmit={submit} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Text as="p" className="text-hs-text-muted font-semibold">
            {product.brand}
          </Text>
          <ProductPrice variant={selected} />
          <StockState variant={selected} />
        </div>
        <VariantPicker product={product} selected={selected} onChange={changeVariant} />
        <QuantityStepper
          value={quantity}
          onChange={setQuantity}
          max={quantityCap(selected)}
          disabled={!purchasable || pending}
        />
        {error && <Alert tone="signal">{error}</Alert>}
        <Button
          type="submit"
          variant="primary"
          density="product"
          fullWidth
          disabled={!purchasable || pending}
          loading={pending}
        >
          {purchasable ? 'Add to bag' : 'Out of stock'}
        </Button>
      </form>
    </div>
  );
}
