/**
 * Catalog responses for the ListingView tests: a 28-product category at page 2 (4 products left over a page size
 * of 24), an empty result, and a page past the end.
 */
import type { CatalogResponse, ProductCard } from '@stella-shop/contracts';
import { facets } from './filter-panel';

export const CATEGORY_BASE = '/c/mobiles-tablets';
export const SEARCH_BASE = '/search';

export const emptyCategories = [
  { handle: 'electronics', name: 'Electronics' },
  { handle: 'mobiles-tablets', name: 'Mobiles & Tablets' },
];

function card(index: number): ProductCard {
  return {
    id: `prod_listing_${index}`,
    handle: `listing-product-${index}`,
    title: `Listing Product ${index}`,
    subtitle: null,
    brand: 'Aurora',
    thumbnail: null,
    price: { amount: 100 + index, currency_code: 'aed' },
    original_price: null,
    on_sale: false,
    discount_percent: null,
    in_stock: true,
    variant_count: 2,
    default_variant_id: null,
    category_handle: 'mobiles-tablets',
    released: '2025-01-01',
  };
}

/** 28 products, page 2 of 2: products 25-28. */
export const pageTwoOf28: CatalogResponse = {
  products: [25, 26, 27, 28].map(card),
  page: 2,
  page_size: 24,
  total: 28,
  total_pages: 2,
  facets,
  category: {
    id: 'pcat_mobiles_tablets',
    handle: 'mobiles-tablets',
    name: 'Mobiles & Tablets',
    parent_handle: null,
  },
};

/** Nothing matches. */
export const noProducts: CatalogResponse = {
  products: [],
  page: 1,
  page_size: 24,
  total: 0,
  total_pages: 0,
  facets: { brands: [], price: null, categories: [] },
  category: null,
};

/** 30 products, but page 9 was asked for. */
export const pastTheEnd: CatalogResponse = {
  products: [],
  page: 9,
  page_size: 24,
  total: 30,
  total_pages: 2,
  facets,
  category: null,
};
