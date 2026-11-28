import { applyFilters, matchesQ } from '../filter';
import { ids, item, mapped, source } from './fixtures';

describe('matchesQ', () => {
  const product = mapped(
    source({
      id: 'p',
      title: 'Halo Buds Pro',
      subtitle: 'Wireless Earbuds',
      description: 'Active noise cancellation',
      metadata: { brand: 'Sonora' },
    }),
  );

  it.each([
    ['title', 'buds PRO'],
    ['subtitle', 'wireless EAR'],
    ['description', 'NOISE cancel'],
    ['brand', 'SONORA'],
  ])('matches %s case-insensitively', (_field, q) => {
    expect(matchesQ(product, q)).toBe(true);
  });

  it('trims the query', () => {
    expect(matchesQ(product, '  halo  ')).toBe(true);
  });

  it('rejects text that is in no field', () => {
    expect(matchesQ(product, 'blender')).toBe(false);
  });

  it('passes everything for an empty or missing query', () => {
    expect(matchesQ(product, undefined)).toBe(true);
    expect(matchesQ(product, '   ')).toBe(true);
  });
});

describe('applyFilters', () => {
  const items = [
    item({ id: 'a', brand: 'Halo', price: { amount: 100, currency_code: 'aed' } }),
    item({ id: 'b', brand: 'halo', price: { amount: 200, currency_code: 'aed' }, in_stock: false }),
    item({ id: 'c', brand: 'Zephyr', price: { amount: 300, currency_code: 'aed' }, on_sale: true }),
  ];

  it('returns everything with no filters', () => {
    expect(ids(applyFilters(items, {}))).toEqual(['a', 'b', 'c']);
  });

  it('filters brand by exact, case-sensitive membership', () => {
    expect(ids(applyFilters(items, { brand: ['Halo'] }))).toEqual(['a']);
    expect(ids(applyFilters(items, { brand: ['Halo', 'Zephyr'] }))).toEqual(['a', 'c']);
    expect(ids(applyFilters(items, { brand: [] }))).toEqual(['a', 'b', 'c']);
  });

  it('filters price with inclusive bounds', () => {
    expect(ids(applyFilters(items, { price_min: 200 }))).toEqual(['b', 'c']);
    expect(ids(applyFilters(items, { price_max: 200 }))).toEqual(['a', 'b']);
    expect(ids(applyFilters(items, { price_min: 200, price_max: 200 }))).toEqual(['b']);
    expect(ids(applyFilters(items, { price_min: 0 }))).toEqual(['a', 'b', 'c']);
  });

  it('filters in_stock and on_sale only when true', () => {
    expect(ids(applyFilters(items, { in_stock: true }))).toEqual(['a', 'c']);
    expect(ids(applyFilters(items, { in_stock: false }))).toEqual(['a', 'b', 'c']);
    expect(ids(applyFilters(items, { on_sale: true }))).toEqual(['c']);
    expect(ids(applyFilters(items, { on_sale: false }))).toEqual(['a', 'b', 'c']);
  });

  it('removes exactly the excluded id', () => {
    expect(ids(applyFilters(items, { exclude_id: 'b' }))).toEqual(['a', 'c']);
    expect(ids(applyFilters(items, { exclude_id: 'nope' }))).toEqual(['a', 'b', 'c']);
  });

  it('can skip the brand or price filter', () => {
    const filters = { brand: ['Halo'], price_min: 150 };
    expect(ids(applyFilters(items, filters))).toEqual([]);
    expect(ids(applyFilters(items, filters, { except: 'brand' }))).toEqual(['b', 'c']);
    expect(ids(applyFilters(items, filters, { except: 'price' }))).toEqual(['a']);
  });
});
