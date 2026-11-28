import { products } from '../home-kitchen';
import { CATEGORY_PRODUCTS } from '../index';
import { checkCategory } from '../rules';

describe('home-kitchen seed data', () => {
  it('is the home-kitchen entry of CATEGORY_PRODUCTS', () => {
    expect(CATEGORY_PRODUCTS['home-kitchen']).toBe(products);
  });

  it('follows every full-seed rule for the category (fixtures included)', () => {
    expect(checkCategory('home-kitchen', CATEGORY_PRODUCTS['home-kitchen'])).toEqual([]);
  });

  it('adds 16-18 authored products so the category totals 18-20 with its fixtures', () => {
    expect(products.length).toBeGreaterThanOrEqual(16);
    expect(products.length).toBeLessThanOrEqual(18);
  });

  it('never makes an authored product fully out of stock (zephyr-desk-fan is the one)', () => {
    const fullyOut = products.filter((p) => p.variants.every((v) => v.stock === 0));
    expect(fullyOut.map((p) => p.handle)).toEqual([]);
  });
});
