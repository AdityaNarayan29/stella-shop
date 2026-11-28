import { FIXTURES } from '../fixtures';
import { CATEGORY_PRODUCTS } from '../index';
import { checkCategory } from '../rules';
import { products } from '../sports-fitness';

describe('sports-fitness seed data', () => {
  it('satisfies every category rule', () => {
    expect(checkCategory('sports-fitness', CATEGORY_PRODUCTS['sports-fitness'])).toEqual([]);
  });

  it('is the list wired into CATEGORY_PRODUCTS', () => {
    expect(CATEGORY_PRODUCTS['sports-fitness']).toBe(products);
  });

  it('has 17-19 authored products and reuses no fixture handle', () => {
    expect(products.length).toBeGreaterThanOrEqual(17);
    expect(products.length).toBeLessThanOrEqual(19);
    const fixtureHandles = new Set(FIXTURES.map((f) => f.handle));
    expect(products.filter((p) => fixtureHandles.has(p.handle))).toEqual([]);
  });

  it('uses unique titles', () => {
    const titles = products.map((p) => p.title);
    expect(new Set(titles).size).toBe(titles.length);
  });
});
