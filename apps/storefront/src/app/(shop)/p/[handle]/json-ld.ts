import type { ProductDetail, ProductVariant } from '@stella-shop/contracts';
import { routes } from '@stella-shop/contracts';

const IN_STOCK = 'https://schema.org/InStock';
const OUT_OF_STOCK = 'https://schema.org/OutOfStock';

export interface ProductJsonLd {
  '@context': 'https://schema.org';
  '@type': 'Product';
  name: string;
  brand: { '@type': 'Brand'; name: string };
  image: string[];
  description: string;
  sku?: string;
  offers: {
    '@type': 'Offer';
    priceCurrency: 'AED';
    price: number;
    availability: typeof IN_STOCK | typeof OUT_OF_STOCK;
    url: string;
  };
}

/**
 * schema.org `Product` for the product page (PRD F4), priced from `variant` (the selected or default variant).
 * `origin` (e.g. "https://shop.example") makes the offer URL absolute; without it the URL is the site path.
 */
export function productJsonLd(
  product: ProductDetail,
  variant: ProductVariant,
  origin?: string,
): ProductJsonLd {
  const path = routes.product(product.handle, variant.id);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    brand: { '@type': 'Brand', name: product.brand },
    image: product.images.map((image) => image.url),
    description: product.description,
    ...(variant.sku ? { sku: variant.sku } : {}),
    offers: {
      '@type': 'Offer',
      priceCurrency: 'AED',
      price: variant.price.amount,
      availability: variant.in_stock ? IN_STOCK : OUT_OF_STOCK,
      url: origin ? new URL(path, origin).toString() : path,
    },
  };
}

/** JSON for an inline `<script type="application/ld+json">`: `<` is escaped so the text can never close the tag. */
export function serializeJsonLd(data: ProductJsonLd): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
