import type { SeedCategory } from './types';

/**
 * The frozen category tree from contracts/seed.md: 8 top-level categories (rank = display order), each with its
 * leaf subcategories and the motif the image generator draws for them. Handles must never change.
 * Palettes are our own: `from`/`to` are the gradient stops, `accent` tints motifs on products without a colour.
 */
export const CATEGORIES: readonly SeedCategory[] = [
  {
    handle: 'mobiles-tablets',
    name: 'Mobiles & Tablets',
    description: 'Smartphones, tablets and the accessories that keep them charged and protected.',
    rank: 0,
    palette: { from: '#1f3b5c', to: '#5b8db8', accent: '#f2c14e' },
    children: [
      {
        handle: 'smartphones',
        name: 'Smartphones',
        description: 'Phones for every budget.',
        rank: 0,
        motif: 'phone',
      },
      {
        handle: 'tablets',
        name: 'Tablets',
        description: 'Tablets for work, study and play.',
        rank: 1,
        motif: 'tablet',
      },
      {
        handle: 'mobile-accessories',
        name: 'Accessories',
        description: 'Chargers, cables, cases and more.',
        rank: 2,
        motif: 'cable',
      },
    ],
  },
  {
    handle: 'electronics',
    name: 'Electronics & Audio',
    description: 'Headphones, speakers, wearables and smart home devices.',
    rank: 1,
    palette: { from: '#2b2d42', to: '#6c63a6', accent: '#ef8354' },
    children: [
      {
        handle: 'audio',
        name: 'Headphones & Speakers',
        description: 'Sound for the commute, the gym and the living room.',
        rank: 0,
        motif: 'headphones',
      },
      {
        handle: 'wearables',
        name: 'Wearables',
        description: 'Smartwatches and fitness bands.',
        rank: 1,
        motif: 'watch',
      },
      {
        handle: 'smart-home',
        name: 'Smart Home',
        description: 'Speakers, plugs and lights you control from your phone.',
        rank: 2,
        motif: 'speaker',
      },
    ],
  },
  {
    handle: 'home-kitchen',
    name: 'Home & Kitchen',
    description: 'Cookware, décor and appliances for every room.',
    rank: 2,
    palette: { from: '#8a5a3b', to: '#e0b588', accent: '#2f6f6a' },
    children: [
      {
        handle: 'cookware',
        name: 'Cookware',
        description: 'Pans, pots and bakeware.',
        rank: 0,
        motif: 'pan',
      },
      {
        handle: 'home-decor',
        name: 'Home Décor',
        description: 'Vases, cushions and lighting.',
        rank: 1,
        motif: 'vase',
      },
      {
        handle: 'small-appliances',
        name: 'Small Appliances',
        description: 'Kettles, fans and countertop helpers.',
        rank: 2,
        motif: 'kettle',
      },
    ],
  },
  {
    handle: 'beauty-fragrance',
    name: 'Beauty & Fragrance',
    description: 'Fragrance, skincare and makeup.',
    rank: 3,
    palette: { from: '#6d2e46', to: '#d5a6bd', accent: '#f6e7cb' },
    children: [
      {
        handle: 'fragrance',
        name: 'Fragrance',
        description: 'Oud, musk and fresh scents.',
        rank: 0,
        motif: 'bottle',
      },
      {
        handle: 'skincare',
        name: 'Skincare',
        description: 'Cleansers, serums and creams.',
        rank: 1,
        motif: 'jar',
      },
      { handle: 'makeup', name: 'Makeup', description: 'Lips, eyes and face.', rank: 2, motif: 'lipstick' },
    ],
  },
  {
    handle: 'fashion',
    name: 'Fashion',
    description: 'Clothing, bags and accessories for men and women.',
    rank: 4,
    palette: { from: '#3d405b', to: '#a7a9be', accent: '#e07a5f' },
    children: [
      {
        handle: 'men',
        name: 'Men',
        description: 'Shirts, trousers and everyday wear.',
        rank: 0,
        motif: 'shirt',
      },
      {
        handle: 'women',
        name: 'Women',
        description: 'Dresses, tops and modest wear.',
        rank: 1,
        motif: 'dress',
      },
      {
        handle: 'bags-accessories',
        name: 'Bags & Accessories',
        description: 'Bags, wallets and belts.',
        rank: 2,
        motif: 'bag',
      },
    ],
  },
  {
    handle: 'kids-toys',
    name: 'Kids & Toys',
    description: 'Toys, games and baby care.',
    rank: 5,
    palette: { from: '#f4a261', to: '#ffd6a5', accent: '#2a9d8f' },
    children: [
      {
        handle: 'toys',
        name: 'Toys & Games',
        description: 'Building sets, puzzles and games.',
        rank: 0,
        motif: 'blocks',
      },
      {
        handle: 'baby-care',
        name: 'Baby Care',
        description: 'Feeding, bathing and changing.',
        rank: 1,
        motif: 'bottle-baby',
      },
    ],
  },
  {
    handle: 'sports-fitness',
    name: 'Sports & Fitness',
    description: 'Training gear and outdoor equipment.',
    rank: 6,
    palette: { from: '#1b4332', to: '#74c69d', accent: '#ffb703' },
    children: [
      {
        handle: 'fitness',
        name: 'Fitness',
        description: 'Mats, weights and training gear.',
        rank: 0,
        motif: 'dumbbell',
      },
      {
        handle: 'outdoor',
        name: 'Outdoor & Camping',
        description: 'Tents and gear for desert and beach trips.',
        rank: 1,
        motif: 'tent',
      },
    ],
  },
  {
    handle: 'grocery',
    name: 'Grocery & Pantry',
    description: 'Pantry staples, coffee and tea.',
    rank: 7,
    palette: { from: '#7f5539', to: '#ddb892', accent: '#386641' },
    children: [
      {
        handle: 'pantry',
        name: 'Pantry',
        description: 'Dates, grains, snacks and spreads.',
        rank: 0,
        motif: 'box',
      },
      {
        handle: 'beverages',
        name: 'Coffee & Tea',
        description: 'Coffee, tea and karak blends.',
        rank: 1,
        motif: 'cup',
      },
    ],
  },
];

export type LeafCategory = SeedCategory['children'][number] & {
  parent: Pick<SeedCategory, 'handle' | 'palette'>;
};

/** Every leaf category with its parent's handle and palette, in tree order. */
export const LEAF_CATEGORIES: readonly LeafCategory[] = CATEGORIES.flatMap((parent) =>
  parent.children.map((child) => ({ ...child, parent: { handle: parent.handle, palette: parent.palette } })),
);

/** Leaf category by handle; throws for unknown or top-level handles (products attach to leaves only). */
export function leafCategory(handle: string): LeafCategory {
  const leaf = LEAF_CATEGORIES.find((c) => c.handle === handle);
  if (!leaf) {
    throw new Error(`Unknown leaf category "${handle}"`);
  }
  return leaf;
}
