import type { CategoryNode } from '@stella-shop/contracts';

/** The subset of Medusa's StoreProductCategory (GET /store/product-categories) the storefront reads. */
export interface MedusaCategory {
  id: string;
  handle: string;
  name: string;
  description?: string | null;
  rank?: number | null;
  parent_category_id?: string | null;
  metadata?: Record<string, unknown> | null;
  category_children?: MedusaCategory[] | null;
}

function imageOf(category: MedusaCategory): string | null {
  const image = category.metadata?.image;
  return typeof image === 'string' && image.trim() !== '' ? image : null;
}

function byRank(a: CategoryNode, b: CategoryNode): number {
  return a.rank - b.rank || a.name.localeCompare(b.name);
}

function toNode(category: MedusaCategory, parentHandle: string | null): CategoryNode {
  const description = category.description?.trim();
  return {
    id: category.id,
    handle: category.handle,
    name: category.name,
    description: description ? description : null,
    image: imageOf(category),
    rank: category.rank ?? 0,
    parent_handle: parentHandle,
    children: (category.category_children ?? []).map((child) => toNode(child, category.handle)).sort(byRank),
  };
}

/**
 * Builds the category tree from a GET /store/product-categories?include_descendants_tree=true response:
 * top-level categories (no parent) ordered by rank, each with its children ordered by rank. Descendants that the
 * list also returns at the top level are ignored there; they appear under their parent.
 */
export function toCategoryTree(categories: MedusaCategory[]): CategoryNode[] {
  const seen = new Set<string>();
  const roots: CategoryNode[] = [];
  for (const category of categories) {
    if (category.parent_category_id || seen.has(category.id)) continue;
    seen.add(category.id);
    roots.push(toNode(category, null));
  }
  return roots.sort(byRank);
}

/** Finds a category (top-level or child) by handle in a tree; null when unknown. */
export function findCategory(tree: CategoryNode[], handle: string): CategoryNode | null {
  for (const node of tree) {
    if (node.handle === handle) return node;
    const child = findCategory(node.children, handle);
    if (child) return child;
  }
  return null;
}
