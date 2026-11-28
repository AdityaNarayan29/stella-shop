import { products } from '../fashion';
import { CATEGORY_PRODUCTS } from '../index';
import { CATEGORY_QUOTAS, checkCategory, topLevelOf } from '../rules';

describe('fashion seed data', () => {
  it('satisfies every full-seed category rule', () => {
    expect(checkCategory('fashion', CATEGORY_PRODUCTS.fashion)).toEqual([]);
  });

  it('is the list wired into CATEGORY_PRODUCTS', () => {
    expect(CATEGORY_PRODUCTS.fashion).toBe(products);
  });

  it('has 17-19 authored products, all in fashion leaves', () => {
    expect(products.length).toBeGreaterThanOrEqual(17);
    expect(products.length).toBeLessThanOrEqual(19);
    expect(products.every((p) => topLevelOf(p.category) === 'fashion')).toBe(true);
  });

  it('has exactly one fully out-of-stock product: sahara-thread-slim-card-wallet', () => {
    const fullyOut = products.filter((p) => p.variants.every((v) => v.stock === 0)).map((p) => p.handle);
    expect(fullyOut).toEqual(['sahara-thread-slim-card-wallet']);
    expect(fullyOut).toHaveLength(CATEGORY_QUOTAS.fashion.fullyOutOfStock);
  });
});
