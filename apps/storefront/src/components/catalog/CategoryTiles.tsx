import { Text } from '@hire-stella/ui';
import { type CategoryNode, routes } from '@stella-shop/contracts';
import Image from 'next/image';
import Link from 'next/link';

export const CATEGORY_TILE_IMAGE_SIZES = '(min-width:1024px) 12vw, (min-width:640px) 25vw, 50vw';

export interface CategoryTilesProps {
  /** Top-level categories; rendered by `rank`, whatever order they arrive in. */
  categories: CategoryNode[];
}

/**
 * "Shop by category" tiles (PRD F1): one link per top-level category in seed rank order. Two per row at 375 px,
 * four from sm, eight from lg. Plain links, so the tiles work without JavaScript.
 */
export function CategoryTiles({ categories }: CategoryTilesProps) {
  const sorted = categories
    .filter((category) => category.parent_handle === null)
    .sort((a, b) => a.rank - b.rank);
  if (sorted.length === 0) return null;

  return (
    <nav aria-labelledby="category-tiles-title" className="flex flex-col gap-4">
      <Text as="h2" variant="h3" id="category-tiles-title" className="font-display">
        Shop by category
      </Text>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8 lg:gap-4">
        {sorted.map((category) => (
          <li key={category.id} className="min-w-0">
            <Link
              href={routes.category(category.handle)}
              className="rounded-hs-card border-hs-border bg-hs-surface hover:bg-hs-surface-2 text-hs-text focus-visible:outline-hs-signal flex h-full flex-col items-center gap-2 border p-3 text-center focus-visible:outline-2"
            >
              <span className="rounded-hs-card bg-hs-surface-2 relative block aspect-square w-full overflow-hidden">
                {category.image !== null && (
                  <Image
                    src={category.image}
                    alt=""
                    fill
                    sizes={CATEGORY_TILE_IMAGE_SIZES}
                    unoptimized={category.image.toLowerCase().endsWith('.svg')}
                    className="object-contain p-2"
                  />
                )}
              </span>
              <span className="text-sm font-semibold">{category.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
