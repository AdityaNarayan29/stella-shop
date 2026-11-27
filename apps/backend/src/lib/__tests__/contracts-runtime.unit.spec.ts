import { CATALOG_SORTS, SEED_COMMERCE } from '../contracts-runtime';

describe('@stella-shop/contracts at runtime', () => {
  it('resolves SEED_COMMERCE from the built package', () => {
    expect(SEED_COMMERCE).toBeDefined();
    expect(SEED_COMMERCE.region.currency_code).toBe('aed');
  });

  it('resolves CATALOG_SORTS from the built package', () => {
    expect(CATALOG_SORTS).toBeDefined();
    expect(CATALOG_SORTS).toContain('featured');
  });
});
