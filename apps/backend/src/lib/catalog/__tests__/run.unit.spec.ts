import { runCatalog } from '../index';
import type { CatalogRunQuery, CategoryFacetTarget } from '../types';
import { ids, source, variant } from './fixtures';

const sources = [
  source({
    id: 'prod_halo',
    title: 'Halo Buds Pro',
    metadata: { brand: 'Halo', sort_rank: 1, released: '2025-03-01' },
    categories: [{ handle: 'earbuds' }],
    variants: [variant('v_halo', 279.2, 349)],
  }),
  source({
    id: 'prod_fan',
    title: 'Zephyr Desk Fan',
    metadata: { brand: 'Zephyr', sort_rank: 2, released: '2025-02-01' },
    categories: [{ handle: 'fans' }],
    variants: [variant('v_fan', 149)],
  }),
  source({
    id: 'prod_phone',
    title: 'Nova Phone',
    metadata: { brand: 'Nova', released: '2025-05-01' },
    categories: [{ handle: 'phones' }],
    variants: [variant('v_p1', 1899, 1899, false), variant('v_p2', 2199, 2199, false)],
  }),
  source({
    id: 'prod_unpriced',
    title: 'Halo Case',
    metadata: { brand: 'Halo', sort_rank: 0 },
    categories: [{ handle: 'earbuds' }],
    variants: [{ id: 'v_unpriced', manage_inventory: false, calculated_price: null }],
  }),
];
const availability = { v_halo: 3, v_fan: 0 };
const targets: CategoryFacetTarget[] = [
  { handle: 'audio', name: 'Audio', handles: new Set(['audio', 'earbuds']) },
  { handle: 'home', name: 'Home', handles: new Set(['home', 'fans']) },
  { handle: 'mobile', name: 'Mobile', handles: new Set(['mobile', 'phones']) },
];
const base: CatalogRunQuery = { filters: {}, sort: 'featured', page: 1, page_size: 24 };

describe('runCatalog', () => {
  it('excludes products with no priced variant from products and totals', () => {
    const result = runCatalog(sources, availability, base, targets);
    expect(ids(result.products)).toEqual(['prod_halo', 'prod_fan', 'prod_phone']);
    expect(result.total).toBe(3);
    expect(result.total_pages).toBe(1);
    expect(result.facets.brands).toEqual([
      { value: 'Halo', label: 'Halo', count: 1 },
      { value: 'Nova', label: 'Nova', count: 1 },
      { value: 'Zephyr', label: 'Zephyr', count: 1 },
    ]);
  });

  it('exclude_id removes exactly that product from products and total', () => {
    const result = runCatalog(
      sources,
      availability,
      { ...base, filters: { exclude_id: 'prod_fan' } },
      targets,
    );
    expect(ids(result.products)).toEqual(['prod_halo', 'prod_phone']);
    expect(result.total).toBe(2);
  });

  it('applies q before facets, and the other filters after facets', () => {
    const result = runCatalog(
      sources,
      availability,
      { ...base, filters: { q: '  ZEPHYR ', brand: ['Halo'] } },
      targets,
    );
    // q narrows to the fan; the brand filter then removes it, but the brand facet still shows Zephyr.
    expect(result.products).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.total_pages).toBe(0);
    expect(result.facets.brands).toEqual([{ value: 'Zephyr', label: 'Zephyr', count: 1 }]);
    expect(result.facets.price).toBeNull();
    expect(result.facets.categories).toEqual([]);
  });

  it('applies stock and sale filters, sorts and paginates', () => {
    const inStock = runCatalog(
      sources,
      availability,
      { ...base, sort: 'price_desc', filters: { in_stock: true } },
      targets,
    );
    expect(ids(inStock.products)).toEqual(['prod_phone', 'prod_halo']);
    expect(inStock.facets.categories).toEqual([
      { value: 'audio', label: 'Audio', count: 1 },
      { value: 'mobile', label: 'Mobile', count: 1 },
    ]);

    const onSale = runCatalog(sources, availability, { ...base, filters: { on_sale: true } }, targets);
    expect(ids(onSale.products)).toEqual(['prod_halo']);
    expect(onSale.products[0]).toMatchObject({ price: { amount: 279.2 }, discount_percent: 20 });

    const page2 = runCatalog(
      sources,
      availability,
      { ...base, sort: 'newest', page: 2, page_size: 12 },
      targets,
    );
    expect(page2).toMatchObject({ products: [], page: 2, page_size: 12, total: 3, total_pages: 1 });
  });

  it('never returns the internal category field', () => {
    expect(runCatalog(sources, availability, base, targets)).not.toHaveProperty('category');
  });
});
