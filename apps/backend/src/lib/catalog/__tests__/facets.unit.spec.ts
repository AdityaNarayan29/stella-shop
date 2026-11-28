import { computeFacets } from '../facets';
import type { CategoryFacetTarget } from '../types';
import { item } from './fixtures';

const money = (amount: number) => ({ amount, currency_code: 'aed' as const });

const items = [
  item({ id: 'a', brand: 'Zephyr', price: money(100), category_handle: 'fans' }),
  item({ id: 'b', brand: 'Halo', price: money(200), category_handle: 'earbuds', on_sale: true }),
  item({ id: 'c', brand: 'Halo', price: money(300), category_handle: 'headphones', in_stock: false }),
  item({ id: 'd', brand: 'apex', price: money(400), category_handle: 'earbuds' }),
  item({ id: 'e', brand: '', price: money(50), category_handle: 'kettles' }),
];

const targets: CategoryFacetTarget[] = [
  { handle: 'home', name: 'Home', handles: new Set(['home', 'fans', 'kettles']) },
  { handle: 'audio', name: 'Audio', handles: new Set(['audio', 'earbuds', 'headphones']) },
  { handle: 'toys', name: 'Toys', handles: new Set(['toys']) },
];

describe('computeFacets', () => {
  it('without filters counts brands (sorted by label, empty omitted), price range and categories', () => {
    expect(computeFacets(items, {}, targets)).toEqual({
      brands: [
        { value: 'apex', label: 'apex', count: 1 },
        { value: 'Halo', label: 'Halo', count: 2 },
        { value: 'Zephyr', label: 'Zephyr', count: 1 },
      ],
      price: { min: 50, max: 400 },
      categories: [
        { value: 'home', label: 'Home', count: 2 },
        { value: 'audio', label: 'Audio', count: 3 },
      ],
    });
  });

  it('brand facet ignores the brand filter but honours the others', () => {
    expect(computeFacets(items, { brand: ['Zephyr'] }, targets).brands).toEqual([
      { value: 'apex', label: 'apex', count: 1 },
      { value: 'Halo', label: 'Halo', count: 2 },
      { value: 'Zephyr', label: 'Zephyr', count: 1 },
    ]);
    expect(computeFacets(items, { price_min: 150, price_max: 350 }, targets).brands).toEqual([
      { value: 'Halo', label: 'Halo', count: 2 },
    ]);
    expect(computeFacets(items, { in_stock: true }, targets).brands).toContainEqual({
      value: 'Halo',
      label: 'Halo',
      count: 1,
    });
    expect(computeFacets(items, { on_sale: true }, targets).brands).toEqual([
      { value: 'Halo', label: 'Halo', count: 1 },
    ]);
    expect(computeFacets(items, { exclude_id: 'a' }, targets).brands.map((b) => b.value)).toEqual([
      'apex',
      'Halo',
    ]);
  });

  it('price facet ignores the price filters but honours the others', () => {
    expect(computeFacets(items, { price_min: 150, price_max: 250 }, targets).price).toEqual({
      min: 50,
      max: 400,
    });
    expect(computeFacets(items, { brand: ['Halo'] }, targets).price).toEqual({ min: 200, max: 300 });
    expect(computeFacets(items, { in_stock: true, exclude_id: 'd' }, targets).price).toEqual({
      min: 50,
      max: 200,
    });
    expect(computeFacets(items, { on_sale: true }, targets).price).toEqual({ min: 200, max: 200 });
  });

  it('price facet is null on an empty set', () => {
    expect(computeFacets([], {}, targets).price).toBeNull();
    expect(computeFacets(items, { brand: ['Nobody'] }, targets).price).toBeNull();
  });

  it('category facet honours every filter, omits zero counts and keeps target order', () => {
    expect(computeFacets(items, { brand: ['Halo'] }, targets).categories).toEqual([
      { value: 'audio', label: 'Audio', count: 2 },
    ]);
    expect(computeFacets(items, { price_max: 100 }, targets).categories).toEqual([
      { value: 'home', label: 'Home', count: 2 },
    ]);
    expect(computeFacets(items, { in_stock: true, exclude_id: 'b' }, targets).categories).toEqual([
      { value: 'home', label: 'Home', count: 2 },
      { value: 'audio', label: 'Audio', count: 1 },
    ]);
    const reversed = [...targets].reverse();
    expect(computeFacets(items, {}, reversed).categories.map((c) => c.value)).toEqual(['audio', 'home']);
  });
});
