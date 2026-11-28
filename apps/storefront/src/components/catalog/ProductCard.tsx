import { Card, Eyebrow, Text } from '@hire-stella/ui';
import { type ProductCard as ProductCardData, routes } from '@stella-shop/contracts';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PriceTag } from './PriceTag';

export type QuickAddProduct = ProductCardData & { default_variant_id: string };

export interface ProductCardProps {
  product: ProductCardData;
  /** Rendered outside the link, only for single-variant, in-stock products. */
  renderQuickAdd?: (product: QuickAddProduct) => ReactNode;
  /** Preload the image (first row above the fold). */
  imagePriority?: boolean;
}

export const PRODUCT_CARD_IMAGE_SIZES = '(min-width:1024px) 25vw, 50vw';

/**
 * Product tile for grids and rows. The whole card is clickable through one stretched link on the title (its
 * accessible name is the product title); the quick-add slot sits above the link overlay, outside the anchor.
 */
export function ProductCard({ product, renderQuickAdd, imagePriority = false }: ProductCardProps) {
  const { default_variant_id: defaultVariantId } = product;
  const quickAdd =
    renderQuickAdd && defaultVariantId !== null && product.in_stock
      ? renderQuickAdd({ ...product, default_variant_id: defaultVariantId })
      : null;

  return (
    <Card material="solid" padding="sm" interactive className="relative flex h-full flex-col gap-3">
      <div className="rounded-hs-card bg-hs-surface-2 relative aspect-square overflow-hidden">
        {product.thumbnail ? (
          <Image
            src={product.thumbnail}
            alt={product.title}
            fill
            sizes={PRODUCT_CARD_IMAGE_SIZES}
            unoptimized={product.thumbnail.toLowerCase().endsWith('.svg')}
            preload={imagePriority}
            className="object-contain"
          />
        ) : (
          <div aria-hidden="true" className="bg-hs-surface-2 absolute inset-0" />
        )}
      </div>
      <div className="flex flex-col gap-1">
        <Eyebrow>{product.brand}</Eyebrow>
        <Text variant="body" className="line-clamp-2 font-semibold">
          <Link
            href={routes.product(product.handle)}
            className="after:rounded-hs-card focus-visible:after:outline-hs-signal after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2"
          >
            {product.title}
          </Link>
        </Text>
        <PriceTag
          price={product.price}
          original_price={product.original_price}
          on_sale={product.on_sale}
          discount_percent={product.discount_percent}
        />
        {!product.in_stock && (
          <Text variant="small" tone="muted">
            Out of stock
          </Text>
        )}
      </div>
      {quickAdd !== null && quickAdd !== undefined && <div className="relative z-10 mt-auto">{quickAdd}</div>}
    </Card>
  );
}
