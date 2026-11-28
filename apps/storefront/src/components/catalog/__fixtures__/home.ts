import type { CategoryNode, ProductCard } from '@stella-shop/contracts';
import { multiVariantCard, saleSingleVariantCard } from './cards';

/** Top-level categories from contracts/seed.md, in rank order. */
export const SEED_CATEGORY_ORDER: Array<{ handle: string; name: string }> = [
  { handle: 'mobiles-tablets', name: 'Mobiles & Tablets' },
  { handle: 'electronics', name: 'Electronics & Audio' },
  { handle: 'home-kitchen', name: 'Home & Kitchen' },
  { handle: 'beauty-fragrance', name: 'Beauty & Fragrance' },
  { handle: 'fashion', name: 'Fashion' },
  { handle: 'kids-toys', name: 'Kids & Toys' },
  { handle: 'sports-fitness', name: 'Sports & Fitness' },
  { handle: 'grocery', name: 'Grocery & Pantry' },
];

export const rankedCategories: CategoryNode[] = SEED_CATEGORY_ORDER.map(({ handle, name }, rank) => ({
  id: `pcat_${handle}`,
  handle,
  name,
  description: null,
  image: rank === 4 ? null : `http://localhost:9000/static/category-${handle}.svg`,
  rank,
  parent_handle: null,
  children: [],
}));

/** The same 8 categories, deliberately out of rank order (as listCategories might return them). */
export const unsortedCategories: CategoryNode[] = [5, 2, 7, 0, 3, 6, 1, 4].map(
  (rank) => rankedCategories[rank] as CategoryNode,
);

function cardVariant(base: ProductCard, suffix: string, overrides: Partial<ProductCard> = {}): ProductCard {
  return { ...base, id: `${base.id}_${suffix}`, handle: `${base.handle}-${suffix}`, ...overrides };
}

export const featuredCards: ProductCard[] = [
  cardVariant(multiVariantCard, 'f1'),
  cardVariant(saleSingleVariantCard, 'f2'),
];

export const newArrivalCards: ProductCard[] = [
  cardVariant(multiVariantCard, 'n1', { title: 'Sahara Linen Shirt', thumbnail: null }),
];

export const saleCards: ProductCard[] = [
  cardVariant(saleSingleVariantCard, 's1'),
  cardVariant(saleSingleVariantCard, 's2', { title: 'Oud Noir Eau de Parfum', discount_percent: 15 }),
];
