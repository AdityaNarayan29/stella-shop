import { CATEGORIES, LEAF_CATEGORIES, leafCategory } from '../categories';

// The category tree table from contracts/seed.md: [rank, handle, name, [[handle, name, motif], ...]].
const SEED_MD_TREE: Array<[number, string, string, Array<[string, string, string]>]> = [
  [
    0,
    'mobiles-tablets',
    'Mobiles & Tablets',
    [
      ['smartphones', 'Smartphones', 'phone'],
      ['tablets', 'Tablets', 'tablet'],
      ['mobile-accessories', 'Accessories', 'cable'],
    ],
  ],
  [
    1,
    'electronics',
    'Electronics & Audio',
    [
      ['audio', 'Headphones & Speakers', 'headphones'],
      ['wearables', 'Wearables', 'watch'],
      ['smart-home', 'Smart Home', 'speaker'],
    ],
  ],
  [
    2,
    'home-kitchen',
    'Home & Kitchen',
    [
      ['cookware', 'Cookware', 'pan'],
      ['home-decor', 'Home Décor', 'vase'],
      ['small-appliances', 'Small Appliances', 'kettle'],
    ],
  ],
  [
    3,
    'beauty-fragrance',
    'Beauty & Fragrance',
    [
      ['fragrance', 'Fragrance', 'bottle'],
      ['skincare', 'Skincare', 'jar'],
      ['makeup', 'Makeup', 'lipstick'],
    ],
  ],
  [
    4,
    'fashion',
    'Fashion',
    [
      ['men', 'Men', 'shirt'],
      ['women', 'Women', 'dress'],
      ['bags-accessories', 'Bags & Accessories', 'bag'],
    ],
  ],
  [
    5,
    'kids-toys',
    'Kids & Toys',
    [
      ['toys', 'Toys & Games', 'blocks'],
      ['baby-care', 'Baby Care', 'bottle-baby'],
    ],
  ],
  [
    6,
    'sports-fitness',
    'Sports & Fitness',
    [
      ['fitness', 'Fitness', 'dumbbell'],
      ['outdoor', 'Outdoor & Camping', 'tent'],
    ],
  ],
  [
    7,
    'grocery',
    'Grocery & Pantry',
    [
      ['pantry', 'Pantry', 'box'],
      ['beverages', 'Coffee & Tea', 'cup'],
    ],
  ],
];

describe('category tree', () => {
  it('equals the contracts/seed.md table (handles, names, ranks, parents, motifs)', () => {
    const actual = CATEGORIES.map((c) => [
      c.rank,
      c.handle,
      c.name,
      c.children.map((child) => [child.handle, child.name, child.motif]),
    ]);
    expect(actual).toEqual(SEED_MD_TREE);
  });

  it('ranks children in display order and has depth ≤ 2', () => {
    for (const parent of CATEGORIES) {
      expect(parent.children.map((c) => c.rank)).toEqual(parent.children.map((_, i) => i));
      for (const child of parent.children) {
        expect(child).not.toHaveProperty('children');
      }
    }
  });

  it('has unique handles across both levels', () => {
    const handles = CATEGORIES.flatMap((c) => [c.handle, ...c.children.map((child) => child.handle)]);
    expect(new Set(handles).size).toBe(handles.length);
  });

  it('gives every top-level category a #rrggbb palette and a description', () => {
    for (const c of CATEGORIES) {
      expect(c.description.length).toBeGreaterThan(0);
      for (const colour of Object.values(c.palette)) {
        expect(colour).toMatch(/^#[0-9a-f]{6}$/i);
      }
      for (const child of c.children) {
        expect(child.description.length).toBeGreaterThan(0);
      }
    }
  });

  it('resolves leaves with their parent and rejects top-level or unknown handles', () => {
    expect(LEAF_CATEGORIES).toHaveLength(21);
    expect(leafCategory('audio').parent.handle).toBe('electronics');
    expect(leafCategory('audio').parent.palette).toBe(CATEGORIES[1]?.palette);
    expect(() => leafCategory('electronics')).toThrow('Unknown leaf category');
    expect(() => leafCategory('nope')).toThrow('Unknown leaf category');
  });
});
