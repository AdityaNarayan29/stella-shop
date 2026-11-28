import type { ProductCard as ProductCardData } from '@stella-shop/contracts';
import { ProductCard, type ProductCardProps } from './ProductCard';

export interface ProductGridProps {
  products: ProductCardData[];
  /** Passed to every card; each card decides whether quick add applies. */
  renderQuickAdd?: ProductCardProps['renderQuickAdd'];
  /** How many leading cards preload their image (the first visible row). */
  priorityCount?: number;
  /** Accessible name of the list. */
  label?: string;
}

/**
 * Responsive product list: 2 columns at 375 px, 3 from md, 4 from lg. Renders nothing for an empty array; the
 * page owns the empty state.
 */
export function ProductGrid({ products, renderQuickAdd, priorityCount = 0, label }: ProductGridProps) {
  if (products.length === 0) return null;

  return (
    <ul
      aria-label={label}
      className="grid min-w-0 grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4 lg:gap-6"
    >
      {products.map((product, index) => (
        <li key={product.id} className="min-w-0">
          <ProductCard
            product={product}
            renderQuickAdd={renderQuickAdd}
            imagePriority={index < priorityCount}
          />
        </li>
      ))}
    </ul>
  );
}
