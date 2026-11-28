import {
  CATALOG_DEFAULT_PAGE_SIZE,
  CATALOG_MAX_BRANDS,
  CATALOG_MAX_QUERY_LENGTH,
  CATALOG_PAGE_SIZES,
  CATALOG_SCAN_CAP,
  CATALOG_SORTS,
  SEED_COMMERCE,
} from '../contracts-runtime';

describe('@stella-shop/contracts at runtime', () => {
  it('resolves SEED_COMMERCE from the built package', () => {
    expect(SEED_COMMERCE).toBeDefined();
    expect(SEED_COMMERCE.region.currency_code).toBe('aed');
  });

  it('resolves CATALOG_SORTS from the built package', () => {
    expect(CATALOG_SORTS).toBeDefined();
    expect(CATALOG_SORTS).toContain('featured');
  });

  it('resolves the catalog paging and limit constants from the built package', () => {
    expect(CATALOG_PAGE_SIZES).toEqual([12, 24, 48]);
    expect(CATALOG_DEFAULT_PAGE_SIZE).toBe(24);
    expect(CATALOG_SCAN_CAP).toBe(1000);
    expect(CATALOG_MAX_QUERY_LENGTH).toBe(100);
    expect(CATALOG_MAX_BRANDS).toBe(20);
  });
});
