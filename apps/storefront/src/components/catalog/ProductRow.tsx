import { Text } from '@hire-stella/ui';
import type { ProductCard as ProductCardData } from '@stella-shop/contracts';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useId } from 'react';
import type { ProductCardProps } from './ProductCard';
import { ProductGrid } from './ProductGrid';

export interface ProductRowProps {
  title: string;
  /** "View all" destination, e.g. routes.collection(handle). */
  viewAllHref?: string;
  products: ProductCardData[];
  renderQuickAdd?: ProductCardProps['renderQuickAdd'];
  headingLevel?: 2 | 3;
}

/**
 * Titled product section (home rows, related products). Products wrap in a ProductGrid, so the row never scrolls
 * horizontally and needs no JavaScript. Renders nothing when there are no products.
 */
export function ProductRow({
  title,
  viewAllHref,
  products,
  renderQuickAdd,
  headingLevel = 2,
}: ProductRowProps) {
  const headingId = useId();
  if (products.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <Text as={`h${headingLevel}`} variant="h3" id={headingId} className="font-display">
          {title}
        </Text>
        {viewAllHref !== undefined && (
          <Link
            href={viewAllHref}
            className="rounded-hs-button text-hs-text hover:text-hs-signal-text focus-visible:outline-hs-signal inline-flex min-h-11 shrink-0 items-center gap-1 px-1 text-sm font-semibold focus-visible:outline-2"
          >
            <span>
              View all <span className="sr-only">{title}</span>
            </span>
            <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-4 rtl:rotate-180" />
          </Link>
        )}
      </div>
      <ProductGrid products={products} renderQuickAdd={renderQuickAdd} />
    </section>
  );
}
