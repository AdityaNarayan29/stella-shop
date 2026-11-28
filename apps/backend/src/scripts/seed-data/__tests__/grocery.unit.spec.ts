import { FIXTURES } from '../fixtures';
import { products } from '../grocery';
import { CATEGORY_PRODUCTS } from '../index';
import { checkCategory, topLevelOf } from '../rules';

const fixtureHandles = new Set(FIXTURES.map((f) => f.handle));

describe('seed-data grocery', () => {
  it('is the grocery entry of CATEGORY_PRODUCTS', () => {
    expect(CATEGORY_PRODUCTS.grocery).toBe(products);
  });

  it('satisfies every full-seed rule for the category', () => {
    expect(checkCategory('grocery', CATEGORY_PRODUCTS.grocery)).toEqual([]);
  });

  it('prices every non-fixture variant in AED ending in .50', () => {
    const authored = products.filter((p) => !fixtureHandles.has(p.handle));
    expect(authored.length).toBeGreaterThanOrEqual(16);
    const offending = authored
      .flatMap((p) => p.variants)
      .filter(
        (v) =>
          Math.round(v.price * 100) % 100 !== 50 ||
          Math.abs(v.price * 100 - Math.round(v.price * 100)) > 1e-6,
      )
      .map((v) => `${v.sku} ${v.price}`);
    expect(offending).toEqual([]);
  });

  it('never references the F11-reserved karak-co-chai-blend', () => {
    const all = [...FIXTURES.filter((f) => topLevelOf(f.category) === 'grocery'), ...products];
    expect(all.filter((p) => p.handle === 'karak-co-chai-blend')).toHaveLength(1);
    expect(products.some((p) => p.handle === 'karak-co-chai-blend')).toBe(false);
  });
});
