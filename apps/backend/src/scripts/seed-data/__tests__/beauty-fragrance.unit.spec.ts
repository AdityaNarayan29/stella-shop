import { products } from '../beauty-fragrance';
import { FIXTURES } from '../fixtures';
import { CATEGORY_PRODUCTS } from '../index';
import { checkCategory, priceFollowsEnding } from '../rules';

describe('beauty-fragrance seed data', () => {
  it('is the beauty-fragrance entry of CATEGORY_PRODUCTS', () => {
    expect(CATEGORY_PRODUCTS['beauty-fragrance']).toBe(products);
  });

  it('meets every full-seed rule for the category', () => {
    expect(checkCategory('beauty-fragrance', CATEGORY_PRODUCTS['beauty-fragrance'])).toEqual([]);
  });

  it('has 17-19 authored products, so the category totals 18-20 with oud-noir-eau-de-parfum', () => {
    expect(products.length).toBeGreaterThanOrEqual(17);
    expect(products.length).toBeLessThanOrEqual(19);
  });

  it('prices every non-fixture variant in whole AED ending in 5', () => {
    const fixtureHandles = new Set(FIXTURES.map((f) => f.handle));
    const offenders = products
      .filter((p) => !fixtureHandles.has(p.handle))
      .flatMap((p) => p.variants)
      .filter((v) => !priceFollowsEnding(v.price, 'whole-5') || v.price % 10 !== 5)
      .map((v) => `${v.sku}: ${v.price}`);
    expect(offenders).toEqual([]);
  });
});
