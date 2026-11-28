import type { CategoryNode } from '@stella-shop/contracts';

function node(
  handle: string,
  name: string,
  rank: number,
  parentHandle: string | null,
  children: CategoryNode[] = [],
): CategoryNode {
  return {
    id: `pcat_${handle}`,
    handle,
    name,
    description: null,
    image: null,
    rank,
    parent_handle: parentHandle,
    children,
  };
}

/** Subcategories of Mobiles & Tablets from contracts/seed.md, in rank order. */
export const mobilesChildren: CategoryNode[] = [
  node('smartphones', 'Smartphones', 0, 'mobiles-tablets'),
  node('tablets', 'Tablets', 1, 'mobiles-tablets'),
  node('mobile-accessories', 'Accessories', 2, 'mobiles-tablets'),
];

/** A top-level category with children: renders chips. */
export const mobilesTablets: CategoryNode = node(
  'mobiles-tablets',
  'Mobiles & Tablets',
  0,
  null,
  mobilesChildren,
);

/** A leaf subcategory: no chips. */
export const smartphones: CategoryNode = mobilesChildren[0] as CategoryNode;

/** The parent of `smartphones`. */
export const mobilesParent = { handle: mobilesTablets.handle, name: mobilesTablets.name };

/** A top-level category with no subcategories. */
export const grocery: CategoryNode = node('grocery', 'Grocery & Pantry', 7, null);
