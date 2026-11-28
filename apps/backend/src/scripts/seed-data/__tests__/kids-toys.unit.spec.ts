import { CATEGORY_PRODUCTS } from '../index';
import { products } from '../kids-toys';
import { checkCategory, topLevelOf } from '../rules';

describe('kids-toys seed data', () => {
  it('satisfies every full-seed category rule', () => {
    expect(checkCategory('kids-toys', CATEGORY_PRODUCTS['kids-toys'])).toEqual([]);
  });

  it('is the list wired into CATEGORY_PRODUCTS', () => {
    expect(CATEGORY_PRODUCTS['kids-toys']).toBe(products);
  });

  it('has 17-19 authored products, all in kids-toys leaves', () => {
    expect(products.length).toBeGreaterThanOrEqual(17);
    expect(products.length).toBeLessThanOrEqual(19);
    expect(products.every((p) => topLevelOf(p.category) === 'kids-toys')).toBe(true);
  });

  it('gives every toy an age range spec', () => {
    const toys = products.filter((p) => p.category === 'toys');
    expect(toys.length).toBeGreaterThan(0);
    for (const toy of toys) {
      expect(toy.specs.some((s) => s.label === 'Age range')).toBe(true);
    }
  });
});
