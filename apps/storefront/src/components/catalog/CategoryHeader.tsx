import { Breadcrumbs, Text } from '@hire-stella/ui';
import { type CategoryNode, routes } from '@stella-shop/contracts';
import Link from 'next/link';

export interface CategoryHeaderProps {
  /** The category being viewed (the view model returned by getCategory). */
  category: CategoryNode;
  /** The parent category for a subcategory page, `null` for a top-level category. */
  parent: Pick<CategoryNode, 'handle' | 'name'> | null;
  /** Total number of products matching the current listing. */
  total: number;
}

/** `N products`, with the singular for exactly one. */
export function formatProductCount(total: number): string {
  return `${total} ${total === 1 ? 'product' : 'products'}`;
}

/**
 * Top of /c/[handle] (PRD F2): breadcrumbs, title, result count and subcategory chips. Server-compatible.
 * Breadcrumb links are the HireStella `<a href>`s; subcategory chips are `next/link` anchors styled as
 * `hs-chip` (HireStella `Chip` is a button and chips here navigate, so they must be links).
 */
export function CategoryHeader({ category, parent, total }: CategoryHeaderProps) {
  const crumbs = [
    { label: 'Home', href: routes.home() },
    ...(parent ? [{ label: parent.name, href: routes.category(parent.handle) }] : []),
    { label: category.name },
  ];

  return (
    <header className="flex min-w-0 flex-col gap-3">
      <Breadcrumbs items={crumbs} />
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <Text as="h1" variant="h2" className="font-display min-w-0 break-words">
          {category.name}
        </Text>
        <Text as="p" variant="body" tone="muted">
          {formatProductCount(total)}
        </Text>
      </div>
      {category.children.length > 0 && (
        <nav aria-label="Subcategories" className="min-w-0">
          <ul className="hs-chip-group flex flex-wrap gap-2">
            {category.children.map((child) => (
              <li key={child.handle} className="max-w-full">
                <Link href={routes.category(child.handle)} className="hs-chip max-w-full">
                  {child.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
