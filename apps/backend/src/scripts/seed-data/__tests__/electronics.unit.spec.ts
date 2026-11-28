import { products } from '../electronics';
import { FIXTURES } from '../fixtures';
import { CATEGORY_PRODUCTS } from '../index';
import { checkCategory, topLevelOf } from '../rules';

describe('seed-data electronics', () => {
  it('is the electronics entry of CATEGORY_PRODUCTS', () => {
    expect(CATEGORY_PRODUCTS.electronics).toBe(products);
  });

  it('satisfies every full-seed rule for the category', () => {
    expect(checkCategory('electronics', CATEGORY_PRODUCTS.electronics)).toEqual([]);
  });

  it('has exactly one fully out-of-stock product: pulsewear-wadi-trail-gps-watch', () => {
    const all = [...FIXTURES.filter((f) => topLevelOf(f.category) === 'electronics'), ...products];
    const fullyOut = all.filter((p) => p.variants.every((v) => v.stock === 0)).map((p) => p.handle);
    expect(fullyOut).toEqual(['pulsewear-wadi-trail-gps-watch']);
  });
});
