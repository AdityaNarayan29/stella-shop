import type { CategoryNode, CustomerView } from '@stella-shop/contracts';

type Tree = Array<[handle: string, name: string, children: Array<[handle: string, name: string]>]>;

/** The category tree from contracts/seed.md, deliberately out of rank order to prove sorting. */
const TREE: Tree = [
  [
    'grocery',
    'Grocery & Pantry',
    [
      ['pantry', 'Pantry'],
      ['beverages', 'Coffee & Tea'],
    ],
  ],
  [
    'mobiles-tablets',
    'Mobiles & Tablets',
    [
      ['smartphones', 'Smartphones'],
      ['tablets', 'Tablets'],
      ['mobile-accessories', 'Accessories'],
    ],
  ],
  [
    'electronics',
    'Electronics & Audio',
    [
      ['audio', 'Headphones & Speakers'],
      ['wearables', 'Wearables'],
      ['smart-home', 'Smart Home'],
    ],
  ],
  [
    'home-kitchen',
    'Home & Kitchen',
    [
      ['cookware', 'Cookware'],
      ['home-decor', 'Home Décor'],
      ['small-appliances', 'Small Appliances'],
    ],
  ],
  [
    'beauty-fragrance',
    'Beauty & Fragrance',
    [
      ['fragrance', 'Fragrance'],
      ['skincare', 'Skincare'],
      ['makeup', 'Makeup'],
    ],
  ],
  [
    'fashion',
    'Fashion',
    [
      ['men', 'Men'],
      ['women', 'Women'],
      ['bags-accessories', 'Bags & Accessories'],
    ],
  ],
  [
    'kids-toys',
    'Kids & Toys',
    [
      ['toys', 'Toys & Games'],
      ['baby-care', 'Baby Care'],
    ],
  ],
  [
    'sports-fitness',
    'Sports & Fitness',
    [
      ['fitness', 'Fitness'],
      ['outdoor', 'Outdoor & Camping'],
    ],
  ],
];

export const TOP_LEVEL_IN_RANK_ORDER = [
  'mobiles-tablets',
  'electronics',
  'home-kitchen',
  'beauty-fragrance',
  'fashion',
  'kids-toys',
  'sports-fitness',
  'grocery',
];

export const categoriesFixture: CategoryNode[] = TREE.map(([handle, name, children]) => ({
  id: `pcat_${handle}`,
  handle,
  name,
  description: null,
  image: null,
  rank: TOP_LEVEL_IN_RANK_ORDER.indexOf(handle),
  parent_handle: null,
  children: children.map(([childHandle, childName], rank) => ({
    id: `pcat_${childHandle}`,
    handle: childHandle,
    name: childName,
    description: null,
    image: null,
    rank,
    parent_handle: handle,
    children: [],
  })),
}));

export const customerFixture: CustomerView = {
  id: 'cus_01',
  email: 'layla@stella.test',
  first_name: 'Layla',
  last_name: 'Haddad',
  phone: null,
};
